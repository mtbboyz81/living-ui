import {themeSchema,appearanceGroupDefaults,mergeTheme,patchAppearance} from './model.mjs';
import {themeVars} from './appearance.mjs';
import {desktopWidths,desktopProfileErrors,resolveDesktopProfile,desktopCardCopy} from './interface-profiles.mjs';

const desktopNode=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label!==undefined)el.textContent=label;return el;};
const desktopLabel=k=>k.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,s=>s.toUpperCase());
const desktopButton=(label,fn)=>{const b=desktopNode('button','action lu-material',label);b.type='button';b.onclick=fn;return b;};
export const desktopWorkspaceCSS=`
.desktop-cards{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--lu-spacing);align-items:start;min-width:0}
.desktop-cards>living-ui-beta-card{min-width:0;width:100%;max-width:none;margin:0;grid-column:span var(--desktop-span,4)}
.desktop-layout-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(270px,330px);gap:var(--lu-spacing);align-items:start}
.desktop-edit-column{display:grid;gap:12px;min-width:0}.desktop-editor-panel{display:grid;gap:10px;padding:var(--lu-padding);min-width:0}
.desktop-card-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.desktop-card-row button:first-child{flex:1;text-align:left}.desktop-card-row button[aria-pressed=true]{border-color:var(--lu-role-active)}
.desktop-editor-panel input,.desktop-editor-panel select,.desktop-editor-panel textarea{max-width:100%;min-width:0}
.desktop-editor-panel textarea{width:100%;min-height:140px;font:12px ui-monospace,monospace;background:var(--lu-shell);color:var(--lu-text);border:1px solid var(--lu-role-reserve);border-radius:7px;padding:8px;resize:vertical}
.desktop-editor-panel .fields{max-height:340px}
.desktop-editor-panel label{display:grid;gap:4px}.desktop-editor-panel .field label{display:block}
.desktop-canvas{min-width:0;border:1px solid var(--lu-role-reserve);border-radius:var(--lu-radius);padding:var(--lu-padding);background:var(--lu-bg)}
@media(max-width:1250px){.desktop-layout-editor{grid-template-columns:1fr}}
@media(max-width:850px){.desktop-cards>living-ui-beta-card{grid-column:span max(6,var(--desktop-span,4))}}
@media(max-width:540px){.desktop-cards>living-ui-beta-card{grid-column:span 12}}
`;
export function renderDesktopCards(container,mobile,profile,states){
 const resolved=resolveDesktopProfile(mobile,profile);themeVars(container,resolved.theme);
 const grid=desktopNode('div','desktop-cards');
 const children=resolved.cards.map(card=>{
  const el=document.createElement('living-ui-beta-card');el.setAttribute('data-read-only-preview','');el.dataset.cardId=card.id;
  el.style.setProperty('--desktop-span',resolved.spans[card.id]);
  if(card.kind==='seats')el.setAttribute('data-cabin-floorplan','');
  el.setConfig({design:card,theme:resolved.theme});el.states=states;
  el.addEventListener('hass-more-info',e=>e.stopPropagation());el.addEventListener('living-preview-action',e=>e.stopPropagation());
  grid.append(el);return el;
 });container.replaceChildren(grid);return children;
}
export function createDesktopEditor(root,options){
 const n=desktopNode;
 let draft=structuredClone(options.profile),selected=draft.design.cards[0]?.id??'',scope='desktop',cards=[];
 const status=n('p','status','Edit a card or the desktop theme. Changes are drafts until Save.');
 const title=n('h2',null,'Desktop layout'),note=n('p','muted','Independent desktop composition · inherited shared theme · read-only vehicle preview');
 const bar=n('div','toolbar');
 const save=desktopButton('Save desktop layout',async()=>{await perform(false);});
 const discard=desktopButton('Discard desktop draft',()=>{draft=structuredClone(options.profile);selected=draft.design.cards[0]?.id??'';update(true);});
 const restore=desktopButton('Restore desktop revision',async()=>{if(window.confirm('Restore the previous desktop layout?'))await perform(true);});
 bar.append(save,discard,restore);
 const layout=n('div','desktop-layout-editor'),left=n('div','desktop-edit-column'),right=n('div','desktop-edit-column');
 const canvas=n('div','desktop-canvas');left.append(n('h3',null,'Live desktop preview'),canvas);
 const listing=n('section','desktop-editor-panel lu-material'),inspector=n('section','desktop-editor-panel lu-material');
 right.append(listing,inspector);layout.append(left,right);root.append(title,note,bar,status,layout);
 let busy=false;
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const dirty=()=>!same(draft,options.profile);
 function message(s,error=false){status.textContent=s;status.dataset.error=String(error);}
 function update(rebuild=false){
  const errors=desktopProfileErrors(draft);options.onDirty(dirty());
  save.disabled=busy||!dirty()||errors.length>0;discard.disabled=busy||!dirty();restore.disabled=busy||dirty()||!options.canRestore;
  if(errors.length){message(errors.join('; '),true);return;}
  message(dirty()?'Unsaved desktop changes · mobile design unaffected':'Desktop revision '+options.revision.slice(0,8)+(options.revision==='empty'?' · inherited starter layout':''));
  cards=renderDesktopCards(canvas,options.mobile,draft,options.states());
  if(rebuild){buildList();buildInspector();}
 }
 function mutate(fn,rebuild=true){
  if(busy)return;const next=structuredClone(draft);try{fn(next);const errors=desktopProfileErrors(next);if(errors.length)throw Error(errors.join('; '));draft=next;update(rebuild);}catch(e){message(e.message,true);}
 }
 function addCard(card){
  if(draft.design.cards.length>=40){message('Maximum 40 cards',true);return;}
  let base=card.id.slice(0,48),id=base,index=2;while(draft.design.cards.some(c=>c.id===id))id=base+'-'+index++;
  const c=desktopCardCopy(card,id);
  mutate(p=>{p.design.cards.push(c);p.spans[id]=c.kind==='seats'||c.kind==='overlay'?8:4;selected=id;scope='card';});
 }
 function buildList(){
  listing.replaceChildren(n('h3',null,'Cards · order and size'));
  for(const [i,c] of draft.design.cards.entries()){
   const row=n('div','desktop-card-row'),choose=desktopButton(c.label||c.id,()=>{selected=c.id;scope='card';buildList();buildInspector();});choose.setAttribute('aria-pressed',String(c.id===selected));
   const move=(offset)=>mutate(p=>{const a=p.design.cards;[a[i],a[i+offset]]=[a[i+offset],a[i]];});
   const up=desktopButton('↑',()=>move(-1)),down=desktopButton('↓',()=>move(1)),remove=desktopButton('×',()=>mutate(p=>{p.design.cards.splice(i,1);delete p.spans[c.id];if(selected===c.id)selected=p.design.cards[0].id;}));
   up.setAttribute('aria-label','Move '+c.label+' earlier');down.setAttribute('aria-label','Move '+c.label+' later');remove.setAttribute('aria-label','Remove '+c.label);up.disabled=i===0;down.disabled=i===draft.design.cards.length-1;remove.disabled=draft.design.cards.length===1;
   row.append(choose,up,down,remove);listing.append(row);
  }
  const source=n('select');source.setAttribute('aria-label','Copy mobile card');for(const c of options.mobile.cards){const o=n('option',null,c.label||c.id);o.value=c.id;source.append(o);}
  listing.append(source,desktopButton('Copy mobile card',()=>{const c=options.mobile.cards.find(c=>c.id===source.value);if(c)addCard(c);}));
  const entity=n('input');entity.setAttribute('aria-label','Read-only entity ID');entity.placeholder='sensor.example';entity.setAttribute('list','desktop-entities');
  const choices=n('datalist');choices.id='desktop-entities';for(const id of Object.keys(options.states()).filter(id=>/^(sensor|binary_sensor|update|automation)\./.test(id)).sort()){const o=n('option');o.value=id;choices.append(o);}
  listing.append(entity,choices,desktopButton('Add entity card',()=>{
   const id=entity.value.trim();if(!/^(sensor|binary_sensor|update|automation)\.[a-z0-9_]+$/.test(id)){message('Choose a read-only state entity',true);return;}
   const state=options.states()[id];addCard({id:'entity-'+id.split('.')[1].replaceAll('_','-').slice(0,45),label:String(state?.attributes?.friendly_name??id).slice(0,180),kind:'surface',mode:'scalar',value:{entity:id},unit:String(state?.attributes?.unit_of_measurement??'').slice(0,12),showLabel:true});
  }));
 }
 function buildInspector(){
  inspector.replaceChildren(n('h3',null,'Layout and appearance'));
  const target=draft.design.cards.find(c=>c.id===selected);
  const selector=n('select');selector.setAttribute('aria-label','Desktop appearance scope');for(const [v,label] of [['desktop','Desktop theme'],['card','Selected card']]){const o=n('option',null,label);o.value=v;selector.append(o);}selector.value=scope;selector.onchange=()=>{scope=selector.value;buildInspector();};inspector.append(selector);
  if(scope==='card'&&target){
   const label=n('input');label.value=target.label;label.setAttribute('aria-label','Desktop card label');label.onchange=()=>mutate(p=>{p.design.cards.find(c=>c.id===selected).label=label.value;});
   const width=n('select');width.setAttribute('aria-label','Desktop card width');for(const value of desktopWidths){const o=n('option',null,({3:'Quarter',4:'Third',6:'Half',8:'Two thirds',12:'Full'})[value]);o.value=String(value);width.append(o);}width.value=String(draft.spans[selected]);width.onchange=()=>mutate(p=>{p.spans[selected]=Number(width.value);});
   inspector.append(n('small',null,'Card label'),label,n('small',null,'Card width'),width);
   const advanced=n('textarea');advanced.setAttribute('aria-label','Desktop card definition');advanced.value=JSON.stringify(target,null,2);
   const apply=desktopButton('Update card definition',()=>{try{const c=JSON.parse(advanced.value);if(c.id!==selected)throw Error('Card ID cannot change');mutate(p=>{p.design.cards[p.design.cards.findIndex(x=>x.id===selected)]=c;});}catch(e){message(e.message,true);}});
   const details=n('details');details.append(n('summary',null,'Advanced card definition'),advanced,apply);inspector.append(details);
  }
  const current=scope==='card'&&target?target.theme??{}:draft.design.theme;
  const effective=mergeTheme(options.mobile.theme,draft.design.theme,scope==='card'?target?.theme:undefined),fallback=appearanceGroupDefaults(effective);
  const fields=n('div','fields');
  const change=(key,value,clear=false)=>mutate(p=>{const t=scope==='card'?p.design.cards.find(c=>c.id===selected):p.design;t.theme=patchAppearance(t.theme??{},clear?{}:{[key]:value},clear?[key]:[]);});
  for(const [key,spec] of Object.entries(themeSchema.properties)){
   if(key==='palette')continue;const row=n('div','field'),input=n(spec.enum?'select':'input');
   input.setAttribute('aria-label','Desktop '+desktopLabel(key));input.title=Object.hasOwn(current,key)?'Explicit desktop value':'Inherited value';
   if(spec.enum){for(const v of spec.enum){const o=n('option',null,v);o.value=v;input.append(o);}}else{input.type='number';input.min=spec.minimum;input.max=spec.maximum;input.step='any';}
   input.value=effective[key]??fallback[key];input.onchange=()=>{if(input.value===''||!input.checkValidity()){message('Invalid '+key,true);return;}change(key,spec.enum?input.value:Number(input.value));};
   const reset=desktopButton('↺',()=>change(key,null,true));reset.setAttribute('aria-label','Inherit desktop '+desktopLabel(key));row.append(n('label',null,desktopLabel(key)),input,reset);fields.append(row);
  }
  for(const [role,value] of Object.entries(effective.palette)){const row=n('div','field'),input=n('input');input.type='color';input.value=value;input.setAttribute('aria-label','Desktop palette '+role);input.onchange=()=>change('palette',{[role]:input.value});row.append(n('label',null,desktopLabel(role)),input);fields.append(row);}
  fields.append(desktopButton('Inherit shared palette',()=>change('palette',null,true)));inspector.append(fields);
 }
 async function perform(rollback){
  if(busy||(!rollback&&!dirty())||(rollback&&dirty()))return;busy=true;update();
  try{await options.save(rollback,structuredClone(draft));}
  catch(e){message(e.message,true);}
  finally{busy=false;save.disabled=!dirty();discard.disabled=!dirty();restore.disabled=dirty()||!options.canRestore;}
 }
 update(true);
 return {updateStates(){for(const c of cards)c.states=options.states();},dirty};
}
