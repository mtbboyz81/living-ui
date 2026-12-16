import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeTheme,patchAppearance,appearanceGroupDefaults,designErrors,demoDesign} from '../src/model.mjs';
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

test('editable appearance preserves legacy defaults and scopes override to one card',()=>{
 const original=resolve();
 assert.equal(original['--lu-detail-texture-strength'],.16);
 assert.equal(original['--lu-precondition-width'],'18cqw');
 assert.equal(original['--lu-precondition-idle-contrast'],'85%');
 const edit=patchAppearance({}, {detailTextureStrength:.2,preconditionWidth:21,preconditionY:7,preconditionIdleContrast:.95,preconditionIdleIcon:'power',iconScale:1.1,iconStroke:2});
 const changed=resolve({},edit);
 assert.equal(changed['--lu-detail-texture-strength'],.2);
 assert.equal(changed['--lu-precondition-width'],'21cqw');
 assert.equal(changed['--lu-precondition-y'],'7%');
 assert.equal(changed['--lu-precondition-idle-contrast'],'95%');
 assert.equal(changed['--lu-icon-stroke'],2);
 assert.equal(resolve()['--lu-precondition-width'],'18cqw');
 const reset=patchAppearance(edit,{},['preconditionWidth']);
 assert.equal(resolve({},reset)['--lu-precondition-width'],'18cqw');
 assert.equal(edit.preconditionWidth,21);
 for(const patch of [{preconditionWidth:100},{preconditionY:80},{detailTextureStrength:-1},{preconditionIdleIcon:'url(foo)'},{climateEntity:'climate.other'}])assert.throws(()=>patchAppearance({},patch));
 assert.deepEqual(designErrors(demoDesign),[]);
});

test('seat button tint inherits and supports scoped revision overrides',()=>{
 assert.equal(resolve()['--lu-seat-idle-tint'],'18%');
 assert.equal(resolve()['--lu-seat-selected-tint'],'30%');
 assert.equal(mergeTheme().seatBorderMode,'selected-only');
 const edit=patchAppearance({}, {seatIdleTint:.2,seatSelectedTint:.32,seatBorderMode:'all'});
 assert.equal(resolve({},edit)['--lu-seat-idle-tint'],'20%');
 assert.equal(resolve({},edit)['--lu-seat-selected-tint'],'32%');
 assert.equal(mergeTheme({},edit).seatBorderMode,'all');
 assert.throws(()=>patchAppearance({}, {seatIdleTint:2}));
 assert.throws(()=>patchAppearance({}, {seatBorderMode:'anything'}));
});

test('popup profile is independently editable and preserves floor-plan parameters',()=>{
 const base=resolve();
 assert.equal(base['--lu-popup-label-size'],'14px');
 assert.equal(base['--lu-popup-edge-width'],'1.25px');
 assert.equal(base['--lu-popup-bottom-gap'],'12px');
 assert.equal(base['--lu-popup-radius'],'20px');
 assert.equal(base['--lu-popup-climate-idle-tint'],'18%');
 assert.equal(mergeTheme().popupPowerEnergyLayout,'rows');
 const changed=resolve({popupLabelSize:16,popupEdgeWidth:1.5,popupRadius:24,popupBottomGap:16,popupClimateIdleTint:.2});
 assert.equal(changed['--lu-popup-label-size'],'16px');
 assert.equal(changed['--lu-popup-edge-width'],'1.5px');
 assert.equal(changed['--lu-popup-radius'],'24px');
 assert.equal(changed['--lu-popup-bottom-gap'],'16px');
 assert.equal(changed['--lu-popup-climate-idle-tint'],'20%');
 assert.equal(changed['--lu-edge-width'],base['--lu-edge-width']);
 assert.equal(changed['--lu-precondition-width'],base['--lu-precondition-width']);
 for(const patch of [{popupLabelSize:8},{popupEdgeWidth:6},{popupBottomGap:-10},{popupClimateIdleTint:1},{popupPowerEnergyLayout:'invalid'}])assert.throws(()=>patchAppearance({},patch));
 assert.ok(sharedMaterialCSS.includes('env(safe-area-inset-bottom)'));
 assert.ok(sharedMaterialCSS.includes('border-radius:var(--lu-popup-radius)'));
});

test('popup segments retain shared texture and adjustable ambient material',()=>{
 assert.equal(mergeTheme().popupAmbientStyle,'segments');
 assert.equal(resolve()['--lu-popup-segment-texture-strength'],.5);
 assert.equal(resolve({},patchAppearance({}, {popupSegmentTextureStrength:.75,popupAmbientStyle:'plain'}))['--lu-popup-segment-texture-strength'],.75);
 assert.throws(()=>patchAppearance({}, {popupSegmentTextureStrength:2}));
 assert.throws(()=>patchAppearance({}, {popupAmbientStyle:'unknown'}));
});

