import test from 'node:test';import assert from 'node:assert/strict';import {climateState,nextSetpoint,cardErrors,demoDesign,demoStates,dependencies} from '../src/model.mjs';
const c=demoDesign.cards.find(x=>x.kind==='climate');const s=demoStates();const entity=c.climateEntity;
const alter=(mode,attrs={})=>({...s,[entity]:{state:mode,attributes:{...s[entity].attributes,...attrs}}});
test('climate validates and tracks entity',()=>{assert.deepEqual(cardErrors(c),[]);assert.deepEqual(dependencies(c),[entity]);assert.ok(cardErrors({...c,climateEntity:'sensor.temp'}).length)});
test('actual action not inferred from temperature',()=>{assert.equal(climateState(c,alter('cool',{hvac_action:'idle'})).activity,'idle');assert.equal(climateState(c,alter('cool',{hvac_action:undefined})).activity,'unknown')});
test('reported step and limits',()=>{let d=climateState(c,s);assert.equal(nextSetpoint(d,70,1),71);assert.equal(nextSetpoint(d,85,1),85);assert.equal(nextSetpoint(d,60,-1),60);d=climateState(c,alter('heat',{target_temp_step:.5}));assert.equal(nextSetpoint(d,70,-1),69.5)});
test('off and unavailable do not adjust',()=>{assert.equal(climateState(c,alter('off')).adjustable,false);assert.equal(climateState(c,alter('unavailable')).current,null);assert.equal(nextSetpoint(climateState(c,alter('unavailable')),70,1),null)});
test('range-only, missing metadata, unsupported feature, out of range all disable',()=>{for(const a of [{temperature:null},{target_temp_step:null},{supported_features:2},{temperature:90},{min_temp:null}])assert.equal(climateState(c,alter('cool',a)).adjustable,false)});
