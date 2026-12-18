import test from 'node:test';
import assert from 'node:assert/strict';
import {engineTelemetry,engineSampleMaxAge,parkedEngineSummary,retainedFuelMetric} from '../src/engine.mjs';
const now=Date.parse('2026-12-17T17:00:00Z');
const ts=t=>new Date(t).toISOString();
const entity=(state,unit,time=now-1000)=>({state:String(state),attributes:unit?{unit_of_measurement:unit}:{},last_updated:ts(time),last_changed:ts(time)});
const prefix='sensor.demo_adapter_';
function fixture(mode='car_on',running='on'){
 const states={'binary_sensor.vehicle_engine_running':entity(running),
 [prefix+'adapter_state']:{...entity(mode,undefined,now-10000),attributes:{options:['car_on','car_off','grace_period','out_of_range']}},
 [prefix+'vehicle_speed']:entity(65,'mph'),[prefix+'engine_speed']:entity(2100,'rpm'),
 [prefix+'engine_coolant_temp']:entity(190,'°F'),[prefix+'fuel_level']:entity(85,'%'),
 [prefix+'battery_voltage']:entity(14.1,'V'),[prefix+'ambient_air_temp']:entity(34,'°F')};
 return states;
}
test('driving and idling: speed and current data from one active OBD session',()=>{
 const states=fixture(),d=engineTelemetry(states,now);
 assert.equal(d.mode,'running');assert.equal(d.speed,65);assert.equal(d.metrics.length,6);assert.ok(d.metrics.every(m=>m.current));
 states[prefix+'vehicle_speed']=entity(0,'mph');
 assert.equal(engineTelemetry(states,now).speed,0);
 states[prefix+'vehicle_speed']=entity(100,'km/h');
 assert.equal(engineTelemetry(states,now).speed,62);
});
test('parked and grace period never display retained RPM, speed or coolant even if recently republished',()=>{
 for(const mode of ['car_off','grace_period','out_of_range']){
  const d=engineTelemetry(fixture(mode,'off'),now);
  assert.equal(d.mode,'stopped');assert.equal(d.speed,null);
  assert.deepEqual(d.metrics.map(m=>m.key),['fuel','voltage']);assert.ok(d.metrics.every(m=>!m.current));
 }
});
test('stale samples, previous-session data and invalid units fail closed',()=>{
 const states=fixture();
 states[prefix+'vehicle_speed']=entity(55,'mph',now-engineSampleMaxAge-1);
 states[prefix+'engine_speed']=entity(2100,'rpm',now-20000);
 states[prefix+'engine_coolant_temp']=entity(100,'K');
 const d=engineTelemetry(states,now);
 assert.equal(d.speed,null);assert.ok(!d.metrics.some(m=>['speed','rpm','coolant'].includes(m.key)));
});
test('engine state unknown, adapter lost, or HA disconnected does not infer moving vehicle',()=>{
 const states=fixture('out_of_range'),d=engineTelemetry(states,now);
 assert.equal(d.mode,'running');assert.equal(d.speed,null);
 const lost=engineTelemetry(fixture(),now,false);assert.equal(lost.mode,'unknown');assert.equal(lost.speed,null);
 const unknownStates=fixture('car_on','unavailable');unknownStates[prefix+'engine_speed']=entity(2100,'rpm',now-20000);
 const unknown=engineTelemetry(unknownStates,now);assert.equal(unknown.mode,'unknown');assert.equal(unknown.speed,null);
 assert.equal(engineTelemetry({},now).visible,false);
});
test('multiple adapter matches are ambiguous, invalid numerical values not shown',()=>{
 const states=fixture();states['sensor.second_adapter_state']=states[prefix+'adapter_state'];
 assert.equal(engineTelemetry(states,now).speed,null);assert.equal(engineTelemetry(states,now).metrics.length,0);
 delete states['sensor.second_adapter_state'];states[prefix+'fuel_level']=entity(120,'%');states[prefix+'vehicle_speed']=entity(-1,'mph');
 assert.equal(engineTelemetry(states,now).speed,null);assert.ok(!engineTelemetry(states,now).metrics.some(m=>m.key==='fuel'));
});

test('current-session positive RPM overrides stopped or unavailable charging evidence',()=>{
 for(const fallback of ['off','unavailable']){
  const states=fixture('car_on',fallback),d=engineTelemetry(states,now);
  assert.equal(d.mode,'running');assert.equal(d.speed,65);
  states[prefix+'vehicle_speed']=entity(0,'mph');
  assert.equal(engineTelemetry(states,now).speed,0);
 }
});
test('cached positive RPM does not override stopped evidence or become fresh on republish',()=>{
 const states=fixture('car_on','off');
 states[prefix+'engine_speed']={...entity(2100,'rpm',now-20000),last_reported:ts(now)};
 assert.equal(engineTelemetry(states,now).mode,'unknown');
 assert.equal(engineTelemetry(states,now).speed,null);
 states[prefix+'adapter_state']={...states[prefix+'adapter_state'],state:'car_off'};
 assert.equal(engineTelemetry(states,now).mode,'stopped');
});
test('qualified zero RPM is stopped, expiry returns to fallback or unknown',()=>{
 const states=fixture('car_on','on');
 states[prefix+'engine_speed']=entity(0,'rpm');
 const stopped=engineTelemetry(states,now);
 assert.equal(stopped.mode,'stopped');assert.equal(stopped.speed,null);
 assert.equal(stopped.expires,now-1000+engineSampleMaxAge);
 assert.equal(engineTelemetry(states,now+engineSampleMaxAge).mode,'running');
 states['binary_sensor.vehicle_engine_running']=entity('off');
 assert.equal(engineTelemetry(states,now+engineSampleMaxAge).mode,'unknown');
});

