(()=>{
const modal=$('scan'),state=$('notice'),kind=$('kind'),value=$('recordValue'),name=$('recordName');
const capable=!!(window.isSecureContext&&window.top===window&&window.NDEFReader);
const lockable=capable&&typeof NDEFReader.prototype.makeReadOnly==='function';
const iphone=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let session,queue=[],recent=[],lastUID='';
const say=message=>state.textContent=message;
function stop(msg=''){
 const old=session;session=null;
 if(old){old.reader.onreading=old.reader.onreadingerror=null;old.ctrl.abort()}
 $('cancelOp').hidden=true;
 for(const p of ['readPane','writePane','lockPane'])$(p).inert=false;
 say(msg)
}
function resetRead(){
 $('readout').hidden=true;recent=[];lastUID='';$('readData').textContent='';$('serial').textContent='';
 for(const id of ['loadProfile','recall','forget','linkTag']){$(id).hidden=true;$(id).onclick=null}
}
function tab(which){
 stop();if(!modal.open)modal.showModal();
 for(const k of ['read','write','lock']){
  $(k+'Pane').hidden=k!==which;$(k+'Tab').setAttribute('aria-pressed',which===k);
 }
 $('lockText').value='';$('lockBtn').disabled=true;$('overwrite').checked=false;
 $('support').textContent=capable?(which==='lock'&&!lockable?'Permanent locking is unavailable in this browser.':'Web NFC · Android Chrome · NDEF only'):(iphone?'Chrome on iOS cannot access NFC. ':'Use Chrome on Android for NFC. ')+ 'You can prepare and save labels here, or generate CANVAS commands from the catalog.';
 $('pickedSpool').textContent='Inland '+active.line+' · '+active.name+' · '+(low.value||'?')+'–'+(high.value||'?')+' °C · '+grams.value+' g';
 modal.scrollTop=0;
}
function current(){
 if(!$('form').checkValidity()||+low.value>+high.value)throw Error('Close NFC tools and check the temperatures and weight first.');
 return Ndef.fromSpool(active,low.value,high.value,grams.value);
}
function load(x){
 line.value=x.item.line;q.value='';pick(x.item);render();low.value=x.min;high.value=x.max;grams.value=x.g;
 $('msg').textContent='';modal.close();$('panel').scrollIntoView({block:'nearest'})
}
function display(records,uid){
 resetRead();recent=records;lastUID=uid;$('readout').hidden=false;
 $('serial').textContent='Tag ID · '+(uid||'unavailable');
 $('readData').textContent=records.map(Ndef.summary).join('\n\n')||'No NDEF records';
 $('saveRead').disabled=$('clone').disabled=!records.length;
 let x=records.map(r=>Ndef.spool(r,items)).find(Boolean);
 if(x){$('loadProfile').hidden=false;$('loadProfile').textContent='Load '+x.item.line+' · '+x.item.name;$('loadProfile').onclick=()=>load(x)}
 const info=$('linkInfo');
 info.textContent='No tag ID for a local link.';if(!uid)return;
 let key='spoolpress:v1:'+uid;
 try{
  let v=JSON.parse(localStorage.getItem(key)),item=v&&items.find(i=>i.line===v.line&&i.name===v.name);
  info.textContent='Local links are saved only in this browser. They do not change the sticker.';
  if(item){
   $('recall').hidden=false;$('recall').textContent='Recall link · '+item.line+' '+item.name;
   $('recall').onclick=()=>load({...v,item});
  }
  if(v){$('forget').hidden=false;$('forget').onclick=()=>{try{localStorage.removeItem(key);display(records,uid)}catch{say('Could not forget the link.')}}}
  $('linkTag').hidden=false;$('linkTag').textContent=(v?'Replace local link · ':'Link locally · ')+active.line+' '+active.name;
  $('linkTag').onclick=()=>{
   try{current();localStorage.setItem(key,JSON.stringify({line:active.line,name:active.name,min:low.value,max:high.value,g:grams.value}));display(records,uid);say('Link saved in this browser.')}catch(e){say(e.message)}
  }
 }catch{info.textContent='Browser storage unavailable.'}
}
function fail(e){
 stop(({NotAllowedError:'Permission denied. Allow NFC in Chrome site settings.',NotReadableError:'Check that NFC is enabled and hold the sticker still.',NotSupportedError:'This device, message or sticker does not support this operation.',NetworkError:'Transfer failed. Check capacity, protection and tag position. Scan again to check the contents.',InvalidStateError:'A message may already exist. Scan the tag before retrying.',SecurityError:'Open this site directly in Chrome over HTTPS.',AbortError:'NFC stopped.'})[e.name]||e.message||'NFC failed. Check your tag.')
}
async function run(mode,packet,overwrite=false){
 if(!capable||session)return;
 let s;
 try{
  const reader=new NDEFReader(),ctrl=new AbortController(),signal=ctrl.signal;
  session=s={reader,ctrl};$('cancelOp').hidden=false;
  for(const p of ['readPane','writePane','lockPane'])$(p).inert=true;
  say('Allow NFC, then hold one tag against the back of your unlocked phone.');
  if(mode==='read'||mode==='verify'){
   const many=mode==='read'&&$('continuous').checked;
   reader.onreadingerror=()=>{if(session===s)stop('No readable NDEF message. Try an NDEF-formatted tag.')};
   reader.onreading=e=>{
    if(session!==s)return;
    try{
     const data=Ndef.unpack(e.message.records),uid=(e.serialNumber||'').trim().toUpperCase();
     if(mode==='verify'){stop(data.length&&Ndef.compare(queue,data)?'All records match the list.':'Records differ. Use Read to inspect the tag.');return}
     display(data,uid);
     if(many)say('Tag read. Listening for another sticker…');
     else stop('Tag read. Review the records below.');
    }catch(e){fail(e)}
   };
   await reader.scan({signal});if(session===s)say('Listening… Hold one tag against your phone.');return;
  }
  if(mode==='lock')await reader.makeReadOnly({signal});else await reader.write(packet,{overwrite,signal});
  if(session===s)stop(mode==='lock'?'Tag made permanently read-only.':'Message written. Tap Verify to read it back.');
 }catch(e){if(!s||session===s)fail(e)}
}
function queueView(){
 $('queue').replaceChildren();$('queueCount').textContent=queue.length+' record'+(queue.length===1?'':'s');
 queue.forEach((x,i)=>{
  const row=document.createElement('div'),t=document.createElement('span');t.textContent=Ndef.summary(x);row.append(t);
  if(i){let up=document.createElement('button');up.textContent='Up';up.onclick=()=>{[queue[i],queue[i-1]]=[queue[i-1],queue[i]];queueView()};row.append(up)}
  const b=document.createElement('button');b.textContent='Remove';b.onclick=()=>{queue.splice(i,1);queueView()};row.append(b);$('queue').append(row)
 });
 $('editor').value=JSON.stringify(queue,null,2);
 $('saveDraft').disabled=$('clearQueue').disabled=!queue.length;
 $('verify').disabled=$('writeBtn').disabled=!queue.length||!capable;
 $('overwrite').checked=false;
}
function setQueue(data){
 try{Ndef.pack(data);queue=data;queueView();say('Record list updated.')}catch(e){say(e.message)}
}
function fields(){
 const k=kind.value;
 $('pickedSpool').hidden=k!=='profile';$('valueWrap').hidden=['empty','profile'].includes(k);
 $('typeWrap').hidden=!['external','mime','smart-poster'].includes(k);
 $('typeName').textContent=({'smart-poster':'Poster title',external:'External type',mime:'MIME type'})[k]||'';
 name.value=({external:'example.org:spool',mime:'application/json'})[k]||'';
 $('valueName').textContent=['url','absolute-url','smart-poster'].includes(k)?'URL or URI':'Contents';
 $('hexWrap').hidden=!['external','mime','unknown'].includes(k);$('isHex').checked=k==='unknown';value.value='';
}
$('add').onclick=()=>{
 try{
  let k=kind.value,r={recordType:k},t=value.value;
  if(k==='profile')r=current();
  else if(k==='text'){r.data=t;r.lang='en'}
  else if(k==='url'||k==='absolute-url')r.data=t.trim();
  else if(k==='smart-poster')r.records=[{recordType:'url',data:t.trim()},{recordType:'text',lang:'en',data:name.value}];
  else if(k!=='empty'){
   if(k==='external')r.recordType=name.value.trim();
   if(k==='mime')r.mediaType=name.value.trim();
   r.hex=$('isHex').checked?t:Ndef.hex(new TextEncoder().encode(t))
  }
  setQueue([...queue,r])
 }catch(e){say(e.message)}
}
function save(records){
 const url=URL.createObjectURL(new Blob([JSON.stringify({records},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='spoolpress-ndef.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function confirmTag(lock){
 let packet;const over=$('overwrite').checked;
 if(!lock)try{packet=Ndef.pack(queue)}catch(e){say(e.message);return}
 $('confirmTitle').textContent=lock?'Permanently lock tag?':over?'Replace NDEF contents?':'Write phone label?';
 $('confirmMessage').textContent=lock?'This permanently disables writing on the next compatible tag. You cannot undo it. Remove all other tags.':(over?'Existing NDEF data will be replaced.':'Chrome will refuse existing NDEF messages.')+' Use a separate sticker. Raw CANVAS data can be overwritten. Only the next compatible tag will be written.\n\n'+queue.map(Ndef.summary).join('\n').slice(0,400);
 $('proceed').textContent=lock?'Lock permanently':over?'Replace contents':'Start write';
 $('proceed').classList.toggle('danger',lock||over);
 $('proceed').onclick=()=>{
  $('confirmTag').close();$('overwrite').checked=false;$('lockText').value='';$('lockBtn').disabled=true;
  run(lock?'lock':'write',packet,over);
 };
 $('confirmTag').showModal()
}
$('read').onclick=()=>tab('read');
$('openWrite').onclick=()=>{tab('write');kind.value='profile';fields();if(!queue.length)$('add').click();else say('Existing draft kept. Add the selected spool or clear the list first.')};
for(const k of ['read','write','lock'])$(k+'Tab').onclick=()=>tab(k);
$('scanBtn').disabled=!capable;$('scanBtn').onclick=()=>{resetRead();run('read')};
$('cancelOp').onclick=()=>stop('Stopped. Scan again to check for any changes.');
$('lockText').disabled=!lockable;
$('lockText').oninput=()=>$('lockBtn').disabled=!lockable||$('lockText').value!=='LOCK';
$('lockBtn').onclick=()=>confirmTag(true);$('writeBtn').onclick=()=>confirmTag(false);
$('verify').onclick=()=>run('verify');$('backBtn').onclick=()=>$('confirmTag').close();
kind.onchange=fields;$('clearQueue').onclick=()=>{queue=[];queueView();say('List cleared.')};
$('saveDraft').onclick=()=>save(queue);$('saveRead').onclick=()=>save(recent);
$('clone').onclick=()=>{const copy=recent;tab('write');setQueue(copy)};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 try{if(file.size>262144)throw Error('File exceeds 256 KB.');let j=JSON.parse(await file.text());setQueue(j.records||j)}catch(e){say(e.message)}
};
$('apply').onclick=()=>{try{setQueue(JSON.parse($('editor').value))}catch(e){say('Invalid JSON. Check the records array.')}};
$('dismiss').onclick=()=>modal.close();
modal.onclose=()=>{stop();resetRead()};
modal.oncancel=()=>stop();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)stop('NFC stopped when the page went into the background.')});
queueView();fields()
})();
