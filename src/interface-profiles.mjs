import {mergeTheme,designErrors,patchAppearance,dependencies,seatState,climateState} from './model.mjs';

// Layout definitions are independent from shared appearance. The existing schema-v1
// document is still the source for mobile cards and the shared vehicle theme.
export const interfaceProfiles=Object.freeze({
 mobile:Object.freeze({id:'mobile',label:'Mobile Dashboard',viewport:390,composition:'published-cards'}),
 developer:Object.freeze({id:'developer',label:'Developer Console',viewport:1280,composition:'workspaces',workspaces:Object.freeze(['overview','design','diagnostics'])})
});
export function resolveInterfaceProfile(design,id,themeOverride={}){
 const profile=Object.hasOwn(interfaceProfiles,id)?interfaceProfiles[id]:null;if(!profile)throw Error('Unknown interface profile');
 if(designErrors(design).length)throw Error('Invalid published design');
 // Validate sparse overrides before resolving, without mutating the saved document.
 const theme=mergeTheme(design.theme,patchAppearance({},themeOverride));
 return {...profile,theme,cards:id==='mobile'?structuredClone(design.cards):[]};
}
export function editAppearanceDraft(design,cardId,patch,clear=[]){
 const next=structuredClone(design);
 const target=cardId?next.cards.find(c=>c.id===cardId):next;
 if(!target)throw Error('Unknown card');
 target.theme=patchAppearance(target.theme??{},patch,clear);
 const errors=designErrors(next);if(errors.length)throw Error(errors.join('; '));
 return next;
}
export function diagnosticRows(design,bindings,states){
 const ids=new Set([...design.cards.flatMap(dependencies),...Object.values(bindings??{}),
  ...Object.keys(states??{}).filter(id=>/^(update|automation)\./.test(id))]);
 return [...ids].sort().map(id=>{
  const e=states?.[id],raw=e?.state;
  return {id,name:e?.attributes?.friendly_name??id,state:raw==null?'Not present':String(raw),
   unit:e?.attributes?.unit_of_measurement??'',updated:e?.last_updated??null,
   missing:raw==null||['unknown','unavailable',''].includes(raw)};
 });
}
export function comfortSummary(design,states){
 const climate=design.cards.filter(c=>c.kind==='climate').map(c=>({label:c.label,...climateState(c,states),fresh:states?.[c.climateEntity]?.attributes?.state_fresh!==false}));
 const seats=design.cards.filter(c=>c.kind==='seats').flatMap(c=>Object.entries(c.seats).map(([key,binding])=>({key,...seatState(binding,states)})));
 return {climate,seats};
}
// Simulations use the actual bound entity IDs but never change real state.
export function previewStates(design,bindings,live,scene){
 if(scene==='live'){
  const ids=new Set([...design.cards.flatMap(dependencies),...Object.values(bindings??{}),'weather.home','sensor.vehicle_precondition_status','timer.vehicle_precondition','script.vehicle_precondition_toggle']);
  return structuredClone(Object.fromEntries([...ids].filter(id=>Object.hasOwn(live??{},id)).map(id=>[id,live[id]])));
 }
 if(!['parked','charging','low','unavailable'].includes(scene))throw Error('Unknown preview scenario');
 const states={};
 const set=(id,state,attrs={})=>{if(id)states[id]={state:String(state),attributes:{...attrs}};};
 const missing=scene==='unavailable';
 const soc=scene==='low'?15:72,net=scene==='charging'?480:-28;
 for(const [key,id] of Object.entries(bindings??{})){
  const values={soc:[soc,'%'],net:[net,'W'],energy:[soc*0.04,'kWh'],capacity:[314,'Ah'],voltage:[13.2,'V'],current:[net/13.2,'A'],temperature:[55,'°F'],solar:[scene==='charging'?510:0,'W'],alternator:[0,'W'],charge_today:[1.6,'kWh'],discharge_today:[.5,'kWh'],solar_today:[1.5,'kWh'],solar_remaining:[.6,'kWh'],solar_tomorrow:[1.8,'kWh'],cell_delta:[8,'mV']};
  if(values[key])set(id,missing?'unavailable':values[key][0],{unit_of_measurement:values[key][1]});
  else set(id,missing?'unavailable':({health:'fresh',engine:'likely_stopped',charge_allowed:'on',accounting:'available'})[key]??'unknown');
 }
 for(const c of design.cards){
  if(c.kind==='climate'){set(c.climateEntity,missing?'unavailable':'heat',{current_temperature:missing?null:64,temperature:missing?null:68,min_temp:60,max_temp:86,target_temp_step:1,supported_features:1,hvac_modes:['heat','cool','off'],state_fresh:!missing,command_pending:false});}
  else if(c.kind==='seats')for(const b of Object.values(c.seats)){
   set(b.heat,missing?'unavailable':0);set(b.vent,missing?'unavailable':0);set(b.target,missing?'unavailable':0);set(b.heatFresh,missing?'off':'on');set(b.ventFresh,missing?'off':'on');set(b.fault,missing?'unavailable':'off');
  }else{
   if(c.fill&&!states[c.fill.entity])set(c.fill.entity,missing?'unavailable':soc);
   if(c.value&&!states[c.value.entity])set(c.value.entity,missing?'unavailable':net);
   if(c.activity&&!states[c.activity.entity])set(c.activity.entity,missing?'unavailable':'off');
  }
 }
 set('weather.home',missing?'unavailable':'sunny',{temperature:46,temperature_unit:'°F'});
 set('sensor.vehicle_precondition_status',missing?'unavailable':'idle',{can_start:!missing});
 set('timer.vehicle_precondition',missing?'unavailable':'idle');
 set('script.vehicle_precondition_toggle',missing?'unavailable':'off');
 return states;
}
