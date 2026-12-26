import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
const baseline='c62d913aad7c4fc12c83746da8b07f920331139f';
const pin=JSON.parse(readFileSync('vendor/tipcore-0.5.0/PIN.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(pin.sourceCommit,'48ca31adf43dab821e95dca7d4bcdb4b513037df');
assert.equal(pin.tipCoreVersion,'0.5.0');assert.equal(pin.dailyTouchVersion,'1.0.0');assert.equal(pin.registryVersion,'2.0.0');
assert.equal(pin.files.length,12);
for(const f of pin.files)assert.equal(sha(readFileSync(f.path)),f.sha256,f.path);
assert.equal(sha(readFileSync('vendor/tipcore-0.4.0/registry/products.generated.mjs')),pin.files.find(f=>f.upstreamPath==='registry/products.generated.mjs').sha256);
if(process.env.TIPCORE_TEST_ROOT){
 const dist=path.resolve(process.env.TIPCORE_TEST_ROOT,'dist');
 const manifest=JSON.parse(readFileSync(path.join(dist,'bundle-manifest.json'),'utf8'));
 assert.equal(manifest.tipCoreVersion,'0.5.0');assert.equal(manifest.dailyTouchVersion,'1.0.0');assert.equal(manifest.registryVersion,'2.0.0');
 for(const f of pin.files){assert.equal(manifest.sha256[f.upstreamPath],f.sha256);assert.deepEqual(readFileSync(f.path),readFileSync(path.join(dist,f.upstreamPath)));}
 console.log('PASS exact rebuilt immutable upstream bundle + generated registry (12 files)');
}
if(process.env.CLUBHOUSE_TEST_ROOT){
 const club=path.resolve(process.env.CLUBHOUSE_TEST_ROOT);
 const clubPin=JSON.parse(readFileSync(path.join(club,'vendor/tipcore-0.5.0/PIN.json'),'utf8'));
 assert.equal(clubPin.sourceCommit,pin.sourceCommit);
 assert.deepEqual(clubPin.files,pin.files);
 for(const f of pin.files)assert.deepEqual(readFileSync(f.path),readFileSync(path.join(club,f.path)),f.path);
 console.log('PASS actual Clubhouse V0.5A consumer bundle matches producer');
}
if(!process.argv.includes('--pin-only')){
 const old=f=>execFileSync('git',['show',baseline+':'+f]);
 const oldHtml=old('index.html').toString(),html=readFileSync('index.html','utf8');
 assert.equal(html.replace(' data-tip7-version="0.6.1" data-tip-daily-touch="1.0.0"','').replace('<script src="./daily-touch-integration.js?v=0.6.1"></script>\n',''),oldHtml,'HTML differs only by version metadata and additive script');
 const engine=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 assert.equal(sha(engine),'5ebab5046a6ece14504bf9db9ba3f1d061152c2206ad311486a65520f5c80bee','original inline engine unchanged');
 const protectedFiles=execFileSync('git',['ls-tree','-r','--name-only',baseline],{encoding:'utf8'}).trim().split('\n').filter(f=>!['README.md','index.html'].includes(f));
 for(const f of protectedFiles)assert.deepEqual(readFileSync(f),old(f),'protected: '+f);
 console.log('PASS original engine, all content, saved-progress schema, guided audio, Coach, navigation and '+protectedFiles.length+' pre-existing files unchanged');
}
console.log('PASS pinned Daily Touch 1.0.0 / Registry 2.0.0');
