import { seatKeys, seatState, seatSelection, preconditionState, preconditionContract, resolveSpatialControl, resolveSpatialLayout } from './model.mjs';
import { engineTelemetry, parkedEngineSummary, retainedFuelMetric, chassisTone, fuelTone } from './engine.mjs';
import { seatArt } from './seat-art.mjs';
import { iconPaths, svg } from './appearance.mjs';

export const seatLayout = [
  ['driver', 'Driver', 'Cab', 106, 139],
  ['passenger', 'Passenger', 'Cab', 254, 139],
  ['second-left', 'Driver side', 'Row 2', 106, 265],
  ['second-inner', 'Center', 'Row 2', 184, 265],
  ['third-left', 'Driver side', 'Row 3', 106, 391],
  ['third-right', 'Passenger side', 'Row 3', 254, 391],
];
export const seatStyles = `
.overlay{aspect-ratio:360 / 634;background:radial-gradient(ellipse at 48% 5%,var(--lu-base),transparent 74%),var(--lu-shell);box-shadow:var(--lu-inset),var(--lu-bevel),var(--lu-shadow);container-type:inline-size}
.overlay::before{content:"";position:absolute;inset:0;z-index:-1;background-image:var(--lu-texture);background-size:var(--lu-texture-size);opacity:var(--lu-texture-opacity);mask-image:linear-gradient(115deg,#000,transparent 48%,#000)}
.art{position:absolute;inset:0;pointer-events:none}
.bench{position:absolute;width:64%;left:18%;top:72.1%;filter:brightness(.63) drop-shadow(0 2.1cqw 1.4cqw #000b)}
.bench img{display:block;width:100%}
.bench i{position:absolute;top:64%;width:2.1%;height:7.5%;border-radius:1px;background:linear-gradient(#a4adba 0 15%,#292e38 20% 56%,#121821 57%);box-shadow:0 1px 2px #000}
.hotspot{width:21.5%;height:18.6%;border-radius:23%;isolation:isolate}
.hotspot::before{content:"";position:absolute;inset:43% -8% -4% -5%;z-index:-1;background:radial-gradient(ellipse,#000d 15%,transparent 71%)}
.hotspot:is([data-mode=heat],[data-mode=vent])::after{content:"";position:absolute;inset:0 -38% -1%;z-index:-2;background:radial-gradient(ellipse,var(--tone),transparent 70%);opacity:.21;pointer-events:none}
.hotspot::before{pointer-events:none}
.hotspot img{height:94%;width:100%;object-fit:contain;position:absolute;inset:0;margin:auto;filter:drop-shadow(.9cqw 2.3cqw 1.4cqw #000a);pointer-events:none}
.hotspot[data-mode=heat] img{filter:hue-rotate(var(--lu-heat-art-hue)) drop-shadow(.9cqw 2.3cqw 1.4cqw #000a)}
.hotspot[data-mode=vent] img{filter:hue-rotate(var(--lu-vent-art-hue)) drop-shadow(.9cqw 2.3cqw 1.4cqw #000a)}
.hotspot:active img{transform:scale(.96)}
[data-view=plan] .hotspot img{width:87%}
[data-view=plan] .bench img{transform:rotate(180deg)}
[data-view=plan] .bench i{top:31%}
.hotspot[data-mode=heat]{--tone:var(--heat)}
.hotspot[data-mode=vent]{--tone:var(--vent)}
.hotspot[data-mode=off] .badge{display:none}
.hotspot[data-mode=missing] img{opacity:.43;filter:grayscale(1)}
.badge{position:absolute;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.4cqw,6px);padding:1cqw 1.9cqw;background:linear-gradient(var(--lu-base),var(--lu-bg));color:var(--tone,var(--lu-text));border:1px solid color-mix(in srgb,var(--lu-role-reserve) 50%,transparent);box-shadow:0 2px 4px #0009;border-radius:5cqw;font-size:max(11px,3.2cqw);font-weight:590}
.badge svg{width:max(14px,4.7cqw);fill:currentColor}
.badge .bars{width:max(13px,4.2cqw)}
`;
export function appendBench(floor,art) {
  const bench = document.createElement('div');
  bench.className = 'bench';
  bench.innerHTML = '<img alt="Four-place rear bench">' + [20,45,70,95].map(x=>'<i style="left:'+x+'%"></i>').join('');
  bench.firstChild.src = art.bench;
  floor.append(bench);
}

// The simulator also offers Sun and Waves. Only Flame ships as the live default.
const mode = v => v === null ? 'missing' : v > 0 ? 'heat' : v < 0 ? 'vent' : 'off';
const label = v => ({heat:'Heating',vent:'Ventilation',off:'Off',missing:'Unavailable'})[mode(v)];
const icon = v => !v?'':'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconPaths[v>0?'flame':'fan']+'" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function intensity(v) {
  if (!v) return '';
  const bars = [6,11,16].map((height,i)=>
    '<rect x="'+i*6+'" y="'+(16-height)+'" width="4" height="'+height+'" rx="1.3" fill="'+
    (i<Math.abs(v)?'currentColor':'var(--lu-role-unavailable)')+'"/>');
  return icon(v)+'<svg class="bars" aria-hidden="true" viewBox="0 0 16 16">'+bars.join('')+'</svg>';
}

