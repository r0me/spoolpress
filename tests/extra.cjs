const {mount,assert,tick}=require('./runner.cjs');
(async()=>{
 let app=mount(false,true);
 app.click('#openWrite');assert.match(app.$('#support').textContent,/iOS/);assert(app.$('#writeBtn').disabled&&app.$('#scanBtn').disabled&&app.$('#lockText').disabled);assert(!app.$('#saveDraft').disabled);app.w.close();
 let {w,$,click,state,scan,set}=mount();
 click('#read');click('#continuous');click('#scanBtn');await tick();
 for(const id of ['55','66']){scan([],id);assert($('#serial').textContent.includes(id))}
 click('#cancelOp');assert(state.reads.at(-1).options.signal.aborted);
 click('#writeTab');set('#kind','url');set('#recordValue','tel:+18005551234');click('#add');
 set('#kind','text');set('#recordValue','second');click('#add');assert.equal($('#queueCount').textContent,'2 records');
 click('#overwrite');click('#writeBtn');assert($('#confirmTitle').textContent.includes('Replace'));click('#proceed');await tick();assert(state.writes[0].options.overwrite);assert.equal(state.writes[0].msg.records.length,2);
 click('#verify');await tick();scan([]);assert($('#notice').textContent.includes('differ'));
 click('#lockTab');set('#lockText','lock');assert($('#lockBtn').disabled);set('#lockText','LOCK');click('#lockBtn');assert.equal(state.locks.length,0);click('#proceed');await tick();assert.equal(state.locks.length,1);
 click('#writeTab');let file={size:110,text:async()=>JSON.stringify({records:[{recordType:'text',data:'test me',lang:'en'}]})};
 await $('#importFile').onchange({target:{files:[file]}});assert($('#queue').textContent.includes('test me'));
 await $('#importFile').onchange({target:{files:[{...file,size:300000}]}});assert($('#notice').textContent.includes('256'));
 click('#readTab');click('#scanBtn');await tick();Object.defineProperty(w.document,'hidden',{value:true});w.document.dispatchEvent(new w.Event('visibilitychange'));assert(state.reads.at(-1).options.signal.aborted);
 assert.deepEqual(state.errors,[]);w.close();
 console.log('PASS: iPhone fallback, export availability, continuous scan, tel URL, replace confirmation, verify mismatch, mock permanent lock confirmations, JSON import and size limit, hidden page cancellation')
})().catch(e=>{console.error(e);process.exit(1)})
