import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createDesignService} from '../src/design-service.mjs';
import {demoDesign} from '../src/model.mjs';

const hash=d=>createHash('sha256').update(JSON.stringify(d)).digest('hex').slice(0,16);
// Test fixture only: never use this in-memory store for production.
function fixture(){
  let design=structuredClone(demoDesign);
  const archive=new Map();
  const snapshot=()=>({design:structuredClone(design),revision:hash(design)});
  const storage={
    read:async()=>snapshot(),
    write:async(next,expected)=>{
      const old=snapshot();
      if(old.revision!==expected) throw Error('Revision conflict');
      archive.set(old.revision,old.design);
      design=structuredClone(next);return snapshot();
    },
    history:async()=>[...archive.keys()].map(revision=>({revision})),
    restore:async(target,expected)=>{
      if(!archive.has(target)) throw Error('Unknown revision');
      return storage.write(archive.get(target),expected);
    }
  };
  return {storage,service:createDesignService(storage)};
}
test('conversational edits persist, preserve bindings, and restore',async()=>{
  const {storage,service}=fixture();
  const initial=await service.call('read_design');
  const next=await service.call('patch_theme',{revision:initial.revision,patch:{radius:19}});
  assert.equal(next.design.theme.radius,19);
  assert.deepEqual(next.design.cards,initial.design.cards);
  const second=createDesignService(storage);
  assert.deepEqual(await second.call('read_design'),next);
  const restored=await second.call('restore_revision',{target:initial.revision,revision:next.revision});
  assert.deepEqual(restored,initial);
  assert.ok((await second.call('list_revisions')).some(r=>r.revision===next.revision));
});
test('stale revision and invalid input cannot mutate saved draft',async()=>{
  const {service}=fixture();
  const initial=await service.call('read_design');
  const next=await service.call('set_card_layout',{id:initial.design.cards[0].id,columns:6,revision:initial.revision});
  await assert.rejects(service.call('patch_theme',{revision:initial.revision,patch:{radius:20}}),/Revision conflict/);
  await assert.rejects(service.call('patch_theme',{revision:next.revision,patch:{radius:999}}));
  await assert.rejects(service.call('set_card_layout',{id:'not-present',columns:12,revision:next.revision}));
  assert.deepEqual(await service.call('read_design'),next);
});
test('simulation and export are read-only and explicitly not live or deployment',async()=>{
  const {service}=fixture();
  const initial=await service.call('read_design');
  for(const scene of ['charge','discharge','idle','low','critical','missing']){
    const result=await service.call('simulate_design',{scene});
    assert.equal(result.simulated,true);
    assert.equal(result.revision,initial.revision);
    assert.equal(result.cards.length,initial.design.cards.length);
  }
  assert.equal((await service.call('export_dashboard')).revision,initial.revision);
  assert.deepEqual(await service.call('read_design'),initial);
  assert.ok(service.tools.find(t=>t.name==='simulate_design').annotations.readOnlyHint);
  assert.ok(!service.tools.find(t=>t.name==='patch_theme').annotations.readOnlyHint);
  await assert.rejects(service.call('deploy'));
});
test('concurrent writes enforce the storage compare-and-swap',async()=>{
  const {service}=fixture();
  const {revision}=await service.call('read_design');
  const outcomes=await Promise.allSettled([
    service.call('patch_theme',{revision,patch:{radius:17}}),
    service.call('patch_theme',{revision,patch:{radius:18}})
  ]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(outcomes.filter(x=>x.status==='rejected').length,1);
});

test('scoped appearance edits need no engine release and do not mutate bindings',async()=>{
 const {service}=fixture();const initial=await service.call('read_design');const id=initial.design.cards[0].id;
 const next=await service.call('patch_appearance',{revision:initial.revision,card_id:id,patch:{detailTextureStrength:.18,iconScale:1.15}});
 assert.equal(next.design.cards[0].theme.detailTextureStrength,.18);
 assert.deepEqual(next.design.theme,initial.design.theme);
 assert.deepEqual(next.design.cards.slice(1),initial.design.cards.slice(1));
 const {theme:oldTheme,...before}=initial.design.cards[0];const {theme:newTheme,...after}=next.design.cards[0];assert.deepEqual(after,before);
 const cleared=await service.call('patch_appearance',{revision:next.revision,card_id:id,patch:{},clear:['detailTextureStrength']});
 assert.equal(cleared.design.cards[0].theme.detailTextureStrength,undefined);
 await assert.rejects(service.call('patch_appearance',{revision:initial.revision,patch:{preconditionWidth:20}}),/Revision conflict/);
 await assert.rejects(service.call('patch_appearance',{revision:cleared.revision,card_id:id,patch:{climateEntity:'climate.invalid'}}));
 assert.deepEqual(await service.call('read_design'),cleared);
});
