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
