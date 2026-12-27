const fs=require('fs'),assert=require('node:assert/strict'),dir=__dirname+'/../web/dist/';
const {Ndef,snapshot}=eval(['catalog.js','ndef.js'].map(f=>fs.readFileSync(dir+f,'utf8')).join('\n;')+';({Ndef,snapshot})')
const enc=new TextEncoder();
function simulate({records}){return records.map(({data,...props})=>{
 let buf=typeof data==='string'?enc.encode(data):data;
 if(buf?.records) return {...props,toRecords(){return simulate(buf)}}
 if(!buf)return props;
 const test=new Uint8Array(buf.length+4);test.set(buf,2);
 return {...props,data:new DataView(test.buffer,2,buf.length)};
})}
const rt=rs=>{let copy=Ndef.unpack(simulate(Ndef.pack(rs)));assert(Ndef.compare(rs,copy));return copy}
let count=0,maxLen=0;
for(let [,line,a,b,colors] of snapshot)for(let [name,hex] of colors){
 let item={line,name,hex},raw=Ndef.fromSpool(item,a||205,b||225,1000),[after]=rt([raw]);
 assert.deepEqual(Ndef.spool(after,[item]),{item,min:a||205,max:b||225,g:1000});
 maxLen=Math.max(maxLen,enc.encode(after.data).length+10);count++
}
console.log({count,maxLen});
let url={recordType:'url',data:'https://example.com/spools'},txt={recordType:'text',lang:'es',data:'índigo 🌒',id:'42'}
rt([url,txt,{...url,recordType:'absolute-url'},{recordType:'mime',mediaType:'application/octet-stream',hex:'FF004A'},{recordType:'unknown',hex:'000A'},{recordType:'example.org:spool',hex:'00AABB'},{recordType:'smart-poster',records:[url,txt,{recordType:':act',hex:'01'}]}]);
rt([{recordType:'empty'}]);
for(let x of [{recordType:'unknown',hex:'ab3'},{recordType:'mime',mediaType:'invalid',hex:'A0'},{recordType:'smart-poster',records:[txt]},{recordType:'text',data:4}])assert.throws(()=>Ndef.pack([x]))
console.log('Multi-record, Unicode, nested types, binary offsets, invalid inputs OK')
