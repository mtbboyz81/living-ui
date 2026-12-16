import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeTheme} from '../src/model.mjs';
import {themeVars,iconPaths,sharedMaterialCSS} from '../src/appearance.mjs';
const resolve=(...themes)=>{const vars={};themeVars({style:{setProperty:(k,v)=>{vars[k]=v;}}},mergeTheme(...themes));return vars;};
test('all semantic roles and material properties follow global theme',()=>{
 const base=resolve();
 const warm=resolve({palette:{background:'#1b1815',surface:'#39312b',charging:'#a8bd8e',heating:'#ff8859',cooling:'#74d0ff'},material:'metal',texture:'brushed',textureScale:2,textureOpacity:.32,depth:'raised',radius:20,edgeWidth:3,fontSize:32,padding:18});
 assert.equal(warm['--lu-bg'],'#1b1815');assert.equal(warm['--lu-base'],'#39312b');assert.equal(warm['--lu-role-charging'],'#a8bd8e');
 assert.equal(warm['--lu-role-heating'],'#ff8859');assert.equal(warm['--lu-heat-art-hue'],'0deg');
 assert.notEqual(warm['--lu-texture'],base['--lu-texture']);assert.equal(warm['--lu-texture-size'],'16px auto');
 assert.equal(warm['--lu-material-texture-opacity'],.32);assert.equal(warm['--lu-bevel'],'none');assert.notEqual(warm['--lu-shadow'],'none');assert.equal(warm['--lu-dialog-radius'],'30px');assert.equal(warm['--lu-edge-width'],'3px');
 assert.ok(sharedMaterialCSS.includes('var(--lu-texture)'));assert.ok(sharedMaterialCSS.includes('var(--lu-bevel)'));assert.ok(sharedMaterialCSS.includes('var(--lu-role-reserve)'));
});
test('deliberate component overrides retain precedence and do not mutate global theme',()=>{
 const global={texture:'grain',palette:{charging:'#a8bd8e',surface:'#39312b'}};
 const card=resolve(global,{palette:{surface:'#222222'}});
 assert.equal(card['--lu-base'],'#222222');assert.equal(card['--lu-role-charging'],'#a8bd8e');assert.equal(global.palette.surface,'#39312b');
 assert.equal(resolve({texture:'none'})['--lu-texture'],'none');
});
test('shared icon vocabulary covers controls and power sources',()=>{
 for(const key of ['battery','thermometer','flame','fan','snow','power','sun','car','plug','up','down','close','alert'])assert.ok(iconPaths[key],key);
});
