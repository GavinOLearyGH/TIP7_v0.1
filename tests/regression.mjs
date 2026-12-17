import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

function executeSuite(html,navSource="",variant="updated"){
const checks=[];const assert=(name,condition)=>{checks.push({name,pass:!!condition});if(!condition)throw Error(name)};
let day="2026-12-17",intervalId=0;const timers=new Map(),events={},winEvents={},storage=new Map(),nodes={},choices=[];let active=null,answer=true,audio=0,vibration=0;
class FakeDate extends Date{constructor(...args){super(...(args.length?args:[day+"T12:00:00"]))}}
function klass(s=""){const set=new Set(s.split(/\s+/).filter(Boolean));return {toggle:(c,force)=>{let f=force===undefined?!set.has(c):force;f?set.add(c):set.delete(c);return f},contains:c=>set.has(c),add:c=>set.add(c),remove:c=>set.delete(c)}}
function node(id,classes="",tag=""){let obj={id,tag,classList:klass(classes),style:{},attributes:{},dataset:{},textContent:"",disabled:false,hidden:false,open:false,children:[],events:{},focus(){active=this.id},setAttribute(k,v){this.attributes[k]=String(v)},getAttribute(k){return this.attributes[k]??null},appendChild(c){if(c.parent)c.parent.children=c.parent.children.filter(x=>x!==c);this.children.push(c);c.parent=this;return c},addEventListener(k,cb){this.events[k]=cb}};let inner="";Object.defineProperty(obj,"innerHTML",{get:()=>inner,set:v=>{inner=v;if(id==="feelChoices"){choices.length=0;for(const m of v.matchAll(/data-feel="([^"]+)"/g)){let o=node("choice","choice");o.dataset.feel=m[1];choices.push(o)}}}});return obj}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert("Unique element identifiers",new Set(ids).size===ids.length);
for(const m of html.matchAll(/<([a-zA-Z][\w-]*)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const a=node(m[2],m[0].match(/\bclass="([^"]+)"/)?.[1]||"",m[1]);a.hidden=/\shidden(?:\s|>)/.test(m[0]);a.attributes["aria-expanded"]=m[0].match(/aria-expanded="([^"]+)"/)?.[1]??null;nodes[m[2]]=a}
const doc={hidden:false,getElementById:id=>nodes[id]??null,querySelectorAll:s=>s===".choice"?choices:[],addEventListener:(k,cb)=>(events[k]??=[]).push(cb)};
const local={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
const win={AudioContext:class {constructor(){this.destination={};this.currentTime=0}createOscillator(){return {frequency:{value:0},connect(){},start(){audio++},stop(){}}}createGain(){return {connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}}}},addEventListener(k,v){winEvents[k]=v},confirm:()=>answer};
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const missing=[...new Set([...script.matchAll(/\$\('([^']+)'\)/g)].map(m=>m[1]))].filter(id=>!nodes[id]);assert("All static script element references resolve",!missing.length);
const api=new Function("document","localStorage","Date","window","navigator","scrollTo","setInterval","clearInterval","setTimeout","confirm",script+"\nreturn {days,WORK,PREP,get:()=>({state,currentDay,step,remaining,phase,paused,tick,audioOn}),runTick,renderHome,calcStreak,boot};")(doc,local,FakeDate,win,{vibrate(){vibration++}},()=>{},f=>{timers.set(++intervalId,f);return intervalId},id=>timers.delete(id),f=>{f();return 1},()=>answer);
if(navSource)new Function("document","window",navSource)(doc,win);
function click(id){const n=nodes[id];if(!n.disabled){const ev={preventDefault(){},target:n};n.onclick?.(ev);n.events.click?.(ev)}}
function visible(id){return !nodes[id].classList.contains("hidden")&&!nodes[id].hidden}
const r=()=>api.get();const tick=n=>{for(let i=0;i<n;i++)api.runTick()};
const visibility=h=>{doc.hidden=h;for(const f of events.visibilitychange??[])f({})};
assert("7 routines, 12 movements each",api.days.length===7&&api.days.every(d=>d.ex.length===12));
assert("30-second movement / 10-second prep constants",api.WORK===30&&api.PREP===10);
assert("Fresh user onboarding",visible("welcome"));
if(navSource){assert("Normal menu starts closed",nodes["tip-product-navigation"].hidden);click("tip-products-toggle");assert("Menu opens, expanded state true",!nodes["tip-product-navigation"].hidden&&nodes["tip-products-toggle"].getAttribute("aria-expanded")==="true");let prevented=false;for(const f of events.keydown??[])f({key:"Escape",preventDefault(){prevented=true}});assert("Escape closes and restores focus",prevented&&nodes["tip-product-navigation"].hidden&&active==="tip-products-toggle");click("tip-products-toggle");click("tip-products-close");assert("Close restores focus",nodes["tip-product-navigation"].hidden&&active==="tip-products-toggle");click("tip-products-toggle");click("tipHomeLink");assert("Home control is local, menu closes",visible("welcome")&&nodes["tip-product-navigation"].hidden)}
click("welcomeBtn");assert("Home opens, Day 1 enabled",visible("home")&&!nodes.startBtn.disabled);
assert("Circuit preview contains 12 movements",(nodes.previewList.innerHTML.match(/<li/g)||[]).length===12);
click("soundBtn");assert("Mute sets accessible state",!r().audioOn&&nodes.soundBtn.getAttribute("aria-pressed")==="false");
click("startBtn");assert("Session starts at initial prep 10, first movement",visible("session")&&r().step===0&&r().remaining===10&&r().phase==="prepare");
if(navSource)assert("No discovery during active session; sound retained",nodes.appHeader.hidden&&nodes.soundBtn.parent.id==="sessionSoundSlot"&&nodes.appShell.dataset.sessionActive==="true");
let quiet=audio;tick(10);assert("Prep automatically advances to work at 30",r().phase==="work"&&r().remaining===30&&audio===quiet);
click("soundBtn");assert("Sound reenabled; audio and vibration invoked in mock",r().audioOn&&audio>quiet&&vibration>0);
click("pauseBtn");tick(3);assert("Pause holds countdown",r().paused&&r().remaining===30);
click("pauseBtn");tick(1);assert("Resume decrements",!r().paused&&r().remaining===29);
visibility(true);assert("Background pauses session",r().paused);visibility(false);click("pauseBtn");
click("skipBtn");assert("Next moves to next preparation",r().step===1&&r().phase==="prepare"&&r().remaining===10);
click("backBtn");assert("Previous returns to first preparation",r().step===0&&r().remaining===10);
answer=false;click("exitBtn");assert("Cancel stop preserves active session",visible("session")&&!r().paused&&timers.size===1);
answer=true;click("exitBtn");assert("Stop returns without credit",visible("home")&&r().state.completed.length===0&&timers.size===0);
if(navSource)assert("Normal header and sound return",!nodes.appHeader.hidden&&nodes.soundBtn.parent.id==="normalSoundSlot"&&nodes.appShell.dataset.sessionActive==="false");
click("startBtn");tick(479);assert("479 ticks not yet complete",visible("session")&&r().remaining===1&&r().step===11);
tick(1);assert("480 ticks completes full circuit",visible("complete")&&r().state.completed.length===1&&timers.size===0);
choices[1].onclick();assert("Check-in recorded",r().state.feel[0]==="Same"&&choices[1].getAttribute("aria-pressed")==="true");
click("doneBtn");assert("Same-day next circuit locked",visible("home")&&nodes.startBtn.disabled);
const saved=storage.get("tip7_v02");api.boot();assert("Existing localStorage progress restored",r().state.completed[0]===0&&r().state.feel[0]==="Same"&&storage.get("tip7_v02")===saved);
day="2026-12-18";visibility(false);assert("Next-day unlock",!nodes.startBtn.disabled);
day="2026-12-20";api.renderHome();assert("Missed day breaks streak, not completion",api.calcStreak()===0&&r().state.completed.length===1);
for(let i=0;i<6;i++){day="2026-12-"+(20+i);api.renderHome();click("startBtn");tick(480);click("doneBtn")}
assert("All 7 routines complete; lifetime count 7",r().state.completed.length===7&&r().state.lifetime===7&&nodes.startBtn.disabled);
click("howBtn");assert("How-to remains accessible",visible("welcome"));click("welcomeBtn");assert("Returning preserves progress",r().state.completed.length===7&&visible("home"));
click("resetBtn");assert("Reset confirmation clears storage",visible("welcome")&&!storage.has("tip7_v02"));
return {variant,checks,days:JSON.stringify(api.days)};
}

const old=execFileSync('git',['show','e3630ef524a2275daf6d459480dce76d194bff5b:index.html'],{encoding:'utf8'});const html=fs.readFileSync('index.html','utf8');const nav=fs.readFileSync('design-v1.1/product-nav.js','utf8');const base=executeSuite(old,'','baseline'),next=executeSuite(html,nav,'updated');assert.equal(base.days,next.days,'Exercise catalog byte-equivalent after parsing');for(const x of [base,next])console.log(x.variant+': '+x.checks.length+' passed');

 // The unchanged live URL is the no-script and non-Pages fallback; Pages gets the test build only.
 {
  const code=html.match(/<script data-tip-preview-navigation>([\s\S]*?)<\/script>/)[1];
  const live='https://www.theirishpar.com/DailyChallenge/',preview='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
  for(const [hostname,expected] of [['gavinolearygh.github.io',preview],['www.theirishpar.com',live],['theirishpar.com',live],['localhost',live],['gavinolearygh.github.io.example.net',live]]){
   const link={href:live,setAttribute(key,value){if(key!=='href')throw Error(key);this.href=value;}};
   new Function('location','document',code)({hostname},{querySelector:selector=>{
     if(selector!=='#tip-product-navigation a[data-tip-external][href="'+live+'"]')throw Error(selector);
     return link;
   }});
   if(link.href!==expected)throw Error('Incorrect TIPDaily navigation for '+hostname);
  }
  console.log('PASS TIPDaily Pages-only preview link and production fallback');
 }
