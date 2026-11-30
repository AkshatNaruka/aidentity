#!/usr/bin/env node
// Opt-in functional browser QA. Requires Node 22+ and Chrome; no npm dependencies.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const ROOT = path.join(__dirname,'..');
const DIST = path.join(ROOT,'site/dist');
const OUTPUT = path.join(ROOT,'docs/validation/2026-11-30-web-browser.json');
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function main() {
  if(typeof WebSocket==='undefined') throw new Error('Functional browser QA requires Node 22+ for built-in WebSocket.');
  const chromePath = process.env.AIDENTITY_QA_CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/chromium','/usr/bin/google-chrome'].find(file=>fs.existsSync(file));
  if(!chromePath) throw new Error('Chrome is required. Set AIDENTITY_QA_CHROME to its executable.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'aidentity-browser-'));
  const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.txt':'text/plain','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml'};
  const server = http.createServer((req,res)=>{
    try {
      const url = new URL(req.url,'http://localhost');
      let file = path.resolve(DIST,'.'+decodeURIComponent(url.pathname));
      if(file!==DIST&&!file.startsWith(DIST+path.sep)){res.writeHead(403).end();return;}
      if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
      res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
    } catch (_) {res.writeHead(404).end('Not found');}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  const child=spawn(chromePath,['--headless=new',`--user-data-dir=${profile}`,'--remote-debugging-port=0','--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking','--disable-component-update','about:blank'],{stdio:'ignore'});
  let socket;
  const evidence={checks:[],screenshots:[],consoleErrors:[],httpErrors:[],externalRequests:[]};
  try {
    const activeFile=path.join(profile,'DevToolsActivePort');
    for(let i=0;i<200&&!fs.existsSync(activeFile);i++)await wait(100);
    if(!fs.existsSync(activeFile))throw new Error('Chrome did not expose its isolated debugging endpoint.');
    const port=fs.readFileSync(activeFile,'utf8').split('\n')[0];
    const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const tab=tabs.find(item=>item.type==='page');
    socket=new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
    let next=0;const pending=new Map();
    socket.addEventListener('message',event=>{
      const message=JSON.parse(event.data);
      if(message.id){const entry=pending.get(message.id);if(entry){pending.delete(message.id);clearTimeout(entry.timer);message.error?entry.reject(new Error(message.error.message)):entry.resolve(message.result);}}
      if(message.method==='Runtime.exceptionThrown')evidence.consoleErrors.push(message.params.exceptionDetails.text);
      if(message.method==='Network.responseReceived'&&message.params.response.status>=400)evidence.httpErrors.push({url:message.params.response.url,status:message.params.response.status});
      if(message.method==='Network.requestWillBeSent'){const url=message.params.request.url;if(/^https?:/.test(url)&&!url.startsWith(base))evidence.externalRequests.push(url);}
    });
    const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++next;const timer=setTimeout(()=>{pending.delete(id);reject(new Error('CDP timeout: '+method));},15000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
    const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result?.value;};
    const viewport=async(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
    async function navigate(route, script = true, expectedRoute = route){
      await send('Page.navigate',{url:base+route});
      const pathname = JSON.stringify(new URL(expectedRoute,base).pathname);
      let ready = false;
      for(let i=0;i<100;i++){
        ready = await evaluate(`location.pathname===${pathname} && document.readyState==='complete' && (${!script} || document.documentElement.classList.contains('product-js'))`);
        if(ready)break;await wait(50);
      }
      assert.ok(ready, 'Page became ready: '+route);
      await evaluate('document.fonts.ready.then(()=>true)');await wait(120);
    }
    const check=(name,value)=>{assert.ok(value,name);evidence.checks.push({name,passed:true});};
    const screenshot=async file=>{await wait(650);const result=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(result.data,'base64'));evidence.screenshots.push(path.relative(ROOT,file));};
    await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
    await viewport(1440,900);await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
    await navigate('/index.html');
    check('Homepage shows a real resource library',await evaluate("document.querySelector('[data-ui=resource-library] a[href*=library]')!==null"));
    check('Desktop has no horizontal overflow',await evaluate('document.documentElement.scrollWidth<=innerWidth'));
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    check('First keyboard stop is the visible skip link',await evaluate("document.activeElement.classList.contains('skip') && document.activeElement.getBoundingClientRect().width>40"));
    await evaluate('document.activeElement.blur()');await screenshot(path.join(ROOT,'docs/assets/home.png'));
    await evaluate("navigator.clipboard.writeText=async value=>{window.__starter=value};document.querySelector('.starter-note [data-copy]').click()");await wait(60);
    check('Homepage prompt copies the exact offered text',await evaluate("window.__starter===document.querySelector('.starter-note blockquote').textContent"));
    await evaluate("navigator.clipboard.writeText=async()=>{throw new Error('Clipboard blocked')};document.execCommand=()=>false;document.querySelector('.starter-note [data-copy]').click()");await wait(60);
    check('Clipboard failure never claims text was copied',await evaluate("document.querySelector('.starter-note [data-copy]').textContent.includes('Copy failed')"));
    await evaluate('document.activeElement.blur()');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'/',code:'Slash'});
    check('Slash focuses homepage search',await evaluate("document.activeElement.id==='home-query'"));
    await evaluate("document.getElementById('home-query').value='project memory';document.querySelector('.discovery-search').requestSubmit()");
    let searchReady=false;
    for(let i=0;i<100;i++){searchReady=await evaluate("location.pathname==='/library/index.html'&&document.readyState==='complete'&&Boolean(document.documentElement&&document.documentElement.classList.contains('product-js'))");if(searchReady)break;await wait(50);}
    check('Homepage search submits into a filtered resource library',searchReady&&await evaluate("new URL(location.href).searchParams.get('q')==='project memory'&&document.querySelector('[data-resource-id=\"memory/project-memory\"]').hidden===false"));
    await navigate('/index.html');
    for(let i=0;i<24;i++){
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await wait(80);
      const focused=await evaluate("(()=>{const e=document.activeElement,r=e.getBoundingClientRect(),c=getComputedStyle(e);return {label:e.innerText.slice(0,55),visible:r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight,outline:c.outlineStyle}})()");
      check(`Keyboard stop ${i+1} is visible: ${focused.label}`,focused.visible&&focused.outline!=='none');
    }
    await navigate('/library/index.html');
    check('Library progressively shows 24 resources',await evaluate("document.querySelectorAll('[data-resource-id]:not([hidden])').length===24"));
    await screenshot(path.join(ROOT,'docs/assets/library.png'));
    await navigate('/library/index.html?collection=debugging');
    check('Collection deep link shows exactly its canonical resources',await evaluate("document.querySelectorAll('[data-resource-id]:not([hidden])').length===4 && document.querySelector('[data-resource-id=\"power/fix-a-bug\"]').hidden===false"));
    await navigate('/library/index.html?source=anthropic-official&availability=reference&type=skill');
    check('Combined facets preserve reference-only boundaries',await evaluate("[...document.querySelectorAll('[data-resource-id]:not([hidden])')].length>0 && [...document.querySelectorAll('[data-resource-id]:not([hidden])')].every(e=>e.dataset.source==='anthropic-official'&&e.dataset.availability==='reference'&&e.dataset.type==='skill')"));
    await evaluate("document.getElementById('clear-library-filters').click()");check('Clear filters resets all facets and URL state',await evaluate("!location.search&&document.querySelectorAll('[data-resource-id]:not([hidden])').length===24"));
    await navigate('/library/index.html?category=memory');
    check('Category facet matches canonical metadata',await evaluate("document.querySelector('[data-resource-id=\"memory/project-memory\"]').hidden===false && [...document.querySelectorAll('[data-resource-id]:not([hidden])')].every(e=>e.dataset.category==='memory')"));
    await navigate('/library/index.html?sort=name');
    check('Name sorting changes the actual reading order',await evaluate("(()=>{const names=[...document.querySelectorAll('[data-resource-id]:not([hidden]) .resource-name')].map(e=>e.textContent);return names.every((name,i)=>!i||names[i-1].localeCompare(name)<=0)})()"));
    await navigate('/library/index.html');
    await evaluate("document.getElementById('resource-query').value='PROJECT MEMORY';document.getElementById('resource-query').dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('resource-type').value='memory';document.getElementById('resource-type').dispatchEvent(new Event('change',{bubbles:true}));");
    check('Search and type filter find exact project memory resource',await evaluate("document.querySelectorAll('[data-resource-id]:not([hidden])').length===1 && document.querySelector('[data-resource-id=\"memory/project-memory\"]').hidden===false"));
    check('Search state is shareable in the URL',await evaluate("new URL(location.href).searchParams.get('type')==='memory' && new URL(location.href).searchParams.get('q')==='PROJECT MEMORY'"));
    await evaluate("document.querySelector('[data-save-resource=\"memory/project-memory\"]').click();document.getElementById('view-saved').click();");
    check('Selection saves only the public resource ID',await evaluate("JSON.stringify(JSON.parse(localStorage.getItem('aidentity:selection:v1')))===JSON.stringify(['memory/project-memory'])"));
    await evaluate("navigator.clipboard.writeText=async value=>{window.__selectionCopy=value};document.getElementById('selection-share').click();");await wait(60);
    const shared=await evaluate('window.__selectionCopy');check('Share button copies a public-ID selection link',shared&&new URL(shared).searchParams.get('ids')==='memory/project-memory');
    await evaluate("window.__createObjectURL=URL.createObjectURL;URL.createObjectURL=blob=>{window.__exportBlob=blob;return window.__createObjectURL(blob)};window.__anchorClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download){window.__exportName=this.download;return;}return window.__anchorClick.call(this)};document.getElementById('selection-export').click();");
    const exported=await evaluate('window.__exportBlob.text().then(JSON.parse)');
    check('Export contains resource metadata and no local paths',exported.format==='aidentity-selection'&&exported.resources.length===1&&Object.keys(exported.resources[0]).sort().join(',')==='id,license,type');
    await navigate('/index.html');await navigate('/library/index.html?view=saved');check('Saved selection survives navigation',await evaluate("document.getElementById('selection-count').textContent==='1' && document.querySelectorAll('[data-resource-id]:not([hidden])').length===1"));
    await navigate(new URL(shared).pathname+new URL(shared).search);check('Shared selection resolves known IDs',await evaluate("document.querySelector('[data-resource-id=\"memory/project-memory\"]').hidden===false"));
    await navigate('/library/index.html?view=saved&ids=unknown%2Fresource%2C%3Cscript%3E');check('Unknown shared IDs produce an empty safe state',await evaluate("document.getElementById('resource-empty').hidden===false && document.getElementById('selection-count').textContent==='0'"));
    await navigate('/library/agent/imported/barkcli-generic/brainstorm/index.html');check('Reference-only detail has no hosted instructions',await evaluate("document.body.innerText.includes('Reference only') && !document.querySelector('a[href=\"source.txt\"]')"));
    await navigate('/collections/project-context/index.html');check('Collection explains the selection and links canonical resources',await evaluate("document.body.innerText.includes('Why these resources')&&document.querySelectorAll('.collection-path .shelf-card').length===4"));
    await screenshot(path.join(ROOT,'docs/assets/collection.png'));
    await navigate('/skills/obra-superpowers/systematic-debugging/index.html');
    await evaluate("document.getElementById('resource-agent').value='codex';document.getElementById('resource-agent').dispatchEvent(new Event('change',{bubbles:true}));navigator.clipboard.writeText=async value=>{window.__native=value};document.querySelector('[data-copy-target]').click()");await wait(60);
    check('Canonical detail copies the exact native file',await evaluate("window.__native===document.getElementById('native-file').textContent"));
    check('Skill preview uses the selected agent and stays a dry run',await evaluate("document.querySelector('#resource-install code').textContent.endsWith('--agent codex --dry-run')"));
    await evaluate("document.querySelector('[data-detail-save]').click()");check('Detail save uses the existing selection format',await evaluate("JSON.parse(localStorage.getItem('aidentity:selection:v1')).includes('obra-superpowers/systematic-debugging')"));
    await screenshot(path.join(ROOT,'docs/assets/resource.png'));
    await navigate('/skills/addyosmani/planning-and-task-breakdown/index.html');
    check('Agent choice persists between skill pages',await evaluate("document.getElementById('resource-agent').value==='codex'"));
    await navigate('/skills/anthropic-official/frontend-design/index.html');
    check('Canonical pointer cannot copy or preview installation',await evaluate("!document.querySelector('[data-copy-target]')&&!document.getElementById('resource-agent')&&document.body.innerText.includes('Instructions not scanned')"));
    await navigate('/powers/fix-a-bug/index.html');check('Power includes workflow, resources, acceptance, and a copyable prompt',await evaluate("document.querySelectorAll('.workflow-list li').length===4 && document.querySelectorAll('.acceptance-list li').length===3 && document.querySelector('[data-copy]').getAttribute('data-copy').includes('SKILL.md')"));
    await navigate('/setup/index.html');await evaluate("document.getElementById('setup-agent').value='codex';document.getElementById('setup-agent').dispatchEvent(new Event('change',{bubbles:true}));");
    check('Setup agent switching retains a dry-run command',await evaluate("document.querySelector('#setup-preview code').textContent.includes('--agent codex') && document.querySelector('#setup-preview [data-copy]').getAttribute('data-copy').endsWith('--dry-run')"));
    for(const [width,height]of[[1024,768],[820,1180],[768,1024],[390,844],[320,640]]){
      await viewport(width,height);await navigate('/index.html');check(`Homepage fits horizontally at ${width}px`,await evaluate('document.documentElement.scrollWidth<=innerWidth'));
      check(`Primary action fits viewport at ${width}px`,await evaluate("(()=>{const r=document.querySelector('.hero-copy .btn-primary').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()"));
      check(`Navigation fits its rail or stays closed at ${width}px`,await evaluate("(()=>{const nav=document.querySelector('.site-nav'),r=nav.getBoundingClientRect(),head=document.querySelector('.site-head').getBoundingClientRect();return getComputedStyle(nav).display==='none'||(r.top>=head.bottom&&r.bottom<=innerHeight&&r.right<=innerWidth)})()"));
      if([1024,820,768].includes(width))await screenshot(path.join(ROOT,`docs/assets/home-${width}.png`));
    }
    await viewport(390,844);await navigate('/library/index.html?type=template');check('Mobile library has no horizontal overflow',await evaluate('document.documentElement.scrollWidth<=innerWidth'));await screenshot(path.join(ROOT,'docs/assets/library-mobile.png'));
    await navigate('/setup/index.html');check('Mobile setup controls fit',await evaluate("Array.from(document.querySelectorAll('.setup-fields select')).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})"));
    for(const width of [1440,390]){
      await viewport(width,900);
      for(const route of ['sources','playbooks','skills','bundles','support','powers','guides','about','for-agents','setup','collections','download']){
        await navigate(`/${route}/index.html`);
        check(`${route} fits the shared layout at ${width}px`,await evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("main h1")!==null'));
      }
    }
    await navigate('/courses/index.html',true,'/playbooks/index.html');check('Existing course route redirects to role playbooks',await evaluate("location.pathname==='/playbooks/index.html'"));
    await viewport(390,844);
    await navigate('/index.html');await screenshot(path.join(ROOT,'docs/assets/home-mobile-light.png'));await evaluate("document.getElementById('nav-mobile-toggle').click()");check('Mobile navigation opens with a truthful state',await evaluate("document.getElementById('site-nav').classList.contains('open')&&document.getElementById('nav-mobile-toggle').getAttribute('aria-expanded')==='true'&&document.getElementById('main').inert"));
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});check('Escape closes navigation',await evaluate("!document.getElementById('site-nav').classList.contains('open')"));
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'reduce'}]});await navigate('/index.html');check('Reduced motion leaves the hero visible',await evaluate("getComputedStyle(document.querySelector('.hero-copy')).animationName==='none'&&getComputedStyle(document.querySelector('.hero-copy')).opacity==='1'"));await screenshot(path.join(ROOT,'docs/assets/home-mobile.png'));
    await send('Emulation.setScriptExecutionDisabled',{value:true});
    await navigate('/library/index.html',false);
    check('All catalog entries remain readable without JavaScript',await evaluate(`document.querySelectorAll('[data-resource-id]:not([hidden])').length===${require('../registry/catalog.json').total}`));
    check('No-JavaScript mode exposes native resource links',await evaluate("document.querySelector('[data-resource-id=\"memory/project-memory\"] a').getAttribute('href').includes('library/memory/project-memory')"));
    await send('Emulation.setScriptExecutionDisabled',{value:false});
    await viewport(1200,630);await navigate('/share/index.html',false);
    check('Social preview fits its export dimensions',await evaluate('document.documentElement.scrollWidth===1200 && document.documentElement.scrollHeight===630'));
    await screenshot(path.join(ROOT,'site/assets/og.png'));
    check('No browser runtime errors',evidence.consoleErrors.length===0);check('No failed HTTP assets: '+JSON.stringify(evidence.httpErrors),evidence.httpErrors.length===0);check('Core pages make no external network requests',evidence.externalRequests.length===0);
    evidence.scope='Isolated headless Chrome, local built site. Clipboard/export payloads inspected through test interception; no OS clipboard or user download was modified.';
    fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});fs.writeFileSync(OUTPUT,JSON.stringify(evidence,null,2)+'\n');
    console.log(JSON.stringify({passed:evidence.checks.length,report:path.relative(ROOT,OUTPUT),screenshots:evidence.screenshots},null,2));
  } catch (error) {
    evidence.failure=error.message;
    fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});fs.writeFileSync(OUTPUT,JSON.stringify(evidence,null,2)+'\n');
    throw error;
  } finally {
    if(socket)socket.close();child.kill('SIGTERM');await new Promise(resolve=>server.close(resolve));await wait(250);try{fs.rmSync(profile,{recursive:true});}catch(_){}
  }
}
main().catch(error=>{console.error(error.stack);process.exitCode=1;});
