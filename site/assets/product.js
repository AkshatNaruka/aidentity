// Progressive enhancement for the generated library. No project access or telemetry.
(function () {
  'use strict';
  document.documentElement.classList.add('product-js');
  const list = document.getElementById('resource-list');
  const params = new URLSearchParams(location.search);
  if (list) {
    const rows = Array.from(list.querySelectorAll('[data-resource-id]'));
    const known = new Map(rows.map(row => [row.dataset.resourceId, row]));
    const query = document.getElementById('resource-query');
    const type = document.getElementById('resource-type');
    const facets = Object.fromEntries(['category','source','availability','collection'].map(name => [name, document.getElementById(`resource-${name}`)]));
    const sort = document.getElementById('resource-sort');
    const message = document.getElementById('selection-message');
    const more = document.getElementById('resources-more');
    const key = 'aidentity:selection:v1';
    let selected = new Set();
    let savedOnly = params.get('view') === 'saved';
    let visibleLimit = 24;
    let persistent = true;
    const validIDs = value => Array.isArray(value) ? value.filter(id => typeof id === 'string' && known.has(id)).slice(0,100) : [];
    try { selected = new Set(validIDs(JSON.parse(localStorage.getItem(key) || '[]'))); }
    catch (_) { persistent = false; message.textContent = 'Saved selections are available for this visit. Browser storage is unavailable.'; }
    if (params.has('ids')) {
      const offered = params.get('ids').split(',').slice(0,100);
      selected = new Set(validIDs(offered));
      savedOnly = true;
      message.textContent = selected.size ? 'Shared selection. Save an item to keep the selection in this browser.' : 'This shared selection has no resources available in the current catalog.';
    }
    query.value = params.get('q') || '';
    if (Array.from(type.options).some(option => option.value === params.get('type'))) type.value = params.get('type');
    else if (params.get('type')) message.textContent = 'That resource type is unavailable. Showing all types.';
    for (const [name, field] of Object.entries(facets)) {
      if (field && Array.from(field.options).some(option => option.value === params.get(name))) field.value = params.get(name);
      else if (params.get(name)) message.textContent = 'An unavailable filter was ignored. Review the current filters.';
    }
    if (params.get('sort') === 'name') sort.value = 'name';
    if (Object.values(facets).some(field => field?.value)) document.getElementById('more-filters').open = true;

    function updateURL() {
      const next = new URL(location.href);
      for (const name of ['q','type','view','ids','category','source','availability','collection','sort']) next.searchParams.delete(name);
      if (query.value.trim()) next.searchParams.set('q',query.value.trim());
      if (type.value) next.searchParams.set('type',type.value);
      if (savedOnly) next.searchParams.set('view','saved');
      for (const [name, field] of Object.entries(facets)) if (field?.value) next.searchParams.set(name, field.value);
      if (sort.value === 'name') next.searchParams.set('sort', 'name');
      if (params.has('ids')) next.searchParams.set('ids',Array.from(selected).join(','));
      try { history.replaceState(null,'',next); } catch (_) { /* Filtering still works if history is unavailable. */ }
    }
    function render() {
      const tokens = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const matches = rows.filter(row => (!type.value || row.dataset.type===type.value) && (!savedOnly || selected.has(row.dataset.resourceId)) && tokens.every(token=>row.dataset.search.includes(token)) && Object.entries(facets).every(([name, field]) => !field?.value || (name === 'collection' ? row.dataset.collections.split(' ').includes(field.value) : row.dataset[name] === field.value)));
      const normalized = query.value.trim().toLowerCase();
      const rank = row => row.dataset.resourceId.toLowerCase() === normalized ? 3 : row.querySelector('.resource-name').textContent.toLowerCase() === normalized ? 2 : 0;
      if (sort.value === 'name') matches.sort((a,b) => a.querySelector('.resource-name').textContent.localeCompare(b.querySelector('.resource-name').textContent) || a.dataset.resourceId.localeCompare(b.dataset.resourceId));
      else if (normalized) matches.sort((a,b) => rank(b)-rank(a));
      matches.forEach(row => list.appendChild(row));
      const visible = new Set(matches.slice(0,visibleLimit));
      rows.forEach(row => {
        row.hidden = !visible.has(row);
        const button = row.querySelector('[data-save-resource]');
        const saved = selected.has(row.dataset.resourceId);
        button.setAttribute('aria-pressed', String(saved));
        button.textContent = saved ? 'Saved' : 'Save';
        button.setAttribute('aria-label',`${saved?'Remove':'Save'} ${row.querySelector('.resource-name').textContent}${saved?' from selection':''}`);
      });
      document.getElementById('selection-count').textContent = selected.size;
      document.getElementById('view-all').setAttribute('aria-pressed',String(!savedOnly));
      document.getElementById('view-saved').setAttribute('aria-pressed',String(savedOnly));
      document.getElementById('library-status').textContent = `${matches.length} ${matches.length===1?'resource':'resources'}${matches.length>visibleLimit?` · Showing ${visibleLimit}`:''}${savedOnly?' in your selection':''}`;
      document.getElementById('resource-empty').hidden = matches.length>0;
      more.hidden = matches.length<=visibleLimit;
      document.getElementById('selection-share').disabled = selected.size===0;
      document.getElementById('selection-export').disabled = selected.size===0;
      const active = [query.value.trim(), type.value, ...Object.values(facets).map(field=>field?.value)].filter(Boolean).length;
      document.getElementById('more-filters').querySelector('summary').textContent = active ? `Refine your search · ${active} active ${active===1?'filter':'filters'}` : 'Refine your search';
      document.getElementById('clear-library-filters').hidden = active===0;
    }
    function filter() { visibleLimit=24;render();updateURL(); }
    document.getElementById('resource-search').addEventListener('submit',event=>{event.preventDefault();filter();});
    query.addEventListener('input',filter);
    type.addEventListener('change',filter);
    for (const field of Object.values(facets)) field?.addEventListener('change', filter);
    sort.addEventListener('change', filter);
    document.getElementById('view-all').addEventListener('click',()=>{savedOnly=false;filter();});
    document.getElementById('view-saved').addEventListener('click',()=>{savedOnly=true;filter();});
    function resetFilters(){query.value='';type.value='';sort.value='recommended';Object.values(facets).forEach(field => { if(field) field.value=''; });savedOnly=false;filter();query.focus();}
    document.getElementById('resource-reset').addEventListener('click',resetFilters);
    document.getElementById('clear-library-filters').addEventListener('click',resetFilters);
    more.addEventListener('click',()=>{visibleLimit+=24;render();});
    list.addEventListener('click',event=>{
      const button = event.target.closest('[data-save-resource]');
      if (!button) return;
      const id = button.dataset.saveResource;
      if (!known.has(id)) return;
      if (selected.has(id)) selected.delete(id);
      else if(selected.size<100) selected.add(id);
      else { message.textContent='A selection can hold up to 100 resources. Remove an item before adding another.';return; }
      try {localStorage.setItem(key,JSON.stringify(Array.from(selected)));persistent=true;}
      catch (_) {persistent=false;}
      message.textContent = persistent?'Selection saved in this browser. No project files were changed.':'Selection kept for this visit. Browser storage is unavailable.';
      render();updateURL();
    });
    document.getElementById('selection-share').addEventListener('click',async()=>{
      const url = new URL(location.pathname,location.origin);
      url.searchParams.set('view','saved');url.searchParams.set('ids',Array.from(selected).join(','));
      try {await navigator.clipboard.writeText(url.href);message.textContent='Selection link copied. It contains public resource IDs only.';}
      catch (_) {message.textContent=`Copy this selection link: ${url.href}`;}
    });
    document.getElementById('selection-export').addEventListener('click',()=>{
      const entries=Array.from(selected).map(id=>{const row=known.get(id);return {id,type:row.dataset.type,license:row.dataset.license};});
      const blob=new Blob([JSON.stringify({format:'aidentity-selection',version:1,resources:entries},null,2)+'\n'],{type:'application/json'});
      const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='aidentity-selection.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      message.textContent='Selection exported. This file lists resources; it does not install them.';
    });
    render();
  }

  const detailSave = document.querySelector('[data-detail-save]');
  if (detailSave) {
    const key = 'aidentity:selection:v1';
    const status = document.getElementById('detail-save-status');
    let selected = new Set();
    try { const value = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(value)) selected = new Set(value.filter(id => typeof id === 'string').slice(0,100)); } catch (_) { /* A visit-only selection remains available. */ }
    const render = () => { const saved = selected.has(detailSave.dataset.detailSave); detailSave.setAttribute('aria-pressed', String(saved)); detailSave.textContent = saved ? 'Saved resource' : 'Save resource'; };
    detailSave.addEventListener('click', () => {
      const id = detailSave.dataset.detailSave;
      if (selected.has(id)) selected.delete(id);
      else if (selected.size < 100) selected.add(id);
      else { status.textContent = 'Your selection holds 100 resources. Remove one from the library before adding another.'; return; }
      try { localStorage.setItem(key, JSON.stringify([...selected])); status.textContent = 'Selection saved in this browser.'; }
      catch (_) { status.textContent = 'Selection kept for this visit. Browser storage is unavailable.'; }
      render();
    });
    render();
  }

  const resourceAgent = document.getElementById('resource-agent');
  if (resourceAgent) {
    try { const saved = localStorage.getItem('aidentity:agent:v1'); if ([...resourceAgent.options].some(option => option.value === saved)) resourceAgent.value = saved; } catch (_) { /* Default client remains available. */ }
    const updateResourceAgent = () => {
    const block = document.getElementById('resource-install');
    const command = `${block.dataset.installBase} --agent ${resourceAgent.value} --dry-run`;
    block.querySelector('code').textContent = command;
    block.querySelector('[data-copy]').setAttribute('data-copy', command);
    };
    resourceAgent.addEventListener('change', () => { updateResourceAgent(); try { localStorage.setItem('aidentity:agent:v1', resourceAgent.value); } catch (_) { /* Client switching remains functional without persistence. */ } });
    updateResourceAgent();
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.target.closest('input,select,textarea,[contenteditable]:not([contenteditable="false"])')) return;
    if (event.key !== '/' && !((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) return;
    event.preventDefault();
    const field = document.getElementById('resource-query') || document.getElementById('home-query') || document.getElementById('q');
    if (field) { field.focus(); field.select(); }
    else location.href = document.querySelector('.header-search').href;
  });

  const agent=document.getElementById('setup-agent');
  if(agent){
    const role=document.getElementById('setup-role');const profile=document.getElementById('setup-profile');
    function update(){
      const command=`npx aidentity setup ${role.value} --agent ${agent.value} --profile ${profile.value} --dry-run`;
      const block=document.getElementById('setup-preview');block.querySelector('code').textContent=command;block.querySelector('[data-copy]').setAttribute('data-copy',command);
    }
    [agent,role,profile].forEach(field=>field.addEventListener('change',update));
  }
  const toggle=document.getElementById('nav-mobile-toggle');
  if(toggle){
    const nav = document.getElementById('site-nav');
    const background = [document.getElementById('main'), document.querySelector('.product-footer')];
    function syncMenu() {
      const open = nav.classList.contains('open') && matchMedia('(max-width: 760px)').matches;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      document.documentElement.classList.toggle('menu-open', open);
      background.forEach(element => { if(element) element.inert = open; });
      if (open) nav.querySelector('a').focus();
    }
    toggle.addEventListener('click',()=>{nav.classList.toggle('open');syncMenu();});
    nav.addEventListener('click',event => { if(event.target.closest('a')) { nav.classList.remove('open'); syncMenu(); } });
    matchMedia('(max-width: 760px)').addEventListener('change', () => { nav.classList.remove('open'); syncMenu(); });
    document.addEventListener('keydown',event=>{
      if (!nav.classList.contains('open')) return;
      if(event.key==='Escape'){nav.classList.remove('open');syncMenu();toggle.focus();}
      if(event.key==='Tab'){
        const links = [...nav.querySelectorAll('a')];
        if(event.shiftKey && document.activeElement === links[0]){event.preventDefault();toggle.focus();}
        else if(!event.shiftKey && document.activeElement === links.at(-1)){event.preventDefault();toggle.focus();}
        else if(document.activeElement === toggle){event.preventDefault();(event.shiftKey ? links.at(-1) : links[0]).focus();}
      }
    });
  }
})();
