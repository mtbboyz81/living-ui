// Headerless local HA beta panel; maintenance controls are separate from driving UI.
import { designErrors, VERSION, mergeTheme } from './model.mjs';
import { themeVars, sharedMaterialCSS, svg } from './appearance.mjs';
const REFRESH_INTERVAL = 5_000;
const START_PANEL = 'living-ui-beta';
// Use the authenticated user's native frontend preferences, not system defaults.
export async function readStartPage(callWS){
  const result=await callWS({type:'frontend/get_user_data',key:'core'});
  const value=result?.value;
  if(value===null)return {};
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Unexpected user preferences');
  return value;
}
export async function setLivingUIStartPage(callWS,enabled){
  const current=await readStartPage(callWS);
  const next={...current};
  if(enabled)next.default_panel=START_PANEL;
  else if(current.default_panel===START_PANEL)delete next.default_panel;
  else return current;
  await callWS({type:'frontend/set_user_data',key:'core',value:next});
  const verified=await readStartPage(callWS);
  if(enabled?verified.default_panel!==START_PANEL:verified.default_panel===START_PANEL)throw Error('Start page preference not confirmed');
  return verified;
}
// Read the configured local sensors without sending any equipment commands.
// Missing, unmetered and zero values are intentionally distinct.
export function derivePowerBrief(bindings,states){
  const reading=(key,units)=>{
    const id=bindings?.[key],s=id&&states?.[id];
    if(!s||s.state==null||['unknown','unavailable',''].includes(String(s.state).trim()))return null;
    const value=Number(s.state),unit=s.attributes?.unit_of_measurement;
    return Number.isFinite(value)&&Object.hasOwn(units,unit)?value*units[unit]:null;
  };
  const watts={W:1,kW:1000},energy={Wh:.001,kWh:1};
  const text=key=>{const s=states?.[bindings?.[key]]?.state;return s&&s!=='unknown'&&s!=='unavailable'?String(s):null;};
  const sources=['solar','alternator','shore'].map(key=>{
    const value=reading(key,watts);
    return {key,value:value!==null&&value>=0?value:null,configured:!!bindings?.[key]};
  });
  const complete=sources.every(s=>s.value!==null);
  const total=complete?sources.reduce((a,s)=>a+s.value,0):null;
  const net=reading('net',watts),health=text('health');
  const load=total!==null&&net!==null&&(!bindings?.health||health==='fresh')&&total-net>=-5?Math.max(0,total-net):null;
  // Residual is net battery gain minus known inputs, not a measured charger output.
  // Unmeasured solar and concurrent loads can affect it; never use it for load accounting.
  const known=sources.filter(s=>s.key!=='shore'&&s.value!==null).reduce((sum,s)=>sum+s.value,0);
  const shoreEstimate=!sources[2].configured&&net!==null&&(!bindings?.health||health==='fresh')&&net-known>0?net-known:null;
  const soc=reading('soc',{'%':1});
  return {soc:soc!==null&&soc>=0&&soc<=100?soc:null,net,energy:reading('energy',energy),capacity:reading('capacity',{Ah:1}),voltage:reading('voltage',{V:1}),current:reading('current',{A:1}),temperature:reading('temperature',{'°F':1,'°C':1}),temperatureUnit:states?.[bindings?.temperature]?.attributes?.unit_of_measurement,chargeAllowed:text('charge_allowed'),cellDelta:reading('cell_delta',{V:1000,mV:1}),health,sources,shoreEstimate,total,load,engine:text('engine'),chargeToday:reading('charge_today',energy),dischargeToday:reading('discharge_today',energy),solarToday:reading('solar_today',energy),alternatorToday:reading('alternator_today',energy),shoreToday:reading('shore_today',energy),solarRemaining:reading('solar_remaining',energy),solarTomorrow:reading('solar_tomorrow',energy),accounting:text('accounting')};
}

