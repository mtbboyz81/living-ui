// The design contract is shared by the studio, Home Assistant and MCP.
export const VERSION = '0.2.0-beta.1';
export const palette = { background:'#11161c', surface:'#35414c', text:'#f0f4f7', muted:'#aebbc7', reserve:'#879dad', charging:'#83c9a3', discharging:'#aab9c7', cooling:'#80b8e0', heating:'#d5a17b', warning:'#e2bd79', critical:'#ef8181', unavailable:'#788692', light:'#d8bb7c', active:'#83c9a3' };
// Reserved control locations in the 360 × 634 floor artwork. Names are stable design IDs.
export const spatialSlots=Object.freeze({
  'console-1':Object.freeze([180,47]),'console-2':Object.freeze([180,111]),'console-3':Object.freeze([180,175]),
  'door-1':Object.freeze([270,235]),'door-2':Object.freeze([270,295]),
  'rear-1':Object.freeze([180,357]),'rear-2':Object.freeze([180,425])
});
export const spatialMinWidth=270;
export function spatialPlacement(slot,width){
  if(!Object.hasOwn(spatialSlots,slot)&&slot!=='dashboard')throw Error('Unknown spatial slot');
  if(!Number.isFinite(width)||width<spatialMinWidth)return {region:'tray'};
  if(slot==='dashboard')return {region:'dashboard'};
  const [x,y]=spatialSlots[slot];return {region:'floor',x:x/360*100,y:y/634*100};
}
export const defaultTheme = { palette, material:'glass', texture:'topographic', texturePlacement:'fill', textureOpacity:0.13, textureScale:1, opacity:0.72, fillOpacity:0.66, radius:16, edgeWidth:1, edgeGlow:0.12, depth:'inset', shadow:0.45, highlight:0.20, density:'standard', fontSize:28, fontWeight:550, padding:14, detailTextureStrength:.16, iconScale:1, iconStroke:1.65, preconditionX:50, preconditionY:8.05, preconditionWidth:18, preconditionHeight:10, preconditionIconScale:1, preconditionIdleContrast:.85, preconditionEdgeContrast:.25, preconditionFaceLift:.16, preconditionIdleStroke:2, preconditionIdleIcon:'thermometer', preconditionSlot:'console-3', seatIdleTint:.18, seatSelectedTint:.30, seatBorderMode:'selected-only', popupLabelSize:14, popupTitleSize:19, popupValueSize:19, popupEdgeWidth:1.25, popupEdgeContrast:.32, popupRadius:20, popupHighlightStrength:.45, popupShadowStrength:.55, popupBottomGap:12, popupClimateIdleTint:.18, popupClimateSelectedTint:.30, popupPowerEnergyLayout:'rows', popupAmbientStyle:'segments', popupSegmentTextureStrength:.5, popupBevelStrength:1, popupMaxWidth:460, popupSideGap:8, popupHeaderGap:8, popupSectionGap:16, popupTitleWeight:600, popupCloseSize:44, popupCloseContrast:.25, buttonDisabledOpacity:.45, metricSurfaceOpacity:.25 };
export const presets = {
  'Smoked glass': defaultTheme,
  'Brushed titanium': {...defaultTheme,material:'metal',texture:'brushed',opacity:1,depth:'raised',palette:{...palette,surface:'#505d68',reserve:'#95a9b5'},highlight:0.32},
  'Graphite ceramic': {...defaultTheme,material:'matte',texture:'grain',opacity:1,depth:'flat',palette:{...palette,surface:'#292e35'},edgeGlow:0,highlight:0.08},
  'Warm interior': {...defaultTheme,material:'glass',texture:'grain',palette:{...palette,background:'#1a1715',surface:'#50443a',reserve:'#b5a089'},edgeGlow:0.08},
  'Midnight blue': {...defaultTheme,material:'glass',texture:'topographic',palette:{...palette,background:'#101923',surface:'#283d51',reserve:'#81a7c1'}}
};
const enumOf=(...values)=>({type:'string',enum:values});
const num=(minimum,maximum)=>({type:'number',minimum,maximum});
const str={type:'string',minLength:1,maxLength:180};
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const paletteSchema=obj(Object.fromEntries(Object.keys(palette).map(k=>[k,color])));
// The same sparse data contract serves every registered accessory button. IDs are
// renderer-owned; adding a configuration entry never adds an action or a device.
export const spatialControlSchema=obj({slot:enumOf('dashboard',...Object.keys(spatialSlots)),offsetX:num(-25,25),offsetY:num(-15,15),width:num(10,40),height:num(24,64),iconSize:num(12,36),iconStroke:num(1,3),idleContrast:num(0,1),idleTint:num(0,.5),activeTint:num(0,.65),edgeContrast:num(.1,1),glow:num(0,.6),radius:num(4,24)});
const spatialControlKey='^[a-z][a-z0-9_-]{0,31}palette:paletteSchema,material:enumOf('glass','metal','matte'),texture:enumOf('none','topographic','brushed','grain','weave','frosted'),texturePlacement:enumOf('fill','background','both'),textureOpacity:num(0,0.5),textureScale:num(0.5,3),opacity:num(0.2,1),fillOpacity:num(0.15,1),radius:num(0,40),edgeWidth:num(0,4),edgeGlow:num(0,0.5),depth:enumOf('flat','raised','inset'),shadow:num(0,1),highlight:num(0,0.5),density:enumOf('compact','standard','large'),fontSize:num(14,40),fontWeight:num(400,800),padding:num(4,24),detailTextureStrength:num(0,1),iconScale:num(.75,1.5),iconStroke:num(1,3),preconditionX:num(35,65),preconditionY:num(5,10),preconditionWidth:num(12,24),preconditionHeight:num(7,14),preconditionIconScale:num(.75,1.5),preconditionIdleContrast:num(0,1),preconditionEdgeContrast:num(0,1),preconditionFaceLift:num(0,.5),preconditionIdleStroke:num(1,3),preconditionIdleIcon:enumOf('thermometer','power','calendar'),preconditionSlot:enumOf('dashboard',...Object.keys(spatialSlots)),seatIdleTint:num(0,.5),seatSelectedTint:num(0,.65),seatBorderMode:enumOf('selected-only','all'),popupLabelSize:num(12,20),popupTitleSize:num(16,26),popupValueSize:num(16,28),popupEdgeWidth:num(.5,3),popupEdgeContrast:num(.1,.8),popupRadius:num(8,32),popupHighlightStrength:num(0,1),popupShadowStrength:num(0,1),popupBottomGap:num(4,24),popupClimateIdleTint:num(0,.5),popupClimateSelectedTint:num(0,.65),popupPowerEnergyLayout:enumOf('rows','tiles'),popupAmbientStyle:enumOf('segments','plain'),popupSegmentTextureStrength:num(0,1),popupBevelStrength:num(0,1),segmentEdgeWidth:num(.5,3),segmentEdgeContrast:num(.1,.8),segmentRadius:num(4,32),segmentPadding:num(6,24),segmentGap:num(4,20),buttonEdgeWidth:num(.5,3),buttonEdgeContrast:num(.1,.8),buttonRadius:num(4,24),buttonMinHeight:num(44,68),buttonTextureStrength:num(0,1),buttonIdleTint:num(0,.5),buttonSelectedTint:num(0,.65),selectedEdgeWidth:num(.5,4),selectedEdgeContrast:num(.3,1),buttonIconScale:num(.75,1.5),statusTextSize:num(12,20),statusPendingOpacity:num(.35,1),readingScale:num(.85,1.2),popupMaxWidth:num(320,640),popupSideGap:num(4,24),popupHeaderGap:num(4,20),popupSectionGap:num(8,28),popupTitleWeight:num(400,800),popupCloseSize:num(44,56),popupCloseContrast:num(.1,.8),buttonDisabledOpacity:num(.3,.65),metricSurfaceOpacity:num(0,.5),preconditionFaceShadow:num(0,1)});
const binding=obj({entity:{type:'string',pattern:'^[a-z_][a-z0-9_]*\\.[a-z0-9_]+$'},attribute:str},['entity']);
const action=obj({action:enumOf('none','more-info','navigate'),entity:binding.properties.entity,path:{type:'string',pattern:'^(#[-a-zA-Z0-9_]+|/[a-zA-Z0-9_/#.-]*)$'}},['action']);
const hotspot=obj({id:str,label:str,x:num(0,100),y:num(0,100),binding,kind:enumOf('dot','chip'),role:enumOf('active','heating','cooling','light','charging'),tap:action},['id','label','x','y','binding']);
export const seatKeys = ['driver','passenger','secondLeft','secondCenter','thirdLeft','thirdRight'];
const seatEntity = binding.properties.entity;
const seatConfig = obj({
  heat:seatEntity, vent:seatEntity, source:enumOf('request','feedback'), step:{type:'integer',enum:[1,2]},
  heatFresh:seatEntity, ventFresh:seatEntity, target:seatEntity, fault:seatEntity
},['heat','vent','source']);
const seatMap = obj(Object.fromEntries(seatKeys.map(key=>[key,seatConfig])));
export const cardSchema=obj({id:{type:'string',pattern:'^[a-z][a-z0-9_-]{0,63}$'},label:str,layout:obj({columns:{type:'integer',enum:[6,12]}},['columns']),kind:enumOf('surface','chip','dot','overlay','climate','seats'),seats:seatMap,climateEntity:{type:'string',pattern:'^climate\\.[a-z0-9_]+$'},mode:enumOf('proportional','scalar','binary','directional','discrete'),fill:binding,value:binding,activity:binding,role:enumOf('reserve','active','cooling','heating','light'),unit:{type:'string',maxLength:12},precision:{type:'integer',minimum:0,maximum:2},min:num(-1000000,1000000),max:num(-1000000,1000000),low:num(0,100),critical:num(0,100),deadband:num(0,1000),showLabel:{type:'boolean'},showValue:{type:'boolean'},direction:enumOf('horizontal','vertical','radial'),icon:enumOf('battery','thermometer','light','wifi','seat','dot','none'),tap:action,theme:themeSchema,artwork:{type:'string',pattern:'^(builtin:van|/local/[a-zA-Z0-9_/.-]+\\.(svg|webp|png|jpg|jpeg))$'},hotspots:{type:'array',maxItems:40,items:hotspot}},['id','label','kind']);
export const designSchema=obj({schemaVersion:{type:'integer',enum:[1]},theme:themeSchema,cards:{type:'array',minItems:1,maxItems:40,items:cardSchema}},['schemaVersion','theme','cards']);
export function validate(schema,value,path='$') {
  const errors=[]; const visit=(s,v,p)=>{
    if(s.enum&&!s.enum.includes(v))errors.push(`${p}: expected one of ${s.enum.join(', ')}`);
    if(s.type==='object') {if(!v||typeof v!=='object'||Array.isArray(v)){errors.push(`${p}: expected object`);return;} if(Object.keys(v).length>(s.maxProperties??Infinity))errors.push(`${p}: too many properties`); for(const k of s.required||[])if(!Object.hasOwn(v,k))errors.push(`${p}.${k}: required`);for(const [k,x] of Object.entries(v)){const child=Object.hasOwn(s.properties??{},k)?s.properties[k]:Object.entries(s.patternProperties??{}).find(([pattern])=>new RegExp(pattern).test(k))?.[1];if(!child){errors.push(`${p}.${k}: unknown property`);continue;}visit(child,x,`${p}.${k}`);}}
    if(s.type==='array'){if(!Array.isArray(v)){errors.push(`${p}: expected array`);return;}if(v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))errors.push(`${p}: invalid length`);v.forEach((x,i)=>visit(s.items,x,`${p}[${i}]`));}
    if(s.type==='number'||s.type==='integer'){if(typeof v!=='number'||!Number.isFinite(v)||(s.type==='integer'&&!Number.isInteger(v))||v<(s.minimum??-Infinity)||v>(s.maximum??Infinity))errors.push(`${p}: invalid number`);}
    if(s.type==='string'&&(typeof v!=='string'||v.length<(s.minLength??0)||v.length>(s.maxLength??Infinity)||(s.pattern&&!new RegExp(s.pattern).test(v))))errors.push(`${p}: invalid string`);
    if(s.type==='boolean'&&typeof v!=='boolean')errors.push(`${p}: expected boolean`);
  };visit(schema,value,path);return errors;
}
export function cardErrors(c){const e=validate(cardSchema,c);if(e.length)return e;
  if(c.kind==='seats'){
    if(!c.seats)e.push('seats requires a seat map');
    if(c.tap||c.hotspots||c.climateEntity)e.push('seats is read-only');
    return e;
  }
  if(c.seats)e.push('seat map requires kind seats');
  if(c.kind==='overlay'){if(!c.artwork||!c.hotspots)e.push('overlay needs artwork and hotspots');if(new Set((c.hotspots||[]).map(h=>h.id)).size!==(c.hotspots||[]).length)e.push('duplicate hotspot IDs');}else if(c.kind==='climate'){if(!c.climateEntity)e.push('climate card requires climateEntity');}else if(!c.fill&&!c.value&&!c.activity)e.push('card needs at least one binding');if(c.kind!=='climate'&&c.mode==='proportional'&&!c.fill)e.push('proportional mode needs fill');if((c.max??100)<=(c.min??0))e.push('max must exceed min');if((c.critical??10)>(c.low??20))e.push('critical must not exceed low');for(const a of [c.tap,...(c.hotspots||[]).map(h=>h.tap)].filter(Boolean)){if(a.action==='navigate'&&(!a.path||a.path.startsWith('//')))e.push('navigate requires a local path');if(a.action==='more-info'&&!a.entity&&!c.value&&!c.fill&&!c.activity&&!c.climateEntity)e.push('more-info requires entity');}return e;}
