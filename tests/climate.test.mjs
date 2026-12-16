import test from 'node:test';import assert from 'node:assert/strict';import {climateState,nextSetpoint,climateModeIntent,climateOutside,cardErrors,demoDesign,demoStates,dependencies} from '../src/model.mjs';
const c=demoDesign.cards.find(x=>x.kind==='climate');const s=demoStates();const entity=c.climateEntity;
const alter=(mode,attrs={})=>({...s,[entity]:{state:mode,attributes:{...s[entity].attributes,...attrs}}});
test('climate validates and tracks entity',()=>{assert.deepEqual(cardErrors(c),[]);assert.deepEqual(dependencies(c),[entity]);assert.ok(cardErrors({...c,climateEntity:'sensor.temp'}).length)});
test('actual action not inferred from temperature',()=>{assert.equal(climateState(c,alter('cool',{hvac_action:'idle'})).activity,'idle');assert.equal(climateState(c,alter('cool',{hvac_action:undefined})).activity,'unknown')});
test('reported step and limits',()=>{let d=climateState(c,s);assert.equal(nextSetpoint(d,70,1),71);assert.equal(nextSetpoint(d,85,1),85);assert.equal(nextSetpoint(d,60,-1),60);d=climateState(c,alter('heat',{target_temp_step:.5}));assert.equal(nextSetpoint(d,70,-1),69.5)});
test('off and unavailable do not adjust',()=>{assert.equal(climateState(c,alter('off')).adjustable,false);assert.equal(climateState(c,alter('unavailable')).current,null);assert.equal(nextSetpoint(climateState(c,alter('unavailable')),70,1),null)});
test('range-only, missing metadata, unsupported feature, out of range all disable',()=>{for(const a of [{temperature:null},{target_temp_step:null},{supported_features:2},{temperature:90},{min_temp:null}])assert.equal(climateState(c,alter('cool',a)).adjustable,false)});
test('mode fallback is not confirmed activity',()=>{for(const [mode,label] of [['heat','Heat mode'],['cool','Cool mode'],['fan_only','Fan mode']]){const d=climateState(c,alter(mode,{hvac_action:undefined,command_pending:true}));assert.equal(d.activity,'unknown');assert.equal(d.statusLabel,label);assert.equal(d.commandPending,true);assert.equal(d.current,76);}assert.equal(climateState(c,alter('heat',{hvac_action:'heating'})).statusLabel,'Heating');assert.equal(climateState(c,alter('unavailable')).statusLabel,'Unavailable');});

test('mode selection only accepts explicit supported fresh modes',()=>{
 const modes={hvac_modes:['heat','cool','off','fan_only'],state_fresh:true};
 assert.deepEqual(climateModeIntent(c,alter('off',modes),'heat'),{entity_id:entity,hvac_mode:'heat'});
 assert.deepEqual(climateModeIntent(c,alter('heat',modes),'off'),{entity_id:entity,hvac_mode:'off'});
 for(const m of ['auto','fan_only','off'])assert.equal(climateModeIntent(c,alter('off',modes),m),null);
 for(const attrs of [{state_fresh:false},{command_pending:true},{hvac_modes:['off']}])assert.equal(climateModeIntent(c,alter('off',{...modes,...attrs}),'heat'),null);
 assert.equal(climateModeIntent(c,alter('unavailable',modes),'heat'),null);
});
test('home weather is optional and unit-safe',()=>{
 const weather={'weather.home':{state:'clear-night',attributes:{temperature:38,temperature_unit:'°F'}}};
 assert.equal(climateOutside(weather,'°F'),38);
 assert.equal(climateOutside(weather,'°C'),(38-32)*5/9);
 assert.equal(climateOutside({},'°F'),null);
 assert.equal(climateOutside({'weather.home':{state:'unavailable',attributes:weather['weather.home'].attributes}},'°F'),null);
});
