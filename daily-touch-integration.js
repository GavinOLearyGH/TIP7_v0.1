/* TIP7 v0.6.1 — observe the existing guided engine, never change its timer,
   programme, skip semantics, storage schema, instructions or Coach handoff.
   This synchronous sidecar is installed before a golfer can start a session.
   The optional pinned module may fail independently (including file://). */
(()=>{
  'use strict';
  const moduleReady=import('./daily-touch-producer.mjs?v=0.6.1').catch(()=>null);
  const RESET_KEY='tip7.daily-touch.reset.v1';
  const startBase=startSession,tickBase=runTick,finishBase=finishSession,showBase=show;
  const beginBase=$('beginSessionBtn').onclick;
  let explicit=false,active=null,naturalFinish=false,identitySuppressed=false;
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const datePattern=/^\d{4}-\d{2}-\d{2}$/;

  function readEpoch(){
    try{
      const value=localStorage.getItem(RESET_KEY);
      if(value===null)return 'initial';
      return /^reset:[a-f0-9]{32}$/.test(value)?value:null;
    }catch{return null;}
  }
  // Read the source save strictly; never interpret a load() error as blank
  // progress. Keep only transient eligibility facts, never check-in text.
  function snapshot(s){
    if(!s||s.onboarded!==true||!Array.isArray(s.completed)||!s.dates||typeof s.dates!=='object'||Array.isArray(s.dates))return null;
    const completed=[...s.completed];
    if(completed.some((i,n)=>!Number.isInteger(i)||i!==n||i<0||i>=days.length))return null;
    const keys=Object.keys(s.dates);
    if(keys.length!==completed.length||completed.some(i=>!own(s.dates,i)||typeof s.dates[i]!=='string'||!datePattern.test(s.dates[i])))return null;
    const lifetime=s.lifetime===undefined?0:s.lifetime;
    if(!Number.isSafeInteger(lifetime)||lifetime<0)return null;
    return {completed,dates:Object.fromEntries(completed.map(i=>[i,s.dates[i]])),lifetime};
  }
  function persisted(){
    try{const raw=localStorage.getItem(STORE);return raw===null?null:snapshot(JSON.parse(raw));}catch{return null;}
  }
  const equal=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
  function eligible(s,idx,day){return !!s&&idx===s.completed.length&&idx<days.length&&!Object.values(s.dates).includes(day);}
  function validEpoch(epoch){return !!epoch&&!identitySuppressed&&readEpoch()===epoch;}
  function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');}

  $('beginSessionBtn').onclick=function(event){
    explicit=true;
    try{return beginBase.call(this,event);}finally{explicit=false;}
  };
  startSession=function(){
    active=null;
    let initial=null;
    try{
      const prior=persisted(),idx=nextDayIndex(),epoch=readEpoch();
      if(explicit&&tick===null&&validEpoch(epoch)&&eligible(prior,idx,localDay())&&equal(prior,snapshot(state)))initial={prior,idx,epoch};
    }catch{/* Fail closed, not the session. */}
    startBase();
    if(!initial||tick===null||currentDay!==initial.idx||phase!=='prepare'||step!==0)return;
    // Identity creation is asynchronous and never gates timer or product start.
    // Both tabs request the same transactional generation for this epoch.
    const generation=moduleReady.then(m=>m&&m.getGeneration(initial.epoch,readEpoch)).catch(()=>null);
    active={...initial,generation,elapsed:new Set(),interval:null};
  };
  runTick=function(){
    const a=active;
    naturalFinish=false;
    try{
      if(a&&tick!==null&&!paused){
        if(currentDay!==a.idx||!validEpoch(a.epoch))active=null;
        else if(phase==='work'){
          if(remaining===WORK)a.interval={step,next:WORK};
          const interval=a.interval;
          if(document.hidden||!interval||interval.step!==step||interval.next!==remaining||remaining<1)a.interval=null;
          else{
            interval.next--;
            if(remaining===1){
              // Every tick of this original 30-second work phase elapsed.
              // Mark immediately before the natural expiry/finish transition.
              a.elapsed.add(step);a.interval=null;
              naturalFinish=step===days[currentDay].ex.length-1;
            }
          }
        }else a.interval=null;
      }
    }catch{active=null;}
    try{return tickBase();}finally{naturalFinish=false;}
  };
  finishSession=function(){
    const a=active;active=null;
    let candidate=null;
    try{
      const before=persisted(),completedAt=new Date().toISOString(),day=localDay(new Date(completedAt));
      if(a&&naturalFinish&&tick!==null&&!paused&&!document.hidden&&currentDay===a.idx&&a.elapsed.size===12&&
         validEpoch(a.epoch)&&eligible(before,a.idx,day)&&equal(a.prior,before)&&equal(before,snapshot(state))){
        candidate={a,completedAt,expected:{completed:[...before.completed,a.idx],dates:{...before.dates,[a.idx]:day},lifetime:before.lifetime+1}};
      }
    }catch{/* Optional producer eligibility must not affect finish. */}
    // Original synchronous save and completion UI still run exactly as before.
    // If save throws, no optional event is dispatched.
    finishBase();
    if(!candidate)return;
    try{
      if(!equal(candidate.expected,persisted())||!equal(candidate.expected,snapshot(state))||!validEpoch(candidate.a.epoch))return;
      const {a,completedAt}=candidate,guard=()=>validEpoch(a.epoch);
      // original completion instant is captured before the save, not on retry;
      // no scanning, backfill, resume hook or rendering hook.
      void (async()=>{
        const m=await moduleReady,generation=await a.generation;
        if(!m||!generation||!guard()||await m.readGeneration(a.epoch,readEpoch)!==generation||!guard())return;
        await m.recordCompletion({normalSession:true,newCompletion:true,progressSaved:true,reachedFinish:true,
          completedWorkIndexes:[...a.elapsed],completionKey:'foundation:'+generation+':'+a.idx,completedAt},guard);
      })().catch(()=>{});
    }catch{/* The product already finished; optional failure is silent. */}
  };
  show=function(id){
    if(id!=='session')active=null;
    return showBase(id);
  };
  // A confirmed reset is the only product action permitted to rotate generation.
  // Set a pending marker BEFORE removal so stale tabs cannot credit in the gap.
  // Commit marker only after the real reset succeeds; never manufacture a touch.
  function prepareReset(){
    try{
      const previous=localStorage.getItem(RESET_KEY),token=randomToken(),pending='pending:'+token;
      localStorage.setItem(RESET_KEY,pending);
      if(localStorage.getItem(RESET_KEY)!==pending)return null;
      return {previous,token,pending};
    }catch{return null;}
  }
  function endReset(r,ok){
    if(!r)return;
    try{
      if(localStorage.getItem(RESET_KEY)!==r.pending)return;
      if(!ok){
        if(r.previous===null)localStorage.removeItem(RESET_KEY);
        else localStorage.setItem(RESET_KEY,r.previous);
        return;
      }
      const epoch='reset:'+r.token;
      localStorage.setItem(RESET_KEY,epoch);
      if(readEpoch()!==epoch)return;
      identitySuppressed=false;
      void moduleReady.then(m=>m&&m.getGeneration(epoch,readEpoch)).catch(()=>{});
    }catch{/* Preserve original reset even if optional identity is unavailable. */}
  }
  $('resetBtn').onclick=()=>{
    if(!confirm('Reset all TIP7 prototype progress?'))return;
    active=null;identitySuppressed=true;
    const r=prepareReset();let removed=false;
    try{
      localStorage.removeItem(STORE);
      try{removed=localStorage.getItem(STORE)===null;}catch{/* Optional marker verification failed. */}
      state=load();boot();
    }finally{endReset(r,removed);}
  };
  window.addEventListener('storage',event=>{
    // Other-tab source resets/clears invalidate in-flight sessions. An actual
    // saved completion is still checked synchronously before any event.
    if(event.key===RESET_KEY||event.key===null||(event.key===STORE&&event.newValue===null))active=null;
  });
})();
