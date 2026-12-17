// Presentation only. Never infer operating permission from a summary.
const system=(id,label,description,match,metrics)=>({id,label,description,match,metrics});
const ids=(...entries)=>entries;
export const vehicleSystems=[
 system('engine','Engine & drivetrain','Engine evidence, OBD telemetry and drivetrain diagnostics.',/^(sensor|binary_sensor)\.(vehicle_engine_|vehicle_ignition_|vehicle_obd_|obd|elm327|engine_|dpf_|drivetrain_)/,ids(['Engine evidence','sensor.vehicle_engine_evidence'],['Engine running','binary_sensor.vehicle_engine_running'],['Ignition evidence','sensor.vehicle_ignition_evidence'],['OBD evidence','sensor.vehicle_obd_engine_evidence'],['Engine speed',/_engine_(speed|rpm)$/],['Vehicle speed',/_vehicle_speed$/],['Coolant temperature',/_engine_coolant_(temp|temperature)$/],['Fuel level',/_fuel_level$/],['DPF regeneration',/_dpf_(regeneration|regen)(_status|_active)?$/])),
 system('energy','Electrical & charging','House battery, BMS, solar, alternator, shunt and energy accounting.',/^(sensor|binary_sensor)\.(house_battery_|battery\d|solar\d|orion\d|smartshunt_|shunt\d|solar_production_forecast_|vehicle_(solar_|alternator_|charging_|battery_|energy_|quiet_parked_|parked_|daily_net_))|^input_number\.vehicle_battery_/,ids(['Battery reserve','sensor.house_battery_soc'],['Net battery power','sensor.house_battery_power'],['Solar input','sensor.vehicle_solar_charging_power'],['Alternator input','sensor.vehicle_alternator_charging_power'],['Cell spread',/_delta_cell_voltage$/],['Charge allowed','binary_sensor.house_battery_charge_allowed'])),
 system('climate','Cabin climate','Cabin temperature, OutEquip, dial and preconditioning.',/^(climate\.|(sensor|binary_sensor|button|switch)\.(outequip_|sprinter_ac_dial_|vehicle_(precondition_|climate_reserve_|cabin_temperature_|outdoor_temperature_|cabin_comfort_))|(input_number|input_select|input_boolean|timer|script|automation)\.(vehicle_(precondition|cabin|allow_cabin)|vehicle_resume_automatic_comfort))/,ids(['Cabin air',/_intake_temperature$/],['OutEquip mode','climate.outequip_ac'],['Preconditioning','sensor.vehicle_precondition_status'],['Last AC refresh',/_last_successful_state_refresh$/])),
 system('seats','Occupant comfort','Audi and BMW seat controllers, climate feedback and diagnostics.',/^(sensor|binary_sensor|number|button|switch|select)\.(audi_a8_seats_|bmw_k_can_adapter_|vehicle_seat_comfort_)|^(script|timer)\.vehicle_(allow_seat|seat_comfort)/,ids(['CAN health',/_can_health$/],['Seats present',/_seats_present$/],['Fault latch',/_fault_latched$/],['Seat firmware',/_beta_version$/])),
 system('intelligence','Vehicle intelligence','Intent, Learning, Autonomy, policy and forecast evidence.',/^(sensor|binary_sensor|automation|script|input_boolean|input_select|input_number|timer)\.vehicle_(autonomy|intent|learning|energy_permission|parked_soc|energy_above_reserve)|^automation\.sprinter_calendar_preconditioning_pilot$/,ids(['Autonomy','sensor.vehicle_autonomy_status'],['Intent','sensor.vehicle_intent_status'],['Learning','sensor.vehicle_learning_status'],['Energy permission','input_select.vehicle_energy_permission'])),
 system('connectivity','Connectivity','Starlink, network and communications health.',/^(sensor|binary_sensor|switch|button)\.(starlink_|vehicle_starlink_)|^binary_sensor\.remote_ui$/,ids(['Starlink connected','binary_sensor.vehicle_starlink_connected'],['Sleep','binary_sensor.starlink_sleep'],['Ping','sensor.starlink_ping'],['Power','sensor.starlink_power'])),
 system('chassis','Chassis & body','PSM, tire monitoring, vehicle position and body signals as equipped.',/^(sensor|binary_sensor|device_tracker)\.(psm_|vehicle_psm_|tpms_|tire_|tyre_|vehicle_gps_|vehicle_position_|vehicle_level_|vehicle_chassis_)/,ids()),
 system('utilities','Water & habitation','Water tanks, lighting, heating and other habitation devices as equipped.',/^(sensor|binary_sensor|switch|light|climate)\.(fresh_water_|grey_water_|gray_water_|black_water_|water_tank_|espar_|vehicle_light_|vehicle_water_)/,ids()),
 system('health','System health','Host resources, backups, integration updates and unclassified vehicle entities.',/^(update\.|(sensor|binary_sensor)\.(system_monitor_|backup_|raspberry_pi_))/,ids(['CPU','sensor.system_monitor_processor_use'],['Free memory','sensor.system_monitor_memory_free'],['Disk free','sensor.system_monitor_disk_free_config'],['Last backup','sensor.backup_last_successful_automatic_backup']))
];
export function vehicleReading(entity){
 if(!entity||entity.state==null||['unknown','unavailable',''].includes(String(entity.state)))return {text:'Unavailable',missing:true};
 return {text:String(entity.state)+(entity.attributes?.unit_of_measurement?' '+entity.attributes.unit_of_measurement:''),missing:false};
}
const excluded=/^(person|calendar|notify|todo|zone|weather|sun|conversation|stt|tts|event|device_tracker)\.|\.(iphone|android|phone)_/i;
export function groupVehicleStates(states,registry=[],devices=[]){
 const groups=Object.fromEntries(vehicleSystems.map(s=>[s.id,[]]));
 const byEntity=new Map(registry.map(e=>[e.entity_id,e]));
 const byDevice=new Map(devices.map(d=>[d.id,d]));
 for(const [id,e] of Object.entries(states??{})){
  const entry=byEntity.get(id),device=byDevice.get(entry?.device_id),name=device?.name_by_user||device?.name||'Vehicle helpers';
  if(excluded.test(id)&&!vehicleSystems.some(s=>s.id==='chassis'&&s.match.test(id)))continue;
  let group=vehicleSystems.find(s=>s.match.test(id));
  // Native integration identity is preferred to a particular adapter's unique name.
  if(!group&&(/elm327|obd.?ii/i.test(entry?.platform??'')||/elm327|obd.?ii|vlink/i.test(name)||/^sensor\..+_(engine_(speed|rpm|coolant_(temp|temperature))|vehicle_speed|fuel_level|dpf_.+)$/i.test(id)))group=vehicleSystems[0];
  if(!group&&/battery|bms|smartshunt|smartsolar|orion|victron/i.test(name))group=vehicleSystems[1];
  // Unclassified vehicle controllers remain discoverable; personal device data is excluded.
  if(!group&&!excluded.test(id)&&/^(sensor|binary_sensor|button|number|select|switch|climate|light|automation|script|timer|input_number|input_select|input_boolean|update)\./.test(id))group=vehicleSystems.at(-1);
  if(!group)continue;
  groups[group.id].push({id,name:e.attributes?.friendly_name||id,device:name,entity:e,...vehicleReading(e)});
 }
 for(const rows of Object.values(groups))rows.sort((a,b)=>a.device.localeCompare(b.device)||a.name.localeCompare(b.name));
 return groups;
}
export function systemSummary(system,rows,states){
 const metrics=system.metrics.map(([label,binding])=>{
  const candidates=typeof binding==='string'?[binding]:rows.filter(r=>binding.test(r.id)).map(r=>r.id);
  const id=candidates.length===1?candidates[0]:null;
  return {label,id,...(candidates.length>1?{text:'Multiple · open system',missing:true}:vehicleReading(id?states[id]:undefined)),present:id!==null&&Object.hasOwn(states,id)};
 });
 return {metrics,count:rows.length,unavailable:rows.filter(r=>r.missing).length,installed:rows.length>0};
}
// Native more-info is the interaction boundary; diagnostic operations are explicitly
// distinguished from ordinary controls. No service invocation exists in the console.
export function interactionLabel(id){
 if(/^(button|switch|number|select)\./.test(id)&&/diagnostic|beta_|capture|reset|latch|pair_|reverse|raw_bap|experimental|measuring_block/.test(id))return 'Engineering / native';
 if(/^(number|climate|switch|select|input_number|input_select|input_boolean|light|button|script|automation|timer|update)\./.test(id))return 'Native control';
 return 'Details / history';
}