// Preserve the original 360:634 artwork; allow scrolling rather than tiny seats on short screens.
export function floorplanWidth(width, remainingHeight, headerHeight, footerHeight){
  if(![width,remainingHeight,headerHeight,footerHeight].every(Number.isFinite)||width<=0)return null;
  // Prefer scrolling over shrinking named spatial touch targets on short viewports.
  return Math.floor(Math.min(width,540,Math.max(280,(remainingHeight-headerHeight-footerHeight)*360/634)));
}
export class PublishedLivingUI extends HTMLElement {
  constructor(){
    super(); this.attachShadow({mode:'open'}); this._generation=0; this._children=[];
    const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
    const style=node('style');
    style.textContent=`
      :host{display:block;width:100%;min-height:100%;box-sizing:border-box;background:var(--lu-panel-background,#11161c);color:var(--lu-panel-text,#f0f4f7)}
      .page{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:var(--lu-padding,12px);gap:var(--lu-spacing,10px)}
      .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--lu-spacing,10px)}.grid>*{min-width:0}
      .empty{padding:18px 8px;font:14px system-ui;opacity:.75}.empty[hidden]{display:none}
      .maintenance{display:flex;justify-content:flex-end;margin-top:auto;padding-top:4px}
      :host([data-developer-preview]) .maintenance{display:none}
      button{font:inherit;color:inherit;cursor:pointer;background:transparent;touch-action:manipulation}
      .admin-trigger{border:0;width:44px;height:44px;display:grid;place-items:center;opacity:.38;border-radius:50%;font:24px system-ui}
      .admin-trigger:hover,.admin-trigger:focus-visible{opacity:1;background:#ffffff0d}

      
      .admin-sheet .action[hidden],.admin-sheet p[hidden]{display:none}
      .admin-sheet .action{display:block;width:100%;text-align:left;padding:10px var(--lu-padding);margin-top:var(--lu-popup-header-gap)}
      .start-page-note{color:var(--lu-muted);margin:6px 2px 10px;line-height:1.4}
      .start-page-note:empty{display:none}
      .admin-status{overflow-wrap:anywhere;line-height:1.45;color:var(--lu-muted);margin:0 0 12px}

      .power-sheet .hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:var(--lu-segment-gap,var(--lu-spacing));padding:var(--lu-segment-padding,var(--lu-padding))}
      .power-sheet .hero-battery{height:102px;display:grid;place-items:center;position:relative}
      .power-sheet .hero:has(.hero-battery):not(:has(.hero-net)),.power-sheet .hero:has(.hero-net):not(:has(.hero-battery)){grid-template-columns:1fr}
      .power-sheet .hero-battery svg{width:100%;height:100%;overflow:visible}
      .power-sheet .hero-battery .soc{position:absolute;--lu-primary-size:clamp(20px,7vw,calc(var(--lu-font-size) * 1.21));font-weight:var(--lu-font-weight);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
      .power-sheet .hero-net{text-align:center;min-width:0}
      .power-sheet .hero-net strong{display:block;--lu-primary-size:clamp(20px,6.7vw,calc(var(--lu-font-size) * 1.21));font-weight:var(--lu-font-weight);letter-spacing:-.035em;font-variant-numeric:tabular-nums;white-space:nowrap}
      .power-sheet .hero-net small,.power-sheet .hero-meta{color:var(--lu-muted);font-size:var(--lu-detail-size)}
      .power-sheet .hero-net svg{width:var(--lu-icon-size);height:var(--lu-icon-size)}
      .power-sheet .hero-meta{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;padding-top:8px;border-top:1px solid #ffffff15;font-variant-numeric:tabular-nums}
      .power-sheet .hero-meta>span{display:flex;align-items:baseline;justify-content:space-between;gap:4px;flex-wrap:wrap}
      .power-sheet .hero-meta strong{white-space:nowrap}
      .power-sheet .source-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:var(--lu-segment-gap,8px)}
      .power-sheet .source-tile{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:var(--lu-segment-padding,12px) 5px}
      .power-sheet .source-tile svg{width:var(--lu-icon-size);height:var(--lu-icon-size);color:var(--tone)}
      .power-sheet .source-tile strong{font-weight:var(--lu-font-weight);white-space:nowrap;font-variant-numeric:tabular-nums}
      .power-sheet .source-tile small{font-size:var(--lu-popup-label-size);color:var(--lu-muted);text-align:center;line-height:1.2}
      .power-sheet .source-tile[data-inactive=true]{opacity:.85}
      .power-sheet .source-tile[data-estimate=true]{border-style:dashed}
      .power-sheet .brief-energy{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--lu-segment-gap,8px)}
      .power-sheet .energy-tile{display:flex;gap:8px;align-items:center;padding:10px 8px;min-width:0}
      .power-sheet .energy-tile svg{width:calc(var(--lu-icon-size) * .88);height:calc(var(--lu-icon-size) * .88);flex:none;color:var(--tone,var(--lu-muted))}
      .power-sheet .energy-tile small{display:block;color:var(--lu-muted);font-size:var(--lu-popup-label-size);line-height:1.25}
      .power-sheet .energy-tile strong{display:block;font-weight:var(--lu-font-weight);white-space:nowrap;font-variant-numeric:tabular-nums}
      .power-sheet .brief-energy[data-layout=rows]{display:flex;flex-direction:column;gap:0}
      .power-sheet .brief-energy[data-layout=rows] .energy-tile{padding:8px 2px}
      .power-sheet .brief-energy[data-layout=rows] .energy-tile>div{display:flex;flex:1;align-items:baseline;justify-content:space-between;gap:8px;min-width:0}
      .power-sheet .brief-energy[data-layout=rows] .energy-tile small{order:-1}
      .power-sheet .condition{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;padding-top:12px;border-top:1px solid #ffffff18}
      .power-sheet .condition-chip{display:flex;align-items:center;gap:5px;color:var(--lu-muted);white-space:nowrap;padding:4px 6px}
      .power-sheet .condition-chip svg{width:calc(var(--lu-icon-size) * .72);height:calc(var(--lu-icon-size) * .72);color:var(--tone,var(--lu-muted))}
      .power-sheet .positive{color:var(--lu-role-charging)}.power-sheet .warning{color:var(--lu-role-warning)}
      .power-sheet .brief-note{font-size:var(--lu-popup-label-size);color:var(--lu-muted);line-height:1.35;margin:6px 2px 0}
      .power-sheet .brief-alert{display:flex;gap:6px;align-items:center;color:var(--lu-role-warning);margin-top:8px}
      .power-sheet .brief-alert svg{width:16px;height:16px;flex:none}
    `+sharedMaterialCSS;
    this._page=node('div','page');
    this._grid=node('div','grid');
    this._empty=node('div','empty','Loading Living UI…');this._empty.setAttribute('role','status');
    const footer=node('div','maintenance');this._footer=footer;
    const trigger=node('button','admin-trigger','⋯');trigger.type='button';
    trigger.setAttribute('aria-label','Mobile Dashboard administration');trigger.setAttribute('aria-haspopup','dialog');
    trigger.title='Administration';footer.append(trigger);
    const sheet=node('dialog','admin-sheet lu-dialog');this._admin=sheet;sheet.setAttribute('data-popup-profile','');sheet.setAttribute('data-content-focus','');sheet.setAttribute('aria-label','Mobile Dashboard administration');
    const heading=node('header','lu-title','Administration');
    const close=node('button','lu-close');close.append(svg('close'));close.type='button';close.setAttribute('aria-label','Close administration');heading.append(close);
    this._status=node('p','admin-status lu-status','Mobile Dashboard — loading');this._status.setAttribute('role','status');
    const refresh=node('button','action lu-button lu-material','Refresh design');refresh.type='button';refresh.onclick=()=>this.refresh();
    const menu=node('button','action lu-button lu-material','Open Home Assistant menu');menu.type='button';menu.onclick=()=>{sheet.close();this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));};
    this._startPageButton=node('button','action lu-button lu-material','Make Mobile Dashboard my start page');this._startPageButton.type='button';this._startPageButton.disabled=true;
    this._startPageNote=node('p','start-page-note lu-status','');this._startPageNote.setAttribute('role','status');
    this._startPageButton.onclick=()=>this._saveStartPage();
    this._vehicleDefault=node('button','action lu-button lu-material','Set Mobile Dashboard as vehicle default');
    this._vehicleDefault.type='button';this._vehicleDefault.hidden=true;
    this._vehicleDefault.onclick=()=>this._setVehicleDefault();
    this._vehicleDefaultNote=node('p','start-page-note lu-status','');this._vehicleDefaultNote.setAttribute('role','status');this._vehicleDefaultNote.hidden=true;
    this._settingsTrigger=trigger;this._settingsHeading=heading;this._settingsClose=close;this._settingsRefresh=refresh;
    this._syncSettingsRole();
    trigger.onclick=()=>{if(!sheet.open){sheet.showModal();this._loadStartPage();}};
    close.onclick=()=>sheet.close();
    sheet.onclick=e=>{const r=sheet.getBoundingClientRect();if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))sheet.close();};
    sheet.append(heading,this._status,refresh,this._startPageButton,this._startPageNote,this._vehicleDefault,this._vehicleDefaultNote,menu);
    const power=node('dialog','admin-sheet power-sheet lu-dialog');this._power=power;power.setAttribute('data-content-focus','');power.setAttribute('data-popup-profile','');power.setAttribute('aria-label','Power brief');
    const powerHeader=node('header','lu-title','Power brief');
    const powerClose=node('button','lu-close');powerClose.append(svg('close'));powerClose.type='button';powerClose.setAttribute('aria-label','Close power brief');powerClose.onclick=()=>power.close();powerHeader.append(powerClose);
    this._powerBody=node('div');power.append(powerHeader,this._powerBody);
    power.onclick=e=>{const r=power.getBoundingClientRect();if(e.target===power&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))power.close();};
    this._page.append(this._grid,this._empty,footer,sheet,power);this.shadowRoot.append(style,this._page);
    this._onVisibility=()=>{if(document.visibilityState==='visible'){this._autoRefresh();this._queueFit();}};
    this._onResize=()=>this._queueFit();
  }
  setConfig(c){if(c.channel!==undefined&&c.channel!=='beta')throw Error('Only beta publication supported');}
  set hass(hass){
    this._hass=hass;this._syncSettingsRole();
    for(const child of this._children)child.hass=hass;
    if(this._power.open)this._renderPowerBrief();
    if(this.isConnected)this._start();
  }
  _syncSettingsRole(){
    const admin=this._hass?.user?.is_admin===true&&!this.hasAttribute('data-developer-preview');
    const label=admin?'Administration':'Settings';
    this._settingsTrigger.title=label;this._settingsTrigger.setAttribute('aria-label','Mobile Dashboard '+label.toLowerCase());
    this._settingsHeading.firstChild.textContent=label;this._admin.setAttribute('aria-label','Mobile Dashboard '+label.toLowerCase());
    this._settingsClose.setAttribute('aria-label','Close '+label.toLowerCase());
    this._settingsRefresh.hidden=!admin;this._vehicleDefault.hidden=!admin;this._vehicleDefaultNote.hidden=!admin;
  }
  async _setVehicleDefault(){
    if(this._hass?.user?.is_admin!==true||this.hasAttribute('data-developer-preview')||this._vehicleDefault.disabled)return;
    if(!window.confirm('Set Mobile Dashboard as the system default and replace the personal dashboard selection of all existing active regular users? Administrator personal selections are unchanged.'))return;
    this._vehicleDefault.disabled=true;
    try{
      const result=await this._hass.callWS({type:'call_service',domain:'living_ui_publish',service:'set_mobile_default',service_data:{},return_response:true});
      if(result?.response?.system_default!==START_PANEL||!Number.isInteger(result.response.regular_users_confirmed))throw Error('Default not confirmed');
      this._vehicleDefaultNote.textContent='Vehicle default saved · '+result.response.regular_users_confirmed+' regular user account(s) confirmed. New users inherit this default.';
    }catch(e){this._vehicleDefaultNote.textContent='Default not confirmed: '+(e?.message??'Refresh and retry');}
    finally{this._vehicleDefault.disabled=false;}
  }
  connectedCallback(){if(!this._installed)themeVars(this,mergeTheme());this._start();}
  _start(){
    if(!this._hass||this._started)return;
    this._started=true;this.refresh();
    document.addEventListener('visibilitychange',this._onVisibility);
    if(!this.hasAttribute('data-developer-preview'))this._timer=setInterval(()=>this._autoRefresh(),REFRESH_INTERVAL);
    this._sizeObserver=new ResizeObserver(this._onResize);
    this._sizeObserver.observe(this._grid);
    this._sizeObserver.observe(this._footer);
    window.addEventListener('resize',this._onResize);
    window.visualViewport?.addEventListener('resize',this._onResize);
    this._queueFit();
  }
  _queueFit(){
    if(!this.isConnected||this._fitFrame)return;
    this._fitFrame=requestAnimationFrame(()=>{this._fitFrame=0;this._fitFloorplan();});
  }
  _fitFloorplan(){
    const card=this._floorplan;
    if(!card?.isConnected||!this._grid.clientWidth)return;
    const header=card.shadowRoot?.querySelector('.seat-header');
    const preview=this.hasAttribute('data-developer-preview')?this.parentElement:null;
    const view=window.visualViewport, top=preview?preview.getBoundingClientRect().top:(view?.offsetTop??0);
    const height=preview?preview.clientHeight:(view?.height??window.innerHeight);
    const panelTop=this.getBoundingClientRect().top;
    const relativeTop=card.getBoundingClientRect().top-panelTop;
    const remaining=top+height-Math.max(top,panelTop)-relativeTop;
    const pageStyle=getComputedStyle(this._page);
    const footerHeight=this._footer.getBoundingClientRect().height+(parseFloat(pageStyle.rowGap)||0)+(parseFloat(pageStyle.paddingBottom)||0)+2;
    const width=floorplanWidth(this._grid.clientWidth,remaining,header?.getBoundingClientRect().height??0,footerHeight);
    if(width!==null&&card.style.maxWidth!==width+'px')card.style.maxWidth=width+'px';
  }
  _busy(){return this._power.open||this._admin.open||this._children.some(child=>child.shadowRoot?.querySelector('dialog[open], :active, input:focus, select:focus, textarea:focus'));}
  _autoRefresh(){if(this.isConnected&&document.visibilityState==='visible'&&!this._refreshing&&!this._busy())this.refresh(true);}
  disconnectedCallback(){
    this._generation++;this._started=false;this._refreshing=false;
    clearInterval(this._timer);document.removeEventListener('visibilitychange',this._onVisibility);
    this._sizeObserver?.disconnect();window.removeEventListener('resize',this._onResize);
    window.visualViewport?.removeEventListener('resize',this._onResize);
    if(this._fitFrame)cancelAnimationFrame(this._fitFrame);this._fitFrame=0;
    if(this._admin.open)this._admin.close();
    if(this._power.open)this._power.close();
  }
  _renderPowerBrief(){
    if(!this._powerBrief?.bindings)return;
    const d=derivePowerBrief(this._powerBrief.bindings,this._hass?.states??{});
    const signature=JSON.stringify(d);if(signature===this._powerSignature)return;this._powerSignature=signature;
    const root=this._powerBody;root.replaceChildren();
    const node=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
    const fmt=(v,u,p=0)=>v.toFixed(p)+' '+u;
    const block=(label)=>{const b=node('section','brief-block lu-section');b.append(node('h3','lu-section-title',label));root.append(b);return b;};
    const hero=node('div','hero lu-material lu-segment');hero.dataset.variant='hero';
    if(d.soc!==null){
      const gauge=node('div','hero-battery');
      const art=document.createElementNS('http://www.w3.org/2000/svg','svg');art.setAttribute('viewBox','0 0 150 96');art.setAttribute('aria-hidden','true');
      const rect=(x,y,w,h,rx,fill,stroke)=>{const e=document.createElementNS(art.namespaceURI,'rect');for(const [k,v] of Object.entries({x,y,width:w,height:h,rx,fill,stroke:stroke||'none'}))e.setAttribute(k,v);return e;};
      const tone=d.soc<=10?'var(--lu-role-critical)':d.soc<=20?'var(--lu-role-warning)':d.net>0?'var(--lu-role-charging)':'var(--lu-role-reserve)';
      art.append(rect(136,34,8,28,3,'var(--lu-role-reserve)'),rect(4,8,132,80,13,'var(--lu-bg)','var(--lu-role-reserve)'),rect(10,14,120,68,9,'var(--lu-base)'));
      // Segments stay inside the gauge; no opaque fill over the readout.
      for(let i=0;i<10;i++){const fraction=Math.min(1,Math.max(0,d.soc/10-i));if(fraction>0){const segment=rect(12+i*11.6,16,10*fraction,64,2,tone);segment.setAttribute('opacity','.43');art.append(segment);}}
      gauge.append(art,node('strong','soc lu-primary-value',Math.round(d.soc)+'%'));hero.append(gauge);
    }
    if(d.net!==null){const n=node('div','hero-net'+(d.net>0?' positive':''));n.append(svg(d.net>0?'up':d.net<0?'down':'idle'),node('strong','lu-primary-value',(d.net>0?'+':'')+fmt(d.net,'W')),node('small','lu-label',d.net>0?'Charging':d.net<0?'Discharging':'Idle'));hero.append(n);}
    const meta=node('div','hero-meta');
    for(const [v,u,p,label] of [[d.energy,'kWh',2,'Remaining'],[d.capacity,'Ah',0,'Capacity'],[d.voltage,'V',1,'Voltage'],[d.current,'A',1,'Current']])if(v!==null){const metric=node('span');metric.append(node('span','lu-label',label),node('strong','lu-secondary-value',fmt(v,u,p)));meta.append(metric);}
    if(meta.childNodes.length)hero.append(meta);
    if(hero.childNodes.length)root.append(hero);
    const sourceTiles=d.sources.filter(s=>s.value!==null).map(s=>({...s,estimate:false}));
    if(d.shoreEstimate!==null)sourceTiles.push({key:'shore',value:d.shoreEstimate,estimate:true});
    if(sourceTiles.length){
      const b=block('Power sources'),grid=node('div','source-grid lu-segment-grid');
      const specs={solar:['sun','Solar','var(--lu-role-light)'],alternator:['car','Alternator','var(--lu-role-reserve)'],shore:['plug','Shore','var(--lu-role-charging)']};
      for(const s of sourceTiles){
        const [icon,label,tone]=specs[s.key],tile=node('div','source-tile lu-material popup-segment lu-segment');
        tile.style.setProperty('--tone',tone);tile.dataset.inactive=String(s.value===0);tile.dataset.estimate=String(s.estimate);
        tile.append(svg(icon),node('strong','lu-value',(s.estimate?'~':'')+fmt(s.value,'W')),node('small','lu-label',s.estimate?'Shore / other · est.':label));
        grid.append(tile);
      }
      b.append(grid);
      if(d.shoreEstimate!==null)b.append(node('p','brief-note lu-label','Estimate from unexplained battery gain; not metered input.'));
      if(d.load!==null)b.append(node('p','brief-note','House load ~'+fmt(d.load,'W')+' · '+fmt(d.total,'W')+' input'));
    }
    const metrics=(label,items)=>{
      const valid=items.filter(x=>x[1]!==null);if(!valid.length)return;
      const section=block(label),tiles=node('div','brief-energy');tiles.dataset.layout=label==='Today'?(this._powerEnergyLayout??'rows'):'tiles';
      for(const [name,value,icon,tone] of valid){const tile=node('div','energy-tile lu-metric'),content=node('div');tile.dataset.surface=tiles.dataset.layout==='rows'?'plain':'soft';tile.style.setProperty('--tone',tone);content.append(node('strong','lu-value',fmt(value,'kWh',2)),node('small','lu-label',name));tile.append(svg(icon),content);tiles.append(tile);}section.append(tiles);
    };
    metrics('Today', [['Charged',d.chargeToday,'up','var(--lu-role-charging)'],['Discharged',d.dischargeToday,'down','var(--lu-role-reserve)'],['Solar',d.solarToday,'sun','var(--lu-role-light)'],['Alternator',d.alternatorToday>0?d.alternatorToday:null,'car','var(--lu-role-reserve)'],['Shore',d.shoreToday,'plug','var(--lu-role-charging)']]);
    metrics('Solar outlook',[['Today remaining',d.solarRemaining,'sun','var(--lu-role-light)'],['Tomorrow',d.solarTomorrow,'calendar','var(--lu-role-light)']]);
    const condition=node('div','condition brief-block lu-section');
    const chip=(icon,value,label,tone)=>{const el=node('span','condition-chip lu-status');el.title=label;el.setAttribute('aria-label',label+': '+value);if(tone)el.style.setProperty('--tone',tone);el.append(svg(icon),node('span',null,value));condition.append(el);};
    if(d.temperature!==null)chip('thermometer',fmt(d.temperature,d.temperatureUnit??'',1),'Battery temperature');
    if(d.cellDelta!==null)chip('cells',fmt(d.cellDelta,'mV'),'Cell voltage difference');
    if(d.chargeAllowed==='on')chip('check','Charge OK','Charging permitted','var(--lu-role-charging)');
    if(condition.childNodes.length)root.append(condition);
    const alert=message=>{const row=node('div','brief-alert lu-status');row.append(svg('alert'),node('span',null,message));root.append(row);};
    if(d.chargeAllowed==='off')alert('Charging blocked');
    if(d.health&&d.health!=='fresh')alert('Battery telemetry '+d.health.replaceAll('_',' '));
    if(!hero.childNodes.length&&!sourceTiles.length)alert('Power telemetry unavailable');
  }
  _displayStartPage(value){
    this._startPageEnabled=value.default_panel===START_PANEL;
    this._startPageButton.textContent=this._startPageEnabled?'Use system default start page':'Make Mobile Dashboard my start page';
    this._startPageNote.textContent=this._startPageEnabled?'Mobile Dashboard is your personal start page.':'Applies to your signed-in account on all devices.';
    this._startPageButton.disabled=false;
  }
  async _loadStartPage(){
    if(this._startPageBusy)return;
    this._startPageButton.disabled=true;
    try{this._displayStartPage(await readStartPage(msg=>this._hass.callWS(msg)));}
    catch{this._startPageNote.textContent='Unable to read start page preference.';}
  }
  async _saveStartPage(){
    if(this._startPageBusy||this._startPageButton.disabled)return;
    this._startPageBusy=true;this._startPageButton.disabled=true;
    try{this._displayStartPage(await setLivingUIStartPage(msg=>this._hass.callWS(msg),!this._startPageEnabled));}
    catch{this._startPageNote.textContent='Start page preference could not be confirmed. Reopen administration to retry.';}
    finally{this._startPageBusy=false;}
  }
  getCardSize(){return 8;}
  async refresh(automatic=false){
    if(!this._hass||this._refreshing)return;
    const generation=++this._generation;this._refreshing=true;
    try{
      const response=await this._hass.callWS({type:'living_ui_publish/get_mobile'});
      if(generation!==this._generation||!this.isConnected)return;
      if(automatic&&this._busy())return;
      if(!response.release){
        this._grid.replaceChildren();this._children=[];this._installed=null;this._floorplan=null;
        this._empty.hidden=false;this._empty.textContent='No published design';
        this._status.textContent='Mobile Dashboard — no published design';return;
      }
      if(response.release.renderer_version!==VERSION||customElements.get('living-ui')?.version!==VERSION)throw Error('Renderer version mismatch');
      const design=response.release.design,errors=designErrors(design);
      if(errors.length)throw Error('Invalid local design');
      this._powerBrief=response.power_brief??null;
      const powerCard=design.cards.find(c=>c.id===this._powerBrief?.card_id);
      themeVars(this._power,mergeTheme(design.theme,powerCard?.theme));
      this._powerEnergyLayout=mergeTheme(design.theme,powerCard?.theme).popupPowerEnergyLayout;
      if(this._installed!==response.status.revision){
        const theme=mergeTheme(design.theme);
        themeVars(this,theme);
        let fitCard=null;
        const children=design.cards.map((c,index)=>{
          const el=document.createElement('living-ui');
          if(this.hasAttribute('data-developer-preview'))el.setAttribute('data-read-only-preview','');
          // Opt in only for the local beta panel; standalone Lovelace cards stay unchanged.
          if(c.kind==='seats')el.setAttribute('data-cabin-floorplan','');
          if((c.layout?.columns??12)===6&&(c.kind==='climate'||(c.kind==='surface'&&c.role==='reserve')))el.setAttribute('data-cabin-compact','');
          el.setConfig({design:c,theme:design.theme});
          el.style.gridColumn='span '+(c.layout?.columns??(c.kind==='chip'?6:c.kind==='dot'?2:12));
          if(c.kind==='seats'&&index===design.cards.length-1&&(c.layout?.columns??12)===12){
            el.style.width='100%';el.style.margin='0 auto';fitCard=el;
          }
          if(c.kind==='surface'&&c.role==='reserve')el.addEventListener('hass-more-info',e=>{
            if(this._powerBrief?.card_id!==c.id)return;
            e.stopPropagation();this._powerSignature=null;this._renderPowerBrief();
            if(!this._power.open)this._power.showModal();
          });
          el.hass=this._hass;return el;
        });
        this.style.setProperty('--lu-panel-background',theme.palette.background);
        this.style.setProperty('--lu-panel-text',theme.palette.text);
        this._grid.replaceChildren(...children);this._children=children;this._floorplan=fitCard;this._installed=response.status.revision;
      }
      this._empty.hidden=true;this._queueFit();
      this._status.textContent='Mobile Dashboard · '+response.status.revision.slice(0,8)+' · renderer '+VERSION;
    }catch(err){
      if(generation!==this._generation||!this.isConnected)return;
      this._status.textContent='Refresh failed'+(this._installed?' (previous layout retained)':'')+'. '+(err?.message??'Check integration');
      if(!this._installed){this._empty.hidden=false;this._empty.textContent='Mobile Dashboard unavailable. Open administration for details.';}
    }finally{if(generation===this._generation)this._refreshing=false;}
  }
}
if(!customElements.get('living-ui-published'))customElements.define('living-ui-published',PublishedLivingUI);
