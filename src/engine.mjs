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
 return {visible,mode,speed,metrics,connection,expires};
}
