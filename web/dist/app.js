const $=id=>document.getElementById(id), line=$('line'),q=$('q'),cards=$('cards'),low=$('low'),high=$('high'),grams=$('grams');
const types={PLA:['00807665','0000'],PETG:['80698471','0100'],ABS:['00656683','0200'],ASA:['00658365','0800']};
const variants={'PLA+':['0001','PLA+'],'Silk PLA':['0003','PLA Silk'],'Pla Silk Rainbow':['0003','PLA Silk'],'High Speed PLA+':['000A','RAPID PLA+'],'PLA Matte':['0006','PLA Matte'],'PLA Basic':['0009','PLA Basic'],'Galaxy PLA':['000C','PLA Galaxy']};
function encode(item,min,max,weight){
const word=x=>Number(x).toString(16).padStart(4,'0'),[mat,sub]=types[item.m];
const pages=['36EEEEEE','EE000000',mat,(variants[item.line]?.[0]||sub)+'0000',item.hex.slice(1)+'FF',word(min)+word(max),'00000000','00AF'+word(weight),new Date().toISOString().slice(2,7).replace('-','')+'C800'];
return pages.map((v,i)=>'A2:'+(16+i).toString(16)+':'+v).join(', ').toUpperCase()
}
let items=[],active;
function setup(data){
items=data.flatMap(([path,line,min,max,colors])=>colors.map(([name,hex])=>({m:path.split('/')[1],line,min,max,name,hex})));
line.replaceChildren(new Option('All lines',''),...[...new Set(items.map(x=>x.line))].sort().map(n=>new Option(n,n)));
line.value='PLA+';q.value='';pick(items.find(x=>x.line==='PLA+'&&x.name==='True Red')||items[0]);render()
}
function pick(x){
active=x;$('name').textContent=x.name;$('desc').textContent='Inland '+x.line+' · '+x.hex+' · 1.75 mm';$('thread').setAttribute('fill',x.hex);$('spool').textContent=x.m;
low.value=x.min??'';high.value=x.max??'';$('msg').textContent=x.min&&x.max?'':'Enter the nozzle range printed on your spool.';
$('map').textContent='CANVAS material · '+(variants[x.line]?.[1]||x.m)+' · Single RGB color';
$('picked').textContent='Preview '+x.name+' · '+x.line;
for(let b of cards.children)b.setAttribute('aria-pressed',b.item===x)
}
function render(){
let rows=items.filter(x=>(!line.value||x.line===line.value)&&(x.name+' '+x.hex+' '+x.line).toLowerCase().includes(q.value.trim().toLowerCase()));
$('count').textContent=rows.length+' of '+items.length+' color variants';cards.replaceChildren();cards.scrollTop=0;
if(!rows.length)cards.textContent='No matches. Try clearing filters.';
for(let x of rows){
let b=document.createElement('button');b.className='tile';b.item=x;b.setAttribute('aria-pressed',active===x);b.style.setProperty('--c',x.hex);
b.innerHTML='<span class="swatch"></span><b></b><small></small>';b.children[1].textContent=x.name;b.children[2].textContent=line.value?x.hex:x.line;b.title=x.line+' · '+x.hex;b.onclick=()=>pick(x);cards.append(b)}
}
line.onchange=()=>{render();if(cards.firstElementChild)pick(cards.firstElementChild.item)};q.oninput=render;
$('reset').onclick=()=>{line.value='';q.value='';render()};
$('form').onsubmit=e=>{e.preventDefault();if(+low.value>+high.value){$('msg').textContent='Minimum must be at or below maximum.';return}
$('msg').textContent='';$('summary').textContent=active.line+' · '+active.name+' · '+low.value+'–'+high.value+' °C · '+grams.value+' g';$('code').value=encode(active,low.value,high.value,grams.value);$('copy').textContent='Copy commands';$('out').showModal()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value);$('copy').textContent='Copied'}catch{$('code').select();$('copy').textContent='Selected · copy manually'}};
$('sync').onclick=async()=>{
let b=$('sync'),s=$('status');b.disabled=true;s.textContent='Updating 16 lines from the community database…';
try{
let result=await Promise.all(snapshot.map(async ([p,n])=>{
let res=await fetch('https://api.openfilamentdatabase.org/api/v1/brands/inland/'+p,{signal:AbortSignal.timeout(12000)});
if(!res.ok)throw Error();let a=await res.json();let colors=a.variants.filter(v=>typeof v.name==='string'&&/^#[0-9a-f]{6}$/i.test(v.color_hex)).map(v=>[v.name,v.color_hex]);
if(!colors.length)throw Error();return [p,n,a.min_print_temperature,a.max_print_temperature,colors]}));
setup(result);s.textContent='Open Filament Database · Refreshed for this session'
}catch{s.textContent='Refresh unavailable. The current catalog is still usable.'}finally{b.disabled=false}};
setup(snapshot)
