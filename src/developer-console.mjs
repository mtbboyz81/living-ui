import {VERSION,mergeTheme,themeSchema,appearanceGroupDefaults,designErrors} from './model.mjs';
import {themeVars,sharedMaterialCSS} from './appearance.mjs';
import {derivePowerBrief} from './published-interface.mjs';
import {resolveInterfaceProfile,editAppearanceDraft,diagnosticRows,comfortSummary,previewStates,initialDesktopProfile,desktopProfileErrors,resolveDesktopProfile} from './interface-profiles.mjs';

import {desktopWorkspaceCSS,renderDesktopCards,createDesktopEditor} from './desktop-workspace.mjs';

const consoleNode=(tag,cls,label)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(label!==undefined)e.textContent=label;return e;};
const consoleTitle=k=>k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const consoleFmt=(v,u='',p=0)=>v==null?'Unavailable':typeof v==='number'?v.toFixed(p)+(u?' '+u:''):String(v);
const consoleStyle=`
:host{display:block;min-height:100%;background:var(--lu-bg);color:var(--lu-text);font:14px system-ui,sans-serif}
*{box-sizing:border-box}button,input,select{font:inherit;color:inherit}button,select{cursor:pointer}button:disabled{cursor:default;opacity:.5}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--lu-role-reserve);outline-offset:2px}
.console{padding:var(--lu-padding);display:grid;gap:var(--lu-spacing);grid-template-columns:200px minmax(0,1fr);max-width:1800px;margin:auto}
.console-header{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1,h2,h3,p{margin:0}h1{font-size:24px}h2{font-size:19px}h3{font-size:15px}small,.muted{color:var(--lu-muted)}
.nav,.workspace,.inspector,.preview-wrap,.summary{padding:var(--lu-padding);border-radius:var(--lu-radius);min-width:0}
.nav{align-self:start;display:grid;gap:8px}.nav button{text-align:left;padding:10px}.nav button[aria-pressed=true]{border-color:var(--lu-role-reserve);background:color-mix(in srgb,var(--lu-role-reserve) 18%,var(--lu-base))}
.workspace{display:grid;align-content:start;gap:var(--lu-spacing)}.toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.action{padding:8px 12px;min-height:38px;border-radius:var(--lu-control-radius)}
.status{color:var(--lu-muted);font-size:13px;overflow-wrap:anywhere}.status[data-error=true]{color:var(--lu-role-critical)}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--lu-spacing)}.metric{padding:14px;display:grid;gap:5px}.metric strong{font-size:23px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.design-grid{display:grid;grid-template-columns:minmax(290px,1fr) minmax(260px,350px);gap:var(--lu-spacing);align-items:start}
.preview-wrap{display:grid;gap:8px;justify-items:center}.preview-frame{width:min(100%,390px);height:760px;overflow:auto;border:1px solid var(--lu-role-reserve);border-radius:22px;background:var(--lu-bg)}
.inspector{display:grid;gap:10px}.fields{display:grid;gap:8px;max-height:540px;overflow:auto;padding:2px}
.field{display:grid;grid-template-columns:minmax(0,1fr) minmax(65px,105px) auto;align-items:center;gap:8px}.field label{overflow-wrap:anywhere}
.field input:not([type=color]),.field select{width:100%;min-width:0}.field input[type=color]{width:100%;height:32px;padding:2px}
input,select{background:var(--lu-shell);border:1px solid var(--lu-role-reserve);border-radius:7px;padding:6px;color:var(--lu-text)}
.reset{padding:6px;background:none;border:1px solid var(--lu-role-reserve);border-radius:7px;color:var(--lu-muted)}
.diff{max-height:160px;overflow:auto;white-space:pre-wrap;font:12px ui-monospace,monospace;color:var(--lu-muted)}
.table-wrap{overflow:auto;max-height:68vh}table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}th,td{padding:9px;border-bottom:1px solid color-mix(in srgb,var(--lu-role-reserve) 25%,transparent)}th{position:sticky;top:0;background:var(--lu-shell)}td{overflow-wrap:anywhere}tr[data-missing=true] td:nth-child(2){color:var(--lu-role-warning)}
@media(max-width:1050px){.console{grid-template-columns:160px minmax(0,1fr)}.design-grid{grid-template-columns:1fr}}
@media(max-width:640px){.console{grid-template-columns:1fr}.nav{display:flex;flex-wrap:wrap}.nav button{flex:1}.console-header{grid-column:1}}
`+sharedMaterialCSS+desktopWorkspaceCSS;

