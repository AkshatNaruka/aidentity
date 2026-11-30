#!/usr/bin/env node
// A bounded local fixture trial. It does not change the user's project.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aidentity-first-task-'));
try {
  const repro = "const assert=require('node:assert/strict');const total=require('./total');assert.equal(total([{price:12,quantity:2},{price:3,quantity:1}]),27);assert.equal(total([]),0);console.log('2 cases passed');\n";
  fs.writeFileSync(path.join(root,'repro.js'),repro);
  const run = () => spawnSync(process.execPath,['repro.js'],{cwd:root,encoding:'utf8'});
  fs.copyFileSync(path.join(__dirname,'total.before.js'),path.join(root,'total.js'));
  const before = run();
  if (before.status === 0 || !before.stderr.includes('AssertionError')) throw new Error('The fixture must reproduce a failing assertion before the fix.');
  fs.copyFileSync(path.join(__dirname,'total.after.js'),path.join(root,'total.js'));
  const after = run();
  if (after.status !== 0) throw new Error(after.stderr);
  console.log(JSON.stringify({power:'fix-a-bug',scope:'local fixture, not an agent benchmark',cause:'The string accumulator concatenates numeric line totals.',change:'Initialize the accumulator with numeric zero.',before:{exitCode:before.status,reproduced:true},after:{exitCode:after.status,result:after.stdout.trim()},projectFilesChanged:false},null,2));
} finally {
  fs.rmSync(root,{recursive:true});
}
