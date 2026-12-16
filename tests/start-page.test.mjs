import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.HTMLElement=class {};
globalThis.customElements={get(){},define(){}};
const {readStartPage,setLivingUIStartPage}=await import('../src/published-interface.mjs');
const store=initial=>{let value=initial;const calls=[];return {calls,get value(){return value;},call:async msg=>{calls.push(msg);assert.equal(msg.key,'core');if(msg.type==='frontend/get_user_data')return {value};assert.equal(msg.type,'frontend/set_user_data');value=msg.value;}};};
test('sets personal start panel preserving unrelated preferences and verifies save',async()=>{
 const s=store({default_panel:'home',showEntityIdPicker:true});
 assert.equal((await setLivingUIStartPage(s.call,true)).default_panel,'living-ui-beta');
 assert.equal(s.value.showEntityIdPicker,true);
 assert.equal(s.calls.length,3);
 await setLivingUIStartPage(s.call,false);
 assert.deepEqual(s.value,{showEntityIdPicker:true});
});
test('reset does not overwrite another dashboard selection',async()=>{
 const s=store({default_panel:'home',extra:1});
 await setLivingUIStartPage(s.call,false);
 assert.equal(s.calls.length,1);assert.equal(s.value.default_panel,'home');
});
test('null preferences are supported and invalid responses are rejected',async()=>{
 const s=store(null);
 assert.deepEqual(await readStartPage(s.call),{});
 await setLivingUIStartPage(s.call,true);
 assert.equal(s.value.default_panel,'living-ui-beta');
 await assert.rejects(()=>readStartPage(async()=>({value:[]})),/Unexpected/);
 await assert.rejects(()=>setLivingUIStartPage(async msg=>msg.type==='frontend/get_user_data'?{value:{}}:undefined,true),/not confirmed/);
});
