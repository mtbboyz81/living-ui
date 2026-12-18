// Native HA state projection only; never an equipment command or safety authority.
const engineEntity='binary_sensor.vehicle_engine_running';
const obdModes=['car_off','car_on','grace_period','out_of_range'];
export const engineSampleMaxAge=60000;
const engineFields=[
 ['speed','vehicle_speed','Speed',{'mph':1,'km/h':1/1.609344},'mph',0],
 ['rpm','engine_speed','Engine speed',{'rpm':1},'rpm',0],
 ['fuel','fuel_level','Fuel level',{'%':1},'%',0],
 ['coolant','engine_coolant_temp','Coolant',{'°F':1,'°C':1},null,0],
 ['voltage','battery_voltage','Chassis battery',{'V':1},'V',1],
 ['ambient','ambient_air_temp','Outside temperature',{'°F':1,'°C':1},null,0],
];
const stateTime=s=>Date.parse(s?.last_updated??'');
export function engineTelemetry(states={},now=Date.now(),connected=true){
 const adapters=Object.keys(states).filter(id=>/^sensor\..+_adapter_state$/.test(id)&&Array.isArray(states[id]?.attributes?.options)&&obdModes.every(v=>states[id].attributes.options.includes(v)));
 const visible=Object.hasOwn(states,engineEntity)||adapters.length>0;
 const fallbackRunning=connected&&states[engineEntity]?.state==='on';
 const fallbackStopped=connected&&states[engineEntity]?.state==='off';
 const adapterId=adapters.length===1?adapters[0]:null;
 const adapter=adapterId?states[adapterId]:null;
 const prefix=adapterId?.slice(0,-'adapter_state'.length);
 const active=connected&&adapter?.state==='car_on';
 const session=Date.parse(adapter?.last_changed??'');
 // The installed integration merges cached PID values into each coordinator result.
 // A repeated HA report is not proof of a fresh ECU reply, even while car_on.
 const fresh=s=>{
  const time=stateTime(s);
  return active&&Number.isFinite(session)&&Number.isFinite(time)&&time>=session&&time<=now+1000&&now-time<engineSampleMaxAge;
 };
 const rpmState=prefix?states[prefix+'engine_speed']:null;
 const rpm=rpmState?.attributes?.unit_of_measurement==='rpm'&&rpmState.state!=null&&String(rpmState.state).trim()!==''?Number(rpmState.state):NaN;
 const rpmCurrent=fresh(rpmState)&&Number.isFinite(rpm)&&rpm>=0;
 // Positive current-session RPM is independent evidence; Orion is only a fallback.
 // A car_on adapter without qualified RPM does not itself prove the engine running.
 const mode=rpmCurrent&&rpm>0?'running':rpmCurrent&&rpm===0?'stopped':fallbackRunning?'running':fallbackStopped&&!active?'stopped':'unknown';
 const metrics=[];let speed=null,expires=rpmCurrent?stateTime(rpmState)+engineSampleMaxAge:null;
 for(const [key,suffix,label,units,output,precision] of engineFields){
  const s=prefix?states[prefix+suffix]:null;
  const unit=s?.attributes?.unit_of_measurement;
  if(s?.state==null||String(s.state).trim()===''||!Object.hasOwn(units,unit))continue;
  const value=Number(s.state)*units[unit];
  if(!Number.isFinite(value)||(key==='fuel'&&(value<0||value>100))||(['speed','rpm','voltage'].includes(key)&&value<0))continue;
  const time=stateTime(s);
  // last_reported can advance while the adapter republishes cached values with the car off.
  // Demand current-session, recently changed data for dynamic readings; conservative on steady values.
  const current=mode==='running'&&fresh(s);
  if(current)expires=Math.min(expires??Infinity,time+engineSampleMaxAge);
  if(!current&&!['fuel','voltage'].includes(key))continue;
  if(key==='speed'&&current)speed=Math.round(value);
  metrics.push({key,label,value:Number(value.toFixed(precision)),unit:output??unit,current});
 }
 let connection= !connected?'Home Assistant disconnected':adapters.length>1?'Multiple OBD adapters':!adapter?'OBD telemetry unavailable':adapter.state==='car_on'?'OBD adapter active':adapter.state==='car_off'?'OBD parked':adapter.state==='grace_period'?'OBD entering standby':adapter.state==='out_of_range'?'OBD out of range':'OBD telemetry unavailable';
 return {visible,mode,speed,metrics,connection,expires,fuelEntity:prefix?prefix+'fuel_level':null};
}

