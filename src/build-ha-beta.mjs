import fs from 'node:fs';
import {designSchema,VERSION} from './model.mjs';
const get=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const root=new URL('../',import.meta.url);
const target=new URL('dist/ha-beta/',root);
fs.mkdirSync(new URL('custom_components/living_ui_publish/',target),{recursive:true});
fs.mkdirSync(new URL('www/living-ui/',target),{recursive:true});
for(const name of ['__init__.py','revisions.py','manifest.json','services.yaml']){
  const path='custom_components/living_ui_publish/'+name;
  fs.copyFileSync(new URL(path,root),new URL(path,target));
}
fs.writeFileSync(new URL('custom_components/living_ui_publish/design.schema.json',target),JSON.stringify(designSchema,null,2)+'\n');
const renderer=get('../dist/living-ui.js');
if(!renderer.startsWith('// Living UI '+VERSION))throw Error('Run npm run build first');
const panel=get('./published-interface.mjs').replace(/^import .*?;\n/gm,'');
fs.writeFileSync(new URL('www/living-ui/living-ui-published.js',target),renderer+'\n'+panel);
fs.copyFileSync(new URL('examples/published-beta-dashboard.yaml',root),new URL('published-beta-dashboard.yaml',target));