export function designErrors(d){let e=validate(designSchema,d);if(e.length)return e;for(const c of d.cards)e.push(...cardErrors(c).map(x=>`${c.id}: ${x}`));if(new Set(d.cards.map(c=>c.id)).size!==d.cards.length)e.push('duplicate card IDs');return e;}
// Sparse appearance-only edits preserve inherited defaults, and clear restores inheritance.
export function patchAppearance(theme={},patch={},clear=[]){
  const errors=validate(themeSchema,patch);if(errors.length)throw Error(errors.join('; '));
  const next=structuredClone(theme);for(const key of clear){
    if(typeof key!=='string')throw Error('Invalid appearance reset');
    if(Object.hasOwn(themeSchema.properties,key)){delete next[key];continue;}
    const [root,id,field,...rest]=key.split('.');
    if(root!=='spatialControls'||!id||!new RegExp(spatialControlKey).test(id)||rest.length||(field!==undefined&&!Object.hasOwn(spatialControlSchema.properties,field)))throw Error('Unknown appearance property: '+key);
    if(Object.hasOwn(next.spatialControls??{},id)){
      if(field===undefined)delete next.spatialControls[id];else delete next.spatialControls[id][field];
    }
  }
  for(const [key,value] of Object.entries(patch))next[key]=key==='palette'?{...next.palette,...value}:key==='spatialControls'?mergeSpatialControls(next.spatialControls,value):value;
  const mergedErrors=validate(themeSchema,next);if(mergedErrors.length)throw Error(mergedErrors.join('; '));
  return next;
}
// Optional group tokens fall back to the existing theme, not a second competing palette.
export function appearanceGroupDefaults(t){
 return {segmentEdgeWidth:t.popupEdgeWidth,segmentEdgeContrast:t.popupEdgeContrast,segmentRadius:Math.max(4,t.radius*.65),segmentPadding:t.padding,segmentGap:Math.max(6,Math.round(t.padding*.8)),buttonEdgeWidth:t.popupEdgeWidth,buttonEdgeContrast:t.popupEdgeContrast,buttonRadius:Math.max(4,t.radius*.65),buttonMinHeight:44,buttonTextureStrength:t.popupSegmentTextureStrength,buttonIdleTint:t.popupClimateIdleTint,buttonSelectedTint:t.popupClimateSelectedTint,selectedEdgeWidth:t.popupEdgeWidth,selectedEdgeContrast:1,buttonIconScale:1,statusTextSize:t.popupLabelSize,statusPendingOpacity:1,readingScale:1,preconditionFaceShadow:t.shadow};
}
export function mergeSpatialControls(a={},b={}){
 return Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].map(id=>[id,{...(Object.hasOwn(a,id)?a[id]:{}),...(Object.hasOwn(b,id)?b[id]:{})}]));
}
export function mergeTheme(...themes){return themes.reduce((a,b)=>({...a,...b,palette:{...a.palette,...b?.palette},...((a.spatialControls||b?.spatialControls)?{spatialControls:mergeSpatialControls(a.spatialControls,b?.spatialControls)}:{})}),structuredClone(defaultTheme));}
// Legacy preconditioning settings remain authoritative until a field is overridden.
// Width is % of floor width; height/iconSize are pixels. Offsets are % of floor dimensions.
export function resolveSpatialControl(theme,id){
 const t=theme,legacy=id==='precondition',engine=id==='engine';
 const base={slot:legacy?t.preconditionSlot:engine?'dashboard':'console-1',offsetX:legacy&&t.preconditionSlot==='dashboard'?t.preconditionX-50:0,offsetY:legacy&&t.preconditionSlot==='dashboard'?t.preconditionY-8.05:engine?-2.55:0,width:legacy?t.preconditionWidth:engine?28:16,height:null,iconSize:null,iconStroke:legacy?t.preconditionIdleStroke:t.iconStroke,idleContrast:legacy?t.preconditionIdleContrast:0,idleTint:legacy?t.preconditionFaceLift:0,activeTint:0,edgeContrast:legacy?(t.buttonEdgeContrast??t.preconditionEdgeContrast):.48,glow:engine?.28:.30,radius:t.buttonRadius??Math.max(4,t.radius*.5)};
 const common=t.spatialControls?.defaults??{},specific=Object.hasOwn(t.spatialControls??{},id)?t.spatialControls[id]:{};
 const config={...base,...common,...specific};
 // Legacy absolute dashboard coordinates apply only to the legacy slot unless explicitly overridden.
 if(config.slot!==base.slot){if(common.offsetX===undefined&&specific.offsetX===undefined)config.offsetX=0;if(common.offsetY===undefined&&specific.offsetY===undefined)config.offsetY=0;}
 return {...config,id,legacy,engine,widthCustom:common.width!==undefined||specific.width!==undefined,legacyHeight:t.preconditionHeight,legacyIconScale:t.preconditionIconScale*t.iconScale*(t.buttonIconScale??1)};
}
export function spatialControlGeometry(control,width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<spatialMinWidth||height<=0)return {region:'tray',width:control.widthCustom?Math.max(44,Math.min(114,width*control.width/100||44)):control.engine?96:48,height:Math.max(44,control.height??36),faceHeight:control.height??36,iconSize:control.iconSize??(control.engine?23:20)};
 const p=spatialPlacement(control.slot,width);
 const bound=(v,a,b)=>Math.min(b,Math.max(a,v));
 const w=control.widthCustom?bound(width*control.width/100,44,Math.min(width,160)):control.engine?bound(width*.28,88,114):control.legacy?bound(width*control.width/100,control.slot==='dashboard'?48:44,control.slot==='dashboard'?160:width*.19):bound(width*control.width/100,44,114);
 const faceHeight=control.height??(control.legacy?bound(width*control.legacyHeight/100,29,40):36);
 const h=Math.max(44,faceHeight);
 const iconSize=control.iconSize??(control.legacy?bound(width*.06*control.legacyIconScale,16*control.legacyIconScale,24*control.legacyIconScale):23);
 const x=width*((p.region==='dashboard'?50:p.x)+control.offsetX)/100;
 const rawY=height*((p.region==='dashboard'?8.05:p.y)+control.offsetY)/100;
 const y=p.region==='dashboard'?bound(rawY,h/2,Math.max(h/2,height*.126-h/2)):rawY;
 return {region:p.region,x,y,width:w,height:h,faceHeight,iconSize};
}
// Reserve actual seat artwork touch regions and earlier registered buttons.
export function resolveSpatialLayout(controls,width,height,seats=[]){
 const occupied=seats.map(([x,y])=>({x:x/360*width,y:y/634*height,width:Math.max(44,width*.215),height:Math.max(44,height*.186)}));
 const slots=new Set();
 return controls.map(control=>{
  const g=spatialControlGeometry(control,width,height);
  if(g.region==='tray')return g;
  const overlap=occupied.some(b=>Math.abs(g.x-b.x)<(g.width+b.width)/2&&Math.abs(g.y-b.y)<(g.height+b.height)/2);
  if(slots.has(control.slot)||overlap||g.x-g.width/2<0||g.x+g.width/2>width||g.y-g.height/2<0||g.y+g.height/2>height)return {...g,region:'tray'};
  slots.add(control.slot);occupied.push(g);return g;
 });
}
export function readBinding(binding,states){if(!binding)return {ok:false,raw:null};const s=states?.[binding.entity];if(!s||['unknown','unavailable'].includes(s.state))return {ok:false,raw:null};const raw=binding.attribute?s.attributes?.[binding.attribute]:s.state;return {ok:raw!==undefined&&raw!==null&&raw!==''&&!['unknown','unavailable'].includes(raw),raw};}
export const numeric=r=>r.ok&&typeof r.raw!=='boolean'&&String(r.raw).trim()!==''&&Number.isFinite(Number(r.raw))?Number(r.raw):null;
export const active=r=>r.ok&&!['off','idle','0','false','disconnected','not_home','standby'].includes(String(r.raw).toLowerCase());
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function derive(c,states){const f=readBinding(c.fill,states),v=readBinding(c.value,states),a=readBinding(c.activity,states),fn=numeric(f),vn=numeric(v),an=numeric(a);const mode=c.mode||'scalar';const direction=mode==='directional'||(mode==='proportional'&&c.role==='reserve');const rate=direction?(c.activity?an:vn):null;const pct=fn===null?null:clamp((fn-(c.min??0))*100/((c.max??100)-(c.min??0)),0,100);let status='inactive';if(c.fill&&fn===null||c.value&&!v.ok||c.activity&&!a.ok||direction&&rate===null)status='unavailable';else if(direction)status=rate>(c.deadband??5)?'charging':rate<-(c.deadband??5)?'discharging':'inactive';else if(c.activity?active(a):c.value?active(v):fn>0)status='active';const reserve=c.role==='reserve';const severity=reserve&&pct!==null?(pct<=(c.critical??10)?'critical':pct<=(c.low??20)?'warning':null):null;let value='—';if(v.ok){if(vn!==null){const n=Math.abs(vn)<(direction?(c.deadband??5):0)?0:vn;value=(direction&&n>0?'+':'')+n.toFixed(c.precision??0).replace(/^-/,'−');}else value=String(v.raw).slice(0,80);}else if(!c.value&&f.ok&&fn!==null)value=fn.toFixed(c.precision??0);return {pct,status,severity,value,unit:c.unit||'',direction,rate,fillRole:severity||c.role||'active',edgeRole:status==='unavailable'?'unavailable':severity||(status==='active'?c.role||'active':status==='inactive'?'muted':status)};}
export function dependencies(c){
  if (c.kind==='seats') return [...new Set(Object.values(c.seats).flatMap(s=>
    [s.heat,s.vent,s.heatFresh,s.ventFresh,s.target,s.fault].filter(Boolean)))];
  return [...new Set([c.climateEntity,...[c.fill,c.value,c.activity,...(c.hotspots||[]).map(h=>h.binding)].filter(Boolean).map(b=>b.entity)].filter(Boolean))];}
