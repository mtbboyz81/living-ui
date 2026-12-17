import test from 'node:test';
import assert from 'node:assert/strict';
import {vehicleSystems,vehicleReading,groupVehicleStates,systemSummary,interactionLabel} from '../src/vehicle-systems.mjs';
const entity=(state,unit)=>({state,attributes:unit?{unit_of_measurement:unit}:{}});
test('systems recognize known vehicle entities and preserve unknown or missing states',()=>{
 const states={'sensor.house_battery_soc':entity('61','%'),'sensor.battery1_delta_cell_voltage':entity('0','mV'),'sensor.bmw_k_can_adapter_bmw_can_health':entity('unavailable'),'sensor.vehicle_autonomy_status':entity('normal'),'sensor.vehicle_engine_evidence':entity('likely_stopped'),'sensor.starlink_ping':entity('20','ms'),'sensor.outequip_ac_intake_temperature':entity('61','°F'),'sensor.future_controller_temperature':entity('27'),'sensor.iphone_battery_level':entity('70'),'person.example':entity('home')};
 const groups=groupVehicleStates(states,[{entity_id:'sensor.house_battery_soc',device_id:'battery'}],[{id:'battery',name:'House battery'}]);
 assert.equal(groups.energy.length,2);assert.equal(groups.energy.find(r=>r.id==='sensor.house_battery_soc').device,'House battery');
 assert.equal(groups.seats[0].missing,true);assert.equal(groups.health.length,1);
 assert.equal(groups.chassis.length,0);assert.equal(groups.utilities.length,0);
 const energy=systemSummary(vehicleSystems.find(s=>s.id==='energy'),groups.energy,states);
 assert.equal(energy.metrics.find(m=>m.label==='Cell spread').text,'0 mV');
 assert.equal(energy.metrics.find(m=>m.label==='Solar input').text,'Unavailable');
 assert.equal(vehicleReading(undefined).missing,true);assert.equal(vehicleReading(entity('unknown')).missing,true);
});
test('ordinary controls and diagnostic controls have distinct interaction labels',()=>{
 assert.equal(interactionLabel('climate.outequip_ac'),'Native control');
 assert.equal(interactionLabel('button.audi_a8_seats_beta_arm_read_session'),'Engineering / native');
 assert.equal(interactionLabel('sensor.house_battery_soc'),'Details / history');
});

test('OBD integration and non-instance suffixes populate engine summaries',()=>{
 const states={
  'sensor.sample_adapter_engine_speed':entity('0','rpm'),
  'sensor.sample_adapter_engine_coolant_temp':entity('unavailable','°F'),
  'sensor.sample_adapter_vehicle_speed':entity('0','mph'),
  'sensor.sample_adapter_fuel_level':entity('55','%'),
  'sensor.sample_adapter_engine_load':entity('12','%'),
  'sensor.vehicle_obd_engine_evidence':entity('stopped'),
  'sensor.phone_iphone_battery':entity('80','%')
 };
 const registry=[{entity_id:'sensor.sample_adapter_engine_load',platform:'elm327_obd_ii_ble',device_id:'demo'}];
 const groups=groupVehicleStates(states,registry,[{id:'demo',name:'OBD adapter'}]);
 assert.equal(groups.engine.length,6);
 assert.equal(groups.health.length,0);
 const metrics=systemSummary(vehicleSystems[0],groups.engine,states).metrics;
 assert.equal(metrics.find(m=>m.label==='Engine speed').text,'0 rpm');
 assert.equal(metrics.find(m=>m.label==='Fuel level').text,'55 %');
 assert.equal(metrics.find(m=>m.label==='Coolant temperature').missing,true);
 assert.equal(metrics.find(m=>m.label==='DPF regeneration').present,false);
 states['sensor.other_adapter_engine_speed']=entity('50','rpm');
 const duplicate=groupVehicleStates(states,registry);
 assert.equal(systemSummary(vehicleSystems[0],duplicate.engine,states).metrics.find(m=>m.label==='Engine speed').text,'Multiple · open system');
});
test('BMS device membership discovers nonstandard entity ids without embedding identifiers',()=>{
 const states={'binary_sensor.example_identifier_charge_mosfet':entity('off')};
 const groups=groupVehicleStates(states,[{entity_id:Object.keys(states)[0],device_id:'bms'}],[{id:'bms',name:'House battery BMS'}]);
 assert.equal(groups.energy.length,1);
 assert.equal(groups.energy[0].text,'off');
});
