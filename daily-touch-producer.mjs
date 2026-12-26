/* TIP7-owned Foundation identity and Daily Touch adapter. No product progress
   is stored in this database. The shared contract owns only event facts. */
import {createIndexedDBStore,movementCompletion} from './vendor/tipcore-0.5.0/daily-touch/1.0.0/index.mjs';

export const IDENTITY_DB='tip7.daily-touch.identity.v1';
export const RESET_KEY='tip7.daily-touch.reset.v1';
const STORE='foundation', KEY='generation';
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
const validEpoch=e=>e==='initial'||(typeof e==='string'&&/^reset:[a-f0-9]{32}$/.test(e));
function validRecord(r){return r&&Object.keys(r).length===3&&r.key===KEY&&validEpoch(r.epoch)&&validId(r.generation);}
function openIdentity(){
  return new Promise((resolve,reject)=>{
    let req,failed=false;
    try{ req=indexedDB.open(IDENTITY_DB,1); }catch(e){reject(e);return;}
    req.onupgradeneeded=()=>{try{req.result.createObjectStore(STORE,{keyPath:'key'});}catch{req.transaction.abort();}};
    req.onblocked=()=>{failed=true;reject(new Error('Identity blocked'));};
    req.onerror=()=>{failed=true;reject(req.error);};
    req.onsuccess=()=>{if(failed){req.result.close();return;}const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
  });
}
async function identity(epoch,readEpoch,create){
  if(!validEpoch(epoch)||readEpoch()!==epoch)return null;
  let db;
  try{
    db=await openIdentity();
    return await new Promise((resolve,reject)=>{
      let result=null;
      const tx=db.transaction(STORE,create?'readwrite':'readonly'),s=tx.objectStore(STORE);
      tx.oncomplete=()=>resolve(result);
      tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
      if(s.keyPath!=='key'||s.autoIncrement){tx.abort();return;}
      const req=s.get(KEY);
      req.onsuccess=()=>{
        try{
          // A confirmed reset is mirrored synchronously by the product marker.
          // Pending, changed, missing-after-reset, or corrupt identity fails closed.
          if(readEpoch()!==epoch)return;
          const old=req.result;
          if(validRecord(old)&&old.epoch===epoch){result=old.generation;return;}
          if(!create)return;
          if(old!==undefined&&(!validRecord(old)||epoch==='initial'))return;
          // First creation, or a new explicitly committed reset epoch. Serialized
          // get/add or put means racing tabs share exactly one random generation.
          const next={key:KEY,epoch,generation:randomId()};
          const write=old===undefined?s.add(next):s.put(next);
          write.onsuccess=()=>{result=next.generation;};
        }catch{tx.abort();}
      };
    });
  }catch{return null;}finally{db?.close();}
}
export const getGeneration=(epoch,readEpoch)=>identity(epoch,readEpoch,true);
export const readGeneration=(epoch,readEpoch)=>identity(epoch,readEpoch,false);
export async function recordCompletion(facts,guard=()=>true){
  try{
    if(!guard())return;
    const event=await movementCompletion(facts);
    if(event&&guard())await createIndexedDBStore().record(event);
  }catch{/* Optional participation never interrupts the originating product. */}
}