const seatPanelStyles = `
:host{display:block;max-width:420px;margin:4px auto;min-width:0}
.seat-header{display:flex;align-items:center;justify-content:space-between;padding:10px 4px;font-weight:590;font-size:17px}
:host([data-cabin-floorplan]) .seat-header{display:none}
:host([data-cabin-floorplan]) .hotspot[data-mode=missing] .badge{right:2%;bottom:3%;transform:none;padding:0;border:0;background:transparent;box-shadow:none;min-width:0}
:host([data-cabin-floorplan]) .hotspot[data-mode=missing] .badge svg{width:clamp(12px,4.6cqw,20px);height:auto;fill:none;stroke:currentColor;stroke-width:1.7;opacity:.85}
:host([data-cabin-floorplan]) .hotspot[data-state=pending] .badge{opacity:.55}
.seat-header span{font-size:12px;color:var(--lu-muted);font-weight:500}
.hotspot[data-state=pending]{cursor:default;opacity:1}
.hotspot[data-state=pending] .badge{color:var(--lu-muted)}
.hotspot[data-state=fault] .badge,.hotspot[data-state=conflict] .badge{color:var(--fault);border-color:currentColor}
.hotspot[data-mode=missing] .badge{right:50%;transform:translateX(50%);white-space:nowrap;padding-inline:1.2cqw;font-size:clamp(10px,3.2cqw,13px)}
.hotspot[data-mode=missing] img{opacity:.58}
.seat-sheet{width:min(100%,414px);max-width:100%;padding:var(--lu-padding) var(--lu-padding) max(var(--lu-padding),env(safe-area-inset-bottom));margin:auto auto 0}

@media(min-width:600px){.seat-sheet{margin:auto}}
.seat-sheet header{display:flex;align-items:center;justify-content:space-between;font-size:23px;font-weight:590}
.seat-sheet small{display:block;margin-bottom:4px}
.seat-info{display:flex;align-items:center;gap:7%;padding-block:18px}
.seat-info img{width:43%;height:clamp(125px,24svh,206px);object-fit:contain;filter:drop-shadow(2px 10px 7px #0009)}
.seat-sheet[data-mode=heat] .seat-info img{filter:hue-rotate(var(--lu-heat-art-hue)) drop-shadow(2px 10px 7px #0009)}
.seat-sheet[data-mode=vent] .seat-info img{filter:hue-rotate(var(--lu-vent-art-hue)) drop-shadow(2px 10px 7px #0009)}
.seat-info p,.seat-sheet footer{margin:5px 0 0}
.seat-sheet footer{padding-top:12px;border-top:1px solid #ffffff22}
.seat-level{display:flex;gap:9px;align-items:center;margin-bottom:10px}
.seat-level svg{width:32px;fill:currentColor}
.seat-level[data-mode=heat]{color:var(--heat)}
.seat-level[data-mode=vent]{color:var(--vent)}
.seat-level:empty{display:none}
.seat-controls{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:clamp(2px,calc((100% - 308px)/6),var(--lu-segment-gap,4px));margin:var(--lu-popup-header-gap) 0 4px}
.seat-controls[hidden]{display:none}
.seat-controls button{position:relative;width:100%;min-width:0;display:flex;justify-content:center;align-items:center;gap:2px;padding:0}
.seat-controls button[data-side=vent]{color:var(--vent);--lu-selection-tone:var(--vent)}
.seat-controls button[data-side=heat]{color:var(--heat);--lu-selection-tone:var(--heat)}
.seat-sheet[data-border-mode=all] .seat-controls button:is([data-side=heat],[data-side=vent]){--lu-material-edge:currentColor}
.seat-controls button{--lu-local-idle-tint:var(--lu-seat-idle-tint);--lu-local-selected-tint:var(--lu-seat-selected-tint)}

.seat-controls .strip-bars{display:flex;align-items:flex-end;gap:2px;height:25px}
.seat-controls .strip-bars i{display:block;width:4px;border-radius:1.5px;background:currentColor}
.seat-sheet[data-simple=true] header{justify-content:flex-end;position:absolute;top:10px;right:10px;z-index:2}
.seat-sheet[data-simple=true] header>div,.seat-sheet[data-simple=true] .seat-info>div{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.seat-sheet[data-simple=true] .seat-info{justify-content:center;padding:8px 0 0}
.seat-sheet[data-simple=true] .seat-info img{width:76%;height:clamp(160px,34svh,300px)}
.seat-sheet[data-simple=true] footer[hidden]{display:none}
.seat-sheet[data-simple=true]:is([data-feedback=unavailable],[data-feedback=pending],[data-feedback=fault],[data-feedback=conflict]) .seat-info img{opacity:.5}
.seat-command-status{color:var(--lu-muted);margin:0 0 12px;line-height:1.35}
.seat-command-status:empty{display:none}
`;
const readingText = v => v===null ? 'Unavailable' : v===0 ? 'Off' : label(v)+' · '+Math.abs(v)+' of 3';
const badges = {pending:'Not fitted',unavailable:'No data',fault:'Fault',conflict:'Conflict'};