// Positive = heat, negative = ventilation. Reject invalid codes and stale feedback.
export function seatState(config, states) {
  if (!config) return {status:'pending', level:null, target:null};
  const raw = id => states?.[id]?.state;
  const read = (id,step=1) => {
    const value = raw(id);
    if (typeof value!=='number' && !(typeof value==='string' && /^-?\d+(?:\.0+)?$/.test(value))) return null;
    const n = Number(value)/step;
    return Number.isInteger(n) && Math.abs(n)<=3 ? n : null;
  };
  const target = config.target ? read(config.target) : null;
  if (config.fault && raw(config.fault)!=='off') {
    return {status:raw(config.fault)==='on'?'fault':'unavailable',level:null,target};
  }
  const channel = (id,fresh) => {
    if (fresh && raw(fresh)!=='on') return null;
    const n = read(id,config.step);
    return n!==null && n>=0 ? n : null;
  };
  const heat = channel(config.heat,config.heatFresh);
  const vent = channel(config.vent,config.ventFresh);
  if (heat>0 && vent>0) return {status:'conflict',level:null,target};
  // A positive reading can stand alone. Off requires two verified zeroes.
  const level = heat>0 ? heat : vent>0 ? -vent : heat===0 && vent===0 ? 0 : null;
  return {status:level===null?'unavailable':config.source,level,target,heat,vent};
}
// Climate intent only: bounded number entities, no movement, wake, or safety override.
export function seatIntent(config,states,action){
  if(!config||!['warmer','colder','off'].includes(action))return null;
  const status=seatState(config,states);
  const number=(id,min,max,step)=>{
    if(typeof id!=='string'||!/^number\.[a-z0-9_]+$/.test(id))return null;
    const e=states?.[id],a=e?.attributes;
    if(!a||e.state==null||String(e.state).trim()==='')return null;
    const value=Number(e.state);
    return Number.isFinite(value)&&value>=min&&value<=max&&Number.isInteger((value-min)/step)&&Number(a.min)===min&&Number(a.max)===max&&Number(a.step)===step?value:null;
  };
  const next=level=>action==='off'?0:Math.max(-3,Math.min(3,level+(action==='warmer'?1:-1)));
  if(config.fault&&states?.[config.fault]?.state!=='off')return null;
  if(status.status==='conflict'&&action!=='off')return null;
  if(config.source==='feedback'){
    const target=number(config.target,-3,3,1);
    if(target===null)return null;
    const base=status.level??target,level=next(base);
    if(action!=='off'&&level===base)return null;
    return {level,commands:[{entity_id:config.target,value:level}]};
  }
  if(config.source!=='request'||config.heat===config.vent)return null;
  const step=config.step??1;
  if(![1,2].includes(step))return null;
  const h=number(config.heat,0,3*step,step),v=number(config.vent,0,3*step,step);
  if(h===null||v===null)return null;
  if(h>0&&v>0&&action!=='off')return null;
  const base=h/step-v/step,level=next(base);
  if(action!=='off'&&level===base)return null;
  const commands=[];
  // An adjacent step cannot cross directly between heat and ventilation.
  // Only clear channels for Off; a positive command never runs opposite an active channel.
  if(level===0){
    if(h!==0)commands.push({entity_id:config.heat,value:0});
    if(v!==0)commands.push({entity_id:config.vent,value:0});
  }else if(level>0&&v===0)commands.push({entity_id:config.heat,value:level*step});
  else if(level<0&&h===0)commands.push({entity_id:config.vent,value:-level*step});
  else return null;
  return commands.length?{level,commands}:null;
}
// Absolute selection for the seven-position strip. Opposite channel must clear first.
export function seatSelection(config,states,level){
  if(!config||!Number.isInteger(level)||Math.abs(level)>3)return null;
  const status=seatState(config,states);
  if(config.fault&&states?.[config.fault]?.state!=='off')return null;
  if(status.status==='conflict'&&level!==0)return null;
  const read=(id,min,max,step)=>{
    if(typeof id!=='string'||!/^number\.[a-z0-9_]+$/.test(id))return null;
    const e=states?.[id],a=e?.attributes;
    if(!a||e.state==null||String(e.state).trim()==='')return null;
    const v=Number(e.state);
    return Number.isFinite(v)&&v>=min&&v<=max&&Number.isInteger((v-min)/step)&&Number(a.min)===min&&Number(a.max)===max&&Number(a.step)===step?v:null;
  };
  if(config.source==='feedback'){
    const v=read(config.target,-3,3,1);
    if(v===null)return null;
    return {level,commands:v===level&&status.level===level?[]:[{entity_id:config.target,value:level}]};
  }
  if(config.source!=='request'||config.heat===config.vent)return null;
  const step=config.step??1;
  if(![1,2].includes(step))return null;
  const h=read(config.heat,0,3*step,step),v=read(config.vent,0,3*step,step);
  if(h===null||v===null)return null;
  const heat=Math.max(0,level*step),vent=Math.max(0,-level*step);
  const commands=[];
  if(h!==heat&&heat===0)commands.push({entity_id:config.heat,value:0});
  if(v!==vent&&vent===0)commands.push({entity_id:config.vent,value:0});
  if(h!==heat&&heat>0)commands.push({entity_id:config.heat,value:heat});
  if(v!==vent&&vent>0)commands.push({entity_id:config.vent,value:vent});
  return {level,commands};
}
export function toDashboard(d){return {title:'Living UI preview',views:[{title:'Sprinter',path:'living-ui',type:'sections',max_columns:1,sections:[{type:'grid',cards:d.cards.map(c=>({type:'custom:living-ui',design:c,theme:d.theme,...(c.layout?{grid_options:{columns:c.layout.columns,rows:'auto'}}:{})}))}]}]};}
export const demoDesign={schemaVersion:1,theme:structuredClone(defaultTheme),cards:[
{id:'battery',label:'House battery',kind:'surface',mode:'proportional',fill:{entity:'sensor.house_battery_soc'},value:{entity:'sensor.house_battery_power'},role:'reserve',unit:'W',icon:'battery',low:20,critical:10,deadband:5,tap:{action:'more-info',entity:'sensor.house_battery_soc'}},
{id:'climate',label:'Cabin climate',kind:'climate',climateEntity:'climate.cabin',tap:{action:'more-info'}},
{id:'lighting',label:'Cabin lighting',kind:'surface',mode:'proportional',fill:{entity:'sensor.cabin_brightness'},role:'light',icon:'light',showValue:false,tap:{action:'more-info'}},
{id:'connection',label:'Starlink',kind:'chip',mode:'binary',activity:{entity:'binary_sensor.starlink_online'},icon:'wifi',showLabel:true,showValue:false,tap:{action:'more-info'}},
{id:'status',label:'Connectivity',kind:'dot',mode:'binary',activity:{entity:'binary_sensor.starlink_online'},tap:{action:'more-info'}},
{id:'vehicle',label:'Vehicle overview',kind:'overlay',artwork:'builtin:van',hotspots:[{id:'driver',label:'Driver heat',x:39,y:32,binding:{entity:'binary_sensor.driver_heating'},role:'heating',kind:'dot',tap:{action:'more-info',entity:'binary_sensor.driver_heating'}},{id:'rear',label:'Rear ventilation',x:61,y:52,binding:{entity:'binary_sensor.rear_ventilation'},role:'cooling',kind:'dot',tap:{action:'more-info',entity:'binary_sensor.rear_ventilation'}},{id:'energy',label:'House battery',x:51,y:89,binding:{entity:'sensor.house_battery_power'},kind:'chip',role:'charging',tap:{action:'more-info',entity:'sensor.house_battery_power'}}]}
]};
const state=(state,attributes={})=>({state:String(state),attributes});
export function demoStates(scene='charge',soc=72){return {'climate.cabin':state(scene==='missing'?'unavailable':'cool',{current_temperature:76,temperature:70,min_temp:60,max_temp:85,target_temp_step:1,supported_features:1,hvac_action:scene==='idle'?'idle':'cooling'}),'sensor.house_battery_soc':state(scene==='missing'?'unavailable':scene==='low'?14:scene==='critical'?6:soc),'sensor.house_battery_power':state(scene==='missing'?'unavailable':scene==='charge'?485:scene==='idle'?0:scene==='low'?-125:scene==='critical'?-240:-26),'sensor.cabin_temperature':state(68),'binary_sensor.cabin_cooling':state('on'),'sensor.cabin_brightness':state(60),'binary_sensor.starlink_online':state(scene==='missing'?'unavailable':'on'),'binary_sensor.driver_heating':state('on'),'binary_sensor.rear_ventilation':state('on')};}

