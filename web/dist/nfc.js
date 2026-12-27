(()=>{
const modal=$('scan'),state=$('notice'),details=$('details'),retry=$('retry'),link=$('linkTag'),recall=$('recall'),forget=$('forget');
let session;
function stop(){
 if(!session)return;
 const prev=session;session=null;
 prev.reader.onreading=prev.reader.onreadingerror=null;
 prev.ctrl.abort();
}
function display(records){
 return Array.from(records).slice(0,8).map(r=>{
 const kind=r.recordType;
 if(!r.data||!['url','absolute-url','text','mime'].includes(kind)||kind==='mime'&&!/^text\/|^application\/json/.test(r.mediaType))return kind;
 try{return kind+' · '+new TextDecoder(r.encoding||'utf-8').decode(r.data).slice(0,500)}catch{return kind}
 }).join('\n')
}
function result(e){
 stop();recall.hidden=forget.hidden=true;retry.hidden=false;
 const uid=(e.serialNumber||'').trim().toUpperCase();
 details.hidden=false;details.textContent='ID · '+(uid||'unavailable')+'\n'+(display(e.message.records)||'No standard records');
 if(!uid){state.textContent='Tag detected. Chrome did not provide a serial number for linking.';return}
 const key='spoolpress:v1:'+uid;
 let saved;
 try{saved=JSON.parse(localStorage.getItem(key))}catch{state.textContent='Tag read. Browser storage is unavailable for links.';return}
 const match=saved&&items.find(i=>i.line===saved.line&&i.name===saved.name);
 state.textContent=match?'Linked to Inland '+match.line+' · '+match.name+' in this browser.':saved?'Saved filament unavailable in this catalog.':'Tag detected. Link it to the selected spool for future scans.';
 if(saved){
 forget.hidden=false;
 forget.onclick=()=>{try{localStorage.removeItem(key);result(e)}catch{state.textContent='Could not remove this link.'}};
 }
 if(match){
 recall.hidden=false;recall.textContent='Load '+match.line+' · '+match.name;
 recall.onclick=()=>{line.value=match.line;q.value='';pick(match);render();low.value=saved.min;high.value=saved.max;grams.value=saved.g;$('msg').textContent='';modal.close();$('panel').scrollIntoView({block:'nearest'})}
 }
 link.hidden=false;link.textContent=(saved?'Replace link with ':'Link to ')+active.line+' · '+active.name;
 link.onclick=()=>{
 if(!$('form').checkValidity()||+low.value>+high.value){state.textContent='Close this window and check the temperature range and weight, then scan again.';return}
 try{localStorage.setItem(key,JSON.stringify({line:active.line,name:active.name,min:low.value,max:high.value,g:grams.value}));result(e);link.hidden=true}
 catch{state.textContent='Could not save. Check browser storage permissions.'}
 }
}
function failure(msg){stop();state.textContent=msg;retry.hidden=false}
async function start(){
 stop();details.textContent='';details.hidden=link.hidden=recall.hidden=forget.hidden=retry.hidden=true;
 if(!modal.open)modal.showModal();
 if(!window.isSecureContext||window.top!==window||!window.NDEFReader){
 state.textContent='Open Spoolpress directly in Chrome on an NFC-enabled Android phone. This browser cannot scan tags.';return
 }
 state.textContent='Allow NFC access, then hold one sticker against the back of your unlocked phone.';
 let reader;
 try{
 reader=new NDEFReader();const ctrl=new AbortController();session={reader,ctrl};
 reader.onreading=e=>{if(session?.reader===reader)result(e)};
 reader.onreadingerror=()=>failure('No readable NDEF message. Try a formatted sticker and keep the phone still.');
 await reader.scan({signal:ctrl.signal});
 if(session?.reader===reader)state.textContent='Listening… Hold one NFC sticker against the back of your phone.';
 }catch(err){
 if(reader&&session?.reader!==reader)return;
 failure(err.name==='NotAllowedError'?'NFC permission denied. Allow NFC in Chrome site settings and try again.':'Could not start NFC. Enable NFC in Android settings and try again.');
 }
}
$('read').onclick=retry.onclick=start;
$('dismiss').onclick=()=>{stop();modal.close()};
modal.oncancel=stop;modal.onclose=()=>{if(!modal.open)stop();details.textContent='';link.onclick=recall.onclick=forget.onclick=null};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session)failure('Scanning paused. Return to the page and tap Scan again.')});
})();
