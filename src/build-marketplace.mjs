import fs from 'node:fs';
import { designSchema, VERSION } from './model.mjs';
const root=new URL('../',import.meta.url);
const target=new URL('dist/marketplace/',root);
const integration=new URL('custom_components/living_ui_publish/',target);
const get=p=>fs.readFileSync(new URL(p,root),'utf8');
fs.rmSync(target,{recursive:true,force:true});
fs.mkdirSync(new URL('translations/',integration),{recursive:true});
for(const name of ['__init__.py','revisions.py','manifest.json','services.yaml','config_flow.py','strings.json']){
  fs.copyFileSync(new URL('custom_components/living_ui_publish/'+name,root),new URL(name,integration));
}
fs.copyFileSync(new URL('strings.json',integration),new URL('translations/en.json',integration));
fs.writeFileSync(new URL('design.schema.json',integration),JSON.stringify(designSchema,null,2)+'\n');
const renderer=get('dist/living-ui.js');
if(!renderer.startsWith('// Living UI '+VERSION))throw Error('Run npm run build first');
const legacyRegistration="if(!customElements.get('living-ui'))customElements.define('living-ui',LivingUI);";
if(!renderer.includes(legacyRegistration))throw Error('Renderer registration changed; inspect build');
const isolated=renderer.replace(legacyRegistration,"if(!customElements.get('living-ui-beta-card'))customElements.define('living-ui-beta-card',LivingUI);").replace(/^if\(typeof window!==.*window\.customCards.*$/gm,'');
const panel=get('src/published-interface.mjs').replace(/^import .*?;\n/m,'')
  .replaceAll("'living-ui'","'living-ui-beta-card'")
  .replaceAll("'living-ui-published'","'living-ui-beta-panel'")
  .replace("toolbar.append(this._status,refresh);",`const menu=document.createElement('button');menu.type='button';menu.setAttribute('aria-label','Open Home Assistant menu');menu.textContent='☰';menu.onclick=()=>this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));toolbar.append(menu,this._status,refresh);`)
  .replace("    this._hass=hass;","    this._hass=hass;")
  .replace("if(!response.release){this._status.textContent='Living UI Beta — no published design';return;}","if(!response.release){this._grid.replaceChildren();this._children=[];this._installed=null;this._status.textContent='Living UI Beta — no published design';return;}");
fs.writeFileSync(new URL('panel.js',integration),isolated+'\n'+panel);
for(const name of ['README.md','hacs.json'])fs.copyFileSync(new URL('marketplace/'+name,root),new URL(name,target));
console.log('Marketplace distribution built: dist/marketplace/');