// Climate values are in HA's configured temperature unit. No inference of compressor activity.
export function climateState(c,states){
 const e=states?.[c.climateEntity],a=e?.attributes||{},n=k=>numeric({ok:a[k]!=null,raw:a[k]});
 const unavailable=!e||['unknown','unavailable'].includes(e.state);
 const mode=unavailable?'unavailable':e.state, current=unavailable?null:n('current_temperature'),target=unavailable?null:n('temperature'),min=n('min_temp'),max=n('max_temp'),step=n('target_temp_step');
 const activity=unavailable?'unavailable':mode==='off'?'off':['cooling','heating','idle','fan','drying','defrosting','preheating','off'].includes(a.hvac_action)?a.hvac_action:'unknown';
 const adjustable=!unavailable&&['heat','cool','auto'].includes(mode)&&target!==null&&min!==null&&max!==null&&max>min&&target>=min&&target<=max&&step!==null&&step>0&&step<=max-min&&(Number(a.supported_features)&1)!==0;
 const statusLabel=activity==='unknown'?({heat:'Heat mode',cool:'Cool mode',fan_only:'Fan mode',auto:'Auto mode'}[mode]||'Activity unknown'):activity[0].toUpperCase()+activity.slice(1);
 return {mode,current,target,min,max,step,activity,adjustable,statusLabel,commandPending:a.command_pending===true};
}
export function nextSetpoint(d,value,direction){if(!d.adjustable||!Number.isFinite(value)||![-1,1].includes(direction))return null;return Number(Math.min(d.max,Math.max(d.min,d.min+Math.round((value-d.min)/d.step+direction)*d.step)).toFixed(6));}

