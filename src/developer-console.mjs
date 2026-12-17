import {engineTelemetry} from './engine.mjs';
import {mergeTheme} from './model.mjs';
import {themeVars,sharedMaterialCSS,svg} from './appearance.mjs';
import {vehicleSystems,groupVehicleStates,systemSummary,interactionLabel,consoleEquipment,consoleSystemOrder,consoleSystemIcons,consoleEquipmentView,equipmentRows} from './vehicle-systems.mjs';

const vcNode=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
const vcButton=(text,fn)=>{const b=vcNode('button','button',text);b.type='button';b.onclick=fn;return b;};
const vcStyle=sharedMaterialCSS+`
:host{display:block;min-height:100%;background:var(--lu-bg,#11161c);color:var(--lu-text,#f0f4f7);font:14px system-ui,sans-serif}
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}
.page{max-width:1800px;margin:auto;padding:20px;display:grid;gap:16px}
header,.toolbar,.nav{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
header{justify-content:space-between}h1,h2,h3,p{margin:0}h1{font-size:25px}h2{font-size:20px}h3{font-size:16px}
.muted,small{color:var(--lu-muted,#aebbc7)}.status{font-size:12px;color:var(--lu-muted)}
.button,.nav button,input,select{border:1px solid color-mix(in srgb,var(--lu-role-reserve) 45%,transparent);border-radius:8px;background:var(--lu-base,#292e35);padding:9px 12px}
button{cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--lu-role-active);outline-offset:2px}
.nav{position:sticky;top:0;background:var(--lu-bg);z-index:3;padding:8px 0;border-bottom:1px solid color-mix(in srgb,var(--lu-role-reserve) 30%,transparent)}
.nav button[aria-pressed=true]{border-color:var(--lu-role-active);box-shadow:inset 0 -2px var(--lu-role-active)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px;align-items:stretch}
.summary{display:grid;gap:12px;text-align:left;padding:16px;border-radius:12px;border:1px solid color-mix(in srgb,var(--lu-role-reserve) 40%,transparent);background:var(--lu-base);min-width:0}
.summary:hover{border-color:var(--lu-role-active)}.summary .heading{display:flex;justify-content:space-between;gap:8px;align-items:center}
.metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.metric{display:grid;gap:3px;min-width:0}.metric strong{font-size:17px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.summary .foot{color:var(--lu-muted);font-size:12px}.attention{color:var(--lu-role-warning)}
.workspace{display:grid;gap:14px}.detail-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;background:var(--lu-base);padding:14px;border-radius:12px}
.table-wrap{overflow:auto;max-height:70vh;border:1px solid color-mix(in srgb,var(--lu-role-reserve) 30%,transparent);border-radius:10px}
table{border-collapse:collapse;width:100%;text-align:left;font-size:13px}th,td{padding:10px;border-bottom:1px solid color-mix(in srgb,var(--lu-role-reserve) 20%,transparent);vertical-align:top}
th{position:sticky;top:0;background:var(--lu-base);z-index:1}td{max-width:440px;overflow-wrap:anywhere}.entity-name{display:block;font-weight:550}.entity-id{display:block;font-size:11px;color:var(--lu-muted)}
td .button{font-size:12px;padding:6px 10px;white-space:nowrap}.device-heading td{background:var(--lu-base);font-weight:650}
.detail-state{font-variant-numeric:tabular-nums}.detail-state[data-missing=true]{color:var(--lu-role-warning)}
.history{display:grid;gap:8px;padding:14px;border:1px solid color-mix(in srgb,var(--lu-role-reserve) 30%,transparent);border-radius:10px}
.history svg{display:block;width:100%;height:auto;max-height:240px}.history-legend{display:flex;gap:12px;flex-wrap:wrap}
@media(max-width:700px){.page{padding:12px}.nav{position:static}.table-wrap{max-height:none}.entity-id{display:none}td,th{padding:7px}}

.page{max-width:1440px;padding:clamp(12px,2.5vw,32px);gap:var(--lu-spacing)}
.page>header{padding:0 0 8px;align-items:center}.page h1{font-weight:var(--lu-popup-title-weight);letter-spacing:-.025em}
.nav{display:none}.nav[data-diagnostics=true]{display:flex;position:static}
.cards{grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--lu-spacing);align-items:start}
.system-card{grid-column:span var(--lu-system-span,4);padding:var(--lu-padding);display:grid;gap:var(--lu-spacing);min-width:0}
.system-card[data-empty=true]{padding-block:10px}
.system-heading{display:flex;align-items:center;gap:9px;min-width:0}
.system-heading h2{font-size:var(--lu-popup-title-size);font-weight:var(--lu-popup-title-weight);flex:1;min-width:0}
.system-heading .lu-icon{width:22px;height:22px;color:var(--lu-role-reserve);flex:none}
.icon-action{border:0;background:none;display:grid;place-items:center;width:38px;height:38px;flex:none;padding:0;border-radius:var(--lu-button-radius,8px);color:var(--lu-muted)}
.icon-action:hover{color:var(--lu-text)}.icon-action svg{width:19px;height:19px}
.equipment-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,118px),1fr));gap:var(--lu-segment-gap,var(--lu-spacing))}
.equipment{min-height:var(--lu-button-min-height,44px);display:grid;gap:8px;text-align:left;padding:var(--lu-segment-padding,12px);min-width:0;align-content:start}
.equipment[data-primary=true]{grid-column:1/-1}.equipment:hover{--lu-material-edge:var(--lu-role-active)}
.equipment[data-tone=active]{--lu-material-edge:var(--lu-role-active)}
.equipment[data-tone=warning]{--lu-material-edge:var(--lu-role-warning)}
.equipment-heading{display:flex;align-items:center;gap:7px;font-size:var(--lu-popup-label-size);color:var(--lu-muted)}
.equipment-heading span{flex:1;min-width:0}.equipment-heading .lu-icon{width:19px;height:19px;flex:none}
.equipment-heading .lu-icon:last-child{width:15px;height:15px}
.equipment-metrics{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,95px),1fr))}
.equipment-metrics .metric strong{font-size:clamp(15px,1.6vw,var(--lu-font-size));font-weight:var(--lu-font-weight);line-height:1.15}
.equipment-metrics .metric small{font-size:var(--lu-popup-label-size);line-height:1.2}
.equipment[data-primary=true] .equipment-metrics .metric:first-child strong{font-size:var(--lu-font-size)}
.metric[data-missing=true] strong{font-size:var(--lu-popup-label-size);color:var(--lu-role-unavailable)}
.reserve-track{height:6px;border-radius:99px;background:color-mix(in srgb,var(--lu-role-reserve) 22%,var(--lu-bg));overflow:hidden}
.reserve-track>span{display:block;height:100%;background:var(--lu-role-reserve);border-radius:inherit}
.system-note{font-size:var(--lu-popup-label-size);color:var(--lu-muted);line-height:1.4}
.equipment-sheet{--lu-popup-max-width:var(--lu-console-popup-max-width,640px)}
.equipment-sheet .detail-content{display:grid;gap:var(--lu-popup-section-gap)}
.equipment-sheet .detail-section{display:grid;gap:var(--lu-segment-gap,var(--lu-spacing))}
.equipment-sheet .detail-section h3{font-size:var(--lu-popup-label-size);font-weight:var(--lu-popup-title-weight);color:var(--lu-muted)}
.equipment-sheet .detail-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,136px),1fr));gap:var(--lu-segment-gap,var(--lu-spacing))}
.equipment-sheet .detail-tile{display:grid;gap:4px;text-align:left;padding:var(--lu-segment-padding,12px);min-width:0;color:var(--lu-text)}
.equipment-sheet .detail-tile strong{font-weight:var(--lu-font-weight);overflow-wrap:anywhere}
.equipment-sheet .detail-tile[data-missing=true] strong{color:var(--lu-role-unavailable)}
.equipment-sheet .dialog-footer{display:flex;gap:var(--lu-spacing);flex-wrap:wrap;margin-top:var(--lu-popup-section-gap)}
.equipment-sheet .dialog-footer button{flex:1;min-height:44px}
@media(max-width:1050px){.system-card{grid-column:span 6}.system-card[data-system=energy]{grid-column:span 12}}
@media(max-width:600px){.system-card,.system-card[data-system]{grid-column:span 12}.equipment-metrics .metric strong{font-size:var(--lu-popup-value-size)}}
`;