// Optional local beta callback; standalone seat cards remain read-only.
// Registered controls share one placement registry; empty positions create no elements.
export function createSpatialControlRegistry(floor,tray,theme){
  const entries=new Map();
  function layout(){
    const controls=[...entries.values()],width=floor.clientWidth,height=floor.clientHeight;
    const layouts=resolveSpatialLayout(controls.map(e=>e.config),width,height,seatLayout.map(s=>s.slice(3)));
    controls.forEach(({button,config},i)=>{
      const g=layouts[i];button.dataset.placement=g.region;
      for(const [k,v] of Object.entries({x:g.x,y:g.y,width:g.width,height:g.height,'face-height':g.faceHeight,'icon-size':g.iconSize}))if(Number.isFinite(v))button.style.setProperty('--lu-spatial-'+k,v+'px');
      const parent=g.region==='tray'?tray:floor;
      if(button.parentNode!==parent)parent.append(button);
    });
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;
  observer?.observe(floor);
  return {
    mount(id,button){
      if(entries.has(id))throw Error('Spatial control already registered');
      const config=resolveSpatialControl(theme,id);
      entries.set(id,{button,config});button.classList.add('spatial-control');button.dataset.control=id;button.dataset.slot=config.slot;
      for(const [k,v] of Object.entries({'icon-stroke':config.iconStroke,'idle-contrast':config.idleContrast*100+'%','idle-tint':config.idleTint*100+'%','active-tint':config.activeTint*100+'%','edge-contrast':config.edgeContrast*100+'%',glow:config.glow*100+'%',radius:config.radius+'px'}))button.style.setProperty('--lu-spatial-'+k,v);
      layout();
    },
    layout,dispose(){observer?.disconnect();entries.clear();}
  };
}
export function createSeatView(root,config,theme,node,sendIntent,sendPrecondition,readFuelHistory) {
  const style = node('style');
  style.textContent = seatStyles + seatPanelStyles + `
.spatial-control{width:var(--lu-spatial-width,48px);height:var(--lu-spatial-height,44px);border:0;background:transparent;padding:0;display:grid;place-items:center;touch-action:manipulation;color:color-mix(in srgb,var(--lu-text) var(--lu-spatial-idle-contrast,0%),var(--lu-muted))}
.spatial-control[data-placement=floor],.spatial-control[data-placement=dashboard]{position:absolute;left:var(--lu-spatial-x);top:var(--lu-spatial-y);transform:translate(-50%,-50%);z-index:3}
.spatial-control-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:4px}
.spatial-control-tray:not(:has(.spatial-control:not([hidden]))){display:none}
.spatial-control[data-placement=tray]{position:relative;transform:none;max-width:100%}
.spatial-control:focus-visible{outline:2px solid var(--lu-text);outline-offset:2px;border-radius:var(--lu-spatial-radius,8px)}
.spatial-control[hidden],.engine-speed[hidden]{display:none}
.spatial-control .spatial-face{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;width:100%;height:var(--lu-spatial-face-height,36px);border-radius:var(--lu-spatial-radius,8px);--lu-face-radius:var(--lu-spatial-radius,8px);--lu-material-edge:var(--lu-muted);color:inherit;--lu-base:color-mix(in srgb,var(--lu-role-reserve) var(--lu-spatial-idle-tint,0%),var(--lu-shell));border-color:color-mix(in srgb,currentColor var(--lu-spatial-edge-contrast,48%),transparent)}
.spatial-control svg{width:var(--lu-spatial-icon-size,23px);height:var(--lu-spatial-icon-size,23px);flex:none}
.spatial-control svg path{stroke-width:var(--lu-spatial-icon-stroke,1.65)}
.spatial-control[data-active=true]{color:var(--lu-spatial-tone,var(--lu-role-active))}
.spatial-control[data-active=true] .spatial-face{--lu-edge-width:var(--lu-selected-edge-width,var(--lu-button-edge-width,var(--lu-base-edge-width)));--lu-material-edge:currentColor;--lu-base:color-mix(in srgb,currentColor var(--lu-spatial-active-tint,0%),var(--lu-shell));border-color:color-mix(in srgb,currentColor var(--lu-selected-edge-contrast,100%),transparent);box-shadow:var(--lu-inset),0 0 12px color-mix(in srgb,currentColor var(--lu-spatial-glow,28%),transparent)}
.spatial-control[data-pending=true] .spatial-face,.spatial-control[data-mode=unknown] .spatial-face{border-style:dashed}
.spatial-control[data-error=true] .spatial-face{border-color:var(--lu-role-warning)}
.spatial-control:disabled{cursor:default;opacity:.5}
.precondition-control .spatial-face{--lu-face-bevel:var(--lu-precondition-face-bevel,var(--lu-bevel));box-shadow:var(--lu-precondition-face-shadow,var(--lu-shadow)),var(--lu-precondition-face-inset,var(--lu-inset))}
.precondition-control[data-active=true] .spatial-face{box-shadow:var(--lu-precondition-face-inset,var(--lu-inset)),0 0 12px color-mix(in srgb,currentColor var(--lu-spatial-glow,30%),transparent)}
.precondition-control[data-mode=heat]{--lu-spatial-tone:var(--lu-role-heating)}
.precondition-control[data-mode=cool]{--lu-spatial-tone:var(--lu-role-cooling)}
.precondition-control .precondition-time{font-size:clamp(9px,3cqw,11px);font-variant-numeric:tabular-nums;white-space:nowrap}
.precondition-control .precondition-time:empty{display:none}
.precondition-control .spatial-face:has(.precondition-time:not(:empty)){gap:1px}
.precondition-control .spatial-face:has(.precondition-time:not(:empty)) svg{max-width:15px;max-height:15px}
.engine-control{--lu-spatial-tone:var(--lu-role-warning)}
.engine-control .engine-face{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:2px;padding:2px 4px;box-sizing:border-box;color:var(--lu-text)}
.engine-control[data-active=true] .engine-face{border-color:var(--lu-role-warning);--lu-material-edge:var(--lu-role-warning)}
.engine-side{display:grid;justify-items:center;align-content:center;gap:1px;min-width:0;color:var(--lu-role-unavailable)}
.engine-side[data-tone=active]{color:var(--lu-role-active)}
.engine-side[data-tone=warning]{color:var(--lu-role-warning)}
.engine-side[data-tone=critical]{color:var(--lu-role-critical)}
.engine-side svg{width:23px;height:23px}
.engine-side small{font-size:11px;color:var(--lu-text);white-space:nowrap;font-variant-numeric:tabular-nums}
.engine-center{display:grid;justify-items:center;align-items:center;color:var(--lu-muted)}
.engine-center svg{width:29px;height:29px}
.engine-center .engine-slash{display:none}
.engine-control[data-mode=stopped] .engine-slash{display:block}
.engine-control[data-mode=running] .engine-center>svg{display:none}
.engine-speed[hidden]{display:none}
.engine-speed{display:grid;justify-items:center;line-height:1;color:var(--lu-text);font-size:28px;font-weight:var(--lu-font-weight);font-variant-numeric:tabular-nums;white-space:nowrap}
.engine-speed small{font-size:10px;font-weight:500}
.engine-sheet .engine-summary{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;text-align:center}
.engine-sheet .engine-summary .parked-duration{display:grid;gap:4px;text-align:center;justify-items:center}
.engine-sheet .engine-summary svg{width:25px;height:25px}
.engine-sheet .engine-summary[data-mode=running]{color:var(--lu-role-active)}
.engine-sheet .engine-readings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--lu-segment-gap,8px);margin-top:var(--lu-popup-section-gap)}
.engine-sheet .engine-tile{position:relative;display:grid;gap:4px;justify-items:center;text-align:center;padding:var(--lu-segment-padding,12px) 5px;min-width:0}
.engine-sheet .engine-tile strong{font-size:var(--lu-popup-value-size);font-weight:var(--lu-font-weight);font-variant-numeric:tabular-nums}
.engine-sheet .engine-note{margin:var(--lu-popup-header-gap) 0 0;text-align:center;color:var(--lu-muted)}
.engine-sheet .engine-readings:empty{display:none}

`;
  const host = root.host;
  host.style.setProperty('--heat',theme.palette.heating);
  host.style.setProperty('--vent',theme.palette.cooling);
  host.style.setProperty('--fault',theme.palette.warning);
  const title = node('div','seat-header',config.label);
  title.append(node('span',null,'Read only'));
  const floor = node('div','overlay');
  floor.dataset.view='plan';floor.setAttribute('role','group');floor.setAttribute('aria-label',config.label);
  const deck = node('img','art');
  deck.alt='';
  deck.src=seatArt.floor;
  floor.append(deck);
  appendBench(floor,seatArt);
  const tray=node('div','spatial-control-tray');tray.setAttribute('role','group');tray.setAttribute('aria-label','Cabin controls');
  const spatial=createSpatialControlRegistry(floor,tray,theme);
  let prepButton,prepIcon,prepTime,prepPending=null,prepTimeout,prepError=false,prepLatest={};
  function refreshPrecondition(states=prepLatest){
    prepLatest=states;
    if(!prepButton)return;
    const d=preconditionState(states);
    if(prepPending&&((prepPending==='start'&&d.active)||(prepPending==='cancel'&&!d.active))){clearTimeout(prepTimeout);prepPending=null;prepError=false;}
    prepButton.hidden=!d.visible;
    prepButton.dataset.mode=d.mode;prepButton.dataset.active=String(d.mode==='heat'||d.mode==='cool');prepButton.dataset.pending=String(!!prepPending||d.mode==='stopping');prepButton.dataset.error=String(prepError);
    const glyph=d.mode==='heat'?'flame':d.mode==='cool'?'snow':d.mode==='unavailable'||prepError?'question':theme.preconditionIdleIcon;
    if(prepIcon.dataset.glyph!==glyph){prepIcon.dataset.glyph=glyph;prepIcon.replaceChildren(svg(glyph));}
    prepTime.textContent=d.minutes===null?'':d.minutes+'m';
    prepButton.disabled=!!prepPending||!(d.canStart||d.canCancel);
    const label=prepError?'Precondition request not confirmed':d.active?'Cancel preconditioning'+(d.minutes===null?'':' · '+d.minutes+' min remaining'):d.mode==='stopping'?'Preconditioning stopping':d.canStart?'Start preconditioning':'Preconditioning unavailable or restricted';
    prepButton.setAttribute('aria-label',label);prepButton.title=label;prepButton.setAttribute('aria-pressed',String(d.active));
  }
  if(sendPrecondition){
    prepButton=node('button','precondition-control');prepButton.type='button';prepButton.hidden=true;
    const face=node('span','precondition-face spatial-face lu-material lu-button-face');prepIcon=node('span');prepTime=node('span','precondition-time');
    face.append(prepIcon,prepTime);prepButton.append(face);spatial.mount('precondition',prepButton);
    prepButton.onclick=async()=>{
      const d=preconditionState(prepLatest);
      if(prepPending||!(d.canStart||d.canCancel))return;
      const request=d.active?'cancel':'start';prepPending=request;prepError=false;refreshPrecondition();
      const fail=()=>{if(prepPending!==request)return;clearTimeout(prepTimeout);prepPending=null;prepError=true;refreshPrecondition();};
      prepTimeout=setTimeout(fail,90000);
      try{await sendPrecondition(preconditionContract.toggle,request);}catch{fail();}
    };
  }
  // Only the published cabin floor plan exposes vehicle telemetry. No service transport.
  let engineBattery,engineFuel,engineButton,engineSpeed,engineSheet,engineStatus,engineGrid,engineNote,engineLatest={},engineConnected=true,engineTimer,engineSignature='',engineSeen=false;
  let fuelHistoryId=null,fuelHistory=null,fuelHistoryAttempted=false,fuelHistoryPending=false;
  const closeEngine=()=>{if(engineSheet?.open)engineSheet.close();};
  function refreshEngine(states=engineLatest,connected=engineConnected){
    engineLatest=states;engineConnected=connected;clearTimeout(engineTimer);
    if(!engineButton)return;
    const d=engineTelemetry(states,Date.now(),connected);
    engineSeen ||= d.visible;
    engineButton.hidden=!engineSeen;
    engineButton.dataset.mode=d.mode;engineButton.dataset.active=String(d.mode==='running');
    engineSpeed.hidden=d.mode!=='running';
    const reading=d.speed===null?'—':String(d.speed);
    if(engineSpeed.firstChild.textContent!==reading)engineSpeed.firstChild.textContent=reading;
    const label=d.mode==='running'?'Engine running'+(d.speed===null?' · speed unavailable':' · '+d.speed+' mph'):d.mode==='stopped'?'Engine off':'Engine status unavailable';
    engineButton.setAttribute('aria-label',label);engineButton.title=label;
    // A one-shot expiration invalidates retained moving readings even if no HA event arrives.
    const parked=parkedEngineSummary(states,d,Date.now(),connected);
    const next=Math.min(d.expires??Infinity,parked?.next??Infinity);
    if(Number.isFinite(next)&&host.isConnected)engineTimer=setTimeout(()=>refreshEngine(),Math.max(1,next-Date.now()+10));
    let metrics=parked?.metrics??d.metrics.filter(m=>m.key!=='voltage'||m.current);
    if(fuelHistoryId!==d.fuelEntity){fuelHistoryId=d.fuelEntity;fuelHistory=null;fuelHistoryAttempted=false;fuelHistoryPending=false;}
    const liveFuel=metrics.find(m=>m.key==='fuel'&&m.value!==null);
    if(liveFuel)fuelHistory={...liveFuel,current:false};
    if(!liveFuel&&d.mode==='stopped'&&d.fuelEntity){
      if(!fuelHistory&&connected&&readFuelHistory&&!fuelHistoryAttempted&&!fuelHistoryPending){
        const id=d.fuelEntity;fuelHistoryAttempted=true;fuelHistoryPending=true;
        Promise.resolve().then(()=>readFuelHistory(id)).then(history=>{
          if(disposed||id!==fuelHistoryId)return;
          if(!fuelHistory)fuelHistory=retainedFuelMetric(history,id);
        }).catch(()=>{}).finally(()=>{
          if(disposed||id!==fuelHistoryId)return;
          fuelHistoryPending=false;if(host.isConnected)refreshEngine();
        });
      }
      metrics=[fuelHistory??{key:'fuel',label:'Fuel level',value:null,unit:'%',current:false},...metrics.filter(m=>m.key!=='fuel')];
    }
    const voltage=metrics.find(m=>m.key==='voltage'&&m.current)?.value??null;
    const fuel=connected?(metrics.find(m=>m.key==='fuel')?.value??fuelHistory?.value??null):null;
    engineBattery.dataset.tone=chassisTone(voltage,d.mode);
    engineBattery.lastChild.textContent=voltage===null?'':voltage.toFixed(1)+' V';
    engineFuel.dataset.tone=fuelTone(fuel);
    engineFuel.lastChild.textContent=fuel===null?'':fuel+'%';
    const fill=engineFuel.querySelector('.fuel-fill');fill.setAttribute('y',String(20-12*(fuel??0)/100));fill.setAttribute('height',String(12*(fuel??0)/100));
    if(!engineSheet.open)return;
    const signature=JSON.stringify([label,d.mode,d.connection,metrics,parked?.duration]);
    if(signature===engineSignature)return;engineSignature=signature;
    engineStatus.dataset.mode=d.mode;
    if(parked){const summary=node('div','parked-duration');summary.append(node('strong','lu-value',parked.duration),node('small','lu-label','Time parked'));engineStatus.lastChild.replaceWith(summary);}else engineStatus.lastChild.replaceWith(node('strong','lu-value',label));
    engineGrid.replaceChildren();
    for(const metric of metrics){
      const tile=node('div','engine-tile popup-segment lu-material lu-segment');
      tile.dataset.metric=metric.key;tile.append(node('small','lu-label',metric.label),node('strong','lu-value',metric.value===null?'—':metric.value+' '+metric.unit));
      if(!metric.current)tile.append(node('small','lu-label',metric.value===null?'Unavailable':'Last known'));
      engineGrid.append(tile);
    }
    engineNote.hidden=d.connection==='OBD parked'&&metrics.length>0;
    engineNote.textContent=d.connection==='OBD parked'?(metrics.length?'':'No available readings'):d.connection+(metrics.length?'':' · No available readings');
  }
  if(host.hasAttribute('data-cabin-floorplan')){
    engineButton=node('button','engine-control');engineButton.type='button';engineButton.hidden=true;engineButton.setAttribute('aria-haspopup','dialog');
    const face=node('span','engine-face spatial-face lu-material lu-button-face');engineSpeed=node('span','engine-speed');engineSpeed.hidden=true;
    engineSpeed.append(node('span',null,'—'),node('small',null,' mph'));
    engineBattery=node('span','engine-side');engineBattery.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="6" width="18" height="12" rx="2"/><path d="M20 10h2v4h-2M6 12h4m-2-2v4m6-2h3"/></svg>';engineBattery.append(node('small'));
    engineFuel=node('span','engine-side');engineFuel.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="2" width="12" height="20" rx="2"/><rect x="5" y="4" width="8" height="4" rx="1"/><rect class="fuel-fill" x="5" y="20" width="8" height="0" fill="currentColor" stroke="none"/><path d="M15 16h3q3 0 3-3V7l-4-4"/></svg>';engineFuel.append(node('small'));
    const center=node('span','engine-center');const motor=svg('engine');const slash=document.createElementNS('http://www.w3.org/2000/svg','path');slash.setAttribute('d','M2 2L22 22');slash.setAttribute('stroke','currentColor');slash.setAttribute('class','engine-slash');motor.append(slash);center.append(motor,engineSpeed);face.append(engineBattery,center,engineFuel);engineButton.append(face);
    spatial.mount('engine',engineButton);
    engineSheet=node('dialog','engine-sheet lu-dialog');engineSheet.setAttribute('data-content-focus','');engineSheet.setAttribute('data-popup-profile','');engineSheet.setAttribute('aria-label','Engine and vehicle');
    const header=node('header','lu-title','Engine & vehicle'),x=node('button','lu-close');x.type='button';x.setAttribute('aria-label','Close engine telemetry');x.append(svg('close'));x.onclick=closeEngine;header.append(x);
    engineStatus=node('div','engine-summary lu-material lu-segment');engineStatus.append(svg('engine'),node('strong','lu-value','Engine status unavailable'));
    engineGrid=node('div','engine-readings lu-segment-grid');engineNote=node('p','engine-note lu-label');engineSheet.append(header,engineStatus,engineGrid,engineNote);
    engineButton.onclick=()=>{if(engineSheet.open)return;engineSignature='';if(!fuelHistoryPending)fuelHistoryAttempted=false;engineSheet.showModal();refreshEngine();};
    engineSheet.addEventListener('close',()=>refreshEngine());
    engineSheet.onclick=e=>{const r=engineSheet.getBoundingClientRect();if(e.target===engineSheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeEngine();};
  }
  const sheet = node('dialog','seat-sheet lu-dialog');
  sheet.setAttribute('data-popup-profile','');sheet.setAttribute('data-content-focus','');
  sheet.setAttribute('aria-labelledby','seat-name');
  sheet.innerHTML = `<header><div><small class="lu-label"></small><span class="lu-title" id="seat-name"></span></div><button class="lu-close" type="button" aria-label="Close"></button></header>
    <div class="seat-info"><img alt=""><div aria-live="polite"><div class="seat-level"></div><b class="lu-value"></b><p class="lu-label"></p></div></div><div class="seat-controls" role="group" aria-label="Seat comfort" hidden></div><p class="seat-command-status lu-status" role="status"></p><footer class="lu-label"></footer>`;
  root.append(style,title,floor,tray,sheet);if(engineSheet)root.append(engineSheet);spatial.layout();
  let selected, latestStates={}, disposed=false;
  const find = selector => sheet.querySelector(selector);
  const close = () => { if(sheet.open) sheet.close(); };
  find('button').append(svg('close'));find('button').onclick = close;
  sheet.onclick = event => {
    const r=sheet.getBoundingClientRect();
    if(event.target===sheet && (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))close();
  };
  const strip=find('.seat-controls');
  for(let level=-3;level<=3;level++){
    const button=node('button','lu-button lu-selectable lu-material');button.type='button';if(level!==0)button.dataset.tone=mode(level);button.dataset.level=String(level);
    button.dataset.side=mode(level);
    button.setAttribute('aria-label',readingText(level));
    button.setAttribute('aria-pressed','false');
    if(level===0)button.textContent='Off';
    else{
      const bars=node('span','strip-bars');bars.setAttribute('aria-hidden','true');
      for(let i=0;i<Math.abs(level);i++){const bar=node('i');bar.style.height=9+i*7+'px';bars.append(bar);}
      button.append(bars);
    }
    strip.append(button);
  }
  const controls=()=>Array.from(strip.querySelectorAll('[data-level]'));
  function showDetails(item) {
    const {level,status,heat,vent,target} = item.state;
    const displayLevel=status==='idle'?0:level;
    const simple=!!sendIntent;
    sheet.dataset.simple=String(simple);sheet.dataset.feedback=status;sheet.dataset.borderMode=theme.seatBorderMode;
    find('small').textContent=item.row+(sendIntent&&item.config?'':' · Read only');
    find('#seat-name').textContent=item.name;
    find('img').src=seatArt['dial-'+(displayLevel?mode(displayLevel):'off')];sheet.dataset.mode=mode(displayLevel);
    const mark=find('.seat-level');
    mark.dataset.mode=mode(displayLevel);
    mark.innerHTML=intensity(displayLevel);
    find('b').textContent=status==='pending'?'Not fitted / configured':status==='fault'?'Controller fault':status==='conflict'?'Conflicting data':status==='idle'?'Off · idle':readingText(level);
    find('p').textContent=!item.config?'Not configured':item.config.source==='request'?'Requested level':status==='idle'?'Controller idle · output not measured':'Seat feedback';
    const notes=[];
    if(!item.config) notes.push('No controller binding has been configured for this seat.');
    else if(status==='fault') notes.push('The controller reports a latched fault.');
    else if(status==='conflict') notes.push('Heat and ventilation both report active.');
    else if(status==='idle') notes.push('Normal controller idle; no active request. Actual seat output is not measured.');
    else if(item.config.source==='request') notes.push('The controller reports the requested setting. Actual seat output is unconfirmed.');
    else {
      if(heat==null) notes.push('Heating feedback unavailable.');
      if(vent==null) notes.push('Ventilation feedback unavailable.');
    }
    if(item.config?.target) notes.push('Requested setting: '+readingText(target));
    find('footer').textContent=notes.join(' ');
    const exceptional=status==='pending'||status==='fault'||status==='conflict'||status==='unavailable';
    find('footer').hidden=simple||!notes.length;
    strip.hidden=!sendIntent||!item.config;
    for(const button of controls()){
      const desired=Number(button.dataset.level);
      const plan=seatSelection(item.config,latestStates,desired);
      button.disabled=!!item.pending||!plan||!plan.commands.length;
      button.setAttribute('aria-pressed',String(displayLevel===desired));
      button.dataset.pending=String(item.pending?.plan.level===desired||(!item.pending&&item.message==='Requested · awaiting seat feedback'&&target===desired&&level!==desired));
    }
    find('.seat-command-status').textContent=item.pending?'':item.message||(simple&&exceptional?({pending:'Not configured',fault:'Controller fault',conflict:'Conflicting feedback',unavailable:'Seat feedback unavailable'})[status]:'');
  }
  async function request(level){
    const item=selected;
    if(!sendIntent||!item?.config||item.pending||disposed)return;
    const plan=seatSelection(item.config,latestStates,level);
    if(!plan?.commands.length)return;
    const pending={plan,sent:false,timer:null};
    item.pending=pending;item.message='';showDetails(item);
    const finish=message=>{
      if(item.pending!==pending)return;
      clearTimeout(pending.timer);item.pending=null;item.message=message;
      if(sheet.open&&selected===item)showDetails(item);
    };
    // Never infer physical output from successful service dispatch.
    pending.finish=finish;
    pending.timer=setTimeout(()=>finish('Request not confirmed. Check the seat and try again.'),8000);
    try{
      for(const command of plan.commands){
        if(disposed||item.pending!==pending)return;
        // Revalidate each step against the newest state. Clear and acknowledge
        // the opposite channel before energizing a new Audi climate channel.
        const current=seatSelection(item.config,latestStates,level);
        if(!current)throw Error('Seat state changed');
        if(!current.commands.some(c=>c.entity_id===command.entity_id&&c.value===command.value))continue;
        if(item.config.source==='request'&&command.value>0&&current.commands.some(c=>c.value===0))throw Error('Opposite channel not cleared');
        await sendIntent(command);
        if(item.config.source==='request'&&command.value===0&&level!==0){
          while(item.pending===pending&&!disposed&&!acknowledged(command)){
            await new Promise(resolve=>setTimeout(resolve,80));
          }
        }
      }
      if(disposed||item.pending!==pending)return;
      pending.sent=true;
      confirm(item);
    }catch{finish('Request failed. Check the seat and try again.');}
  }
  function acknowledged(c){
    const v=latestStates[c.entity_id]?.state;
    return v!=null&&String(v).trim()!==''&&Number(v)===c.value;
  }
  function confirm(item){
    const p=item.pending;
    if(!p?.sent)return;
    if(p.plan.commands.every(acknowledged)){
      p.finish(item.config.source==='feedback'&&item.state.level!==p.plan.level?'Requested · awaiting seat feedback':'');
    }
  }
  for(const button of controls())button.onclick=()=>request(Number(button.dataset.level));
  const items = seatLayout.map(([,name,row,x,y],index)=>{
    const binding=config.seats[seatKeys[index]];
    const button=node('button','hotspot');
    button.type='button';
    button.style.left=x/360*100+'%';
    button.style.top=y/634*100+'%';
    const image=node('img');
    image.alt='';
    const badge=node('span','badge');
    badge.setAttribute('aria-hidden','true');
    button.append(image,badge);
    floor.append(button);
    const item={button,image,badge,config:binding,name,row};
    const cabin=host.hasAttribute('data-cabin-floorplan');
    button.disabled=!binding&&!cabin;
    if(binding||cabin) {
      button.setAttribute('aria-haspopup','dialog');
      button.onclick=()=>{selected=item;showDetails(item);sheet.showModal();};
    }
    return item;
  });
  const cancel=()=>{clearTimeout(engineTimer);closeEngine();clearTimeout(prepTimeout);prepPending=null;close();for(const item of items){clearTimeout(item.pending?.timer);item.pending=null;item.message='';}};
  return {close,cancel,refreshPrecondition,refreshEngine,dispose(){disposed=true;spatial.dispose();cancel();},update(states){
    latestStates=states;
    for(const item of items) {
      const next=seatState(item.config,states);
      const key=JSON.stringify(next);
      if(key===item.key){confirm(item);if(sheet.open&&selected===item)showDetails(item);continue;}
      item.key=key;
      item.state=next;
      const {level,status}=next;
      const displayLevel=status==='idle'?0:level;
      const {image,badge,button}=item;
      const artKey='plan-'+(displayLevel?mode(displayLevel):'off');
      if(image.dataset.key!==artKey){image.dataset.key=artKey;image.src=seatArt[artKey];}
      button.dataset.mode=mode(displayLevel);
      button.dataset.state=status;
      if(level)badge.innerHTML=intensity(level);
      else if(host.hasAttribute('data-cabin-floorplan')&&badges[status]){
        const shape=status==='pending'?'<circle cx="10" cy="10" r="6" stroke-dasharray="2 2"/>':status==='unavailable'?'<circle cx="10" cy="10" r="7"/><path d="M10 6v4m0 3v1"/>':'<path d="M10 2l8 15H2zM10 7v4m0 3v1"/>';
        badge.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true">'+shape+'</svg>';
      }else badge.textContent=badges[status]||'';
      const text=badges[status]||(status==='idle'?'Off · controller idle; output not measured':((status==='request'?'Requested ':'')+readingText(level)));
      button.setAttribute('aria-label',item.row+' · '+item.name+', '+text);
      confirm(item);
      if(!item.pending&&item.message==='Requested · awaiting seat feedback'&&item.state.level===item.state.target)item.message='';
      if(sheet.open && selected===item)showDetails(item);
    }
  }};
}
