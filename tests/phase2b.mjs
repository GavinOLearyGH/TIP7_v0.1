import {chromium, webkit} from 'playwright';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import path from 'node:path';

// Strip only the audited 0.1.5 and 0.4.0 registry and import-query changes when comparing older release snapshots.
const beforeBrand=(f,s)=>f==='tipcore-entry.mjs'?s.replace('./tipcore-panel.mjs?v=core040','./tipcore-panel.mjs?v=brand015').replace('./tipcore-panel.mjs?v=brand015','./tipcore-panel.mjs'):f==='tipcore-panel.mjs'?s.replace('TIPCore 0.4.0 / Registry 2.0.0','TIPCore 0.1.5 / Registry 1.2.0').replaceAll('vendor/tipcore-0.4.0/registry/','vendor/tipcore-0.1.5/registry/').replace('vendor/tipcore-clubhouse-0.2.0/menu.mjs','vendor/tipcore-clubhouse-0.1.0/menu.mjs').replace('panel.dataset.tipcore="0.4.0"','panel.dataset.tipcore="0.1.5"').replace('TIPCore 0.1.5 / Registry 1.2.0','TIPCore 0.1.3 / Registry 1.1.0').replaceAll('vendor/tipcore-0.1.5/registry/','vendor/tipcore-0.1.3/registry/').replace('panel.dataset.tipcore="0.1.5"','panel.dataset.tipcore="0.1.3"'):s;
const baseline='04139cca68dddf663f67ce3663cac1c3767a7827';
const html=readFileSync('index.html','utf8');
const script=s=>s.match(/<script>([\s\S]*?)<\/script>/)[1];
const old=f=>execFileSync('git',['show',baseline+':'+f]);
assert.equal(script(html),script(old('index.html').toString()));
assert.equal(createHash('sha256').update(script(html)).digest('hex'),'5ebab5046a6ece14504bf9db9ba3f1d061152c2206ad311486a65520f5c80bee');
for(const f of ['daily-movement.js','design-v1.1/daily-movement.css','coach-handoff.js','tipcore-entry.mjs','tipcore-panel.mjs','vendor/tipcore-0.1.4/design/focus.css']) assert.equal(beforeBrand(f,readFileSync(f,'utf8')),old(f).toString('utf8'),f+' unchanged except exact brand registry pin');
const days=new Function(script(html).split('const $=')[0]+';return days;')();
const cues={
 '0:1':'Switch sides','0:3':'Switch sides','0:5':'Switch sides','1:10':'Switch sides',
 '2:1':'Switch sides','2:3':'Switch sides','2:5':'Switch sides','2:7':'Switch sides',
 '3:8':'Switch sides','3:10':'Switch sides',
 '4:2':'Change arm','4:3':'Switch sides','4:5':'Switch sides','4:6':'Switch sides','4:7':'Switch sides','4:8':'Change direction',
 '5:4':'Switch sides','5:5':'Switch sides','5:6':'Switch sides','5:10':'Switch sides',
 '6:4':'Switch sides','6:6':'Switch sides','6:8':'Switch sides','6:9':'Switch legs','6:10':'Rotate hips beneath a quieter chest'
};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.ico':'image/x-icon'};
const server=createServer((req,res)=>{
 try{let p=new URL(req.url,'http://localhost').pathname;let isOld=p.startsWith('/baseline/');let file=p.replace(/^\/(?:baseline\/)?/,'')||'index.html';
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
 res.end(isOld?old(file):readFileSync(file))}
 catch{res.writeHead(404);res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const evidence='phase2b-evidence';mkdirSync(evidence,{recursive:true});
const errors=[],rows=[];
const sizes=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]];
const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText))};
const txt=(p,id)=>p.locator('#'+id).innerText();
const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02')||'null'));
const shot=(p,file)=>p.screenshot({path:evidence+'/'+file+'.png'});
const start=async(p,url=base)=>{await p.goto(url);await p.locator('#startBtn').click();await p.locator('#beginSessionBtn').click()};
const rects=p=>p.evaluate(()=>{const ids=['sessionTitle','dayLabel','exerciseName','phaseWrap','timer','phaseHint','exerciseHow','exerciseCue','nextUp','pauseBtn','backBtn','skipBtn','exitBtn','soundBtn'];return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,boxes:Object.fromEntries(ids.filter(id=>document.getElementById(id)).map(id=>{const el=document.getElementById(id);const r=el.getBoundingClientRect();return [id,{x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}]}))}});
const fit=async(p,label)=>{const r=await rects(p);assert.ok(r.scrollWidth<=r.width+1,label+' horizontal fit '+JSON.stringify(r));return r};
const visibleControls=r=>Object.entries(r.boxes).filter(([id])=>['pauseBtn','backBtn','skipBtn'].includes(id)).every(([,b])=>b.w>=48&&b.h>=48&&b.y>=0&&b.b<=r.height+1);
const time=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
try {
 for(const [name,engine,viewports] of [['chromium',chromium,sizes],['webkit',webkit,[[320,568],[390,844],[667,375]]]]){
  const browser=await engine.launch({headless:true});
  try{
   for(const [width,height] of viewports){
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<=430,isMobile:width<=430,serviceWorkers:'block'});
    const p=await ctx.newPage();watch(p);
    await p.clock.install({time:new Date('2026-12-18T12:00:00')});await p.clock.pauseAt(new Date('2026-12-18T12:00:01'));
    const prefix=name+'-'+width+'x'+height;
    await start(p,base+'baseline/');await shot(p,prefix+'-before');const before=await rects(p);
    // Clearing isolated test storage only. Read-only setup detection preserved.
    await p.evaluate(()=>localStorage.clear());await p.goto(base);await p.locator('#startBtn').click();assert.equal(await store(p),null);
    await shot(p,prefix+'-setup');await p.locator('#beginSessionBtn').click();
    assert.equal(await txt(p,'circuitTime'),'8:00');assert.equal(await txt(p,'stepLabel'),'Movement 1 of 12');assert.equal(await txt(p,'timer'),'10');
    assert.match(await txt(p,'nextUp'),/Thread the Needle/);assert.equal(await txt(p,'exerciseHow'),days[0].ex[0].how);
    const prep=await fit(p,prefix+' prepare');assert.ok(visibleControls(prep),prefix+' initial controls '+JSON.stringify(prep));
    await shot(p,prefix+'-prepare');
    await p.clock.runFor(10000);assert.equal(await txt(p,'phaseLabel'),'Work');assert.equal(await txt(p,'circuitTime'),'7:50');
    const work=await fit(p,prefix+' work');assert.ok(visibleControls(work),prefix+' work controls');
    assert.equal(prep.boxes.timer.y,work.boxes.timer.y,'Phase change does not shift timer');await shot(p,prefix+'-work');
    await p.locator('#pauseBtn').click();assert.equal(await txt(p,'phaseLabel'),'Paused · Work');
    await p.clock.runFor(3000);assert.equal(await txt(p,'timer'),'30');assert.equal(await txt(p,'circuitTime'),'7:50');
    await shot(p,prefix+'-pause');await p.locator('#pauseBtn').click();await p.locator('#skipBtn').click();
    assert.equal(await txt(p,'exerciseName'),'Thread the Needle');assert.equal(await txt(p,'timer'),'10');
    await p.clock.runFor(25000);assert.equal(await txt(p,'phaseHint'),'Switch sides');assert.equal(await txt(p,'halfwayAnnouncement'),'Switch sides');
    await shot(p,prefix+'-halfway');await p.locator('#pauseBtn').click();await p.clock.runFor(1000);assert.equal(await txt(p,'timer'),'15');await p.locator('#pauseBtn').click();await p.clock.runFor(1000);assert.equal(await txt(p,'timer'),'14');
    // Enlarged text must reflow and all controls remain reachable.
    await p.evaluate(()=>document.documentElement.style.fontSize='200%');await fit(p,prefix+' 200% active');
    await p.locator('#pauseBtn').click();assert.equal(await txt(p,'pauseBtn'),'Resume');
    p.once('dialog',d=>d.accept());await p.locator('#exitBtn').click();assert.ok(await p.locator('#home').isVisible());assert.deepEqual((await store(p)).completed,[]);
    rows.push({engine:name,width,height,before,prep,work,passed:true});
    console.log('PASS',prefix,'baseline/prepare/work/pause/halfway, controls 48px+, 200% reflow, abort');await ctx.close();
   }
   if(name==='chromium'){
    // Device speech and sound are deterministically mocked; real output is not claimed.
    const ctx=await browser.newContext({viewport:{width:390,height:844}});
    const p=await ctx.newPage();watch(p);
    await p.addInitScript(()=>{
      window.__speech=[];window.__beeps=[];
      Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class {constructor(text){this.text=text}}});
      Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],speak(u){window.__speech.push(['speak',u.text]);window.__utterance=u},cancel(){window.__speech.push(['cancel'])}}});
      Object.defineProperty(window,'AudioContext',{configurable:true,value:class {
       constructor(){this.destination={};this.currentTime=0;}createOscillator(){const osc={frequency:{value:0},connect(){},start(){window.__beeps.push(osc.frequency.value)},stop(){}};return osc}createGain(){return{connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}}
      });
    });
    await p.clock.install({time:new Date('2026-12-18T12:00:00')});await p.clock.pauseAt(new Date('2026-12-18T12:00:01'));await p.goto(base+'#coach=cat-cow');
    // Exercise every exact placement and every existing midpoint. Seven full 480-second sessions.
    let halfCount=0;
    for(let d=0;d<7;d++){
      const seeded={onboarded:true,completed:Array.from({length:d},(_,i)=>i),dates:Object.fromEntries(Array.from({length:d},(_,i)=>[i,'2026-12-'+String(10+i)])),feel:{},best:d,lifetime:d};
      await p.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),seeded);await p.reload();await p.locator('#startBtn').click();
      assert.equal(await txt(p,'voiceBtn'),'Voice off');await p.locator('#voiceBtn').click();assert.equal(await p.locator('#voiceBtn').getAttribute('aria-pressed'),'true');await p.locator('#beginSessionBtn').click();
      assert.equal(await txt(p,'circuitTime'),'8:00');
      for(let i=0;i<12;i++){
       const ex=days[d].ex[i],cue=cues[d+':'+i]||'';
       assert.equal(await txt(p,'exerciseName'),ex.name);assert.equal(await txt(p,'exerciseHow'),ex.how);assert.ok((await txt(p,'exerciseCue')).endsWith(ex.cue));
       assert.equal(await txt(p,'timer'),'10');assert.equal(await txt(p,'circuitTime'),time(480-i*40));
       assert.match(await txt(p,'nextUp'),i===11?/Session complete/:new RegExp(days[d].ex[i+1].name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
       assert.deepEqual(await p.evaluate(()=>window.__speech.filter(x=>x[0]==='speak').at(-1)),['speak','Prepare. '+ex.name+'.']);
       await p.clock.runFor(10000);assert.equal(await txt(p,'timer'),'30');assert.equal(await txt(p,'phaseLabel'),'Work');
       assert.deepEqual(await p.evaluate(()=>window.__speech.filter(x=>x[0]==='speak').at(-1)),['speak','Begin. '+ex.cue]);
       await p.clock.runFor(14000);assert.equal(await txt(p,'timer'),'16');assert.equal(await txt(p,'halfwayAnnouncement'),'');
       const before=await p.evaluate(()=>({speech:window.__speech.length,beeps:window.__beeps.length}));
       await p.clock.runFor(1000);assert.equal(await txt(p,'timer'),'15');assert.equal(await txt(p,'halfwayAnnouncement'),cue);
       const after=await p.evaluate(()=>({speech:window.__speech.length,beeps:window.__beeps.length}));
       if(cue){halfCount++;assert.equal(await txt(p,'phaseHint'),cue);assert.equal(after.beeps,before.beeps+1);assert.deepEqual(await p.evaluate(()=>window.__speech.at(-1)),['speak',cue+'.']);}
       else{assert.deepEqual(after,before);}
       await p.clock.runFor(1000);assert.deepEqual(await p.evaluate(()=>({speech:window.__speech.length,beeps:window.__beeps.length})),after,'No repeated halfway audio');
       await p.clock.runFor(14000);
      }
      assert.ok(await p.locator('#complete').isVisible());assert.deepEqual((await store(p)).completed,Array.from({length:d+1},(_,i)=>i));
      assert.equal((await store(p)).lifetime,d+1);assert.ok(await p.locator('#completeCoachLink').isVisible());assert.equal(await p.locator('#completeCoachLink').getAttribute('href'),'https://gavinolearygh.github.io/TIPOS_V3.0/#/home');
      assert.deepEqual(await p.evaluate(()=>window.__speech.at(-1)),['cancel']);
    }
    assert.equal(halfCount,25);
    console.log('PASS seven complete 480-second circuits, all 84 original placements and 25 explicitly authored halfway cues, exact progress and Coach return');
    // Voice cancellation, mute, no replay on resume, blocked speech and absent API.
    await p.evaluate(()=>localStorage.clear());await p.reload();await p.locator('#startBtn').click();await p.locator('#voiceBtn').click();await p.locator('#beginSessionBtn').click();
    await p.locator('#pauseBtn').click();assert.deepEqual(await p.evaluate(()=>window.__speech.at(-1)),['cancel']);
    await p.locator('#pauseBtn').click();await p.locator('#soundBtn').click();assert.deepEqual(await p.evaluate(()=>window.__speech.at(-1)),['cancel']);const n=await p.evaluate(()=>window.__speech.length);
    await p.clock.runFor(65000);assert.equal(await p.evaluate(()=>window.__speech.length),n,'Mute suppresses all speech');assert.equal(await p.evaluate(()=>window.__beeps.filter(x=>x===760).length),0,'Mute suppresses midpoint sound');
    await p.locator('#soundBtn').click();await p.locator('#skipBtn').click();
    await p.evaluate(()=>window.__utterance.onerror({error:'not-allowed'}));await p.clock.runFor(10000);assert.equal(await txt(p,'phaseLabel'),'Work','Speech failure never blocks timing');
    p.once('dialog',d=>d.accept());await p.locator('#exitBtn').click();await p.locator('#startBtn').click();assert.equal(await txt(p,'voiceBtn'),'Voice off');assert.match(await txt(p,'voiceStatus'),/could not play speech/);
    assert.deepEqual((await store(p)).completed,[]);
    await ctx.close();
    const unsupported=await browser.newContext({viewport:{width:390,height:844}});const q=await unsupported.newPage();watch(q);
    await q.addInitScript(()=>Object.defineProperty(window,'speechSynthesis',{configurable:true,value:undefined}));await q.goto(base);await q.locator('#startBtn').click();assert.ok(await q.locator('#voiceBtn').isDisabled());assert.match(await txt(q,'voiceStatus'),/not supported/);await q.locator('#beginSessionBtn').click();assert.ok(await q.locator('#timer').isVisible());await unsupported.close();
    console.log('PASS optional voice, mute, pause, abort, speech errors and unsupported API fallback (mocked speech/beeps)');
   }
  } finally { await browser.close(); }
 }
 assert.deepEqual(errors,[]);
 writeFileSync(evidence+'/results.json',JSON.stringify({rows,originalEngine:true,placements:84,halfwayCues:25,fullSessions:7,voiceMock:true,errors},null,2));
} finally {server.close()}
