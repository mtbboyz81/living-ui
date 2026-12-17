import test from 'node:test';
import assert from 'node:assert/strict';
import {spatialSlots,spatialPlacement,spatialMinWidth,mergeTheme,themeSchema,validate,patchAppearance,resolveSpatialControl,resolveSpatialLayout,spatialControlGeometry} from '../src/model.mjs';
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

test('sparse spatial configuration inherits and resets individual properties',()=>{
 const theme={preconditionWidth:21,spatialControls:{defaults:{iconStroke:2},engine:{width:24,offsetY:-3},precondition:{idleTint:.1}}};
 const next=patchAppearance(theme,{spatialControls:{engine:{offsetY:-1}}});
 assert.equal(next.spatialControls.engine.width,24);
 assert.deepEqual(next.spatialControls.precondition,{idleTint:.1});
 assert.equal(resolveSpatialControl(mergeTheme(next),'engine').iconStroke,2);
 assert.equal(resolveSpatialControl(mergeTheme(next),'precondition').width,21);
 const card=mergeTheme(next,{spatialControls:{engine:{height:44}}});
 assert.equal(resolveSpatialControl(card,'engine').width,24);
 assert.equal(resolveSpatialControl(card,'engine').height,44);
 assert.equal(resolveSpatialControl(card,'engine').offsetY,-1);
 const cleared=patchAppearance(next,{},['spatialControls.engine.offsetY']);
 assert.equal(resolveSpatialControl(mergeTheme(cleared),'engine').offsetY,-2.55);
 assert.equal(cleared.spatialControls.engine.width,24);
 for(const bad of [{engine:{width:99}},{engine:{service:'switch.turn_on'}},{engine:{slot:'unknown'}},{constructor:{width:20}}])assert.ok(validate(themeSchema,{spatialControls:bad}).length);
 assert.deepEqual(validate(themeSchema,{spatialControls:{future_lighting:{slot:'rear-2',width:20}}}),[]);
});
test('shared geometry preserves default position and provides safe fallback',()=>{
 const t=mergeTheme(),w=360,h=634,seats=[[106,139],[254,139],[106,265],[184,265],[106,391],[254,391]];
 const prep=resolveSpatialControl(t,'precondition'),engine=resolveSpatialControl(t,'engine');
 const [a,b]=resolveSpatialLayout([prep,engine],w,h,seats);
 assert.equal(a.region,'floor');assert.equal(b.region,'dashboard');assert.ok(Math.abs(b.y/h-.055)<.001);
 assert.ok(Math.abs(b.width-100.8)<.001);assert.equal(b.height,44);
 const edited=resolveSpatialControl(mergeTheme({spatialControls:{engine:{slot:'console-3',width:18}}}),'engine');
 assert.equal(resolveSpatialLayout([prep,edited],w,h,seats)[1].region,'tray');
 assert.equal(resolveSpatialLayout([engine],269,474,seats)[0].region,'tray');
 const overlaps=resolveSpatialControl(mergeTheme({spatialControls:{engine:{slot:'console-2',offsetX:-20,width:22}}}),'engine');
 assert.equal(resolveSpatialLayout([overlaps],w,h,seats)[0].region,'tray');
 const future=resolveSpatialControl(mergeTheme({spatialControls:{lights:{slot:'rear-2',width:16}}}),'lights');
 assert.equal(spatialControlGeometry(future,w,h).region,'floor');
});