export class VehicleConsole extends HTMLElement{
 constructor(){
  super();this.attachShadow({mode:'open'});this._active='overview';this._registry=[];this._devices=[];this._groups={};this._generation=0;this._historyGeneration=0;this._scheduled=0;this._filter='';this._mode='all';
  const n=vcNode,style=n('style');style.textContent=vcStyle;
  const page=n('div','page'),header=n('header'),label=n('div');label.append(n('h1',null,'Vehicle Console'),n('p','muted','Systems and equipment'));
  this._status=n('span','status','Connecting to Home Assistant…');this._status.setAttribute('role','status');
  header.append(label,this._status,vcButton('Refresh design',()=>this._load()),vcButton('Home Assistant menu',()=>this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}))));
  this._nav=n('nav','nav');this._nav.setAttribute('aria-label','Vehicle systems');this._navButtons=new Map();
  for(const [id,name] of [['overview','Overview'],...vehicleSystems.map(s=>[s.id,s.label])]){const b=vcButton(name,()=>this._select(id));b.setAttribute('aria-pressed',String(id===this._active));this._nav.append(b);this._navButtons.set(id,b);}
  this._body=n('main','workspace');page.append(header,this._nav,this._body);
  const sheet=this._equipmentSheet=n('dialog','equipment-sheet lu-dialog');sheet.setAttribute('data-popup-profile','');sheet.setAttribute('data-content-focus','');sheet.setAttribute('aria-labelledby','equipment-title');
  const sheetHeader=n('header'),title=this._equipmentTitle=n('span','lu-title');title.id='equipment-title';
  const close=vcButton('',()=>sheet.close());close.className='lu-close';close.setAttribute('aria-label','Close equipment details');close.append(svg('close'));sheetHeader.append(title,close);
  this._equipmentContent=n('div','detail-content');this._equipmentFooter=n('div','dialog-footer');sheet.append(sheetHeader,this._equipmentContent,this._equipmentFooter);
  sheet.addEventListener('close',()=>{this._equipmentSelection=null;this._equipmentSignature=null;});
  sheet.onclick=e=>{const r=sheet.getBoundingClientRect();if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))sheet.close();};
  this.shadowRoot.append(style,page,sheet);
 }
 get states(){return this._hass?.states??{};}
 set hass(value){this._hass=value;if(!this.isConnected)return;if(!this._loaded)this._load();else this._schedule();}
 connectedCallback(){themeVars(this,mergeTheme());if(this._hass)this._load();}
 disconnectedCallback(){clearTimeout(this._obdTimer);this._generation++;this._historyGeneration++;this._loading=false;this._loaded=false;if(this._scheduled)cancelAnimationFrame(this._scheduled);this._scheduled=0;}
 async _load(){
  if(this._loading||!this._hass)return;this._loading=true;const generation=++this._generation;
  const read=async msg=>{try{return await this._hass.callWS(msg);}catch{return null;}};
  const [design,registry,devices]=await Promise.all([read({type:'living_ui_publish/get_beta'}),read({type:'config/entity_registry/list'}),read({type:'config/device_registry/list'})]);
  if(generation!==this._generation||!this.isConnected)return;
  this._registry=Array.isArray(registry)?registry:[];this._devices=Array.isArray(devices)?devices:[];
  this._theme=mergeTheme(design?.release?.design?.theme);themeVars(this,this._theme);this.style.setProperty('--lu-console-popup-max-width',(this._theme.consolePopupWidth??640)+'px');
  this._loaded=true;this._loading=false;this._status.textContent='HA state snapshot · '+(Array.isArray(registry)&&Array.isArray(devices)?'device registry available':'device grouping fallback');
  this._render();
 }
 _schedule(){if(this._scheduled)return;this._scheduled=requestAnimationFrame(()=>{this._scheduled=0;if(this.isConnected)this._update();});}
 _refreshGroups(){this._groups=groupVehicleStates(this.states,this._registry,this._devices);}
 _select(id){if(id===this._active)return;this._active=id;this._nav.dataset.diagnostics=String(id!=='overview');this._historyGeneration++;this._filter='';this._mode='all';this._equipmentFilter=null;for(const [key,b] of this._navButtons)b.setAttribute('aria-pressed',String(key===id));this._render();}
 _render(){this._refreshGroups();this._body.replaceChildren();this._summaryNodes=new Map();if(this._active==='overview')this._overview();else this._detail();this._update();}
 _metric(label,value){const n=vcNode('div','metric');n.append(vcNode('small',null,label),vcNode('strong',null,value));return n;}
 _overview(){
  const n=vcNode,grid=n('div','cards');this._body.append(grid);
  for(const id of consoleSystemOrder){
   const system=vehicleSystems.find(s=>s.id===id),card=n('section','system-card lu-material');card.dataset.system=id;card.style.setProperty('--lu-system-span',String(this._theme?.consoleLayout?.[id]??(id==='energy'?8:4)));
   const heading=n('div','system-heading'),icon=svg(consoleSystemIcons[id]),label=n('h2',null,system.label);
   const details=vcButton('',()=>this._select(id));details.className='icon-action';details.setAttribute('aria-label','Diagnostics: '+system.label);details.title='Engineering diagnostics';details.append(svg('chevron'));heading.append(icon,label,details);
   const items=n('div','equipment-grid'),note=n('div','system-note');card.append(heading,items,note);grid.append(card);this._summaryNodes.set(id,{card,items,note,buttons:new Map()});
  }
 }
 _metricView(metric){
  const m=this._metric(metric.label,metric.text);m.dataset.missing=String(!!metric.missing);return m;
 }
 _equipmentView(system,equipment,obd){
  return consoleEquipmentView(equipment,this._groups[system]??[],this.states,obd);
 }
 _update(){
  this._refreshGroups();clearTimeout(this._obdTimer);
  const connected=this._hass?.connected!==false,obd=engineTelemetry(this.states,Date.now(),connected);
  if(obd.expires!==null&&this.isConnected)this._obdTimer=setTimeout(()=>this._schedule(),Math.max(1,obd.expires-Date.now()+10));
  this._status.textContent=connected?'Home Assistant · connected':'Home Assistant · disconnected — last received states';
  if(this._active!=='overview'){this._updateDetail();return;}
  for(const id of consoleSystemOrder){
   const node=this._summaryNodes.get(id);if(!node)continue;
   const definitions=consoleEquipment[id]??[],visible=[];
   for(const equipment of definitions){
    const view=this._equipmentView(id,equipment,obd);
    if(!view.installed&&!equipment.always)continue;
    visible.push(equipment.id);let entry=node.buttons.get(equipment.id);
    if(!entry){
     const b=vcButton('',()=>this._openEquipment(id,equipment.id));b.className='equipment lu-material lu-button';b.dataset.primary=String(!!equipment.primary);b.dataset.equipment=equipment.id;b.setAttribute('aria-label','Open '+equipment.label+' details');b.setAttribute('aria-haspopup','dialog');
     const heading=vcNode('div','equipment-heading');heading.append(svg(equipment.icon),vcNode('span',null,equipment.label),svg('chevron'));
     const metrics=vcNode('div','equipment-metrics');b.append(heading,metrics);
     const track=vcNode('div','reserve-track');track.append(vcNode('span'));track.hidden=true;if(equipment.id==='battery')b.append(track);
     entry={b,metrics,track};node.buttons.set(equipment.id,entry);node.items.append(b);
    }
    const summary=view.summary.length?view.summary:[{label:'Status',text:equipment.empty??'Telemetry unavailable',missing:true}];
    const signature=JSON.stringify(summary);if(entry.signature===signature)continue;entry.signature=signature;
    entry.metrics.replaceChildren(...summary.map(m=>this._metricView(m)));
    const reserve=summary.find(m=>m.label==='Reserve');const power=summary.find(m=>m.label==='Net power');
    entry.track.hidden=!(reserve&&Number.isFinite(reserve.value)&&reserve.value>=0&&reserve.value<=100);
    if(!entry.track.hidden){entry.track.firstChild.style.width=reserve.value+'%';entry.track.firstChild.style.background=power?.value>0?'var(--lu-role-charging)':'var(--lu-role-reserve)';}
    entry.b.dataset.tone=summary.some(m=>m.active===true)||['solar','alternator'].includes(equipment.id)&&summary.some(m=>m.label==='Output'&&m.value>0)?'active':'neutral';
   }
   for(const [key,entry] of node.buttons)if(!visible.includes(key)){entry.b.remove();node.buttons.delete(key);}
   node.card.dataset.empty=String(!visible.length);node.note.hidden=visible.length>0;
   node.note.textContent='No mapped equipment';
  }
  if(this._equipmentSheet.open)this._updateEquipment(obd);
 }
 _openEquipment(system,id){
  this._equipmentSelection={system,id};this._equipmentSignature=null;const equipment=consoleEquipment[system].find(e=>e.id===id);
  this._equipmentTitle.textContent=equipment.label;
  const diagnostics=vcButton('Engineering diagnostics',()=>{this._equipmentSheet.close();this._select(system);this._equipmentFilter=equipment;this._filter='';this._updateDetail(true);});diagnostics.classList.add('lu-material','lu-button');
  this._equipmentFooter.replaceChildren(diagnostics);this._updateEquipment(engineTelemetry(this.states,Date.now(),this._hass?.connected!==false));this._equipmentSheet.showModal();
 }
 _updateEquipment(obd){
  if(!this._equipmentSelection)return;const {system,id}=this._equipmentSelection,equipment=consoleEquipment[system].find(e=>e.id===id);
  const view=this._equipmentView(system,equipment,obd);const signature=JSON.stringify(view);if(signature===this._equipmentSignature)return;this._equipmentSignature=signature;
  const n=vcNode,parts=[];
  if(view.connection)parts.push(n('p','muted',view.connection));
  if(!view.sections.length)parts.push(n('p','muted',equipment.empty??'No mapped readings available.'));
  for(const section of view.sections){
   const region=n('section','detail-section'),grid=n('div','detail-tiles lu-segment-grid');region.append(n('h3',null,section.label),grid);
   for(const m of section.metrics){
    const tile=m.id?vcButton('',()=>{this._equipmentSheet.close();this._moreInfo(m.id);}):n('div');tile.className='detail-tile lu-material lu-segment';tile.dataset.missing=String(!!m.missing);
    if(m.id)tile.setAttribute('aria-label',m.label+' — native details');
    tile.append(n('span','lu-label',m.label),n('strong','lu-value',m.text));grid.append(tile);
   }
   parts.push(region);
  }
  const scroll=this._equipmentSheet.scrollTop;this._equipmentContent.replaceChildren(...parts);this._equipmentSheet.scrollTop=scroll;
 }
 _detail(){
  const n=vcNode,system=vehicleSystems.find(s=>s.id===this._active);if(!system)return;
  this._body.append(n('h2',null,system.label),n('p','muted',system.description));
  this._detailSummary=n('div','detail-summary');this._body.append(this._detailSummary);
  const toolbar=n('div','toolbar'),search=n('input');search.type='search';search.placeholder='Filter devices or entities';search.setAttribute('aria-label','Filter entities');search.oninput=()=>{this._filter=search.value.toLowerCase();this._updateDetail(true);};
  const mode=n('select');mode.setAttribute('aria-label','Entity filter');for(const [id,label] of [['all','All entities'],['unavailable','Unavailable'],['controls','Native controls'],['engineering','Engineering / diagnostic']]){const o=n('option',null,label);o.value=id;mode.append(o);}mode.onchange=()=>{this._mode=mode.value;this._updateDetail(true);};toolbar.append(search,mode);this._clearScope=vcButton('All system equipment',()=>{this._equipmentFilter=null;this._updateDetail(true);});toolbar.append(this._clearScope);
  this._count=n('span','muted');toolbar.append(this._count);this._body.append(toolbar);
  this._table=n('div','table-wrap');this._body.append(this._table);this._detailSignature=null;
  this._history=n('section','history');this._history.append(n('h3',null,'History comparison'),n('p','muted','Select up to three numeric sensors and query native HA recorder history. No new database.'));
  const controls=n('div','toolbar');this._historySelect=n('select');this._historySelect.multiple=true;this._historySelect.size=4;this._historySelect.setAttribute('aria-label','History sensors');
  const hours=n('select');hours.setAttribute('aria-label','History time range');for(const v of [1,6,24,72]){const o=n('option',null,v+' hours');o.value=String(v);hours.append(o);}hours.value='24';controls.append(this._historySelect,hours,vcButton('Load history',()=>this._loadHistory(Number(hours.value))));
  this._historyResult=n('div','muted','Choose numeric sensors.');this._history.append(controls,this._historyResult);this._body.append(this._history);this._historyIds=null;
 }
 _updateDetail(force=false){
  const n=vcNode,system=vehicleSystems.find(s=>s.id===this._active);if(!system||!this._table)return;
  const allRows=this._groups[system.id]??[],rows=this._equipmentFilter?equipmentRows(this._equipmentFilter,allRows):allRows,summary=systemSummary(system,rows,this.states),filtered=rows.filter(r=>{
   const action=interactionLabel(r.id);
   return (!this._filter||[r.id,r.name,r.device,r.text].some(v=>String(v).toLowerCase().includes(this._filter)))&&(this._mode==='all'||this._mode==='unavailable'&&r.missing||this._mode==='controls'&&action==='Native control'||this._mode==='engineering'&&action==='Engineering / native');
  });
  this._clearScope.hidden=!this._equipmentFilter;
  const signature=JSON.stringify([summary,filtered.map(r=>[r.id,r.name,r.device,r.text,r.entity.last_updated])]);
  if(force||signature!==this._detailSignature){
   this._detailSignature=signature;this._detailSummary.replaceChildren(...summary.metrics.map(m=>this._metric(m.label,m.text)));
   if(!summary.metrics.length)this._detailSummary.append(this._metric('Telemetry',summary.installed?'Available':'No mapped live entities'));
   this._count.textContent=filtered.length+' of '+rows.length+' entities';
   const table=n('table'),head=n('thead'),tr=n('tr');for(const label of ['Entity','Current state','Last updated','Interaction'])tr.append(n('th',null,label));head.append(tr);table.append(head);const body=n('tbody');let device=null;
   for(const r of filtered){
    if(r.device!==device){device=r.device;const heading=n('tr','device-heading'),cell=n('td',null,device);cell.colSpan=4;heading.append(cell);body.append(heading);}
    const row=n('tr'),name=n('td');name.append(n('span','entity-name',r.name),n('span','entity-id',r.id));const state=n('td','detail-state',r.text);state.dataset.missing=String(r.missing);
    const interaction=n('td');interaction.append(vcButton(interactionLabel(r.id),()=>this._moreInfo(r.id)));
    row.append(name,state,n('td',null,r.entity.last_updated?new Date(r.entity.last_updated).toLocaleString():'—'),interaction);body.append(row);
   }
   if(!filtered.length){const row=n('tr'),cell=n('td',null,'No matching live entities.');cell.colSpan=4;row.append(cell);body.append(row);}
   table.append(body);const scroll=this._table.scrollTop;this._table.replaceChildren(table);this._table.scrollTop=scroll;
  }
  const numeric=rows.filter(r=>r.id.startsWith('sensor.')&&!r.missing&&String(r.entity.state).trim()!==''&&Number.isFinite(Number(r.entity.state)));
  const key=numeric.map(r=>r.id).join('|');if(key!==this._historyIds){const selected=new Set([...this._historySelect.selectedOptions].map(o=>o.value));this._historyIds=key;this._historySelect.replaceChildren(...numeric.map(r=>{const o=n('option',null,r.name);o.value=r.id;o.selected=selected.has(r.id);return o;}));}
 }
 _moreInfo(id){
  if(!Object.hasOwn(this.states,id))return;
  if(interactionLabel(id)==='Engineering / native'&&!window.confirm('Open native diagnostic controls for '+id+'? Use only verified procedures and existing equipment safeguards.'))return;
  this.dispatchEvent(new CustomEvent('hass-more-info',{detail:{entityId:id},bubbles:true,composed:true}));
 }
 async _loadHistory(hours){
  const selected=[...this._historySelect.selectedOptions].map(o=>o.value);if(selected.length<1||selected.length>3){this._historyResult.textContent='Select one to three sensors.';return;}
  if(![1,6,24,72].includes(hours))return;const generation=++this._historyGeneration;this._historyResult.textContent='Reading recorder history…';
  try{
   const end=new Date(),start=new Date(end.getTime()-hours*3600000);
   const history=await this._hass.callWS({type:'history/history_during_period',start_time:start.toISOString(),end_time:end.toISOString(),entity_ids:selected,minimal_response:true,no_attributes:true,significant_changes_only:false});
   if(generation!==this._historyGeneration||!this.isConnected)return;
   this._drawHistory(history,selected,start.getTime(),end.getTime());
  }catch(e){if(generation===this._historyGeneration)this._historyResult.textContent='History unavailable: '+(e?.message??'Recorder request failed');}
 }
 _drawHistory(history,selected,start,end){
  const n=vcNode,root=this._historyResult;root.replaceChildren();
  for(const id of selected){
   const rows=Array.isArray(history?.[id])?history[id]:[],points=rows.map(r=>{const raw=r.s??r.state,time=r.lu??r.last_updated??r.last_changed;return {value:raw==null||String(raw).trim()===''?NaN:Number(raw),time:typeof time==='number'?time*1000:Date.parse(time)};}).filter(p=>Number.isFinite(p.time)).sort((a,b)=>a.time-b.time);
   const valid=points.filter(p=>Number.isFinite(p.value));const title=n('strong',null,this.states[id]?.attributes?.friendly_name??id);root.append(title);
   if(!valid.length){root.append(n('p','muted','No numeric history returned.'));continue;}
   let lo=Infinity,hi=-Infinity;for(const p of valid){lo=Math.min(lo,p.value);hi=Math.max(hi,p.value);}const range=hi-lo||1;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 640 130');svg.setAttribute('role','img');svg.setAttribute('aria-label','History for '+id);
   const make=(tag,attrs)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
   svg.append(make('rect',{x:4,y:4,width:632,height:122,rx:6,fill:'var(--lu-bg)'}));
   let path='',pen=false;
   for(const p of points){if(!Number.isFinite(p.value)){pen=false;continue;}const x=8+624*Math.max(0,Math.min(1,(p.time-start)/(end-start))),y=hi===lo?64:118-108*(p.value-lo)/range;path+=(pen?' L':' M')+x.toFixed(2)+' '+y.toFixed(2);pen=true;}
   svg.append(make('path',{d:path,fill:'none',stroke:'var(--lu-role-active)','stroke-width':1.8,'stroke-linejoin':'round'}));root.append(svg,n('p','muted','Range '+lo.toFixed(2)+' to '+hi.toFixed(2)+' '+(this.states[id]?.attributes?.unit_of_measurement??'')+' · '+valid.length+' recorded values'));
  }
  root.append(n('small',null,'Shared time window; each sensor has its own vertical scale. Missing/non-numeric samples break the line.'));
 }
}
if(!customElements.get('living-ui-developer-panel'))customElements.define('living-ui-developer-panel',VehicleConsole);
