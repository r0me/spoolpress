const Ndef=(()=>{
 const enc=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b.buffer,b.byteOffset,b.byteLength),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
 function check(ok,s){if(!ok)throw Error(s)}
 function asBytes(h){
  check(typeof h==='string','Provide hexadecimal bytes.');
  h=h.replace(/\s/g,'');check(/^(?:[a-f0-9]{2})*$/i.test(h),'Hex values need two digits per byte.');
  return Uint8Array.from(h.match(/../g)||[],p=>parseInt(p,16))
 }
 function unpack(records,depth=0){
  check(depth<6,'Records nested too deeply.');
  return Array.from(records,r=>{
   const x={recordType:r.recordType};
   if(r.id)x.id=r.id;
   if(r.mediaType&&r.recordType==='mime')x.mediaType=r.mediaType;
   if(r.lang&&r.recordType==='text')x.lang=r.lang;
   if(r.recordType==='empty')return x;
   if(['text','url','absolute-url'].includes(r.recordType)){
    x.data=new TextDecoder(r.encoding||'utf-8').decode(r.data);return x
   }
   if(r.recordType==='smart-poster'||r.recordType.includes(':')){
    let sub;try{sub=r.toRecords()}catch{}
    if(sub?.length){x.records=unpack(sub,depth+1);return x}
   }
   x.hex=r.data?hex(r.data):'';return x
  })
 }
 function pack(records,depth=0){
  check(Array.isArray(records)&&records.length&&records.length<=128&&depth<6,'Use 1–128 records per message and at most six levels.');
  return {records:records.map(x=>{
   check(x&&typeof x.recordType==='string','Missing record type.');
   const k=x.recordType,r={recordType:k};
   const allowed=['recordType','id'];
   if(k==='text')allowed.push('lang','data');
   else if(k==='url'||k==='absolute-url')allowed.push('data');
   else if(k==='mime')allowed.push('hex','mediaType');
   else if(k==='smart-poster')allowed.push('records');
   else if(k!=='empty')allowed.push(x.records?'records':'hex');
   check(Object.keys(x).every(key=>allowed.includes(key)),'Unexpected field for '+k+'. Check the JSON.');
   if(x.id){check(typeof x.id==='string'&&enc.encode(x.id).length<=255,'Invalid record ID.');r.id=x.id}
   if(k==='empty'){check(!x.id,'Empty records cannot have an ID.');return r}
   if(k==='text'){
    check(typeof x.data==='string','Provide text.');r.data=x.data;r.lang=x.lang||'en';check(typeof r.lang==='string'&&/^[A-Za-z0-9-]{1,63}$/.test(r.lang),'Invalid language.');return r
   }
   if(k==='url'||k==='absolute-url'){
    check(typeof x.data==='string'&&/^(?:https?:\/\/|tel:|mailto:|sms:|geo:)/i.test(x.data),'Use HTTP, HTTPS, tel, mailto, sms or geo.');r.data=new URL(x.data).href;return r
   }
   if(k==='mime'){
    check(typeof x.mediaType==='string'&&/^[\w.+-]+\/[\w.+-]+$/.test(x.mediaType),'Enter a MIME type such as application/json.');r.mediaType=x.mediaType
   }else if(k==='smart-poster'){
    check(Array.isArray(x.records)&&x.records.filter(t=>t.recordType==='url').length===1,'A smart poster needs one URL.');
   }else if(k!=='unknown'){
    check((depth>0&&/^:[a-z0-9_-]+$/i.test(k))||/^[a-z0-9.-]+:[a-z0-9_.+-]+$/i.test(k),'Use an external type such as example.org:spool.')
   }
   if(x.records){check(k==='smart-poster'||k.includes(':'),'This type cannot contain nested records.');r.data=pack(x.records,depth+1)}
   else r.data=asBytes(x.hex);
   return r
  })}
 }
 function fromSpool(x,min,max,g){return {recordType:'text',lang:'en',data:'SP1'+JSON.stringify([x.line,x.name,x.hex,+min,+max,+g])}}
 function spool(x,items){
  if(x.recordType!=='text'||!x.data.startsWith('SP1['))return;
  try{
   let [line,name,color,min,max,g]=JSON.parse(x.data.slice(3));
   if([min,max,g].every(Number.isInteger)&&min>=150&&min<=max&&max<=350&&g>=1&&g<=10000){
    let item=items.find(i=>i.line===line&&i.name===name&&i.hex===color);
    if(item)return {item,min,max,g}
   }
  }catch{}
 }
 function summary(x){
  let desc=[x.recordType,x.id&&'ID '+x.id,x.lang,x.mediaType].filter(Boolean).join(' · ');
  if(x.records)return desc+'\n'+x.records.map(summary).join('\n');
  if(x.hex!==undefined){
   if(kText(x))try{desc+='\n'+new TextDecoder().decode(asBytes(x.hex))}catch{}
   return desc+'\n'+x.hex
  }
  return desc+(x.data?'\n'+x.data:'')
 }
 function kText(x){return /^text\/|^application\/json/.test(x.mediaType)}
 function compare(a,b){
  const str=x=>JSON.stringify(pack(x),(_,v)=>v instanceof Uint8Array?hex(v):v);
  return str(a)===str(b)
 }
 return {pack,unpack,fromSpool,spool,summary,compare,hex}
})();
