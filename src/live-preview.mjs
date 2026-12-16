// Opt-in read-only REST access. Secrets stay in the Node process environment.
import {dependencies} from './model.mjs';
export async function getLiveSnapshot(design,{base=process.env.LIVING_UI_HA_URL,token=process.env.LIVING_UI_HA_TOKEN,request=fetch}={}){
 if(!base||!token)throw Error('Live HA not configured: set LIVING_UI_HA_URL and LIVING_UI_HA_TOKEN in the Studio process environment.');
 const origin=new URL(base);
 if(origin.username||origin.password||!['https:','http:'].includes(origin.protocol)||origin.pathname!=='/'||origin.search||origin.hash)throw Error('Use a Home Assistant origin only (no credentials, path or query).');
 if(origin.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(origin.hostname))throw Error('Use HTTPS for non-loopback Home Assistant.');
 const entities=[...new Set(design.cards.flatMap(c=>dependencies(c)))];
 if(entities.length>160)throw Error('Too many live entities in draft');
 const states={},missing=[];
 for(let i=0;i<entities.length;i+=8)await Promise.all(entities.slice(i,i+8).map(async id=>{
   if(!/^[a-z_][a-z0-9_]*\.[a-z0-9_]+$/.test(id))throw Error('Invalid entity binding');
   const r=await request(new URL('/api/states/'+encodeURIComponent(id),origin),{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)});
   if(r.status===404){missing.push(id);return;}if(!r.ok)throw Error('HA read failed (HTTP '+r.status+')');
   const j=await r.json();if(j.entity_id!==id||typeof j.state!=='string')throw Error('Unexpected HA state response');
   states[id]={state:j.state,attributes:j.attributes??{},last_updated:j.last_updated};
 }));
 return {capturedAt:new Date().toISOString(),states,missing:missing.sort()};
}
