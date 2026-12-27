const {mount,assert,tick}=require('./runner.cjs');
(async()=>{
 let {w,$,click,state,scan,set}=mount();
 const status=()=>console.log($('#notice').textContent,state.errors);
 click('#read');await tick();if(!state.reads.length)click('#scanBtn');await tick();
 assert.equal(state.reads.length,1);let sample=[{recordType:'text',encoding:'utf-8',lang:'en',data:new DataView(new TextEncoder().encode('<span>test</span>').buffer)}];scan(sample);await tick();
 assert($('#readData').textContent.includes('<span>test</span>'));assert(!$('#readData span'));status()
 click('#linkTag');await tick();console.log($('#linkInfo').textContent);
 click('#dismiss');click('#openWrite');await tick();console.log('count',$('#queueCount').textContent);
 if(!$('#queue').childElementCount)click('#add');
 click('#writeBtn');await tick();assert.equal(state.writes.length,0);assert($('#confirmTag').open);click('#backBtn');assert.equal(state.writes.length,0);
 click('#writeBtn');click('#proceed');await tick();status();assert.equal(state.writes.length,1);assert.equal(state.writes[0].options.overwrite,false);
 const r=state.writes[0].msg.records[0];console.log(r);
 click('#verify');await tick();scan([{...r,data:new DataView(new TextEncoder().encode(r.data).buffer),encoding:'utf-8'}]);await tick();status();
 click('#lockTab');click('#lockBtn');assert.equal(state.locks.length,0);set('#lockText','LOCK');click('#lockBtn');assert.equal(state.locks.length,0);assert($('#confirmTag').open);click('#backBtn');assert.equal(state.locks.length,0)
 click('#readTab');click('#scanBtn');await tick();click('#cancelOp');await tick();assert(state.reads.at(-1).options.signal.aborted);status();
 state.denied=true;click('#scanBtn');await tick();status();assert.deepEqual(state.errors,[]);
 const fallback=mount(false);fallback.click('#openWrite');await tick();console.log(fallback.$('#support').textContent);assert(!fallback.$('#writeBtn').getClientRects().length);assert.deepEqual(fallback.state.errors,[])
 w.close();fallback.w.close()
})().catch(e=>{console.error(e);process.exit(1)})
