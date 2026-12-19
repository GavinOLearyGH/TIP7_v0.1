/* TIPOS handoff v1: show matching Foundation days; never change the daily sequence. */
(function(){
 const params=new URLSearchParams(location.hash.slice(1));
 if([...params.keys()].length!==1||params.getAll('coach').length!==1)return;
 const key=params.get('coach'),slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const matches=days.flatMap((day,index)=>{const ex=day.ex.find(x=>slug(x.name)===key);return ex?[{index,name:ex.name,theme:day.theme}]:[]});
 if(!matches.length)return;
 const renderFocus=()=>{
  const idx=nextDayIndex(),doneToday=alreadyToday(),matchToday=matches.some(x=>x.index===idx)&&!doneToday;
  for(const id of ['coach7Welcome','coach7Home']){
   const el=$(id);el.hidden=false;
   el.querySelector('[data-coach-focus]').textContent=matches[0].name;
   el.querySelector('[data-coach-about]').textContent='This movement is included in Foundation. Each full circuit takes about 8 minutes including preparation.';
   const list=el.querySelector('[data-coach-days]');list.replaceChildren();
   for(const x of matches){
    const li=document.createElement('li'),status=state.completed.includes(x.index)?'Completed':x.index===idx&&!doneToday?'Next available':x.index===idx?'Tomorrow':'Locked';
    li.textContent='Day '+(x.index+1)+' · '+x.theme+' · '+status;list.append(li);
   }
   el.querySelector('[data-coach-status]').textContent=idx===7?'You have completed Foundation. No further circuit is unlocked.':matchToday?'Your next available circuit includes this movement.':doneToday?'Today’s circuit is complete. Follow your normal sequence tomorrow.':'Your next available circuit is Day '+(idx+1)+'. Follow Foundation in order; matching days unlock normally.';
  }
 };
 const originalRender=renderHome,originalShow=show;
 renderHome=function(){originalRender();renderFocus();};
 show=function(id){originalShow(id);if(id==='welcome'||id==='home')renderFocus();};
 renderFocus();
})();