// Only explicit, supported climate modes; no inferred activity or fan commands.
export function climateModeIntent(c,states,mode){
 const e=states?.[c.climateEntity],a=e?.attributes;
 if(!e||['unknown','unavailable'].includes(e.state)||a?.state_fresh===false||a?.command_pending===true||!['heat','cool','off'].includes(mode)||!Array.isArray(a?.hvac_modes)||!a.hvac_modes.includes(mode)||e.state===mode)return null;
 return {entity_id:c.climateEntity,hvac_mode:mode};
}
export function climateOutside(states,unit){
 // Home weather is not a vehicle-mounted sensor or a location-aware reading.
 const w=states?.['weather.home'],a=w?.attributes;
 if(!w||['unknown','unavailable'].includes(w.state)||!['°F','°C'].includes(a?.temperature_unit)||!['°F','°C'].includes(unit))return null;
 const v=numeric({ok:a.temperature!=null,raw:a.temperature});
 if(v===null)return null;
 return a.temperature_unit===unit?v:unit==='°F'?v*9/5+32:(v-32)*5/9;
}

export const preconditionContract={status:'sensor.vehicle_precondition_status',timer:'timer.vehicle_precondition',toggle:'script.vehicle_precondition_toggle'};
export function preconditionState(states,now=Date.now()){
 const s=states?.[preconditionContract.status],t=states?.[preconditionContract.timer],script=states?.[preconditionContract.toggle];
 if(!s||!t||!script)return {visible:false,active:false,mode:'unavailable',canStart:false,minutes:null};
 const mode=s.state,active=t.state==='active',remaining=Date.parse(t.attributes?.finishes_at)-now;
 const valid=['idle','waiting','heat','cool','stopping'].includes(mode)&&['idle','active'].includes(t.state)&&['off','on'].includes(script.state);
 return {visible:true,active,mode:valid?mode:'unavailable',canStart:valid&&!active&&mode==='idle'&&s.attributes?.can_start===true&&script.state==='off',canCancel:valid&&active&&script.state==='off',minutes:active&&Number.isFinite(remaining)?Math.max(0,Math.ceil(remaining/60000)):null};
}
;
const spatialControlsSchema={type:'object',properties:{defaults:spatialControlSchema},patternProperties:{[spatialControlKey]:spatialControlSchema},maxProperties:24,additionalProperties:false};
export const themeSchema=obj({spatialControls:spatialControlsSchema,palette:paletteSchema,material:enumOf('glass','metal','matte'),texture:enumOf('none','topographic','brushed','grain','weave','frosted'),texturePlacement:enumOf('fill','background','both'),textureOpacity:num(0,0.5),textureScale:num(0.5,3),opacity:num(0.2,1),fillOpacity:num(0.15,1),radius:num(0,40),edgeWidth:num(0,4),edgeGlow:num(0,0.5),depth:enumOf('flat','raised','inset'),shadow:num(0,1),highlight:num(0,0.5),density:enumOf('compact','standard','large'),fontSize:num(14,40),fontWeight:num(400,800),padding:num(4,24),detailTextureStrength:num(0,1),iconScale:num(.75,1.5),iconStroke:num(1,3),preconditionX:num(35,65),preconditionY:num(5,10),preconditionWidth:num(12,24),preconditionHeight:num(7,14),preconditionIconScale:num(.75,1.5),preconditionIdleContrast:num(0,1),preconditionEdgeContrast:num(0,1),preconditionFaceLift:num(0,.5),preconditionIdleStroke:num(1,3),preconditionIdleIcon:enumOf('thermometer','power','calendar'),preconditionSlot:enumOf('dashboard',...Object.keys(spatialSlots)),seatIdleTint:num(0,.5),seatSelectedTint:num(0,.65),seatBorderMode:enumOf('selected-only','all'),popupLabelSize:num(12,20),popupTitleSize:num(16,26),popupValueSize:num(16,28),popupEdgeWidth:num(.5,3),popupEdgeContrast:num(.1,.8),popupRadius:num(8,32),popupHighlightStrength:num(0,1),popupShadowStrength:num(0,1),popupBottomGap:num(4,24),popupClimateIdleTint:num(0,.5),popupClimateSelectedTint:num(0,.65),popupPowerEnergyLayout:enumOf('rows','tiles'),popupAmbientStyle:enumOf('segments','plain'),popupSegmentTextureStrength:num(0,1),popupBevelStrength:num(0,1),segmentEdgeWidth:num(.5,3),segmentEdgeContrast:num(.1,.8),segmentRadius:num(4,32),segmentPadding:num(6,24),segmentGap:num(4,20),buttonEdgeWidth:num(.5,3),buttonEdgeContrast:num(.1,.8),buttonRadius:num(4,24),buttonMinHeight:num(44,68),buttonTextureStrength:num(0,1),buttonIdleTint:num(0,.5),buttonSelectedTint:num(0,.65),selectedEdgeWidth:num(.5,4),selectedEdgeContrast:num(.3,1),buttonIconScale:num(.75,1.5),statusTextSize:num(12,20),statusPendingOpacity:num(.35,1),readingScale:num(.85,1.2),popupMaxWidth:num(320,640),popupSideGap:num(4,24),popupHeaderGap:num(4,20),popupSectionGap:num(8,28),popupTitleWeight:num(400,800),popupCloseSize:num(44,56),popupCloseContrast:num(.1,.8),buttonDisabledOpacity:num(.3,.65),metricSurfaceOpacity:num(0,.5),preconditionFaceShadow:num(0,1)});
const binding=obj({entity:{type:'string',pattern:'^[a-z_][a-z0-9_]*\\.[a-z0-9_]+$'},attribute:str},['entity']);
const action=obj({action:enumOf('none','more-info','navigate'),entity:binding.properties.entity,path:{type:'string',pattern:'^(#[-a-zA-Z0-9_]+|/[a-zA-Z0-9_/#.-]*)$'}},['action']);
const hotspot=obj({id:str,label:str,x:num(0,100),y:num(0,100),binding,kind:enumOf('dot','chip'),role:enumOf('active','heating','cooling','light','charging'),tap:action},['id','label','x','y','binding']);
export const seatKeys = ['driver','passenger','secondLeft','secondCenter','thirdLeft','thirdRight'];
const seatEntity = binding.properties.entity;
const seatConfig = obj({
  heat:seatEntity, vent:seatEntity, source:enumOf('request','feedback'), step:{type:'integer',enum:[1,2]},
  heatFresh:seatEntity, ventFresh:seatEntity, target:seatEntity, fault:seatEntity
},['heat','vent','source']);
const seatMap = obj(Object.fromEntries(seatKeys.map(key=>[key,seatConfig])));
export const cardSchema=obj({id:{type:'string',pattern:'^[a-z][a-z0-9_-]{0,63}$'},label:str,layout:obj({columns:{type:'integer',enum:[6,12]}},['columns']),kind:enumOf('surface','chip','dot','overlay','climate','seats'),seats:seatMap,climateEntity:{type:'string',pattern:'^climate\\.[a-z0-9_]+$'},mode:enumOf('proportional','scalar','binary','directional','discrete'),fill:binding,value:binding,activity:binding,role:enumOf('reserve','active','cooling','heating','light'),unit:{type:'string',maxLength:12},precision:{type:'integer',minimum:0,maximum:2},min:num(-1000000,1000000),max:num(-1000000,1000000),low:num(0,100),critical:num(0,100),deadband:num(0,1000),showLabel:{type:'boolean'},showValue:{type:'boolean'},direction:enumOf('horizontal','vertical','radial'),icon:enumOf('battery','thermometer','light','wifi','seat','dot','none'),tap:action,theme:themeSchema,artwork:{type:'string',pattern:'^(builtin:van|/local/[a-zA-Z0-9_/.-]+\\.(svg|webp|png|jpg|jpeg))$'},hotspots:{type:'array',maxItems:40,items:hotspot}},['id','label','kind']);
export const designSchema=obj({schemaVersion:{type:'integer',enum:[1]},theme:themeSchema,cards:{type:'array',minItems:1,maxItems:40,items:cardSchema}},['schemaVersion','theme','cards']);
export function validate(schema,value,path='$') {
  const errors=[]; const visit=(s,v,p)=>{
    if(s.enum&&!s.enum.includes(v))errors.push(`${p}: expected one of ${s.enum.join(', ')}`);
    if(s.type==='object') {if(!v||typeof v!=='object'||Array.isArray(v)){errors.push(`${p}: expected object`);return;} for(const k of s.required||[])if(!Object.hasOwn(v,k))errors.push(`${p}.${k}: required`);for(const [k,x] of Object.entries(v)){if(!Object.hasOwn(s.properties,k)){errors.push(`${p}.${k}: unknown property`);continue;}visit(s.properties[k],x,`${p}.${k}`);}}
    if(s.type==='array'){if(!Array.isArray(v)){errors.push(`${p}: expected array`);return;}if(v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))errors.push(`${p}: invalid length`);v.forEach((x,i)=>visit(s.items,x,`${p}[${i}]`));}
    if(s.type==='number'||s.type==='integer'){if(typeof v!=='number'||!Number.isFinite(v)||(s.type==='integer'&&!Number.isInteger(v))||v<(s.minimum??-Infinity)||v>(s.maximum??Infinity))errors.push(`${p}: invalid number`);}
    if(s.type==='string'&&(typeof v!=='string'||v.length<(s.minLength??0)||v.length>(s.maxLength??Infinity)||(s.pattern&&!new RegExp(s.pattern).test(v))))errors.push(`${p}: invalid string`);
    if(s.type==='boolean'&&typeof v!=='boolean')errors.push(`${p}: expected boolean`);
  };visit(schema,value,path);return errors;
}
export function cardErrors(c){const e=validate(cardSchema,c);if(e.length)return e;
  if(c.kind==='seats'){
    if(!c.seats)e.push('seats requires a seat map');
    if(c.tap||c.hotspots||c.climateEntity)e.push('seats is read-only');
    return e;
  }
  if(c.seats)e.push('seat map requires kind seats');
  if(c.kind==='overlay'){if(!c.artwork||!c.hotspots)e.push('overlay needs artwork and hotspots');if(new Set((c.hotspots||[]).map(h=>h.id)).size!==(c.hotspots||[]).length)e.push('duplicate hotspot IDs');}else if(c.kind==='climate'){if(!c.climateEntity)e.push('climate card requires climateEntity');}else if(!c.fill&&!c.value&&!c.activity)e.push('card needs at least one binding');if(c.kind!=='climate'&&c.mode==='proportional'&&!c.fill)e.push('proportional mode needs fill');if((c.max??100)<=(c.min??0))e.push('max must exceed min');if((c.critical??10)>(c.low??20))e.push('critical must not exceed low');for(const a of [c.tap,...(c.hotspots||[]).map(h=>h.tap)].filter(Boolean)){if(a.action==='navigate'&&(!a.path||a.path.startsWith('//')))e.push('navigate requires a local path');if(a.action==='more-info'&&!a.entity&&!c.value&&!c.fill&&!c.activity&&!c.climateEntity)e.push('more-info requires entity');}return e;}
