import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.HTMLElement=class {};
globalThis.customElements={get(){},define(){}};
const {floorplanWidth}=await import('../src/published-interface.mjs');
test('floorplan fits portrait space at original aspect ratio',()=>{
  const width=floorplanWidth(366,620,42,72);
  assert.equal(width,287);
  assert.ok(width*634/360+42+72<=620);
});
test('floorplan respects narrow width and large-screen cap',()=>{
  assert.equal(floorplanWidth(170,900,42,72),170);
  assert.equal(floorplanWidth(1200,1500,42,72),540);
});
test('short viewport permits scrolling instead of crushing the artwork',()=>{
  assert.equal(floorplanWidth(700,250,42,72),200);
});
test('invalid or hidden geometry does not overwrite last sizing',()=>{
  assert.equal(floorplanWidth(0,600,42,72),null);
  assert.equal(floorplanWidth(366,NaN,42,72),null);
});
