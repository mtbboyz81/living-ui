// Headerless local HA beta panel; maintenance controls are separate from driving UI.
import { designErrors, VERSION, mergeTheme } from './model.mjs';
const REFRESH_INTERVAL = 30_000;
// Read the configured local sensors without sending any equipment commands.
// Missing, unmetered and zero values are intentionally distinct.
export function derivePowerBrief(bindings,states){
  const reading=(key,units)=>{
    const id=bindings?.[key],s=id&&states?.[id];
    if(!s||s.state==null||['unknown','unavailable',''].includes(String(s.state)))return null;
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
  const soc=reading('soc',{'%':1});
  return {soc:soc!==null&&soc>=0&&soc<=100?soc:null,net,energy:reading('energy',energy),capacity:reading('capacity',{Ah:1}),voltage:reading('voltage',{V:1}),current:reading('current',{A:1}),temperature:reading('temperature',{'°F':1,'°C':1}),temperatureUnit:states?.[bindings?.temperature]?.attributes?.unit_of_measurement,chargeAllowed:text('charge_allowed'),cellDelta:reading('cell_delta',{V:1000,mV:1}),health,sources,total,load,engine:text('engine'),chargeToday:reading('charge_today',energy),dischargeToday:reading('discharge_today',energy),solarToday:reading('solar_today',energy),alternatorToday:reading('alternator_today',energy),shoreToday:reading('shore_today',energy),solarRemaining:reading('solar_remaining',energy),solarTomorrow:reading('solar_tomorrow',energy),accounting:text('accounting')};
}

// Preserve the original 360:634 artwork; allow scrolling rather than tiny seats on short screens.
export function floorplanWidth(width, remainingHeight, headerHeight, footerHeight){
  if(![width,remainingHeight,headerHeight,footerHeight].every(Number.isFinite)||width<=0)return null;
  return Math.floor(Math.min(width,540,Math.max(200,(remainingHeight-headerHeight-footerHeight)*360/634)));
}
export class PublishedLivingUI extends HTMLElement {
  constructor(){
    super(); this.attachShadow({mode:'open'}); this._generation=0; this._children=[];
    const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
    const style=node('style');
    style.textContent=`
      :host{display:block;width:100%;min-height:100%;box-sizing:border-box;background:var(--lu-panel-background,#11161c);color:var(--lu-panel-text,#f0f4f7)}
      .page{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:12px;gap:10px}
      .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px}.grid>*{min-width:0}
      .empty{padding:18px 8px;font:14px system-ui;opacity:.75}.empty[hidden]{display:none}
      .maintenance{display:flex;justify-content:flex-end;margin-top:auto;padding-top:4px}
      button{font:inherit;color:inherit;cursor:pointer;background:transparent;touch-action:manipulation}
      .admin-trigger{border:0;width:44px;height:44px;display:grid;place-items:center;opacity:.38;border-radius:50%;font:24px system-ui}
      .admin-trigger:hover,.admin-trigger:focus-visible{opacity:1;background:#ffffff0d}
      .admin-sheet{box-sizing:border-box;width:min(100% - 24px,414px);max-width:100%;margin:auto auto 0;border:1px solid #ffffff26;border-radius:24px 24px 0 0;background:#172029;color:#f0f4f7;padding:20px 20px max(20px,env(safe-area-inset-bottom));box-shadow:0 -12px 56px #0007;font:14px system-ui}
      .admin-sheet::backdrop{background:#020509ad;backdrop-filter:blur(4px)}
      .admin-sheet header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;font-size:19px;font-weight:600}
      .admin-sheet header button{width:44px;height:44px;border:1px solid #ffffff26;border-radius:50%;font-size:24px}
      .admin-sheet .action{display:block;width:100%;min-height:48px;border:1px solid #ffffff26;border-radius:12px;text-align:left;padding:10px 14px;margin-top:8px}
      .admin-status{overflow-wrap:anywhere;line-height:1.45;color:#aebbc7;margin:0 0 12px}
      @media(min-width:600px){.admin-sheet{margin:auto;border-radius:24px}}
      .power-sheet{width:min(calc(100% - 16px),460px);max-height:90dvh;overflow:auto;padding:18px 18px max(18px,env(safe-area-inset-bottom));background:radial-gradient(ellipse at top left,#293541,transparent 80%),#10161e}
      .power-sheet .brief-block{border-top:1px solid #ffffff20;padding:12px 0 2px}
      .power-sheet h3{font-size:13px;font-weight:600;letter-spacing:.04em;color:#aebbc7;margin:0 0 10px}
      .power-sheet .brief-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:9px 0;line-height:1.35}
      .power-sheet .brief-row strong{font-size:16px;font-weight:550;text-align:right;font-variant-numeric:tabular-nums}
      .power-sheet .brief-row small{display:block;color:#aebbc7;font-size:11px}
      .power-sheet .reserve{display:flex;justify-content:space-between;gap:12px;align-items:end;font-variant-numeric:tabular-nums;margin-bottom:10px}
      .power-sheet .reserve strong{font-size:28px;font-weight:560}
      .power-sheet .reserve small{display:block;color:#aebbc7;font-size:12px}
      .power-sheet .meter{background:#ffffff15;height:8px;border-radius:6px;overflow:hidden;margin-bottom:10px}
      .power-sheet .meter i{display:block;background:var(--lu-brief-reserve,#83c9a3);height:100%;border-radius:6px}
      .power-sheet .brief-note{font-size:12px;color:#aebbc7;line-height:1.45;margin:8px 0 12px}
      .power-sheet .brief-energy{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:8px 0 12px}
      .power-sheet .brief-energy small{display:block;color:#aebbc7;font-size:11px;margin-bottom:4px}
      .power-sheet .brief-energy strong{font-size:18px;font-weight:560;font-variant-numeric:tabular-nums}
      .power-sheet .positive{color:#83c9a3}.power-sheet .warning{color:#e2bd79}
      .power-sheet .sourcebar{height:4px;border-radius:3px;background:#ffffff18;overflow:hidden;margin:2px 0 8px}
      .power-sheet .sourcebar i{display:block;height:100%;background:#83c9a3}

    `;
    this._page=node('div','page');
    this._grid=node('div','grid');
    this._empty=node('div','empty','Loading Living UI…');this._empty.setAttribute('role','status');
    const footer=node('div','maintenance');this._footer=footer;
    const trigger=node('button','admin-trigger','⋯');trigger.type='button';
    trigger.setAttribute('aria-label','Living UI administration');trigger.setAttribute('aria-haspopup','dialog');
    trigger.title='Administration';footer.append(trigger);
    const sheet=node('dialog','admin-sheet');this._admin=sheet;sheet.setAttribute('aria-label','Living UI administration');
    const heading=node('header',null,'Administration');
    const close=node('button',null,'×');close.type='button';close.setAttribute('aria-label','Close administration');heading.append(close);
    this._status=node('p','admin-status','Living UI — loading');this._status.setAttribute('role','status');
    const refresh=node('button','action','Refresh design');refresh.type='button';refresh.onclick=()=>this.refresh();
    const menu=node('button','action','Open Home Assistant menu');menu.type='button';menu.onclick=()=>{sheet.close();this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));};
    trigger.onclick=()=>{if(!sheet.open)sheet.showModal();};
    close.onclick=()=>sheet.close();
    sheet.onclick=e=>{const r=sheet.getBoundingClientRect();if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))sheet.close();};
    sheet.append(heading,this._status,refresh,menu);
    const power=node('dialog','admin-sheet power-sheet');this._power=power;power.setAttribute('aria-label','Power brief');
    const powerHeader=node('header',null,'Power brief');
    const powerClose=node('button',null,'×');powerClose.type='button';powerClose.setAttribute('aria-label','Close power brief');powerClose.onclick=()=>power.close();powerHeader.append(powerClose);
    this._powerBody=node('div');power.append(powerHeader,this._powerBody);
    power.onclick=e=>{const r=power.getBoundingClientRect();if(e.target===power&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))power.close();};
    this._page.append(this._grid,this._empty,footer,sheet,power);this.shadowRoot.append(style,this._page);
    this._onVisibility=()=>{if(document.visibilityState==='visible'){this._autoRefresh();this._queueFit();}};
    this._onResize=()=>this._queueFit();
  }
  setConfig(c){if(c.channel!==undefined&&c.channel!=='beta')throw Error('Only beta publication supported');}
  set hass(hass){
    this._hass=hass;
    for(const child of this._children)child.hass=hass;
    if(this._power.open)this._renderPowerBrief();
    if(this.isConnected)this._start();
  }
  connectedCallback(){this._start();}
  _start(){
    if(!this._hass||this._started)return;
    this._started=true;this.refresh();
    document.addEventListener('visibilitychange',this._onVisibility);
    this._timer=setInterval(()=>this._autoRefresh(),REFRESH_INTERVAL);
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
    const view=window.visualViewport, top=view?.offsetTop??0;
    const height=view?.height??window.innerHeight;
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
    const fmt=(value,unit,places=0)=>value===null?'—':value.toFixed(places)+' '+unit;
    const row=(parent,label,value,sub,cls)=>{const r=node('div','brief-row');const name=node('div',null,label);if(sub)name.append(node('small',null,sub));r.append(name,node('strong',cls,value));parent.append(r);};
    const block=label=>{const b=node('section','brief-block');b.append(node('h3',null,label));root.append(b);return b;};
    const note=(parent,value)=>parent.append(node('p','brief-note',value));
    const reserve=node('div','reserve'),left=node('div'),right=node('div');
    left.append(node('small',null,'House battery'),node('strong',null,fmt(d.soc,'%')));
    right.append(node('small',null,'Net battery power'),node('strong',d.net>0?'positive':'',d.net===null?'—':(d.net>0?'+':'')+fmt(d.net,'W')));
    reserve.append(left,right);root.append(reserve);
    if(d.soc!==null){const bar=node('div','meter'),fill=node('i');fill.style.width=d.soc+'%';bar.append(fill);root.append(bar);}
    note(root,fmt(d.energy,'kWh',2)+' stored · '+fmt(d.capacity,'Ah')+' · '+fmt(d.voltage,'V',2)+' · '+fmt(d.current,'A',1));
    if(d.health&&d.health!=='fresh')note(root,'Battery telemetry: '+d.health.replaceAll('_',' '));
    const sourceBlock=block('Power sources');
    const labels={solar:'Solar',alternator:'Alternator',shore:'Shore power'};
    for(const s of d.sources){
      const share=d.total>0&&s.value!==null?Math.round(s.value/d.total*100):null;
      row(sourceBlock,labels[s.key],s.value===null?(s.configured?'Unavailable':'Unmetered'):fmt(s.value,'W'),s.key==='alternator'&&d.engine?d.engine.replaceAll('_',' '):share!==null?share+'% of measured input':null);
      if(share!==null){const bar=node('div','sourcebar'),fill=node('i');fill.style.width=share+'%';bar.append(fill);sourceBlock.append(bar);}
    }
    row(sourceBlock,'Total input',fmt(d.total,'W'));
    row(sourceBlock,'Estimated house load',fmt(d.load,'W'));
    if(d.total===null)note(sourceBlock,'Incomplete source telemetry. Total input, source shares and house load cannot be calculated reliably.');
    else if(d.load===null)note(sourceBlock,'Battery telemetry or power balance does not support a load estimate.');
    const daily=block('Energy today'),tiles=node('div','brief-energy');
    for(const [label,value] of [['Battery charged',d.chargeToday],['Battery discharged',d.dischargeToday],['Solar produced',d.solarToday],['Alternator supplied',d.alternatorToday],['Shore supplied',d.shoreToday],['Solar remaining',d.solarRemaining],['Tomorrow: solar forecast',d.solarTomorrow]]){
      if(value===null&&['Solar produced','Alternator supplied','Shore supplied'].includes(label))continue;
      const tile=node('div');tile.append(node('small',null,label),node('strong',null,fmt(value,'kWh',2)));tiles.append(tile);
    }
    daily.append(tiles);if(d.accounting)note(daily,'Accounting: '+d.accounting.replaceAll('_',' '));
    const health=block('Battery condition');
    row(health,'Temperature',fmt(d.temperature,d.temperatureUnit??'',1));
    row(health,'Charging permitted',d.chargeAllowed==='on'?'Yes':d.chargeAllowed==='off'?'No':'—',null,d.chargeAllowed==='off'?'warning':'');
    row(health,'Cell voltage difference',fmt(d.cellDelta,'mV'));
  }
  getCardSize(){return 8;}
  async refresh(automatic=false){
    if(!this._hass||this._refreshing)return;
    const generation=++this._generation;this._refreshing=true;
    try{
      const response=await this._hass.callWS({type:'living_ui_publish/get_beta'});
      if(generation!==this._generation||!this.isConnected)return;
      if(automatic&&this._busy())return;
      if(!response.release){
        this._grid.replaceChildren();this._children=[];this._installed=null;this._floorplan=null;
        this._empty.hidden=false;this._empty.textContent='No published design';
        this._status.textContent='Living UI Beta — no published design';return;
      }
      if(response.release.renderer_version!==VERSION||customElements.get('living-ui')?.version!==VERSION)throw Error('Renderer version mismatch');
      const design=response.release.design,errors=designErrors(design);
      if(errors.length)throw Error('Invalid local design');
      this._powerBrief=response.power_brief??null;
      if(this._installed!==response.status.revision){
        const theme=mergeTheme(design.theme);
        let fitCard=null;
        const children=design.cards.map((c,index)=>{
          const el=document.createElement('living-ui');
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
      this._status.textContent='Living UI Beta · '+response.status.source_revision+' · renderer '+VERSION;
    }catch(err){
      if(generation!==this._generation||!this.isConnected)return;
      this._status.textContent='Refresh failed'+(this._installed?' (previous layout retained)':'')+'. '+(err?.message??'Check integration');
      if(!this._installed){this._empty.hidden=false;this._empty.textContent='Living UI unavailable. Open administration for details.';}
    }finally{if(generation===this._generation)this._refreshing=false;}
  }
}
if(!customElements.get('living-ui-published'))customElements.define('living-ui-published',PublishedLivingUI);
