import {chromium, webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import path from 'node:path';

// Strip only the audited 0.1.5 and 0.4.0 registry and import-query changes when comparing older release snapshots.
const beforeBrand=(f,s)=>f==='tipcore-entry.mjs'?s.replace('./tipcore-panel.mjs?v=core040','./tipcore-panel.mjs?v=brand015').replace('./tipcore-panel.mjs?v=brand015','./tipcore-panel.mjs'):f==='tipcore-panel.mjs'?s.replace('TIPCore 0.4.0 / Registry 2.0.0','TIPCore 0.1.5 / Registry 1.2.0').replaceAll('vendor/tipcore-0.4.0/registry/','vendor/tipcore-0.1.5/registry/').replace('vendor/tipcore-clubhouse-0.2.0/menu.mjs','vendor/tipcore-clubhouse-0.1.0/menu.mjs').replace('panel.dataset.tipcore="0.4.0"','panel.dataset.tipcore="0.1.5"').replace('TIPCore 0.1.5 / Registry 1.2.0','TIPCore 0.1.3 / Registry 1.1.0').replaceAll('vendor/tipcore-0.1.5/registry/','vendor/tipcore-0.1.3/registry/').replace('panel.dataset.tipcore="0.1.5"','panel.dataset.tipcore="0.1.3"'):s;
const baseline='bb6d3a9a82edddf4e24f42f3adadab4cd07238ad';
const script=s=>[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const baselineHtml=execFileSync('git',['show',baseline+':index.html'],{encoding:'utf8'});
const html=readFileSync('index.html','utf8');
assert.equal(script(html),script(baselineHtml),'Inline movement engine and 84 placements byte-identical');
assert.equal(createHash('sha256').update(script(html)).digest('hex'),'5ebab5046a6ece14504bf9db9ba3f1d061152c2206ad311486a65520f5c80bee');
if(process.argv.includes('--source-only')){console.log('PASS exact engine hash');process.exit(0)}
for(const f of ['coach-handoff.js','tipcore-entry.mjs','tipcore-panel.mjs','design-v1.1/product-nav.js','vendor/tipcore-0.1.4/design/focus.css']){
 assert.equal(beforeBrand(f,readFileSync(f,'utf8')),execFileSync('git',['show',baseline+':'+f],{encoding:'utf8'}),f+' unchanged');
}
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.ico':'image/x-icon'};
const server=createServer((req,res)=>{
 try{let p=new URL(req.url,'http://localhost').pathname;const file=p==='/'?'index.html':p.slice(1);
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(readFileSync(file))}
 catch{res.writeHead(404);res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
const evidence='phase2a1-evidence';mkdirSync(evidence,{recursive:true});
const results=[], errors=[];
const viewports=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]];
const watch=p=>{
 p.on('pageerror',e=>errors.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())});
 p.on('response',r=>{if(r.status()>=400)errors.push('http '+r.status()+' '+r.url())});
 p.on('requestfailed',r=>errors.push('failed '+r.url()+' '+r.failure()?.errorText));
};
const store=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02')||'null'));
const fit=async(p,name)=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' horizontal fit')};
const focus=async(p,id)=>{const result=await p.locator('#'+id).evaluate(e=>({focused:e===document.activeElement,outline:getComputedStyle(e).outlineStyle}));assert.equal(result.focused,true,id);assert.equal(result.outline,'none',id+' no decorative focus ring')};
const shoot=(p,w,h,screen,engine)=>p.screenshot({path:evidence+'/'+engine+'-'+w+'x'+h+'-'+screen+'.png',fullPage:true});
try{
 for(const [name,engine,sizes] of [['chromium',chromium,viewports],['webkit',webkit,[[390,844],[667,375]]]]){
 const browser=await engine.launch({headless:true});
 try{
 for(const [width,height] of sizes){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<=430,isMobile:width<=430,serviceWorkers:'block'});
  const p=await ctx.newPage();watch(p);
  await p.goto(base);await p.locator('#startBtn').waitFor();
  assert.equal(await p.locator('#welcome').isVisible(),false,'Unified home, no onboarding gate');
  assert.equal(await p.locator('#todayTitle').innerText(),'Mobility & Flexibility');
  assert.equal(await p.locator('#startBtn').innerText(),"Start today's session");
  assert.equal(await p.locator('#weekCount').innerText(),'0 of 7 completed');
  assert.equal(await p.locator('#weekGrid').getAttribute('aria-valuenow'),'0');
  assert.equal(await p.locator('#soundBtn').isVisible(),false);
  assert.equal(await store(p),null,'Fresh arrival does not write progress');
  await fit(p,'home');await shoot(p,width,height,'home',name);
  await p.locator('#homeLibrary').click();await focus(p,'libraryTitle');assert.equal(await store(p),null);
  assert.equal(await p.locator('.movement-variant').count(),84,'All original movement placements available read-only');
  assert.ok(await p.locator('.movement-card').count()>40);
  await p.locator('#movementSearch').fill('cat-cow');assert.equal(await p.locator('.movement-card').count(),1);
  await p.locator('.movement-card summary').click();assert.equal(await p.locator('.movement-variant').count(),4);
  await fit(p,'library detail');await shoot(p,width,height,'library',name);
  await p.locator('#movementSearch').fill('not-a-movement');assert.equal(await p.locator('.daily-empty').count(),1);
  await p.locator('#libraryBack').click();assert.equal(await p.locator('#homeLibrary').evaluate(e=>e===document.activeElement),true);
  await p.locator('#homeProgress').click();await focus(p,'progressTitle');
  assert.equal(await p.locator('#totalDone').innerText(),'0');assert.equal(await store(p),null);
  assert.equal(await p.locator('#resetBtn').isVisible(),false);
  assert.equal(await p.locator('#weekList .week-row').count(),7);await fit(p,'my progress');await shoot(p,width,height,'progress',name);
  await p.locator('#howBtn').click();await focus(p,'welcomeTitle');await p.locator('#welcomeBtn').click();assert.equal(await p.locator('#progress').isVisible(),true);assert.equal(await store(p),null);
  await p.locator('#progressBack').click();
  await p.locator('#previewBtn').click();await focus(p,'setupTitle');
  assert.equal(await p.locator('#previewDetails').getAttribute('open'),'');assert.equal(await p.locator('#previewList li').count(),12);
  assert.match(await p.locator('#prepRequirements').innerText(),/chair/);assert.equal(await store(p),null);
  assert.equal(await p.locator('#session').isVisible(),false);assert.ok(await p.locator('#setupSoundSlot #soundBtn').isVisible());await fit(p,'preview preparation');
  await p.locator('#setupBack').click();assert.equal(await p.locator('#previewBtn').evaluate(e=>e===document.activeElement),true);
  await p.locator('#startBtn').click();await focus(p,'setupTitle');assert.equal(await p.locator('#previewDetails').getAttribute('open'),null);
  assert.equal(await store(p),null);await fit(p,'preparation');await shoot(p,width,height,'setup',name);
  await p.locator('#beginSessionBtn').click();assert.equal(await p.locator('#session').isVisible(),true);
  assert.equal((await store(p)).onboarded,true);
  assert.equal(await p.locator('#tip-products-toggle').isVisible(),false);assert.equal(await p.locator('#exerciseName').innerText(),'Cat-Cow');
  await fit(p,'session');
  const controls=await p.locator('.controls button').evaluateAll(xs=>xs.map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top,bottom:r.bottom}}));
  assert.ok(controls.every(r=>r.width>=48&&r.height>=48),JSON.stringify(controls));
  // Sticky controls must be accessible immediately, not hidden below the fold.
  assert.ok(controls.every(r=>r.bottom<=height+1&&r.top>=0),'Controls within initial viewport '+JSON.stringify(controls));
  await shoot(p,width,height,'session',name);await p.locator('#pauseBtn').click();assert.equal(await p.locator('#pauseBtn').innerText(),'Resume');
  await p.locator('#soundBtn').click();assert.equal(await p.locator('#soundBtn').getAttribute('aria-pressed'),'false');
  p.once('dialog',d=>d.dismiss());await p.locator('#exitBtn').click();assert.equal(await p.locator('#session').isVisible(),true);
  p.once('dialog',d=>d.accept());await p.locator('#exitBtn').click();assert.equal(await p.locator('#home').isVisible(),true);
  assert.equal((await store(p)).completed.length,0);
  await p.evaluate(()=>document.documentElement.style.fontSize='200%');await fit(p,'200% home');
  await p.locator('#homeLibrary').click();await fit(p,'200% library');await p.locator('#libraryBack').click();
  await p.locator('#homeProgress').click();await fit(p,'200% progress');await p.locator('#progressBack').click();
  await p.locator('#startBtn').click();await fit(p,'200% preparation');await p.locator('#setupBack').click();
  await p.evaluate(()=>document.documentElement.style.fontSize='');
  results.push({engine:name,width,height,controls:'visible 48px+',status:'PASS'});
  console.log('PASS',name,width+'x'+height,'unified home, 84 placements, read-only browse, preparation, visible controls, pause, sound, abort, 200% reflow');
  await ctx.close();
 }
 if(name==='chromium'){
  // Full real UI using Playwright's simulated clock; original local dates and storage are authoritative.
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  const p=await ctx.newPage();watch(p);
  await p.addInitScript(()=>{
   // Deterministic capability mock exercises acquisition/release, not OS wake behavior.
   window.__wakeEvents=[];
   Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:async type=>{
    window.__wakeEvents.push('request:'+type);
    const sentinel=new EventTarget();sentinel.released=false;
    sentinel.release=async()=>{if(!sentinel.released){sentinel.released=true;window.__wakeEvents.push('release');sentinel.dispatchEvent(new Event('release'))}};
    return sentinel;
   }}});
  });
  await p.clock.install({time:new Date('2026-12-18T12:00:00')});await p.clock.pauseAt(new Date('2026-12-18T12:00:01'));
  await p.goto(base+'#coach=cat-cow');assert.ok(await p.locator('#coach7Home').isVisible());assert.equal(await store(p),null);
  await p.locator('#startBtn').click();assert.equal(await p.locator('#session').isVisible(),false);assert.equal(await store(p),null);
  await p.clock.runFor(60000);assert.equal(await store(p),null,'Preparation does not advance timer or record activity');
  await p.locator('#beginSessionBtn').click();
  await p.clock.runFor(10000);assert.equal(await p.locator('#timer').innerText(),'30');assert.equal(await p.locator('#phaseLabel').innerText(),'Work');
  await p.locator('#pauseBtn').click();await p.clock.runFor(3000);assert.equal(await p.locator('#timer').innerText(),'30');assert.ok((await p.evaluate(()=>window.__wakeEvents)).includes('release'));
  await p.locator('#pauseBtn').click();await p.clock.runFor(470000);
  assert.ok(await p.locator('#complete').isVisible());assert.equal(await p.locator('#completeTitle').innerText(),'Session complete');
  assert.ok(await p.locator('#completeCoachLink').isVisible());assert.equal(await p.locator('#completeCoachLink').getAttribute('href'),'https://gavinolearygh.github.io/TIPOS_V3.0/#/home');
  await p.locator('.choice').nth(1).click();await shoot(p,390,844,'completion',name);
  const saved=await store(p);assert.deepEqual(saved.completed,[0]);assert.equal(saved.feel[0],'Same');assert.equal(saved.lifetime,1);
  assert.equal((await p.evaluate(()=>window.__wakeEvents)).at(-1),'release');
  await p.locator('#doneBtn').click();assert.ok(await p.locator('#startBtn').isDisabled());
  await p.locator('#homeProgress').click();assert.equal(await p.locator('#totalDone').innerText(),'1');assert.match(await p.locator('#weekList').innerText(),/Check-in: Same/);
  assert.deepEqual(await store(p),saved);await p.locator('#progressBack').click();await p.reload();
  assert.deepEqual(await store(p),saved);assert.ok(await p.locator('#startBtn').isDisabled());
  await p.clock.setSystemTime(new Date('2026-12-19T12:00:00'));await p.reload();assert.ok(await p.locator('#startBtn').isEnabled());assert.match(await p.locator('#todayLabel').innerText(),/Day 2/);
  const before=await store(p);await p.locator('#homeLibrary').click();await p.locator('#libraryBack').click();assert.deepEqual(await store(p),before);
  // Existing fully completed fixtures and optional reset.
  const full={onboarded:true,completed:[0,1,2,3,4,5,6],dates:{0:'2026-12-12',1:'2026-12-13',2:'2026-12-14',3:'2026-12-15',4:'2026-12-16',5:'2026-12-17',6:'2026-12-18'},feel:{0:'Same'},best:7,lifetime:7};
  await p.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),full);await p.reload();
  assert.ok(await p.locator('#startBtn').isDisabled());assert.equal(await p.locator('#todayTitle').innerText(),'Foundation complete');await p.locator('#homeProgress').click();
  assert.equal(await p.locator('#totalDone').innerText(),'7');assert.equal(await p.locator('#progressCount').innerText(),'7 / 7');assert.deepEqual(await store(p),full);
  p.once('dialog',d=>d.dismiss());await p.locator('#resetBtn').click();assert.deepEqual(await store(p),full);
  p.once('dialog',d=>d.accept());await p.locator('#resetBtn').click();assert.ok(await p.locator('#home').isVisible());assert.equal(await store(p),null);
  const titles=['Mobility & Flexibility','Strength & Stability','Rotation & Mobility','Lower Body Strength','Full Body Mobility','Balance & Control','Full Body Foundation'];
  for(let i=0;i<7;i++){
    const seeded={onboarded:true,completed:Array.from({length:i},(_,j)=>j),dates:Object.fromEntries(Array.from({length:i},(_,j)=>[j,'2026-12-'+String(12+j).padStart(2,'0')])),feel:{},best:7,lifetime:i};
    await p.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),seeded);await p.reload();
    assert.equal(await p.locator('#todayTitle').innerText(),titles[i]);
    await p.locator('#startBtn').click();
    assert.equal(await p.locator('#setupTitle').innerText(),titles[i]);
    assert.equal(await p.locator('#prepRequirements li').count()>=1,true);assert.equal(await p.locator('#previewList li').count(),12);
    assert.deepEqual(await store(p),seeded);await p.locator('#setupBack').click();
  }
  const day1={onboarded:true,completed:[],dates:{},feel:{},best:0,lifetime:0};
  await p.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),day1);await p.reload();await p.locator('#startBtn').click();
  const stale={onboarded:true,completed:[0],dates:{0:'2026-12-19'},feel:{},best:1,lifetime:1};
  await p.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),stale);
  await p.locator('#beginSessionBtn').click();assert.ok(await p.locator('#home').isVisible());assert.ok(await p.locator('#startBtn').isDisabled());assert.deepEqual(await store(p),stale);
  console.log('PASS all seven display names, original day requirements, preparation read-only, stale preparation same-day guard');
  await ctx.close();
  console.log('PASS full 480-second simulated session, wake lock mock, Coach return, check-in, local reload, tomorrow unlock, existing seven-day completion, reset');
 }
 }finally{await browser.close()}
 }
 assert.deepEqual(errors,[]);
 writeFileSync(evidence+'/results.json',JSON.stringify({results,engineHash:'5ebab5046a6ece14504bf9db9ba3f1d061152c2206ad311486a65520f5c80bee',fullSession:true,wakeMock:true,errors},null,2));
}finally{server.close()}