// Presentation-only parked readiness. Do not treat republished ECU values as
// new measurements, and never display a pre-stop charging voltage as parked.
const parkedSampleMaxAge=6*60000;
const validTime=(t,now)=>Number.isFinite(t)&&t<=now;
export function parkedEngineSummary(states,telemetry,now=Date.now(),connected=true){
 if(!connected||telemetry.mode!=='stopped'||states[engineEntity]?.state!=='off')return null;
 const adapters=Object.keys(states).filter(id=>/^sensor\..+_adapter_state$/.test(id)&&Array.isArray(states[id]?.attributes?.options)&&obdModes.every(v=>states[id].attributes.options.includes(v)));
 if(adapters.length!==1||states[adapters[0]].state!=='car_off')return null;
 const adapter=states[adapters[0]],prefix=adapters[0].slice(0,-'adapter_state'.length);
 const engineStop=Date.parse(states[engineEntity].last_changed??''),adapterStop=Date.parse(adapter.last_changed??'');
 if(!validTime(engineStop,now)||!validTime(adapterStop,now))return null;
 // Conservative observed parked interval; delayed adapter standby or HA
 // state restoration may shorten the displayed interval.
 const since=Math.max(engineStop,adapterStop);
 const minutes=Math.floor((now-since)/60000);
 const hours=Math.floor(minutes/60),days=Math.floor(hours/24);
 const duration=days?days+'d '+hours%24+'h':hours?hours+'h '+minutes%60+'m':minutes+' min';
 let next=since+(minutes+1)*60000;
 const metrics=telemetry.metrics.filter(m=>m.key==='fuel');
 const sample=(id)=>{
  const s=states[id],time=Date.parse(s?.last_changed??''),raw=s?.state;
  const value=raw!=null&&String(raw).trim()!==''?Number(raw):NaN;
  // Use the last confirmed state change, not cached coordinator reports.
  // A post-engine-off sample may precede the adapter's car_off transition.
  if(s?.attributes?.unit_of_measurement!=='V'||!Number.isFinite(value)||value<=0||!validTime(time,now)||time<engineStop||now-time>=parkedSampleMaxAge)return null;
  return {time,value};
 };
 const obd=sample(prefix+'battery_voltage');
 const orionIds=Object.keys(states).filter(id=>/^sensor[.]orion[0-9]+_input_voltage$/.test(id));
 const orion=orionIds.length===1?sample(orionIds[0]):null;
 const voltage=obd??orion;
 if(voltage){
  metrics.push({key:'voltage',label:'Chassis battery',value:Number(voltage.value.toFixed(1)),unit:'V',current:true});
  next=Math.min(next,voltage.time+parkedSampleMaxAge);
 }
 // Only a changed coolant value strictly after confirmed standby qualifies.
 // Cached shutdown values and repeated reports cannot extend freshness.
 const coolant=states[prefix+'engine_coolant_temp'];
 const coolantTime=Date.parse(coolant?.last_changed??'');
 const coolantUnit=coolant?.attributes?.unit_of_measurement;
 const coolantValue=coolant?.state!=null&&String(coolant.state).trim()!==''?Number(coolant.state):NaN;
 if(['°F','°C'].includes(coolantUnit)&&Number.isFinite(coolantValue)&&validTime(coolantTime,now)&&coolantTime>since&&now-coolantTime<parkedSampleMaxAge){
  metrics.push({key:'coolant',label:'Coolant',value:Math.round(coolantValue),unit:coolantUnit,current:true});
  next=Math.min(next,coolantTime+parkedSampleMaxAge);
 }
 return {since,duration,metrics,next};
}

// Read a valid historical fuel sample from native HA Recorder; never use a
// statistic average, invalid state, or another entity as the retained value.
export function retainedFuelMetric(history,id,now=Date.now()){
 const rows=Array.isArray(history?.[id])?history[id]:[];
 let latest=null;
 for(const row of rows){
  const raw=row.s??row.state,time=row.lu??row.last_updated??row.last_changed;
  const value=raw==null||String(raw).trim()===''?NaN:Number(raw);
  const at=typeof time==='number'?time*1000:Date.parse(time??'');
  if(!Number.isFinite(value)||value<0||value>100||!validTime(at,now))continue;
  if(!latest||at>=latest.at)latest={value,at};
 }
 return latest?{key:'fuel',label:'Fuel level',value:Math.round(latest.value),unit:'%',current:false}:null;
}

// Display-only voltage bands, not a battery capacity estimate or safety policy.
export function chassisTone(value,mode){if(!Number.isFinite(value)||mode==='unknown')return 'unavailable';return value<(mode==='running'?12.5:12.0)?'critical':value<(mode==='running'?13.2:12.4)?'warning':'active';}
export function fuelTone(value){return !Number.isFinite(value)?'unavailable':value<=10?'critical':value<=20?'warning':'active';}