export function designErrors(d){let e=validate(designSchema,d);if(e.length)return e;for(const c of d.cards)e.push(...cardErrors(c).map(x=>`${c.id}: ${x}`));if(new Set(d.cards.map(c=>c.id)).size!==d.cards.length)e.push('duplicate card IDs');return e;}
// Sparse appearance-only edits preserve inherited defaults, and clear restores inheritance.
export function patchAppearance(theme={},patch={},clear=[]){
  const errors=validate(themeSchema,patch);if(errors.length)throw Error(errors.join('; '));
  const next=structuredClone(theme);for(const key of clear){if(!Object.hasOwn(themeSchema.properties,key))throw Error('Unknown appearance property: '+key);delete next[key];}
  for(const [key,value] of Object.entries(patch))next[key]=key==='palette'?{...next.palette,...value}:value;
  return next;
}
// Optional group tokens fall back to the existing theme, not a second competing palette.
export function appearanceGroupDefaults(t){
 return {segmentEdgeWidth:t.popupEdgeWidth,segmentEdgeContrast:t.popupEdgeContrast,segmentRadius:Math.max(4,t.radius*.65),segmentPadding:t.padding,segmentGap:Math.max(6,Math.round(t.padding*.8)),buttonEdgeWidth:t.popupEdgeWidth,buttonEdgeContrast:t.popupEdgeContrast,buttonRadius:Math.max(4,t.radius*.65),buttonMinHeight:44,buttonTextureStrength:t.popupSegmentTextureStrength,buttonIdleTint:t.popupClimateIdleTint,buttonSelectedTint:t.popupClimateSelectedTint,selectedEdgeWidth:t.popupEdgeWidth,selectedEdgeContrast:1,buttonIconScale:1,statusTextSize:t.popupLabelSize,statusPendingOpacity:1,readingScale:1,preconditionFaceShadow:t.shadow};
}
export function mergeTheme(...themes){return themes.reduce((a,b)=>({...a,...b,palette:{...a.palette,...b?.palette}}),structuredClone(defaultTheme));}
export function readBinding(binding,states){if(!binding)return {ok:false,raw:null};const s=states?.[binding.entity];if(!s||['unknown','unavailable'].includes(s.state))return {ok:false,raw:null};const raw=binding.attribute?s.attributes?.[binding.attribute]:s.state;return {ok:raw!==undefined&&raw!==null&&raw!==''&&!['unknown','unavailable'].includes(raw),raw};}
export const numeric=r=>r.ok&&typeof r.raw!=='boolean'&&String(r.raw).trim()!==''&&Number.isFinite(Number(r.raw))?Number(r.raw):null;
export const active=r=>r.ok&&!['off','idle','0','false','disconnected','not_home','standby'].includes(String(r.raw).toLowerCase());
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function derive(c,states){const f=readBinding(c.fill,states),v=readBinding(c.value,states),a=readBinding(c.activity,states),fn=numeric(f),vn=numeric(v),an=numeric(a);const mode=c.mode||'scalar';const direction=mode==='directional'||(mode==='proportional'&&c.role==='reserve');const rate=direction?(c.activity?an:vn):null;const pct=fn===null?null:clamp((fn-(c.min??0))*100/((c.max??100)-(c.min??0)),0,100);let status='inactive';if(c.fill&&fn===null||c.value&&!v.ok||c.activity&&!a.ok||direction&&rate===null)status='unavailable';else if(direction)status=rate>(c.deadband??5)?'charging':rate<-(c.deadband??5)?'discharging':'inactive';else if(c.activity?active(a):c.value?active(v):fn>0)status='active';const reserve=c.role==='reserve';const severity=reserve&&pct!==null?(pct<=(c.critical??10)?'critical':pct<=(c.low??20)?'warning':null):null;let value='—';if(v.ok){if(vn!==null){const n=Math.abs(vn)<(direction?(c.deadband??5):0)?0:vn;value=(direction&&n>0?'+':'')+n.toFixed(c.precision??0).replace(/^-/,'−');}else value=String(v.raw).slice(0,80);}else if(!c.value&&f.ok&&fn!==null)value=fn.toFixed(c.precision??0);return {pct,status,severity,value,unit:c.unit||'',direction,rate,fillRole:severity||c.role||'active',edgeRole:status==='unavailable'?'unavailable':severity||(status==='active'?c.role||'active':status==='inactive'?'muted':status)};}
export function dependencies(c){
  if (c.kind==='seats') return [...new Set(Object.values(c.seats).flatMap(s=>
    [s.heat,s.vent,s.heatFresh,s.ventFresh,s.target,s.fault].filter(Boolean)))];
  return [...new Set([c.climateEntity,...[c.fill,c.value,c.activity,...(c.hotspots||[]).map(h=>h.binding)].filter(Boolean).map(b=>b.entity)].filter(Boolean))];}