test('parked readiness uses observed stop, current post-stop OBD voltage, fallback Orion, and no cached coolant',()=>{
 const states=fixture('car_off','off');
 const stop=now-16*60000;
 states['binary_sensor.vehicle_engine_running']=entity('off',undefined,stop-30000);
 states[prefix+'adapter_state']={...states[prefix+'adapter_state'],last_changed:ts(stop),last_updated:ts(stop),last_reported:ts(now)};
 states[prefix+'battery_voltage']=entity(12.6,'V',now-30000);
 states[prefix+'engine_coolant_temp']={...entity(168.8,'°F',stop-60000),last_reported:ts(now)};
 states['sensor.orion1_input_voltage']=entity(12.73,'V',now-20000);
 const get=(t=now,connected=true)=>parkedEngineSummary(states,engineTelemetry(states,t,connected),t,connected);
 let p=get();assert.equal(p.duration,'16 min');assert.deepEqual(p.metrics.map(m=>m.key),['fuel','voltage']);assert.equal(p.metrics[1].value,12.6);assert.equal(p.metrics[1].current,true);assert.equal(p.metrics[1].ageLabel,undefined);
 states[prefix+'battery_voltage']=entity(14.2,'V',stop-60000);
 p=get();assert.equal(p.metrics[1].value,12.7);
 delete states['sensor.orion1_input_voltage'];assert.ok(!get().metrics.some(m=>m.key==='voltage'));
 states[prefix+'battery_voltage']={...entity(12.6,'V',stop+60000),last_reported:ts(now)};
 assert.ok(!get().metrics.some(m=>m.key==='voltage'));
 states[prefix+'battery_voltage']=entity(12.6,'V',now-5*60000);
 assert.equal(get().metrics[1].value,12.6);
 assert.ok(!get(now+60000).metrics.some(m=>m.key==='voltage'));
 states[prefix+'battery_voltage']={...entity(12.6,'V',stop-10000),last_reported:ts(now)};
 assert.ok(!get().metrics.some(m=>m.key==='voltage'));
 states['binary_sensor.vehicle_engine_running']=entity('off',undefined,now-90000);
 states[prefix+'adapter_state']={...states[prefix+'adapter_state'],last_changed:ts(now-60000)};
 states[prefix+'battery_voltage']=entity(12.6,'V',now-75000);
 assert.equal(get().metrics[1].value,12.6);
 assert.equal(get(now,false),null);
 states[prefix+'adapter_state'].state='grace_period';assert.equal(get(),null);
});

test('retained fuel selects latest valid historical percentage including zero',()=>{
 const id=prefix+'fuel_level', rows=[{state:'85',last_updated:ts(now-30000)},{s:'83.9',lu:(now-20000)/1000},{s:'unknown',lu:(now-10000)/1000},{s:'101',lu:(now-5000)/1000},{s:'',lu:(now-1000)/1000},{s:'12',lu:(now+1000)/1000}];
 assert.equal(retainedFuelMetric({[id]:rows},id,now).value,84);
 assert.equal(retainedFuelMetric({[id]:rows},id,now).current,false);
 assert.equal(retainedFuelMetric({[id]:[{s:'0',lu:(now-1000)/1000}]},id,now).value,0);
 assert.equal(retainedFuelMetric({[id]:[{s:'unavailable',lu:(now-1000)/1000}]},id,now),null);
 assert.equal(retainedFuelMetric({'sensor.other_fuel':rows},id,now),null);
});

test('parked coolant appears only on a recent post-standby state change and expires without a new event',()=>{
 const states=fixture('car_off','off');
 const stop=now-10*60000;
 states['binary_sensor.vehicle_engine_running']=entity('off',undefined,stop-1000);
 states[prefix+'adapter_state']={...states[prefix+'adapter_state'],last_changed:ts(stop)};
 states[prefix+'engine_coolant_temp']={...entity(168,'°F',stop-1000),last_reported:ts(now)};
 const get=(t=now)=>parkedEngineSummary(states,engineTelemetry(states,t),t);
 assert.ok(!get().metrics.some(m=>m.key==='coolant'));
 states[prefix+'engine_coolant_temp']=entity(120,'°F',now-30000);
 assert.equal(get().metrics.find(m=>m.key==='coolant').value,120);
 assert.ok(!get(now+330000).metrics.some(m=>m.key==='coolant'));
 states[prefix+'engine_coolant_temp']=entity(120,'K',now-30000);
 assert.ok(!get().metrics.some(m=>m.key==='coolant'));
});

test('chassis status tones are contextual',async()=>{const {chassisTone,fuelTone}=await import('../src/engine.mjs');assert.equal(chassisTone(12.7,'stopped'),'active');assert.equal(chassisTone(12.7,'running'),'warning');assert.equal(chassisTone(11.9,'stopped'),'critical');assert.equal(chassisTone(null,'stopped'),'unavailable');assert.equal(fuelTone(10),'critical');assert.equal(fuelTone(20),'warning');assert.equal(fuelTone(84),'active');});
