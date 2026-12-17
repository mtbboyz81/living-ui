import test from 'node:test';
import assert from 'node:assert/strict';
import {engineTelemetry,engineSampleMaxAge} from '../src/engine.mjs';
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
 for(const mode of ['car_off','grace_period','out_of_range','car_on']){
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
 const unknown=engineTelemetry(fixture('car_on','unavailable'),now);assert.equal(unknown.mode,'unknown');assert.equal(unknown.speed,null);
 assert.equal(engineTelemetry({},now).visible,false);
});
test('multiple adapter matches are ambiguous, invalid numerical values not shown',()=>{
 const states=fixture();states['sensor.second_adapter_state']=states[prefix+'adapter_state'];
 assert.equal(engineTelemetry(states,now).speed,null);assert.equal(engineTelemetry(states,now).metrics.length,0);
 delete states['sensor.second_adapter_state'];states[prefix+'fuel_level']=entity(120,'%');states[prefix+'vehicle_speed']=entity(-1,'mph');
 assert.equal(engineTelemetry(states,now).speed,null);assert.ok(!engineTelemetry(states,now).metrics.some(m=>m.key==='fuel'));
});