test('group tokens are sparse, shared and independently overridable',()=>{
 const base=resolve({popupEdgeWidth:1.6});
 assert.equal(base['--lu-segment-edge-width'],undefined);
 assert.equal(appearanceGroupDefaults(mergeTheme({popupEdgeWidth:1.6})).segmentEdgeWidth,1.6);
 const global={segmentEdgeWidth:1.7,buttonEdgeWidth:1.5,selectedEdgeWidth:2,segmentRadius:12,buttonRadius:9,buttonIdleTint:.12,buttonSelectedTint:.25,buttonIconScale:1.1,statusTextSize:15,readingScale:1.05};
 const a=resolve(global),b=resolve(global,{segmentRadius:14});
 assert.equal(a['--lu-segment-edge-width'],'1.7px');assert.equal(b['--lu-segment-edge-width'],'1.7px');
 assert.equal(a['--lu-segment-radius'],'12px');assert.equal(b['--lu-segment-radius'],'14px');
 assert.equal(a['--lu-button-edge-width'],'1.5px');assert.equal(a['--lu-selected-edge-width'],'2px');
 assert.equal(a['--lu-button-idle-tint'],'12%');assert.equal(a['--lu-status-text-size'],'15px');
 assert.equal(a['--lu-reading-scale'],'1.05');
 assert.equal(global.segmentRadius,12);
 const reset=patchAppearance({segmentRadius:14},{},['segmentRadius']);
 assert.equal(resolve(global,reset)['--lu-segment-radius'],'12px');
 const vars={};const el={style:{setProperty:(k,v)=>{vars[k]=v;},removeProperty:k=>{delete vars[k];}}};
 themeVars(el,mergeTheme(global));themeVars(el,mergeTheme());assert.equal(vars['--lu-segment-edge-width'],undefined);
 for(const invalid of [{buttonMinHeight:30},{segmentEdgeWidth:20},{selectedEdgeContrast:0},{buttonIdleTint:2},{statusTextSize:9}])assert.throws(()=>patchAppearance({},invalid));
 assert.ok(sharedMaterialCSS.includes('.lu-dialog .lu-button.lu-selectable[aria-pressed=true]'));
 assert.ok(sharedMaterialCSS.includes('.lu-dialog .lu-button.lu-selectable[data-pending=true]'));
});

test('popup material profile cannot be shadowed by direct dialog theme variables',()=>{
 const theme=mergeTheme({depth:'inset',shadow:.76,highlight:.2,popupBevelStrength:1,popupShadowStrength:.72,popupHighlightStrength:.65,popupEdgeWidth:1.6});
 const vars={};const el={hasAttribute:k=>k==='data-popup-profile',style:{setProperty:(k,v)=>{vars[k]=v;},removeProperty:k=>{delete vars[k];}}};
 for(const name of ['edge-width','detail-size','highlight','inset','bevel'])vars['--lu-'+name]='stale';
 themeVars(el,theme);
 for(const name of ['edge-width','detail-size','highlight','inset','bevel'])assert.equal(vars['--lu-'+name],undefined,name);
 const host=resolve(theme);
 for(const name of ['popup-edge-width','popup-label-size','popup-highlight','popup-inset','popup-bevel','detail-texture-strength'])assert.equal(vars['--lu-'+name],host['--lu-'+name],name);
 assert.equal(vars['--lu-popup-bevel'],host['--lu-bevel']);
 assert.ok(sharedMaterialCSS.includes('--lu-bevel:var(--lu-popup-bevel)'));
 assert.equal(resolve({popupBevelStrength:0})['--lu-popup-bevel'],'none');
 assert.equal(resolve({depth:'flat'})['--lu-popup-bevel'],'none');
 assert.throws(()=>patchAppearance({}, {popupBevelStrength:2}));
});

test('common frame, typography, disabled state and scoped precondition shadow are editable',()=>{
 const a=resolve({popupMaxWidth:420,popupSideGap:10,popupHeaderGap:9,popupSectionGap:14,popupCloseSize:48,popupTitleWeight:650,buttonDisabledOpacity:.5,metricSurfaceOpacity:.2,preconditionFaceShadow:.83,shadow:.76});
 assert.equal(a['--lu-popup-max-width'],'420px');
 assert.equal(a['--lu-popup-side-gap'],'10px');
 assert.equal(a['--lu-popup-close-size'],'48px');
 assert.equal(a['--lu-popup-title-weight'],650);
 assert.equal(a['--lu-button-disabled-opacity'],.5);
 assert.equal(a['--lu-metric-surface-opacity'],'20%');
 assert.notEqual(a['--lu-precondition-face-inset'],a['--lu-inset']);
 assert.equal(a['--lu-inset'],resolve({shadow:.76})['--lu-inset']);
 assert.equal(resolve()['--lu-precondition-face-inset'],undefined);
 for(const patch of [{popupCloseSize:32},{popupSideGap:0},{buttonDisabledOpacity:1},{preconditionFaceShadow:-1}])assert.throws(()=>patchAppearance({},patch));
});
