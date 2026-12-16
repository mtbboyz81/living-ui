// One HA panel card renders a locally installed, explicitly published design.
import { designErrors, VERSION, mergeTheme } from './model.mjs';
export class PublishedLivingUI extends HTMLElement {
  constructor(){
    super(); this.attachShadow({mode:'open'}); this._generation=0; this._children=[];
    const style=document.createElement('style');
    style.textContent=':host{display:block;width:100%;box-sizing:border-box}.page{min-height:80vh;padding:12px;box-sizing:border-box}.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;font:13px system-ui}.toolbar button{min-height:44px;border-radius:8px;padding:8px 14px;background:transparent;color:inherit;border:1px solid currentColor}.grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px}.grid>*{min-width:0}';
    this._page=document.createElement('div');this._page.className='page';
    const toolbar=document.createElement('div');toolbar.className='toolbar';
    this._status=document.createElement('span');this._status.setAttribute('role','status');this._status.textContent='Living UI Beta — loading';
    const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Refresh design';refresh.onclick=()=>this.refresh();
    toolbar.append(this._status,refresh);
    this._grid=document.createElement('div');this._grid.className='grid';
    this._page.append(toolbar,this._grid);this.shadowRoot.append(style,this._page);
  }
  setConfig(c){if(c.channel!==undefined&&c.channel!=='beta')throw Error('Only beta publication supported');}
  set hass(hass){
    this._hass=hass;
    for(const child of this._children) child.hass=hass;
    if(this.isConnected&&!this._started){this._started=true;this.refresh();}
  }
  connectedCallback(){if(this._hass&&!this._started){this._started=true;this.refresh();}}
  disconnectedCallback(){this._generation++;this._started=false;}
  getCardSize(){return 8;}
  async refresh(){
    if(!this._hass)return;
    const generation=++this._generation;
    try{
      const response=await this._hass.callWS({type:'living_ui_publish/get_beta'});
      if(generation!==this._generation||!this.isConnected)return;
      if(!response.release){this._status.textContent='Living UI Beta — no published design';return;}
      if(response.release.renderer_version!==VERSION||customElements.get('living-ui')?.version!==VERSION)
        throw Error('Renderer version mismatch');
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
        this._page.style.background=theme.palette.background;this._page.style.color=theme.palette.text;
        this._grid.replaceChildren(...children);this._children=children;this._installed=response.status.revision;
      }
      this._status.textContent='Living UI Beta · '+response.status.source_revision;
    }catch(err){
      if(generation!==this._generation||!this.isConnected)return;
      this._status.textContent='Living UI Beta — refresh failed'+(this._installed?' (previous layout retained)':'')+'. '+(err?.message??'Check integration');
    }
  }
}
if(!customElements.get('living-ui-published'))customElements.define('living-ui-published',PublishedLivingUI);