// Positive = heat, negative = ventilation. Reject invalid codes and stale feedback.
export function seatState(config, states) {
  if (!config) return {status:'pending', level:null, target:null};
  const raw = id => states?.[id]?.state;
  const read = (id,step=1) => {
    const value = raw(id);
    if (typeof value!=='number' && !(typeof value==='string' && /^-?\d+(?:\.0+)?$/.test(value))) return null;
    const n = Number(value)/step;
    return Number.isInteger(n) && Math.abs(n)<=3 ? n : null;
  };
  const target = config.target ? read(config.target) : null;
  if (config.fault && raw(config.fault)!=='off') {
    return {status:raw(config.fault)==='on'?'fault':'unavailable',level:null,target};
  }
  const channel = (id,fresh) => {
    if (fresh && raw(fresh)!=='on') return null;
    const n = read(id,config.step);
    return n!==null && n>=0 ? n : null;
  };
  const heat = channel(config.heat,config.heatFresh);
  const vent = channel(config.vent,config.ventFresh);
  if (heat>0 && vent>0) return {status:'conflict',level:null,target};
  // A positive reading can stand alone. Off requires two verified zeroes.
  const level = heat>0 ? heat : vent>0 ? -vent : heat===0 && vent===0 ? 0 : null;
  return {status:level===null?'unavailable':config.source,level,target,heat,vent};
}
// Climate intent only: bounded number entities, no movement, wake, or safety override.
export function seatIntent(config,states,action){
  if(!config||!['warmer','colder','off'].includes(action))return null;
  const status=seatState(config,states);
  const number=(id,min,max,step)=>{
    if(typeof id!=='string'||!/^number\.[a-z0-9_]+$/.test(id))return null;
    const e=states?.[id],a=e?.attributes;
    if(!a||e.state==null||String(e.state).trim()==='')return null;
    const value=Number(e.state);
    return Number.isFinite(value)&&value>=min&&value<=max&&Number.isInteger((value-min)/step)&&Number(a.min)===min&&Number(a.max)===max&&Number(a.step)===step?value:null;
  };
  const next=level=>action==='off'?0:Math.max(-3,Math.min(3,level+(action==='warmer'?1:-1)));
  if(config.fault&&states?.[config.fault]?.state!=='off')return null;
  if(status.status==='conflict'&&action!=='off')return null;
  if(config.source==='feedback'){
    const target=number(config.target,-3,3,1);
    if(target===null)return null;
    const base=status.level??target,level=next(base);
    if(action!=='off'&&level===base)return null;
    return {level,commands:[{entity_id:config.target,value:level}]};
  }
  if(config.source!=='request'||config.heat===config.vent)return null;
  const step=config.step??1;
  if(![1,2].includes(step))return null;
  const h=number(config.heat,0,3*step,step),v=number(config.vent,0,3*step,step);
  if(h===null||v===null)return null;
  if(h>0&&v>0&&action!=='off')return null;
  const base=h/step-v/step,level=next(base);
  if(action!=='off'&&level===base)return null;
  const commands=[];
  // An adjacent step cannot cross directly between heat and ventilation.
  // Only clear channels for Off; a positive command never runs opposite an active channel.
  if(level===0){
    if(h!==0)commands.push({entity_id:config.heat,value:0});
    if(v!==0)commands.push({entity_id:config.vent,value:0});
  }else if(level>0&&v===0)commands.push({entity_id:config.heat,value:level*step});
  else if(level<0&&h===0)commands.push({entity_id:config.vent,value:-level*step});
  else return null;
  return commands.length?{level,commands}:null;
}
// Absolute selection for the seven-position strip. Opposite channel must clear first.
export function seatSelection(config,states,level){
  if(!config||!Number.isInteger(level)||Math.abs(level)>3)return null;
  const status=seatState(config,states);
  if(config.fault&&states?.[config.fault]?.state!=='off')return null;
  if(status.status==='conflict'&&level!==0)return null;
  const read=(id,min,max,step)=>{
    if(typeof id!=='string'||!/^number\.[a-z0-9_]+$/.test(id))return null;
    const e=states?.[id],a=e?.attributes;
    if(!a||e.state==null||String(e.state).trim()==='')return null;
    const v=Number(e.state);
    return Number.isFinite(v)&&v>=min&&v<=max&&Number.isInteger((v-min)/step)&&Number(a.min)===min&&Number(a.max)===max&&Number(a.step)===step?v:null;
  };
  if(config.source==='feedback'){
    const v=read(config.target,-3,3,1);
    if(v===null)return null;
    return {level,commands:v===level&&status.level===level?[]:[{entity_id:config.target,value:level}]};
  }
  if(config.source!=='request'||config.heat===config.vent)return null;
  const step=config.step??1;
  if(![1,2].includes(step))return null;
  const h=read(config.heat,0,3*step,step),v=read(config.vent,0,3*step,step);
  if(h===null||v===null)return null;
  const heat=Math.max(0,level*step),vent=Math.max(0,-level*step);
  const commands=[];
  if(h!==heat&&heat===0)commands.push({entity_id:config.heat,value:0});
  if(v!==vent&&vent===0)commands.push({entity_id:config.vent,value:0});
  if(h!==heat&&heat>0)commands.push({entity_id:config.heat,value:heat});
  if(v!==vent&&vent>0)commands.push({entity_id:config.vent,value:vent});
  return {level,commands};
}
export function toDashboard(d){return {title:'Living UI preview',views:[{title:'Sprinter',path:'living-ui',type:'sections',max_columns:1,sections:[{type:'grid',cards:d.cards.map(c=>({type:'custom:living-ui',design:c,theme:d.theme,...(c.layout?{grid_options:{columns:c.layout.columns,rows:'auto'}}:{})}))}]}]};}
export const demoDesign={schemaVersion:1,theme:structuredClone(defaultTheme),cards:[
{id:'battery',label:'House battery',kind:'surface',mode:'proportional',fill:{entity:'sensor.house_battery_soc'},value:{entity:'sensor.house_battery_power'},role:'reserve',unit:'W',icon:'battery',low:20,critical:10,deadband:5,tap:{action:'more-info',entity:'sensor.house_battery_soc'}},
{id:'climate',label:'Cabin climate',kind:'climate',climateEntity:'climate.cabin',tap:{action:'more-info'}},
{id:'lighting',label:'Cabin lighting',kind:'surface',mode:'proportional',fill:{entity:'sensor.cabin_brightness'},role:'light',icon:'light',showValue:false,tap:{action:'more-info'}},
{id:'connection',label:'Starlink',kind:'chip',mode:'binary',activity:{entity:'binary_sensor.starlink_online'},icon:'wifi',showLabel:true,showValue:false,tap:{action:'more-info'}},
{id:'status',label:'Connectivity',kind:'dot',mode:'binary',activity:{entity:'binary_sensor.starlink_online'},tap:{action:'more-info'}},
{id:'vehicle',label:'Vehicle overview',kind:'overlay',artwork:'builtin:van',hotspots:[{id:'driver',label:'Driver heat',x:39,y:32,binding:{entity:'binary_sensor.driver_heating'},role:'heating',kind:'dot',tap:{action:'more-info',entity:'binary_sensor.driver_heating'}},{id:'rear',label:'Rear ventilation',x:61,y:52,binding:{entity:'binary_sensor.rear_ventilation'},role:'cooling',kind:'dot',tap:{action:'more-info',entity:'binary_sensor.rear_ventilation'}},{id:'energy',label:'House battery',x:51,y:89,binding:{entity:'sensor.house_battery_power'},kind:'chip',role:'charging',tap:{action:'more-info',entity:'sensor.house_battery_power'}}]}
]};
const state=(state,attributes={})=>({state:String(state),attributes});
export function demoStates(scene='charge',soc=72){return {'climate.cabin':state(scene==='missing'?'unavailable':'cool',{current_temperature:76,temperature:70,min_temp:60,max_temp:85,target_temp_step:1,supported_features:1,hvac_action:scene==='idle'?'idle':'cooling'}),'sensor.house_battery_soc':state(scene==='missing'?'unavailable':scene==='low'?14:scene==='critical'?6:soc),'sensor.house_battery_power':state(scene==='missing'?'unavailable':scene==='charge'?485:scene==='idle'?0:scene==='low'?-125:scene==='critical'?-240:-26),'sensor.cabin_temperature':state(68),'binary_sensor.cabin_cooling':state('on'),'sensor.cabin_brightness':state(60),'binary_sensor.starlink_online':state(scene==='missing'?'unavailable':'on'),'binary_sensor.driver_heating':state('on'),'binary_sensor.rear_ventilation':state('on')};}

