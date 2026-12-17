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
  if(!group&&(/battery|bms|smartshunt|smartsolar|orion|victron/i.test(name)||/^(sensor|binary_sensor|switch)\.(shore_|vehicle_shore_|multiplus|ve_bus_|solar_|orion_|shunt_)/.test(id)))group=vehicleSystems[1];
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

// Equipment-centric presentation. These are stable semantic selectors, not private
// device IDs, commands, or a new telemetry authority. Exact aliases win; ambiguous
// suffix matches are not silently resolved.
const vcField=(label,...bindings)=>({label,bindings});
const vcGroup=(label,fields)=>({label,fields});
const vcEquipment=(id,label,icon,match,summary,sections,options={})=>({id,label,icon,match,summary,sections,...options});
const vcBattery=[
 vcField('Reserve','sensor.house_battery_soc'),vcField('Net power','sensor.house_battery_power'),vcField('Remaining energy','sensor.house_battery_remaining_energy'),
 vcField('Voltage','sensor.house_battery_voltage'),vcField('Current','sensor.house_battery_current'),vcField('Capacity','sensor.house_battery_capacity'),vcField('Temperature','sensor.house_battery_temperature')
];
const vcSolar=[vcField('Output','sensor.vehicle_solar_charging_power',/_solar_power$/),vcField('Charger state',/_(charger_state|charge_state|charging_state|charge_stage)$/),vcField('Today','sensor.vehicle_solar_energy_today','sensor.vehicle_solar_today',/_(yield_today|energy_today)$/)];
const vcOrion=[vcField('Output','sensor.vehicle_alternator_charging_power'),vcField('Input voltage',/_input_voltage$/),vcField('Charger state',/_(charger_state|charge_state|charging_state|charge_stage)$/)];
const vcStarlink=[
 vcField('Connection','binary_sensor.vehicle_starlink_connected','binary_sensor.starlink_connectivity',/_(connected|online|connectivity)$/),
 vcField('Service plan','sensor.vehicle_starlink_plan','sensor.starlink_plan','select.starlink_plan',/_(service_plan|subscription_plan|plan_name|plan)$/)
];
const vcClimate=[vcField('Cabin air','sensor.outequip_ac_intake_temperature',/_intake_temperature$/),vcField('Mode','climate.outequip_ac')];
const vcEngineState=vcField('Engine','binary_sensor.vehicle_engine_running');
export const consoleEquipment={
 energy:[
 vcEquipment('battery','House battery','battery',/^(sensor|binary_sensor)\.(house_battery_|battery\d|vehicle_battery_telemetry)/,vcBattery.slice(0,3),[
  vcGroup('Energy reserve',vcBattery),vcGroup('Battery protection',[vcField('Charge allowed','binary_sensor.house_battery_charge_allowed'),vcField('Discharge allowed','binary_sensor.house_battery_discharge_allowed'),vcField('Coldest cell','sensor.house_battery_coldest_cell'),vcField('Cell spread',/_delta_cell_voltage$/),vcField('Telemetry health','sensor.vehicle_battery_telemetry_health'),vcField('Battery health','sensor.house_battery_health')])
 ],{primary:true,cells:true}),
 vcEquipment('solar','Solar','sun',/^(sensor|binary_sensor)\.(solar\d|solar_|vehicle_solar_)/,vcSolar.slice(0,2),[
  vcGroup('Production',[...vcSolar,vcField('PV voltage',/_(pv|panel)_voltage$/),vcField('PV current',/_(pv|panel)_current$/),vcField('Output voltage',/_(battery|output)_voltage$/),vcField('Output current',/_(battery|output)_current$/),vcField('Charger error',/_charger_error$/)]),
  vcGroup('Forecast',[vcField('Remaining today','sensor.vehicle_solar_forecast_remaining_today'),vcField('Tomorrow','sensor.vehicle_solar_forecast_tomorrow')])
 ]),
 vcEquipment('alternator','Alternator','bolt',/^(sensor|binary_sensor|switch)\.(orion\d|orion_|vehicle_alternator_)/,vcOrion.slice(0,2),[vcGroup('DC–DC charging',[...vcOrion,vcField('Output voltage',/_output_voltage$/),vcField('Output current',/_output_current$/),vcField('Input current',/_input_current$/),vcField('Off reason',/_off_reason$/),vcField('Charger error',/_charger_error$/)])]),
 vcEquipment('shore','Shore power','plug',/^(sensor|binary_sensor|switch)\.(shore_|vehicle_shore_|multiplus|ve_bus_)/,[vcField('Input','sensor.vehicle_shore_charging_power',/_shore_power$/)],[
  vcGroup('Shore charger',[vcField('Input','sensor.vehicle_shore_charging_power',/_shore_power$/),vcField('Mode',/_(mode|state)$/),vcField('AC input voltage',/_ac_input_voltage$/)])
 ],{always:true,empty:'Not metered'}),
 vcEquipment('shunt','Battery monitor','cells',/^(sensor|binary_sensor)\.(smartshunt_|shunt\d|shunt_)/,[vcField('Current',/_(battery_)?current$/),vcField('Voltage',/_(battery_)?voltage$/)],[vcGroup('Independent measurements',[vcField('Current',/_(battery_)?current$/),vcField('Voltage',/_(battery_)?voltage$/),vcField('Power',/_power$/),vcField('Temperature',/_temperature$/),vcField('Alarm',/_alarm$/),vcField('Consumed capacity',/_consumed_ampere_hours$/)])]),
 ],
 engine:[
 vcEquipment('engine','Engine','engine',/^(sensor|binary_sensor)\.(vehicle_engine_|vehicle_ignition_|vehicle_obd_|obd|elm327|engine_)|_(engine_(speed|rpm|coolant_(temp|temperature))|vehicle_speed|fuel_level|ambient_air_temp|battery_voltage|adapter_state)$/, [vcEngineState],[
  vcGroup('Engine state',[vcEngineState,vcField('Engine evidence','sensor.vehicle_engine_evidence'),vcField('OBD evidence','sensor.vehicle_obd_engine_evidence')])
 ],{primary:true,obd:true}),
 vcEquipment('drivetrain','Drivetrain','car',/^(sensor|binary_sensor)\.(drivetrain_|dpf_|vehicle_transmission_)|_(transmission_(temperature|temp|gear)|dpf_(regeneration|regen)(_status|_active)?)$/, [vcField('Transmission temperature',/_transmission_(temperature|temp)$/),vcField('DPF regeneration',/_dpf_(regeneration|regen)(_status|_active)?$/)],[
  vcGroup('Verified drivetrain data',[vcField('Transmission temperature',/_transmission_(temperature|temp)$/),vcField('DPF regeneration',/_dpf_(regeneration|regen)(_status|_active)?$/)])
 ]),
 ],
 climate:[
 vcEquipment('cabin','OutEquip','thermometer',/^(climate\.outequip|(?:sensor|binary_sensor|switch|button)\.outequip_)/,vcClimate,[
  vcGroup('Cabin conditions',[...vcClimate,vcField('Outlet temperature',/_outlet_temperature$/),vcField('Fan',/_(fan_speed|fan_level)$/),vcField('Last refresh',/_last_successful_state_refresh$/)])
 ],{primary:true,climate:true}),
 vcEquipment('preconditioning','Preconditioning','calendar',/\.(vehicle_precondition_|vehicle_cabin_comfort_)/,[vcField('Status','sensor.vehicle_precondition_status')],[vcGroup('Session',[vcField('Status','sensor.vehicle_precondition_status'),vcField('Timer','timer.vehicle_precondition')])]),
 vcEquipment('dial','Cabin dial','thermometer',/\.sprinter_ac_dial_/,[vcField('Connection',/_(connected|online|status)$/)],[vcGroup('Controller',[vcField('Connection',/_(connected|online|status)$/),vcField('Firmware',/_(version|firmware_version)$/)])]),
 ],
 seats:[
 vcEquipment('front-seats','Front · Audi','seat',/\.audi_a8_seats_/,[vcField('Seats present',/_seats_present$/),vcField('CAN health',/_can_health$/)],[vcGroup('Controller',[vcField('Seats present',/_seats_present$/),vcField('CAN health',/_can_health$/),vcField('Fault latch',/_fault_latched$/),vcField('Firmware',/_beta_version$/)])],{seatFeedback:true}),
 vcEquipment('rear-seats','Rear · BMW','seat',/\.bmw_k_can_adapter_/,[vcField('Seats present',/_seats_present$/),vcField('CAN health',/_can_health$/)],[vcGroup('Controller',[vcField('Seats present',/_seats_present$/),vcField('CAN health',/_can_health$/),vcField('Fault latch',/_fault_latched$/),vcField('Firmware',/_beta_version$/)])],{seatFeedback:true}),
 ],
 connectivity:[
 vcEquipment('starlink','Starlink','wifi',/\.(starlink_|vehicle_starlink_)/,vcStarlink,[
  vcGroup('Service',vcStarlink),vcGroup('Connection quality',[vcField('Latency','sensor.starlink_ping',/_(ping|ping_latency|latency|ping_latency_ms)$/),vcField('Downlink',/_(downlink_throughput|downlink|download_speed)$/),vcField('Uplink',/_(uplink_throughput|uplink|upload_speed)$/),vcField('Obstructed',/_obstructed$/),vcField('Uptime',/_uptime$/),vcField('Packet loss',/_ping_drop_rate$/),vcField('Last restart',/_last_restart$/),vcField('Downloaded',/_download$/),vcField('Uploaded',/_upload$/)]),
  vcGroup('Power and standby',[vcField('Power','sensor.starlink_power',/_power$/),vcField('Sleep','binary_sensor.starlink_sleep',/_(sleep|sleeping)$/)])
 ],{primary:true,always:true,empty:'No Starlink telemetry'})
 ],
 intelligence:[
 vcEquipment('autonomy','Autonomy','bolt',/\.vehicle_(autonomy|energy_permission|energy_above_reserve)/,[vcField('Status','sensor.vehicle_autonomy_status'),vcField('Energy permission','input_select.vehicle_energy_permission')],[vcGroup('Decision state',[vcField('Status','sensor.vehicle_autonomy_status'),vcField('Energy permission','input_select.vehicle_energy_permission')])]),
 vcEquipment('intent','Intent','calendar',/\.vehicle_intent|\.sprinter_calendar_preconditioning_pilot/,[vcField('Status','sensor.vehicle_intent_status')],[vcGroup('Current intent',[vcField('Status','sensor.vehicle_intent_status')])]),
 vcEquipment('learning','Learning','cells',/\.vehicle_learning/,[vcField('Status','sensor.vehicle_learning_status')],[vcGroup('Learning',[vcField('Status','sensor.vehicle_learning_status')])]),
 ],
 chassis:[
 vcEquipment('psm','Body controller','car',/\.(psm_|vehicle_psm_|vehicle_chassis_)/,[vcField('Status',/_(connected|status)$/)],[vcGroup('Controller',[vcField('Status',/_(connected|status)$/)])]),
 vcEquipment('tires','Tire monitoring','car',/\.(tpms_|tire_|tyre_)/,[],[],{sensorList:true}),
 vcEquipment('position','Position & level','car',/\.(vehicle_gps_|vehicle_position_|vehicle_level_)/,[],[],{sensorList:true}),
 ],
 utilities:[
 vcEquipment('water','Water','cells',/\.(fresh_water_|grey_water_|gray_water_|black_water_|water_tank_|vehicle_water_)/,[],[],{sensorList:true}),
 vcEquipment('lighting','Lighting','light',/\.vehicle_light_/,[],[],{sensorList:true}),
 vcEquipment('heater','Heater','flame',/\.espar_/,[],[],{sensorList:true}),
 ],
 health:[
 vcEquipment('host','Home Assistant','cells',/\.(system_monitor_|raspberry_pi_)/,[vcField('CPU','sensor.system_monitor_processor_use'),vcField('Free memory','sensor.system_monitor_memory_free')],[vcGroup('Host resources',[vcField('CPU','sensor.system_monitor_processor_use'),vcField('Free memory','sensor.system_monitor_memory_free'),vcField('Disk free','sensor.system_monitor_disk_free_config')])]),
 vcEquipment('backup','Backups','check',/\.backup_/,[vcField('Last backup','sensor.backup_last_successful_automatic_backup')],[vcGroup('Recovery',[vcField('Last backup','sensor.backup_last_successful_automatic_backup')])]),
 ],
};
export const consoleSystemOrder=['energy','connectivity','engine','climate','seats','intelligence','chassis','utilities','health'];
export const consoleSystemIcons={energy:'bolt',engine:'engine',climate:'thermometer',seats:'seat',connectivity:'wifi',intelligence:'calendar',chassis:'car',utilities:'light',health:'check'};
export function equipmentRows(equipment,rows){
 return rows.filter(r=>equipment.match.test(r.id)||equipment.id==='battery'&&/bms|wattcycle/i.test(r.device)||equipment.id==='solar'&&/smartsolar|mppt/i.test(r.device)||equipment.id==='alternator'&&/orion/i.test(r.device)||equipment.id==='shunt'&&/smartshunt/i.test(r.device)||equipment.id==='engine'&&/obd|vlink|elm327/i.test(r.device));
}
export function consoleReading(entity,label){
 if(!entity||entity.state==null||['unknown','unavailable',''].includes(String(entity.state)))return {text:'Unavailable',missing:true};
 const raw=String(entity.state),unit=entity.attributes?.unit_of_measurement??'';
 if(raw==='on'||raw==='off'){
  const on=raw==='on';
  const labels=label==='Connection'?['Online','Offline']:label==='Engine'?['Running','Stopped']:label.endsWith('allowed')?['Allowed','Blocked']:null;
  return {text:labels?labels[on?0:1]:on?'On':'Off',missing:false,active:on};
 }
 const value=raw.trim()===''?NaN:Number(raw);
 if(Number.isFinite(value)){
  const precision=unit==='V'?(/cell/i.test(label)?3:2):['A','kWh','mV','GB'].includes(unit)?1:unit==='Mbit/s'?2:0;
  return {text:Number(value.toFixed(precision)).toLocaleString('en-US',{maximumFractionDigits:precision})+(unit?' '+unit:''),missing:false,value};
 }
 const text=raw.replaceAll('_',' ');
 return {text:text.length?text[0].toUpperCase()+text.slice(1):'Unavailable',missing:false};
}
export function resolveConsoleField(field,rows,states){
 for(const binding of field.bindings){
  const ids=typeof binding==='string'?(Object.hasOwn(states,binding)?[binding]:[]):rows.filter(r=>binding.test(r.id)).map(r=>r.id);
  if(ids.length>1)return {label:field.label,id:null,text:'Multiple devices',missing:true,present:true};
  if(ids.length===1)return {label:field.label,id:ids[0],...consoleReading(states[ids[0]],field.label),present:true};
 }
 return {label:field.label,id:null,text:'Unavailable',missing:true,present:false};
}
export function consoleEquipmentView(equipment,rows,states,obd=null){
 const own=equipmentRows(equipment,rows),field=f=>resolveConsoleField(f,own,states);
 let summary=equipment.summary.map(field),sections=equipment.sections.map(s=>({label:s.label,metrics:s.fields.map(field).filter(m=>m.present||equipment.id==='starlink'&&m.label==='Service plan')}));
 if(equipment.obd&&obd){
  const mapped=obd.metrics.map(m=>({label:m.label,text:m.value+' '+m.unit+(m.current?'':' · last known'),missing:false,present:true,id:null,key:m.key,value:m.value}));
  // Never treat retained raw RPM/speed as a current reading on this surface.
  summary=[{label:'Engine',text:obd.mode==='running'?'Running':obd.mode==='stopped'?'Stopped':'Status unavailable',missing:obd.mode==='unknown',active:obd.mode==='running',present:true},...mapped.filter(m=>['speed','rpm','fuel'].includes(m.key)).slice(0,2)];
  sections=[{label:'OBD telemetry',metrics:mapped},...sections]; 
 }
 if(equipment.climate){
  const e=states['climate.outequip_ac'];const a=e?.attributes;
  if(a&&a.state_fresh!==false&&Number.isFinite(Number(a.temperature))&&a.temperature!=null&&String(a.temperature).trim()!==''){
   sections[0].metrics.push({label:'Set temperature',text:Number(a.temperature).toFixed(0)+'°',id:'climate.outequip_ac',present:true,missing:false});
  }
  if(a?.state_fresh===false){summary=summary.map(m=>({...m,text:'Stale',missing:true}));sections=sections.map(s=>({...s,metrics:s.metrics.map(m=>({...m,text:'Stale · '+m.text,missing:true}))}));}
 }
 if(equipment.id==='battery'){
  const health=field(vcField('Protection status','sensor.house_battery_health'));
  if(health.present&&!health.missing&&!/^(healthy|normal|ok)$/i.test(health.text))summary.push(health);
 }
 if(equipment.cells){
  const cells=own.filter(r=>/^sensor\./.test(r.id)&&/_(cell_\d+_voltage|cell_voltage_\d+|cell\d+_voltage)$/.test(r.id));
  if(cells.length)sections.push({label:'Cell voltages',metrics:cells.map(r=>({label:r.name,id:r.id,...consoleReading(r.entity,r.name)}))});
 }
 if(equipment.seatFeedback){
  const feedback=own.filter(r=>/^sensor\./.test(r.id)&&/_(seat|surface|backrest|cushion)_?(temperature|temp)$|_(heat|vent)_level$/.test(r.id));
  if(feedback.length)sections.push({label:'Seat feedback',metrics:feedback.map(r=>({label:r.name,id:r.id,...consoleReading(r.entity,r.name)}))});
 }
 if(equipment.sensorList){
  const metrics=own.filter(r=>/^(sensor|binary_sensor)\./.test(r.id)).map(r=>({label:r.name,id:r.id,...consoleReading(r.entity,r.name)}));
  summary=metrics.filter(m=>!m.missing).slice(0,2);if(metrics.length)sections.push({label:'Measurements',metrics});
 }
 const installed=own.length>0||summary.some(m=>m.id!==null&&m.present);
 const plan=m=>equipment.id==='starlink'&&m.label==='Service plan'&&!m.present?{...m,text:'Not exposed'}:m;
 return {summary:summary.filter(m=>m.present!==false||equipment.id==='starlink'&&m.label==='Service plan').map(plan),sections:sections.filter(s=>s.metrics.length).map(s=>({...s,metrics:s.metrics.map(plan)})),installed,count:own.length,connection:equipment.obd?obd?.connection:null};
}
