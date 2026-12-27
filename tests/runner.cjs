const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const root=__dirname+'/../web/dist';
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function mount(nfc=true,ios=false) {
 let dom=new JSDOM(read('index.html'),{url:'https://spoolpress-inland-cc2-r7.verbalperch17.chatgpt.site',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
 if(ios)Object.defineProperty(w.navigator,"userAgent",{value:"iPhone CriOS"});let state={reads:[],writes:[],locks:[],errors:[],clips:[],denied:false};
 w.addEventListener('error',e=>state.errors.push(e.message));
 Object.assign(w,{isSecureContext:true,TextDecoder,TextEncoder,structuredClone,confirm:()=>true,alert:s=>state.errors.push(s),CSS:{escape:s=>s}});
 w.navigator.clipboard={writeText:async s=>state.clips.push(s)};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 if(nfc)w.NDEFReader=class extends w.EventTarget {
  async scan(options){if(state.denied)throw new w.DOMException('Permission denied','NotAllowedError');state.reads.push({reader:this,options})}
  async write(msg,options){state.writes.push({msg,options});if(state.fail)throw new w.DOMException('Already written','NotAllowedError')}
  async makeReadOnly(options){state.locks.push(options)}
 };
 let scan=(records,serialNumber='04:12:34:56:78:90:AB')=>{
  let last=state.reads.at(-1);assert(last);let event=new w.Event('reading');
  Object.assign(event,{serialNumber,message:{records}});last.reader.onreading?.(event);last.reader.dispatchEvent(event);
 };
 let $=s=>d.querySelector(s), click=s=>{assert($(s),s);$(s).click()},set=(s,v)=>{let el=$(s);el.value=v;for(let ev of ['input','change'])el.dispatchEvent(new w.Event(ev,{bubbles:true}))};
 const scripts=[...d.scripts].map(s=>s.getAttribute('src')?read(s.getAttribute('src').split('?')[0]):s.textContent);
 w.eval(scripts.join('\n;\n'));
 return {w,d,$,click,set,scan,state}
}
module.exports={mount,assert,tick:()=>new Promise(r=>setImmediate(r))}
