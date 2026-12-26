// Actual pinned TIP7 UI and Clubhouse V0.5A, intercepted same Pages origin in
// isolated contexts. Controlled Date + original scheduled interval callbacks;
// no fabricated producer events, no remote player data or real network access.
import assert from 'node:assert/strict';
import {readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {chromium,webkit} from 'playwright';
const root=resolve('.'),clubRoot=resolve(process.env.CLUBHOUSE_TEST_ROOT||'.clubhouse-test');
const origin='https://gavinolearygh.github.io',tip7=origin+'/TIP7_v0.1/',club=origin+'/TIPClubhouse/';
const ledger=tip7+'vendor/tipcore-0.5.0/daily-touch/1.0.0/index.mjs';
const identity=tip7+'daily-touch-producer.mjs';
const key='tip7_v02',marker='tip7.daily-touch.reset.v1';
const engineName=process.env.BROWSER||'chromium',engine=engineName==='webkit'?webkit:chromium;
const browser=await engine.launch({headless:true});
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp'};
const evidence='daily-touch-evidence';mkdirSync(evidence,{recursive:true});
const errors=[],passed=[];
const log=s=>{passed.push(s);console.log('PASS',engineName,s);};
const initial='2026-12-26T04:50:00.000Z'; // Dec 25 ET; Dec 26 Auckland.
const clubPin=JSON.parse(readFileSync(resolve(clubRoot,'vendor/tipcore-0.5.0/PIN.json'),'utf8'));
assert.equal(clubPin.sourceCommit,'48ca31adf43dab821e95dca7d4bcdb4b513037df');
const pin=JSON.parse(readFileSync('vendor/tipcore-0.5.0/PIN.json','utf8'));assert.deepEqual(pin.files,clubPin.files);
for(const f of pin.files)assert.deepEqual(readFileSync(f.path),readFileSync(resolve(clubRoot,f.path)),f.path);

async function context({start=initial,extra=null,timezone='Pacific/Auckland'}={}){
 const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,timezoneId:timezone,reducedMotion:'reduce',serviceWorkers:'block'});
 await c.addInitScript(start=>{
  // Simulate the wall clock monotonically across the two actual product paths.
  // Keep native browser task scheduling; advance only the original TIP7
  // scheduled interval, so slow runners/WebKit do not affect eight-minute QA.
  const NativeDate=Date,nativeSet=window.setInterval.bind(window),nativeClear=window.clearInterval.bind(window);
  let now=Number(sessionStorage.getItem('__tip7_test_clock')||Date.parse(start)),seq=-1;
  const intervals=new Map();
  class TestDate extends NativeDate {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
  window.Date=TestDate;
  const setTime=ms=>{if(ms<now)throw Error('test clock cannot move backwards');now=ms;sessionStorage.setItem('__tip7_test_clock',String(now));};
  setTime(now);
  if(location.pathname.startsWith('/TIP7_v0.1/')){
   window.setInterval=(fn,ms,...args)=>{
    if(typeof fn==='function'&&ms===1000){const id=seq--;intervals.set(id,()=>fn(...args));return id;}
    return nativeSet(fn,ms,...args);
   };
   window.clearInterval=id=>{if(intervals.has(id))intervals.delete(id);else nativeClear(id);};
   // Model two simultaneously visible windows; explicit visibilitychange tests
   // simulate background pause; physical visibility behavior is not claimed.
   let hidden=false;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
   window.__testVisibility=value=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'));};
  }
  window.__testSetTime=ms=>{setTime(ms);window.dispatchEvent(new Event('pageshow'));window.dispatchEvent(new Event('focus'));};
  window.__testTicks=n=>{for(let i=0;i<n;i++){setTime(now+1000);for(const fn of [...intervals.values()])fn();}};
  localStorage.setItem('tipclubhouse.install-dismissed.v1','1');
 },start);
 if(extra)await c.addInitScript(extra);
 await c.route('**/*',async route=>{
  const u=new URL(route.request().url());if(u.origin!==origin||route.request().method()!=='GET')return route.abort();
  const [,product,...parts]=u.pathname.split('/'),dir=product==='TIP7_v0.1'?root:product==='TIPClubhouse'?clubRoot:null;
  if(!dir)return route.abort();
  try{let f=resolve(dir,parts.join('/'));if(f!==dir&&!f.startsWith(dir+sep))return route.abort();
   if(statSync(f).isDirectory())f=resolve(f,'index.html');
   return route.fulfill({body:readFileSync(f),contentType:mime[extname(f)]||'application/octet-stream'});
  }catch{return route.fulfill({status:404,body:'Not found'});}
 });
 return c;
}
async function page(c,url=tip7){
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 p.on('requestfailed',r=>{const reason=r.failure()?.errorText||'';if(!/ERR_ABORTED|cancelled|NS_BINDING_ABORTED/i.test(reason))errors.push('request '+reason+' '+r.url());});
 await p.goto(url);return p;
}
const $=(p,id)=>p.locator('#'+id);
const txt=(p,id)=>$(p,id).innerText();
const raw=(p,k=key)=>p.evaluate(k=>localStorage.getItem(k),k);
const progress=async p=>JSON.parse(await raw(p)||'null');
const ticks=(p,n)=>p.evaluate(n=>window.__testTicks(n),n);
const setTime=(p,iso)=>p.evaluate(ms=>window.__testSetTime(ms),Date.parse(iso));
const summary=p=>p.evaluate(async path=>(await (await import(path)).createIndexedDBStore().read()).summary,ledger);
const count=(p,n)=>p.waitForFunction(async ({path,n})=>(await (await import(path)).createIndexedDBStore().read()).summary?.totalActivities===n,{path:ledger,n});
async function noAdditional(p,n=0){
 await p.waitForTimeout(220);
 assert.equal((await summary(p)).totalActivities,n,'No unexpected touch');
}
async function events(p){
 await summary(p);
 return p.evaluate(async path=>{
  const {DATABASE_NAME,EVENT_STORE}=await import(path);
  return new Promise((res,rej)=>{const r=indexedDB.open(DATABASE_NAME);r.onerror=()=>rej(r.error);
   r.onsuccess=()=>{const d=r.result,t=d.transaction(EVENT_STORE,'readonly'),g=t.objectStore(EVENT_STORE).getAll();t.oncomplete=()=>{d.close();res(g.result)};t.onerror=()=>rej(t.error);};
  });
 },ledger);
}
async function generation(p){
 return p.evaluate(async ({path,marker})=>{const m=await import(path),read=()=>localStorage.getItem(marker)||'initial';return m.readGeneration(read(),read);},{path:identity,marker});
}
async function waitGeneration(p){await p.waitForFunction(async ({path,marker})=>{const m=await import(path),read=()=>localStorage.getItem(marker)||'initial';return !!(await m.readGeneration(read(),read));},{path:identity,marker});return generation(p);}
async function begin(p,wait=true){
 await $(p,'startBtn').click();await $(p,'beginSessionBtn').click();assert.equal(await txt(p,'timer'),'10');
 if(wait)await waitGeneration(p);
}
const done=async p=>{await $(p,'complete').waitFor();await $(p,'doneBtn').click();};
async function reset(p,accept=true){
 await $(p,'homeProgress').click();p.once('dialog',d=>accept?d.accept():d.dismiss());await $(p,'resetBtn').click();
 if(!accept)await $(p,'progressBack').click();
 else await $(p,'home').waitFor();
}
async function clubFromTip7(p){
 await $(p,'tip-products-toggle').click();const link=p.getByRole('link',{name:/TIPClubhouse/});assert.equal(await link.getAttribute('href'),club);await link.click();await p.locator('#daily-touch[data-state=available]').waitFor();
}
async function assertClubhouse(p,touched,days){
 assert.equal(await p.locator('.product-row').count(),9);
 assert.equal(await p.locator('.product-row[data-product="tip7"]').getAttribute('href'),tip7);
 assert.equal(await p.locator('.activity-row:has(.product-row[data-product="tip7"]) .resume-pill:visible').count(),0);
 if(touched)await p.getByText("You've touched golf today.",{exact:true}).waitFor();
 assert.equal(await p.locator('#daily-touch-week .is-touched').count(),days);
 if(touched){await p.locator('#daily-touch-details summary').click();assert.match(await txt(p,'daily-touch-today'),/TIP7/);assert.match(await txt(p,'daily-touch-pillars'),/TIPTraining/);}
}
function checkEvent(event,stamp,date){
 assert.deepEqual(Object.keys(event).sort(),['activityType','completedAt','contractVersion','eventId','participationDate','pillarId','productId'].sort());
 assert.match(event.eventId,/^tip7:[a-f0-9]{64}$/);
 assert.equal(event.contractVersion,'1.0.0');assert.equal(event.productId,'tip7');assert.equal(event.pillarId,'tipos');assert.equal(event.activityType,'guided-session-completed');
 assert.equal(event.completedAt,stamp);assert.equal(event.participationDate,date);
}
try{
 // Real Clubhouse launcher, normal home, read-only browsing and preparation,
 // natural timer transition, check-in, actual menu return, ET vs local date.
 {
 const c=await context(),p=await page(c,club);
 await p.locator('#daily-touch[data-state=available]').waitFor();await assertClubhouse(p,false,0);await count(p,0);
 await p.locator('.product-row[data-product="tip7"]').click();await $(p,'home').waitFor();assert.equal(await raw(p),null);
 await $(p,'homeLibrary').click();await $(p,'libraryBack').click();await $(p,'homeProgress').click();await $(p,'progressBack').click();await $(p,'previewBtn').click();await ticks(p,30);await $(p,'setupBack').click();
 assert.equal(await raw(p),null);assert.equal(await raw(p,marker),null);await count(p,0);
 await p.goto(tip7+'#coach=cat-cow');await p.reload();assert.ok(await $(p,'coach7Home').isVisible());await begin(p);
 await ticks(p,479);assert.equal(await txt(p,'timer'),'1');assert.equal(await $(p,'complete').isVisible(),false);assert.deepEqual((await progress(p)).completed,[]);await count(p,0);
 await ticks(p,1);await $(p,'complete').waitFor();await count(p,1);
 checkEvent((await events(p))[0],'2026-12-26T04:58:30.000Z','2026-12-25'); // 30s elapsed before Begin, not credited
 // Exact user-owned progress schema and local day; actual Coach return available.
 const saved=await progress(p);assert.deepEqual(saved.completed,[0]);assert.equal(saved.dates[0],'2026-12-26');assert.equal(saved.lifetime,1);
 assert.deepEqual(Object.keys(saved).sort(),['completed','dates','feel','best','lifetime','onboarded'].sort());
 assert.equal(await $(p,'completeCoachLink').getAttribute('href'),'https://gavinolearygh.github.io/TIPOS_V3.0/#/home');
 await p.locator('.choice').nth(1).click();assert.equal((await progress(p)).feel[0],'Same');await noAdditional(p,1);await done(p);
 assert.equal(await $(p,'startBtn').isDisabled(),true);
 const savedRaw=await raw(p);await p.reload();await count(p,1);assert.equal(await raw(p),savedRaw);
 await clubFromTip7(p);await assertClubhouse(p,true,1);await p.screenshot({path:evidence+'/'+engineName+'-clubhouse-tip7.png'});
 await setTime(p,'2026-12-26T05:00:00.000Z');await p.getByText('Did you touch golf today?',{exact:true}).waitFor();assert.equal(await txt(p,'daily-touch-current'),'1');
 await p.locator('.product-row[data-product="tip7"]').click();assert.equal(await $(p,'startBtn').isDisabled(),true,'ET midnight must not change TIP7 local-day gate');
 await setTime(p,'2026-12-26T11:05:00.000Z');await p.reload();assert.equal(await $(p,'startBtn').isEnabled(),true);
 await begin(p);
 for(let i=0;i<12;i++){assert.equal(await txt(p,'timer'),'10');await $(p,'skipBtn').click();assert.equal(await txt(p,'timer'),'30');await ticks(p,30);}
 await $(p,'complete').waitFor();await count(p,2);
 const all=await events(p);const second=all.find(e=>e.participationDate==='2026-12-26');checkEvent(second,'2026-12-26T11:11:00.000Z','2026-12-26');
 assert.deepEqual((await progress(p)).completed,[0,1]);assert.equal((await progress(p)).dates[1],'2026-12-27');assert.equal((await progress(p)).feel[0],'Same');
 await done(p);await clubFromTip7(p);await assertClubhouse(p,true,2);assert.equal(await txt(p,'daily-touch-current'),'2');
 await c.close();log('actual Clubhouse launch/return, 479/480 ticks, check-in/Coach, no backfill, local date vs ET midnight, prep skip, two participation days');
 }
 // Isolate each product behavior, independent of prior history.
 for(const scenario of ['skip-work','skip-final','back-complete','paused-background','exit']){
  const c=await context(),p=await page(c);await begin(p);
  if(scenario==='skip-work'){await ticks(p,15);await $(p,'skipBtn').click();await ticks(p,440);}
  if(scenario==='skip-final'){await ticks(p,450);await $(p,'skipBtn').click();}
  if(scenario==='back-complete'){await ticks(p,15);await $(p,'skipBtn').click();await $(p,'backBtn').click();assert.equal(await txt(p,'stepLabel'),'Movement 1 of 12');await ticks(p,480);}
  if(scenario==='paused-background'){
   await ticks(p,20);assert.equal(await txt(p,'timer'),'20');await $(p,'pauseBtn').click();await ticks(p,10);assert.equal(await txt(p,'timer'),'20');await $(p,'pauseBtn').click();
   await p.evaluate(()=>window.__testVisibility(true));await ticks(p,10);assert.equal(await txt(p,'timer'),'20');await p.evaluate(()=>window.__testVisibility(false));assert.match(await txt(p,'phaseLabel'),/Paused/);await count(p,0);await $(p,'pauseBtn').click();await ticks(p,460);
  }
  if(scenario==='exit'){
   await ticks(p,479);p.once('dialog',d=>d.dismiss());await $(p,'exitBtn').click();assert.ok(await $(p,'session').isVisible());p.once('dialog',d=>d.accept());await $(p,'exitBtn').click();await $(p,'home').waitFor();await ticks(p,60);assert.deepEqual((await progress(p)).completed,[]);await noAdditional(p);
  }else{
   await $(p,'complete').waitFor();assert.deepEqual((await progress(p)).completed,[0],'legacy product credit remains');
   if(['back-complete','paused-background'].includes(scenario))await count(p,1);else await noAdditional(p);
  }
  await c.close();log(scenario+' qualification and original progress');
 }
 // Prior completed data must be read-only as far as Daily Touch is concerned.
 {
 const c=await context(),p=await page(c);
 const seeded={onboarded:true,completed:[0],dates:{0:'2026-12-24'},feel:{0:'Same'},best:1,lifetime:1};
 await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,seeded]);await p.reload();
 assert.equal(await txt(p,'todayLabel'),'Foundation · Day 2 of 7');await count(p,0);await $(p,'homeProgress').click();await $(p,'progressBack').click();assert.deepEqual(await progress(p),seeded);await noAdditional(p);
 await begin(p);await ticks(p,480);await count(p,1);assert.equal((await progress(p)).feel[0],'Same');assert.deepEqual((await progress(p)).completed,[0,1]);await c.close();log('legacy saved progress never backfilled; new completion only');
 }
 // Simultaneous starts use one generation. Only one event per circuit, even
 // with two real completions. A confirmed reset creates a genuinely new ID.
 {
 const c=await context({start:'2026-12-26T18:00:00.000Z'}),a=await page(c),b=await page(c);
 // Onboard once before both tabs load the shared source save.
 await a.evaluate(k=>localStorage.setItem(k,JSON.stringify({completed:[],dates:{},feel:{},best:0,lifetime:0,onboarded:true})),key);
 await a.reload();await b.reload();await Promise.all([begin(a,false),begin(b,false)]);
 const [ga,gb]=await Promise.all([waitGeneration(a),waitGeneration(b)]);assert.ok(ga);assert.equal(ga,gb,'transactional generation shared');
 await setTime(b,'2026-12-26T18:00:01.000Z');await Promise.all([ticks(a,480),ticks(b,480)]);await $(a,'complete').waitFor();await $(b,'complete').waitFor();
 // Both simulated tab clocks must now observe the later actual completion.
 await Promise.all([setTime(a,'2026-12-26T18:08:02.000Z'),setTime(b,'2026-12-26T18:08:02.000Z')]);await count(a,1);await noAdditional(b,1);
 const id=(await events(a))[0].eventId;await b.close();await done(a);
 const oldSave=await raw(a),oldMarker=await raw(a,marker);await reset(a,false);assert.equal(await raw(a),oldSave);assert.equal(await raw(a,marker),oldMarker);
 await reset(a,true);assert.equal(await raw(a),null);assert.match(await raw(a,marker),/^reset:[a-f0-9]{32}$/);await noAdditional(a,1);
 await begin(a);assert.notEqual(await generation(a),ga);await ticks(a,480);await count(a,2);
 const ids=(await events(a)).map(e=>e.eventId);assert.equal(new Set(ids).size,2);assert.ok(ids.includes(id));assert.equal((await summary(a)).totalParticipationDays,1);
 await c.close();log('two concurrent tabs one identity/event, cancelled reset unchanged, confirmed reset rotates with historical touch retained');
 }
 // A reset in a different tab invalidates the in-flight old session, even if
 // the unmodified legacy progress engine later saves it.
 {
 const c=await context(),a=await page(c);await begin(a);await ticks(a,440);
 const b=await page(c);await reset(b,true);await ticks(a,40);await $(a,'complete').waitFor();await noAdditional(a);await b.reload();
 await reset(b,true);await begin(b);await ticks(b,480);await count(b,1);await c.close();log('in-flight stale session after another tab resets gets no touch; new generation qualifies');
 }
 for(const scenario of ['throw-save','silent-save','identity-denied','ledger-denied','marker-denied']){
  const c=await context();
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(scenario=>{
   if(scenario==='throw-save'||scenario==='silent-save'||scenario==='marker-denied'){
    const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
     if(k==='tip7_v02'&&scenario!=='marker-denied'&&JSON.parse(v).completed.length){if(scenario==='throw-save')throw Error('test source save denied');return;}
     if(k==='tip7.daily-touch.reset.v1'&&scenario==='marker-denied')throw Error('test marker unavailable');
     return set.call(this,k,v);
    };
   }
   if(scenario==='identity-denied'||scenario==='ledger-denied'){
    const open=IDBFactory.prototype.open;IDBFactory.prototype.open=function(name,...args){
     if(name===(scenario==='identity-denied'?'tip7.daily-touch.identity.v1':'tipcore.daily-touch.v1'))throw Error('test IDB denied');
     return open.call(this,name,...args);
    };
   }
  },scenario);
  await p.goto(tip7);await begin(p,scenario!=='identity-denied');
  if(scenario==='throw-save'){await assert.rejects(ticks(p,480),/test source save denied/);assert.deepEqual((await progress(p)).completed,[]);await noAdditional(p);}
  else{
   await ticks(p,480);await $(p,'complete').waitFor();
   if(scenario==='silent-save'){assert.deepEqual((await progress(p)).completed,[]);await noAdditional(p);}
   else if(scenario==='ledger-denied'){assert.deepEqual((await progress(p)).completed,[0]);assert.equal(await summary(p),null);}
   else if(scenario==='marker-denied'){
    await count(p,1);await done(p);await reset(p,true);assert.equal(await raw(p),null);await begin(p,false);await ticks(p,480);await $(p,'complete').waitFor();assert.deepEqual((await progress(p)).completed,[0]);await noAdditional(p,1);
   }else{assert.deepEqual((await progress(p)).completed,[0]);await noAdditional(p);}
  }
  await c.close();log(scenario+' failed optional storage/source save cannot manufacture credit');
 }

 // Seven normally unlocked circuits, no synthetic seeding or reset, one
 // opaque identity per genuine circuit, all product progression retained.
 {
 const c=await context({start:'2026-12-26T18:00:00.000Z',timezone:'America/New_York'}),p=await page(c);
 let gen;
 for(let i=0;i<7;i++){
  await begin(p);const current=await generation(p);if(i===0)gen=current;else assert.equal(current,gen);
  await ticks(p,480);await count(p,i+1);assert.deepEqual((await progress(p)).completed,Array.from({length:i+1},(_,n)=>n));
  await done(p);assert.equal(await $(p,'startBtn').isDisabled(),true);
  if(i<6){await setTime(p,new Date(Date.parse('2026-12-26T18:00:00.000Z')+(i+1)*86400000).toISOString());await p.reload();}
 }
 assert.equal(await txt(p,'todayTitle'),'Foundation complete');assert.equal(new Set((await events(p)).map(e=>e.eventId)).size,7);
 assert.equal((await summary(p)).totalParticipationDays,7);await c.close();log('all seven original Foundation circuits qualify on actual sequential unlocks');
 }
 // An interrupted reset marker must fail closed, not assume a new generation.
 {
 const c=await context(),p=await page(c);
 await p.evaluate(k=>localStorage.setItem(k,'pending:'+'a'.repeat(32)),marker);
 await begin(p,false);await ticks(p,480);await $(p,'complete').waitFor();assert.deepEqual((await progress(p)).completed,[0]);await noAdditional(p);await c.close();log('ambiguous pending reset marker suppresses credit without altering progress');
 }
 // Real completion instants around both ET daylight-saving transitions.
 for(const [start,stamp,date] of [['2027-03-14T06:56:00.000Z','2027-03-14T07:04:00.000Z','2027-03-14'],['2026-11-01T05:56:00.000Z','2026-11-01T06:04:00.000Z','2026-11-01']]){
  const c=await context({start}),p=await page(c);await begin(p);await ticks(p,480);await count(p,1);checkEvent((await events(p))[0],stamp,date);await c.close();
 }
 log('both ET DST transitions use original UTC completion instant');
 const isolated=await context(),p=await page(isolated,club);await p.locator('#daily-touch[data-state=available]').waitFor();await count(p,0);await isolated.close();log('separate browser context does not inherit history');
 assert.deepEqual(errors,[]);
 writeFileSync(evidence+'/'+engineName+'-results.json',JSON.stringify({engine:engineName,passed,errors,clubhouseCommit:'0c73136d8710f3676cb8e85f28310a6ebdb67264',physicalDevice:false},null,2));
}finally{await browser.close();}
