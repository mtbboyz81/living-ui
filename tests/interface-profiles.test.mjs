import test from 'node:test';
import assert from 'node:assert/strict';
import {demoDesign,designErrors} from '../src/model.mjs';
import {resolveInterfaceProfile,editAppearanceDraft,diagnosticRows,comfortSummary,previewStates} from '../src/interface-profiles.mjs';
test('existing schema-v1 design remains intact; desktop has independent composition',()=>{
 const original=structuredClone(demoDesign),m=resolveInterfaceProfile(original,'mobile'),d=resolveInterfaceProfile(original,'developer',{radius:22});
 assert.deepEqual(m.cards,original.cards);assert.deepEqual(d.cards,[]);
 assert.deepEqual(d.workspaces,['overview','design','diagnostics']);assert.equal(d.theme.radius,22);
 assert.equal(m.theme.radius,original.theme.radius);assert.deepEqual(original,demoDesign);
 assert.throws(()=>resolveInterfaceProfile(original,'toString'));assert.throws(()=>resolveInterfaceProfile(original,'developer',{radius:500}));
});
test('appearance draft changes only the targeted theme and preserves all bindings',()=>{
 const original=structuredClone(demoDesign),next=editAppearanceDraft(original,'battery',{radius:21,palette:{heating:'#993311'}});
 assert.equal(next.cards[0].theme.radius,21);assert.equal(next.cards[0].theme.palette.heating,'#993311');
 const {theme,...card}=next.cards[0];assert.deepEqual(card,original.cards[0]);
 assert.deepEqual(next.cards.slice(1),original.cards.slice(1));assert.deepEqual(next.theme,original.theme);
 assert.equal(designErrors(next).length,0);assert.deepEqual(original,demoDesign);
 assert.throws(()=>editAppearanceDraft(original,'battery',{radius:99}));
 assert.throws(()=>editAppearanceDraft(original,'battery',{entity_id:'sensor.other'}));
 assert.throws(()=>editAppearanceDraft(original,'absent',{radius:16}));
});
test('simulated and live previews preserve the actual entity bindings and never modify live state',()=>{
 const bindings={soc:'sensor.house_battery_soc',net:'sensor.house_battery_power'};
 const live={'sensor.house_battery_soc':{state:'63',attributes:{unit_of_measurement:'%'}},'sensor.unrelated':{state:'private'}};
 const snap=previewStates(demoDesign,bindings,live,'live');assert.equal(snap['sensor.house_battery_soc'].state,'63');assert.equal(snap['sensor.unrelated'],undefined);
 snap['sensor.house_battery_soc'].state='0';assert.equal(live['sensor.house_battery_soc'].state,'63');
 const low=previewStates(demoDesign,bindings,live,'low');assert.equal(low['sensor.house_battery_soc'].state,'15');
 assert.equal(comfortSummary(demoDesign,low).climate[0].current,64);
 const missing=previewStates(demoDesign,bindings,live,'unavailable');assert.equal(missing['sensor.house_battery_soc'].state,'unavailable');
 const rows=diagnosticRows(demoDesign,bindings,live);assert.ok(rows.some(r=>r.id==='sensor.house_battery_soc'&&!r.missing));assert.ok(rows.some(r=>r.id==='climate.cabin'&&r.missing));
});
