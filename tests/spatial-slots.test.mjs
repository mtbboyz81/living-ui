import test from 'node:test';
import assert from 'node:assert/strict';
import {spatialSlots,spatialPlacement,spatialMinWidth,mergeTheme,themeSchema,validate} from '../src/model.mjs';
test('stable slots support safe responsive placement',()=>{
 assert.equal(mergeTheme().preconditionSlot,'console-3');
 assert.equal(Object.keys(spatialSlots).length,7);
 for(const [name,[x,y]] of Object.entries(spatialSlots)){
  assert.deepEqual(spatialPlacement(name,269),{region:'tray'});
  assert.deepEqual(spatialPlacement(name,270),{region:'floor',x:x/360*100,y:y/634*100});
  assert.deepEqual(validate(themeSchema,{preconditionSlot:name}),[]);
 }
 assert.throws(()=>spatialPlacement('unknown',360));
 assert.equal(spatialPlacement('dashboard',360).region,'dashboard');
 assert.ok(validate(themeSchema,{preconditionSlot:'unknown'}).length);
 const w=spatialMinWidth,h=w*634/360;
 const seats=[[106,139],[254,139],[106,265],[184,265],[106,391],[254,391]];
 for(const [name,[x,y]] of Object.entries(spatialSlots)){
  for(const [sx,sy] of seats)assert.ok(Math.abs(x-sx)*w/360 >= (w*.215+w*.19)/2 || Math.abs(y-sy)*h/634 >= (h*.186+44)/2,name+' seat overlap');
 }
 const positions=Object.values(spatialSlots);
 for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++)assert.ok(Math.abs(positions[i][0]-positions[j][0])*w/360>=w*.19 || Math.abs(positions[i][1]-positions[j][1])*h/634>=44);
});
