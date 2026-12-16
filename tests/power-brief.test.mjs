import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.HTMLElement=class {};
globalThis.customElements={get(){},define(){}};
const {derivePowerBrief}=await import('../src/published-interface.mjs');
const b={soc:'sensor.soc',net:'sensor.net',solar:'sensor.solar',alternator:'sensor.alt',energy:'sensor.energy',cell_delta:'sensor.delta',health:'sensor.health'};
const state=(value,unit)=>({state:String(value),attributes:{unit_of_measurement:unit}});
const s={'sensor.soc':state(45,'%'),'sensor.net':state(208,'W'),'sensor.solar':state('unavailable','W'),'sensor.alt':state(0,'W'),'sensor.energy':state(1913,'Wh'),'sensor.delta':state(.007,'V'),'sensor.health':state('fresh')};
test('partial telemetry preserves zero, unavailable and unmetered',()=>{
  const d=derivePowerBrief(b,s);
  assert.equal(d.soc,45);assert.equal(d.net,208);assert.equal(d.energy,1.913);assert.equal(d.cellDelta,7);
  assert.equal(d.sources[0].value,null);assert.equal(d.sources[0].configured,true);
  assert.equal(d.sources[1].value,0);assert.equal(d.sources[2].configured,false);
  assert.equal(d.total,null);assert.equal(d.load,null);
});
test('complete sources support estimated net load',()=>{
  const d=derivePowerBrief({...b,shore:'sensor.shore'},{...s,'sensor.solar':state(.1,'kW'),'sensor.shore':state(200,'W')});
  assert.equal(d.total,300);assert.equal(d.load,92);
});
test('invalid units, inconsistent balance and non-fresh battery block load estimates',()=>{
  const full={...b,shore:'sensor.shore'}, states={...s,'sensor.solar':state(100,'W'),'sensor.shore':state(0,'W')};
  assert.equal(derivePowerBrief(full,states).load,null);
  assert.equal(derivePowerBrief(full,{...states,'sensor.net':state(-20,'W'),'sensor.health':state('stale')}).load,null);
  assert.equal(derivePowerBrief(full,{...states,'sensor.solar':state(100,'A')}).total,null);
  assert.equal(derivePowerBrief(full,{...states,'sensor.net':state(-20,'W')}).load,120);
});

test('unmetered shore residual is separate from measured input and load',()=>{
  const d=derivePowerBrief(b,s);
  assert.equal(d.shoreEstimate,208);
  assert.equal(d.total,null);assert.equal(d.load,null);
  const withSolar={...s,'sensor.solar':state(100,'W')};
  assert.equal(derivePowerBrief(b,withSolar).shoreEstimate,108);
  assert.equal(derivePowerBrief(b,{...withSolar,'sensor.net':state(50,'W')}).shoreEstimate,null);
  assert.equal(derivePowerBrief(b,{...s,'sensor.net':state(-20,'W')}).shoreEstimate,null);
  assert.equal(derivePowerBrief(b,{...s,'sensor.health':state('stale')}).shoreEstimate,null);
  assert.equal(derivePowerBrief({...b,shore:'sensor.shore'},s).shoreEstimate,null);
});