// Climate values are in HA's configured temperature unit. No inference of compressor activity.
export function climateState(c,states){
 const e=states?.[c.climateEntity],a=e?.attributes||{},n=k=>numeric({ok:a[k]!=null,raw:a[k]});
 const unavailable=!e||['unknown','unavailable'].includes(e.state);
 const mode=unavailable?'unavailable':e.state, current=unavailable?null:n('current_temperature'),target=unavailable?null:n('temperature'),min=n('min_temp'),max=n('max_temp'),step=n('target_temp_step');
 const activity=unavailable?'unavailable':mode==='off'?'off':['cooling','heating','idle','fan','drying','defrosting','preheating','off'].includes(a.hvac_action)?a.hvac_action:'unknown';
 const adjustable=!unavailable&&['heat','cool','auto'].includes(mode)&&target!==null&&min!==null&&max!==null&&max>min&&target>=min&&target<=max&&step!==null&&step>0&&step<=max-min&&(Number(a.supported_features)&1)!==0;
 const statusLabel=activity==='unknown'?({heat:'Heat mode',cool:'Cool mode',fan_only:'Fan mode',auto:'Auto mode'}[mode]||'Activity unknown'):activity[0].toUpperCase()+activity.slice(1);
 return {mode,current,target,min,max,step,activity,adjustable,statusLabel,commandPending:a.command_pending===true};
}
export function nextSetpoint(d,value,direction){if(!d.adjustable||!Number.isFinite(value)||![-1,1].includes(direction))return null;return Number(Math.min(d.max,Math.max(d.min,d.min+Math.round((value-d.min)/d.step+direction)*d.step)).toFixed(6));}

// Only explicit, supported climate modes; no inferred activity or fan commands.
export function climateModeIntent(c,states,mode){
 const e=states?.[c.climateEntity],a=e?.attributes;
 if(!e||['unknown','unavailable'].includes(e.state)||a?.state_fresh===false||a?.command_pending===true||!['heat','cool','off'].includes(mode)||!Array.isArray(a?.hvac_modes)||!a.hvac_modes.includes(mode)||e.state===mode)return null;
 return {entity_id:c.climateEntity,hvac_mode:mode};
}
export function climateOutside(states,unit){
 // Home weather is not a vehicle-mounted sensor or a location-aware reading.
 const w=states?.['weather.home'],a=w?.attributes;
 if(!w||['unknown','unavailable'].includes(w.state)||!['°F','°C'].includes(a?.temperature_unit)||!['°F','°C'].includes(unit))return null;
 const v=numeric({ok:a.temperature!=null,raw:a.temperature});
 if(v===null)return null;
 return a.temperature_unit===unit?v:unit==='°F'?v*9/5+32:(v-32)*5/9;
}

export const preconditionContract={status:'sensor.vehicle_precondition_status',timer:'timer.vehicle_precondition',toggle:'script.vehicle_precondition_toggle'};
export function preconditionState(states,now=Date.now()){
 const s=states?.[preconditionContract.status],t=states?.[preconditionContract.timer],script=states?.[preconditionContract.toggle];
 if(!s||!t||!script)return {visible:false,active:false,mode:'unavailable',canStart:false,minutes:null};
 const mode=s.state,active=t.state==='active',remaining=Date.parse(t.attributes?.finishes_at)-now;
 const valid=['idle','waiting','heat','cool','stopping'].includes(mode)&&['idle','active'].includes(t.state)&&['off','on'].includes(script.state);
 return {visible:true,active,mode:valid?mode:'unavailable',canStart:valid&&!active&&mode==='idle'&&s.attributes?.can_start===true&&script.state==='off',canCancel:valid&&active&&script.state==='off',minutes:active&&Number.isFinite(remaining)?Math.max(0,Math.ceil(remaining/60000)):null};
}
