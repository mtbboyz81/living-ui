// Headerless local HA beta panel; maintenance controls are separate from driving UI.
import { designErrors, VERSION, mergeTheme } from './model.mjs';
const REFRESH_INTERVAL = 30_000;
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
    `;
    this._page=node('div','page');
    this._grid=node('div','grid');
    this._empty=node('div','empty','Loading Living UI…');this._empty.setAttribute('role','status');
    const footer=node('div','maintenance');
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
    this._page.append(this._grid,this._empty,footer,sheet);this.shadowRoot.append(style,this._page);
    this._onVisibility=()=>{if(document.visibilityState==='visible')this._autoRefresh();};
  }
  setConfig(c){if(c.channel!==undefined&&c.channel!=='beta')throw Error('Only beta publication supported');}
  set hass(hass){
    this._hass=hass;
    for(const child of this._children)child.hass=hass;
    if(this.isConnected)this._start();
  }
  connectedCallback(){this._start();}
  _start(){
    if(!this._hass||this._started)return;
    this._started=true;this.refresh();
    document.addEventListener('visibilitychange',this._onVisibility);
    this._timer=setInterval(()=>this._autoRefresh(),REFRESH_INTERVAL);
  }
  _busy(){return this._admin.open||this._children.some(child=>child.shadowRoot?.querySelector('dialog[open], :active, input:focus, select:focus, textarea:focus'));}
  _autoRefresh(){if(this.isConnected&&document.visibilityState==='visible'&&!this._refreshing&&!this._busy())this.refresh(true);}
  disconnectedCallback(){
    this._generation++;this._started=false;this._refreshing=false;
    clearInterval(this._timer);document.removeEventListener('visibilitychange',this._onVisibility);
    if(this._admin.open)this._admin.close();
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
        this._grid.replaceChildren();this._children=[];this._installed=null;
        this._empty.hidden=false;this._empty.textContent='No published design';
        this._status.textContent='Living UI Beta — no published design';return;
      }
      if(response.release.renderer_version!==VERSION||customElements.get('living-ui')?.version!==VERSION)throw Error('Renderer version mismatch');
      const design=response.release.design,errors=designErrors(design);
      if(errors.length)throw Error('Invalid local design');
      if(this._installed!==response.status.revision){
        const theme=mergeTheme(design.theme);
        const children=design.cards.map(c=>{
          const el=document.createElement('living-ui');
          el.setConfig({design:c,theme:design.theme});
          el.style.gridColumn='span '+(c.layout?.columns??(c.kind==='chip'?6:c.kind==='dot'?2:12));
          el.hass=this._hass;return el;
        });
        this.style.setProperty('--lu-panel-background',theme.palette.background);
        this.style.setProperty('--lu-panel-text',theme.palette.text);
        this._grid.replaceChildren(...children);this._children=children;this._installed=response.status.revision;
      }
      this._empty.hidden=true;
      this._status.textContent='Living UI Beta · '+response.status.source_revision+' · renderer '+VERSION;
    }catch(err){
      if(generation!==this._generation||!this.isConnected)return;
      this._status.textContent='Refresh failed'+(this._installed?' (previous layout retained)':'')+'. '+(err?.message??'Check integration');
      if(!this._installed){this._empty.hidden=false;this._empty.textContent='Living UI unavailable. Open administration for details.';}
    }finally{if(generation===this._generation)this._refreshing=false;}
  }
}
if(!customElements.get('living-ui-published'))customElements.define('living-ui-published',PublishedLivingUI);
