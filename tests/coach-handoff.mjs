import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
const baseline=execFileSync('git',['show','54a7c39cdc99f2ad95a6a7240a03a4c423912606:index.html'],{encoding:'utf8'});
const html=readFileSync('index.html','utf8');
const script=s=>[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
assert.equal(script(html),script(baseline),'Original product engine remains byte-for-byte');

const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.ico':'image/x-icon','.json':'application/json'};
const server=createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost').pathname;const f=u==='/'?'index.html':u.slice(1);res.setHeader('content-type',MIME[path.extname(f)]||'application/octet-stream');res.end(readFileSync(f));}catch{res.writeHead(404);res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}});const errors=[];page.on('pageerror',error=>errors.push(error.message));
const visit=async hash=>{await page.goto(base+hash);await page.reload();};
try {
 await visit('#coach=dead-bug');
 assert.equal(await page.locator('#coach7Home').isVisible(),true);
 assert.equal(await page.locator('#coach7Home [data-coach-focus]').innerText(),'Dead Bug');
 assert.match(await page.locator('#coach7Home [data-coach-days]').innerText(),/Day 2 · Strength & Stability · Locked/);
 assert.match(await page.locator('#coach7Home [data-coach-days]').innerText(),/Day 6 · Balance & Control · Locked/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('tip7_v02')),null,'Arrival not a completion or onboarding');

 assert.equal(await page.locator('#coach7Home').isVisible(),true);
 assert.equal(await page.locator('#startBtn').innerText(),"Start today's session");
 assert.match(await page.locator('#todayLabel').innerText(),/Day 1/);
 assert.match(await page.locator('#coach7Home [data-coach-status]').innerText(),/Day 1/);
 const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);const y=[yesterday.getFullYear(),String(yesterday.getMonth()+1).padStart(2,'0'),String(yesterday.getDate()).padStart(2,'0')].join('-');
 const seeded={completed:[0],dates:{0:y},feel:{0:'Same'},best:4,lifetime:1,onboarded:true};
 await page.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),seeded);
 await visit('#coach=dead-bug');
 assert.match(await page.locator('#coach7Home [data-coach-status]').innerText(),/next available circuit includes/);
 assert.equal(await page.locator('#startBtn').innerText(),"Start today's session");
 assert.match(await page.locator('#todayLabel').innerText(),/Day 2/);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02'))),seeded);
 await page.locator('#startBtn').click();
 assert.equal(await page.locator('#setupTitle').innerText(),'Strength & Stability');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02'))),seeded);
 await page.locator('#beginSessionBtn').click();
 assert.match(await page.locator('#dayLabel').innerText(),/DAY 2/);
 page.once('dialog',d=>d.accept());await page.locator('#exitBtn').click();
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02'))),seeded,'Ending early does not credit activity');
 const today=new Date(),td=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const locked={...seeded,dates:{0:td}};
 await page.evaluate(s=>localStorage.setItem('tip7_v02',JSON.stringify(s)),locked);
 await visit('#coach=dead-bug');
 assert.equal(await page.locator('#startBtn').isDisabled(),true);
 assert.match(await page.locator('#coach7Home [data-coach-status]').innerText(),/complete/);
 for(const [slug,name,days] of [["cat-cow","Cat-Cow",[1,3,5,7]],["thread-the-needle","Thread the Needle",[1]],["wrist-rocks","Wrist Rocks",[1]],["world-s-greatest-stretch","World's Greatest Stretch",[1,5,7]],["90-90-hip-switches","90/90 Hip Switches",[1,3,5,7]],["half-kneeling-hip-flexor","Half-Kneeling Hip Flexor",[1,5]],["full-golf-turn","Full Golf Turn",[1,7]],["golf-posture-squat","Golf Posture Squat",[2,7]],["wall-push-up","Wall Push-Up",[2,4,6,7]],["dead-bug","Dead Bug",[2,6]],["glute-bridge","Glute Bridge",[2,7]],["standing-y-t-i","Standing Y-T-I",[2,4]],["bird-dog","Bird Dog",[2,4,7]],["wall-sit","Wall Sit",[2,6]],["forearm-plank","Forearm Plank",[2,4]],["split-squat-rotation","Split Squat + Rotation",[2,6]],["open-book","Open Book",[3,7]],["hip-crossovers","Hip Crossovers",[3]],["adductor-rock-back","Adductor Rock-Back",[3]],["ankle-rocks","Ankle Rocks",[3,7]],["march-in-place","March in Place",[4]],["bodyweight-squat","Bodyweight Squat",[4]],["glute-bridge-march","Glute Bridge March",[4]],["lateral-lunge","Lateral Lunge",[4]],["calf-raise","Calf Raise",[4,6]],["single-leg-hinge","Single-Leg Hinge",[4]],["golf-posture-ground-press","Golf Posture Ground Press",[4]],["child-s-pose-reach","Child's Pose Reach",[5]],["wrist-forearm-stretch","Wrist + Forearm Stretch",[5]],["figure-4-glute-stretch","Figure-4 Glute Stretch",[5]],["ankle-rock","Ankle Rock",[5]],["shoulder-circles","Shoulder Circles",[5]],["standing-side-bend","Standing Side Bend",[5]],["standing-torso-rotation","Standing Torso Rotation",[5]],["slow-golf-turn","Slow Golf Turn",[5]],["sit-to-stand","Sit-to-Stand",[6]],["side-plank-knees","Side Plank — Knees",[6]],["single-leg-glute-bridge","Single-Leg Glute Bridge",[6]],["balance-reach","Balance Reach",[6]],["bird-dog-pause","Bird Dog + Pause",[6]],["golf-posture-balance","Golf Posture Balance",[6]],["golf-posture-separation","Golf Posture Separation",[7]]]){
  await visit('#coach='+slug);assert.equal(await page.locator('#coach7Home [data-coach-focus]').innerText(),name);
  const content=await page.locator('#coach7Home [data-coach-days]').innerText();for(const day of days)assert.match(content,new RegExp('Day '+day+' · '));
  assert.equal(await page.locator('#startBtn').isDisabled(),true);
 }
 assert.equal(await page.locator('#coach7Home a').getAttribute('href'),'https://gavinolearygh.github.io/TIPOS_V3.0/#/home');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('tip7_v02'))),locked);
 await visit('#coach=invalid');assert.equal(await page.locator('#coach7Home').isVisible(),false);
 await visit('');assert.equal(await page.locator('#coach7Home').isVisible(),false);
 console.log('PASS: original engine, all mapped movement days, fresh arrival, existing progress, locked-day rules, start/abort, invalid and standalone navigation.');
 for(const width of [320,375,390,430,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No overflow');}
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();}
