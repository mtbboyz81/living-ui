import {mergeTheme,designErrors,patchAppearance,dependencies,seatState,climateState} from './model.mjs';

// Layout definitions are independent from shared appearance. The existing schema-v1
// document is still the source for mobile cards and the shared vehicle theme.
export const interfaceProfiles=Object.freeze({
 mobile:Object.freeze({id:'mobile',label:'Mobile Dashboard',viewport:390,composition:'published-cards'}),
 developer:Object.freeze({id:'developer',label:'Developer Console',viewport:1280,composition:'workspaces',workspaces:Object.freeze(['overview','desktop','design','diagnostics'])})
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


export const desktopWidths=Object.freeze([3,4,6,8,12]);
export function desktopProfileErrors(profile){
 if(!profile||typeof profile!=='object'||Array.isArray(profile)||Object.keys(profile).sort().join(',')!=='design,spans')return ['Invalid desktop profile'];
 const errors=designErrors(profile.design);if(errors.length)return errors;
 const cards=profile.design.cards,spans=profile.spans;
 if(!spans||typeof spans!=='object'||Array.isArray(spans)||Object.keys(spans).length!==cards.length||cards.some(c=>!Object.hasOwn(spans,c.id)||!desktopWidths.includes(spans[c.id])))errors.push('Every desktop card needs a supported width');
 for(const c of cards){
  if(c.tap?.action&&c.tap.action!=='none'||c.hotspots?.some(h=>h.tap?.action&&h.tap.action!=='none'))errors.push('Desktop cards cannot define actions');
  if(c.kind==='overlay'&&c.artwork!=='builtin:van')errors.push('Only built-in artwork supported');
 }
 return errors;
}
export function desktopCardCopy(card,id=card.id){
 const copy=structuredClone(card);copy.id=id;delete copy.tap;
 for(const h of copy.hotspots??[])delete h.tap;
 delete copy.layout;return copy;
}
export function initialDesktopProfile(mobile,bindings={}){
 const cards=mobile.cards.map(c=>desktopCardCopy(c));
 const spans=Object.fromEntries(cards.map(c=>[c.id,c.kind==='seats'||c.kind==='overlay'?8:4]));
 for(const [key,label,unit,precision] of [['soc','Battery reserve','%',0],['energy','Remaining energy','kWh',2],['net','Net battery power','W',0],['solar','Solar input','W',0],['alternator','Alternator input','W',0],['engine','Engine evidence','',0],['health','Battery telemetry','',0]]){
  if(!bindings?.[key]||cards.length>=40||cards.some(c=>c.value?.entity===bindings[key]))continue;
  let id='desktop-'+key;while(cards.some(c=>c.id===id))id+='-copy';
  cards.push({id,label,kind:'surface',mode:'scalar',value:{entity:bindings[key]},unit,precision,showLabel:true});spans[id]=4;
 }
 return {design:{schemaVersion:1,theme:{},cards},spans};
}
export function resolveDesktopProfile(mobile,profile){
 const errors=desktopProfileErrors(profile);if(errors.length)throw Error(errors.join('; '));
 return {theme:mergeTheme(mobile.theme,profile.design.theme),cards:structuredClone(profile.design.cards),spans:{...profile.spans}};
}