export class DeveloperConsole extends HTMLElement{
 constructor(){
  super();this.attachShadow({mode:'open'});this._tab='overview';this._scene='live';this._scope='';this._patch={};this._clear=[];this._generation=0;this._previewGeneration=0;this._stateSignature='';this._desktopDirty=false;
  const n=consoleNode,root=this.shadowRoot,style=n('style');style.textContent=consoleStyle;root.append(style);
  const page=n('div','console'),header=n('header','console-header'),title=n('div');title.append(n('h1',null,'Developer Console'),n('small',null,'Living UI · local engineering workspace'));
  this._reload=this._button('Refresh design',()=>this.load(true));header.append(title,this._reload);page.append(header);
  const nav=n('nav','nav lu-material');nav.setAttribute('aria-label','Developer workspaces');this._nav=new Map();
  for(const [id,label] of [['overview','Vehicle overview'],['desktop','Desktop layout'],['design','Interface design'],['diagnostics','System diagnostics']]){const b=this._button(label,()=>this.select(id));b.setAttribute('aria-pressed',String(id===this._tab));nav.append(b);this._nav.set(id,b);}
  this._main=n('main','workspace lu-material');this._status=n('p','status','Loading local design…');this._status.setAttribute('role','status');this._body=n('div');this._main.append(this._status,this._body);page.append(nav,this._main);root.append(page);
  this._visibility=()=>{if(document.visibilityState==='visible'&&!this.anyDirty)this.load();};
 }
 _button(label,fn){const b=consoleNode('button','action lu-material',label);b.type='button';b.onclick=fn;return b;}
 get dirty(){return Object.keys(this._patch).length>0||this._clear.length>0;}
 get anyDirty(){return this.dirty||this._desktopDirty;}
 get states(){return this._hass?.states??{};}
 set hass(hass){this._hass=hass;if(!this.isConnected)return;if(!this._response){if(!this._attempted)this.load();}else this._refreshData();}
 connectedCallback(){themeVars(this,mergeTheme());document.addEventListener('visibilitychange',this._visibility);this.load();}
 disconnectedCallback(){document.removeEventListener('visibilitychange',this._visibility);this._generation++;this._loading=false;this._preview=null;}
 _message(message,error=false){this._status.textContent=message;this._status.dataset.error=String(error);}
 async load(explicit=false){
  if(!this.isConnected||!this._hass||this._loading||this._saving)return;
  if(this.anyDirty){if(explicit)this._message('Discard or apply your draft before refreshing.',true);return;}
  this._attempted=true;this._loading=true;const generation=++this._generation;
  try{const response=await this._hass.callWS({type:'living_ui_publish/get_beta'});if(generation!==this._generation||!this.isConnected||this.anyDirty)return;this._adopt(response);}
  catch(e){if(generation===this._generation)this._message('Design read failed: '+(e?.message??'Check Home Assistant'),true);}
  finally{if(generation===this._generation)this._loading=false;}
 }
 _adopt(response){
  if(!response.release?.design||response.release.renderer_version!==VERSION||designErrors(response.release.design).length)throw Error('No compatible published mobile design');
  this._response=response;this._design=structuredClone(response.release.design);this._patch={};this._clear=[];if(this._scope&&!this._design.cards.some(c=>c.id===this._scope))this._scope='';
  this._desktopState=response.desktop??{revision:'empty',current:null,can_restore:false};
  const candidate=this._desktopState.current??initialDesktopProfile(this._design,response.power_brief?.bindings);
  if(desktopProfileErrors(candidate).length)throw Error('Invalid desktop profile');
  this._desktopProfile=structuredClone(candidate);this._desktopDirty=false;
  themeVars(this,resolveDesktopProfile(this._design,this._desktopProfile).theme);this._message('Saved revision '+response.status.revision.slice(0,8)+' · equipment operations disabled in this console');this.render();
 }
 select(tab){if(this._saving)return;if(tab!==this._tab&&this.anyDirty){this._message('Save or discard the current draft before changing workspaces.',true);return;}if(tab===this._tab)return;this._tab=tab;for(const [id,b] of this._nav)b.setAttribute('aria-pressed',String(id===tab));this.render();}
 _refreshData(){
  if(!this._design)return;
  if(this._tab==='desktop'){this._desktopEditor?.updateStates();return;}
  if(this._tab==='overview'){for(const c of this._desktopCards??[])c.states=this.states;return;}
  if(this._tab==='design'){if(this._preview&&this._scene==='live'){this._previewTransport.states=previewStates(this._draft(),this._response.power_brief?.bindings,this.states,'live');this._preview.hass=this._previewTransport;}return;}
  const rows=diagnosticRows({...this._design,cards:[...this._design.cards,...(this._desktopProfile?.design.cards??[])]},this._response.power_brief?.bindings,this.states);
  const signature=JSON.stringify(rows);if(signature===this._stateSignature)return;this._stateSignature=signature;
  if(this._tab==='overview')this._overview();else this._diagnostics();
 }
 render(){this._desktopEditor=null;this._desktopCards=[];this._preview=null;this._body.replaceChildren();this._stateSignature='';if(!this._design)return;if(this._tab==='overview')this._overview();else if(this._tab==='diagnostics')this._buildDiagnostics();else if(this._tab==='desktop')this._buildDesktop();else this._buildDesign();}
 _overview(){
  const n=consoleNode,root=this._body;
  root.replaceChildren(n('h2',null,'Vehicle overview'),n('p','muted','Live Home Assistant readings · editable desktop composition · no equipment controls.'));
  const actions=n('div','toolbar');actions.append(this._button('Edit desktop layout',()=>this.select('desktop')));root.append(actions);
  const canvas=n('div','desktop-canvas');root.append(canvas);
  this._desktopCards=renderDesktopCards(canvas,this._design,this._desktopProfile,this.states);
 }
 _buildDesktop(){
  this._desktopEditor=createDesktopEditor(this._body,{
   mobile:this._design,profile:this._desktopProfile,revision:this._desktopState.revision,
   canRestore:this._desktopState.can_restore,states:()=>this.states,
   onDirty:dirty=>{this._desktopDirty=dirty;},
   save:(rollback,profile)=>this._saveDesktop(rollback,profile)
  });
 }
 async _saveDesktop(rollback,profile){
  if(this._saving)throw Error('Another edit is saving');
  const expected=this._desktopState.revision;
  this._saving=true;this._reload.disabled=true;const generation=this._generation;
  try{
   const service=rollback?'rollback_desktop_profile':'save_desktop_profile';
   const service_data={expected_revision:expected};
   if(!rollback)service_data.profile_json=JSON.stringify(profile);
   await this._hass.callWS({type:'call_service',domain:'living_ui_publish',service,service_data,return_response:true});
   const response=await this._hass.callWS({type:'living_ui_publish/get_beta'});
   if(generation!==this._generation||!this.isConnected)return;
   const stable=o=>JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
   if(!response.desktop||(!rollback&&stable(response.desktop.current)!==stable(profile))||(rollback&&response.desktop.revision===expected))throw Error('Desktop write not confirmed; discard draft and refresh to reconcile');
   this._adopt(response);
   this._message('Desktop revision '+this._desktopState.revision.slice(0,8)+' · Mobile Dashboard unchanged by this edit');
  }finally{this._saving=false;this._reload.disabled=false;}
 }
 _buildDiagnostics(){
  const n=consoleNode;this._body.append(n('h2',null,'System diagnostics'),n('p','muted','Bound interface entities, configured power sensors, automations and update entities. Last updated is a state timestamp, not a freshness guarantee.'));
  this._search=n('input');this._search.type='search';this._search.placeholder='Filter entity, name or state';this._search.setAttribute('aria-label','Filter diagnostics');this._search.oninput=()=>this._diagnostics();
  this._table=n('div','table-wrap');this._body.append(this._search,this._table);this._diagnostics();
 }
 _diagnostics(){
  if(!this._table)return;const n=consoleNode,rows=diagnosticRows({...this._design,cards:[...this._design.cards,...(this._desktopProfile?.design.cards??[])]},this._response.power_brief?.bindings,this.states),q=this._search.value.toLowerCase();
  const filtered=rows.filter(r=>[r.id,r.name,r.state].some(v=>String(v).toLowerCase().includes(q))).sort((a,b)=>Number(b.missing)-Number(a.missing)||a.id.localeCompare(b.id));
  const table=n('table'),head=n('thead'),hr=n('tr');for(const label of ['Entity','State','Last updated'])hr.append(n('th',null,label));head.append(hr);table.append(head);const body=n('tbody');
  for(const r of filtered){const tr=n('tr');tr.dataset.missing=String(r.missing);const name=n('td');name.append(n('div',null,r.name),n('small',null,r.id));tr.append(name,n('td',null,r.state+(r.unit?' '+r.unit:'')),n('td',null,r.updated?new Date(r.updated).toLocaleString():'—'));body.append(tr);}
  table.append(body);this._table.replaceChildren(table);
 }
 _draft(){return editAppearanceDraft(this._design,this._scope||null,this._patch,this._clear);}
 _buildDesign(){
  const n=consoleNode,root=this._body;root.append(n('h2',null,'Interface design'),n('p','muted','Preview the actual Mobile Dashboard renderer. Preview controls never contact vehicle equipment.'));
  const grid=n('div','design-grid'),preview=n('section','preview-wrap lu-material');const bar=n('div','toolbar');bar.append(n('strong',null,'Mobile Dashboard'));
  const scene=n('select');scene.setAttribute('aria-label','Preview scenario');for(const [id,label] of [['live','Live snapshot (read only)'],['parked','Simulated parked'],['charging','Simulated charging'],['low','Simulated low battery'],['unavailable','Simulated unavailable']]){const o=n('option',null,label);o.value=id;scene.append(o);}scene.value=this._scene;scene.onchange=()=>{this._scene=scene.value;this._renderPreview();};bar.append(scene);preview.append(bar);this._previewFrame=n('div','preview-frame');preview.append(this._previewFrame,n('small',null,'Phone-width preview; dialogs use the desktop browser viewport.'));
  const inspector=n('section','inspector lu-material');inspector.append(n('h3',null,'Appearance inspector'));this._scopeSelect=n('select');this._scopeSelect.setAttribute('aria-label','Appearance scope');
  for(const [id,label] of [['','Shared vehicle theme'],...this._design.cards.map(c=>[c.id,c.label||c.id])]){const o=n('option',null,label);o.value=id;this._scopeSelect.append(o);}this._scopeSelect.value=this._scope;this._scopeSelect.onchange=()=>{this._scope=this._scopeSelect.value;this._fieldsBuild();};
  this._fields=n('div','fields');this._diff=n('pre','diff');const actions=n('div','toolbar');this._apply=this._button('Apply appearance',()=>this._save(false));this._discard=this._button('Discard draft',()=>{this._patch={};this._clear=[];this._fieldsBuild();this._renderPreview();this._updateDraft();});this._restore=this._button('Restore previous revision',()=>this._save(true));actions.append(this._apply,this._discard,this._restore);
  inspector.append(this._scopeSelect,this._fields,this._diff,actions,n('small',null,'Changes are local until Apply. Restore uses the existing one-revision rollback slot.'));
  grid.append(preview,inspector);root.append(grid);this._fieldsBuild();this._renderPreview();this._updateDraft();
 }
 _fieldsBuild(){
  const n=consoleNode,draft=this._draft(),card=this._scope?draft.cards.find(c=>c.id===this._scope):null,target=card?.theme??(this._scope?{}:draft.theme);
  const theme=mergeTheme(draft.theme,card?.theme),fallback=appearanceGroupDefaults(theme);
  this._fields.replaceChildren();
  const change=(key,value)=>{this._clear=this._clear.filter(k=>k!==key);this._patch[key]=value;this._updateDraft();this._renderPreview();};
  const reset=key=>{delete this._patch[key];if(!this._clear.includes(key))this._clear.push(key);this._fieldsBuild();this._updateDraft();this._renderPreview();};
  for(const [key,spec] of Object.entries(themeSchema.properties)){
   if(key==='palette')continue;
   const row=n('div','field'),label=n('label',null,consoleTitle(key)),input=n(spec.enum?'select':'input');input.setAttribute('aria-label',consoleTitle(key));input.title=Object.hasOwn(target,key)?'Explicit value':'Inherited value';
   if(spec.enum){for(const value of spec.enum){const o=n('option',null,value);o.value=value;input.append(o);}}
   else{input.type='number';input.min=spec.minimum;input.max=spec.maximum;input.step='any';}
   input.value=theme[key]??fallback[key];input.onchange=()=>{if(!input.checkValidity()||input.value===''){this._message('Invalid '+consoleTitle(key),true);return;}change(key,spec.enum?input.value:Number(input.value));};
   const clear=n('button','reset','↺');clear.type='button';clear.title='Restore inherited '+consoleTitle(key);clear.setAttribute('aria-label',clear.title);clear.onclick=()=>reset(key);row.append(label,input,clear);this._fields.append(row);
  }
  for(const [role,value] of Object.entries(theme.palette)){const row=n('div','field'),input=n('input');input.type='color';input.value=value;input.setAttribute('aria-label','Palette '+role);input.onchange=()=>change('palette',{...this._patch.palette,[role]:input.value});row.append(n('label',null,consoleTitle(role)),input);this._fields.append(row);}
  const resetPalette=n('button','reset','Restore inherited palette');resetPalette.type='button';resetPalette.onclick=()=>reset('palette');this._fields.append(resetPalette);
 }
 _updateDraft(){
  const valid=(()=>{try{this._draft();return true;}catch(e){this._message(e.message,true);return false;}})();
  this._scopeSelect.disabled=this.dirty||this._saving;this._apply.disabled=!this.dirty||!valid||this._saving;this._discard.disabled=!this.dirty||this._saving;this._restore.disabled=this.dirty||this._saving||!this._response.status.previous_source_revision;
  this._diff.textContent=this.dirty?JSON.stringify({patch:this._patch,clear:this._clear},null,2):'No unsaved changes';
 }
 _renderPreview(){
  if(!this._previewFrame)return;let design;try{design=this._draft();}catch(e){this._message(e.message,true);return;}
  const profile=resolveInterfaceProfile(design,'mobile'),response={...this._response,status:{...this._response.status,revision:'preview-'+(++this._previewGeneration)},release:{...this._response.release,design:{...design,theme:profile.theme,cards:profile.cards}}};
  const panel=document.createElement('living-ui-beta-panel');panel.setAttribute('data-developer-preview','');
  // Never pass the real HA object into a preview. This transport can read only its
  // captured synthetic release; every action and every other WS request is denied.
  const transport={states:previewStates(design,response.power_brief?.bindings,this.states,this._scene),callWS:async message=>{if(message.type!=='living_ui_publish/get_mobile')throw Error('Preview is isolated');return structuredClone(response);},callService:async()=>{throw Error('Preview cannot operate equipment');}};
  panel.addEventListener('hass-more-info',e=>e.stopPropagation());panel.addEventListener('hass-toggle-menu',e=>e.stopPropagation());
  this._previewTransport=transport;this._preview=panel;panel.hass=transport;this._previewFrame.replaceChildren(panel);
 }
 async _save(rollback){
  if(this._saving||!this._response||!this._hass||rollback===this.dirty)return;
  const expected=this._response.status.revision,design=rollback?null:this._draft();
  if(rollback&&!window.confirm('Restore the previous Mobile Dashboard design revision?'))return;
  this._saving=true;this._updateDraft();this._reload.disabled=true;const generation=this._generation;
  try{
   const service=rollback?'rollback_beta':'patch_beta_appearance',service_data={expected_revision:expected};
   if(!rollback)service_data.patch_json=JSON.stringify({...(this._scope?{card_id:this._scope}:{}),patch:this._patch,clear:this._clear});
   await this._hass.callWS({type:'call_service',domain:'living_ui_publish',service,service_data,return_response:true});
   const response=await this._hass.callWS({type:'living_ui_publish/get_beta'});
   if(generation!==this._generation||!this.isConnected)return;
   const stable=o=>JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
   if(!rollback&&stable(response.release?.design)!==stable(design))throw Error('Readback differs from draft; refresh before retrying');
   if(response.status.revision===expected&&rollback)throw Error('Rollback not confirmed');
   this._adopt(response);
  }catch(e){if(generation===this._generation)this._message('Design change not confirmed: '+(e?.message??'Refresh to reconcile'),true);}
  finally{this._saving=false;this._reload.disabled=false;if(this._tab==='design'&&this._apply)this._updateDraft();}
 }
}
if(!customElements.get('living-ui-developer-panel'))customElements.define('living-ui-developer-panel',DeveloperConsole);
