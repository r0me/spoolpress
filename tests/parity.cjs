const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function load(directory) {
  const read = name => fs.readFileSync(__dirname + '/../' + directory + '/' + name, 'utf8');
  const app = read('app.js');
  const start = app.indexOf('const types=');
  const end = app.indexOf('let items=');
  assert(start >= 0 && end > start);
  return vm.runInNewContext(read('catalog.js') + '\n' + app.slice(start, end) + '\n;({snapshot,encode})',
    {Date: class extends Date { constructor(){super('2026-12-01T12:00:00Z')} }});
}
const w = load('web/dist'), a = load('android/app/src/main/assets');
assert.equal(JSON.stringify(w.snapshot), JSON.stringify(a.snapshot));
let total=0;
for (const [path,line,min,max,colors] of w.snapshot) for (const [name,hex] of colors) {
  const args=[{name,line,hex,m:path.split('/')[1]},min||200,max||220,1000];
  const bytes=a.encode(...args);
  assert.match(bytes,/^[0-9A-F]{72}$/);
  const chunks=w.encode(...args).split(', ');
  assert.equal(chunks.length,9);
  chunks.forEach((cmd,i)=>assert.equal(cmd,'A2:'+(16+i).toString(16)+':'+bytes.slice(i*8,i*8+8)));
  total++;
}
assert(total>0);
console.log(total+' Android and web profiles agree');
