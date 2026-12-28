import test from 'node:test';
import assert from 'node:assert/strict';
import {seatState,seatIntent,seatSelection,cardErrors,dependencies,designErrors,toDashboard,defaultTheme} from '../src/model.mjs';
const request={heat:'number.heat',vent:'number.vent',step:2,source:'request'};
const feedback={heat:'sensor.heat',vent:'sensor.vent',heatFresh:'binary_sensor.heating',ventFresh:'binary_sensor.ventilation',target:'number.target',fault:'binary_sensor.fault',source:'feedback'};
const states=(c,h,v)=>({[c.heat]:{state:String(h)},[c.vent]:{state:String(v)}});
const fresh={...states(feedback,0,0),[feedback.heatFresh]:{state:'on'},[feedback.ventFresh]:{state:'on'},[feedback.fault]:{state:'off'},[feedback.target]:{state:'-2'}};
test('heat and vent requests normalize to three steps and stay requests',()=>{
  for(let i=-3;i<=3;i++){
    const result=seatState(request,states(request,Math.max(0,i*2),Math.max(0,-i*2)));
    assert.equal(result.level,i);
    assert.equal(result.status,'request');
  }
});
test('missing, contradictory and invalid readings are not off',()=>{
  assert.equal(seatState(undefined,{}).status,'pending');
  for(const h of [null,undefined,'unavailable','unknown','',true,' ',1,2.1,8,-2]){
    assert.equal(seatState(request,states(request,h,0)).level,null);
  }
  assert.equal(seatState(request,states(request,2,6)).status,'conflict');
});
test('feedback is independent of the target, faults and freshness are respected',()=>{
  assert.equal(seatState(feedback,fresh).level,0);
  assert.equal(seatState(feedback,fresh).target,-2);
  for(const prop of ['heatFresh','ventFresh','fault']){
    const data={...fresh};delete data[feedback[prop]];
    assert.equal(seatState(feedback,data).level,null);
  }
  const stale={...fresh,[feedback.heatFresh]:{state:'off'},[feedback.heat]:{state:'2'}};
  assert.equal(seatState(feedback,stale).level,null);
  assert.equal(seatState(feedback,{...stale,[feedback.vent]:{state:'3'}}).level,-3);
  assert.equal(seatState(feedback,{...fresh,[feedback.fault]:{state:'on'}}).status,'fault');
});
test('six-seat map validates, exports without actions and tracks only bound entities',()=>{
  const c={kind:'seats',id:'seats',label:'Seat climate',seats:{driver:request,secondLeft:feedback}};
  const d={schemaVersion:1,theme:defaultTheme,cards:[c]};
  assert.deepEqual(designErrors(d),[]);
  assert.deepEqual(toDashboard(d).views[0].sections[0].cards[0].design,c);
  assert.deepEqual(dependencies(c).sort(),[request.heat,request.vent,...Object.values(feedback).filter(v=>v.includes('.'))].sort());
  assert.ok(cardErrors({...c,tap:{action:'more-info'}}).length);
  assert.ok(cardErrors({...c,seats:{thirdRight:{...feedback,step:0}}}).length);
  assert.ok(cardErrors({...c,seats:{driver:{...request,heat:'bad id'}}}).length);
});

const num=(v,min,max,step)=>({state:String(v),attributes:{min,max,step}});
test('Audi comfort intent steps through off, never simultaneously enables both channels',()=>{
 const state=(h,v)=>({[request.heat]:num(h,0,6,2),[request.vent]:num(v,0,6,2)});
 assert.deepEqual(seatIntent(request,state(0,0),'warmer'),{level:1,commands:[{entity_id:request.heat,value:2}]});
 assert.deepEqual(seatIntent(request,state(2,0),'colder'),{level:0,commands:[{entity_id:request.heat,value:0}]});
 assert.deepEqual(seatIntent(request,state(0,0),'colder'),{level:-1,commands:[{entity_id:request.vent,value:2}]});
 assert.equal(seatIntent(request,state(6,0),'warmer'),null);
 assert.equal(seatIntent(request,state(2,2),'warmer'),null);
 assert.deepEqual(seatIntent(request,state(2,2),'off').commands,[{entity_id:request.heat,value:0},{entity_id:request.vent,value:0}]);
 assert.equal(seatIntent(request,{...state(0,0),[request.vent]:num(0,0,6,1)},'warmer'),null);
});
test('BMW uses actual feedback when known, target otherwise, and refuses faults',()=>{
 const s={...fresh,[feedback.target]:num(-2,-3,3,1)};
 assert.deepEqual(seatIntent(feedback,s,'warmer'),{level:1,commands:[{entity_id:feedback.target,value:1}]});
 const missing={...s,[feedback.heatFresh]:{state:'off'},[feedback.ventFresh]:{state:'off'}};
 assert.equal(seatIntent(feedback,missing,'warmer').level,-1);
 assert.equal(seatIntent(feedback,missing,'off').level,0);
 assert.equal(seatIntent(feedback,{...s,[feedback.fault]:{state:'on'}},'warmer'),null);
 assert.equal(seatIntent(undefined,s,'warmer'),null);
});

test('absolute Audi strip selects any detent and clears the opposite channel first',()=>{
 const state=(h,v)=>({[request.heat]:num(h,0,6,2),[request.vent]:num(v,0,6,2)});
 for(let level=-3;level<=3;level++){
   const plan=seatSelection(request,state(0,0),level);
   assert.equal(plan.level,level);
   assert.deepEqual(plan.commands,level===0?[]:[{entity_id:level>0?request.heat:request.vent,value:Math.abs(level)*2}]);
 }
 assert.deepEqual(seatSelection(request,state(6,0),-3).commands,[{entity_id:request.heat,value:0},{entity_id:request.vent,value:6}]);
 assert.deepEqual(seatSelection(request,state(0,6),3).commands,[{entity_id:request.vent,value:0},{entity_id:request.heat,value:6}]);
 assert.deepEqual(seatSelection(request,state(2,2),0).commands,[{entity_id:request.heat,value:0},{entity_id:request.vent,value:0}]);
 assert.equal(seatSelection(request,state(2,2),3),null);
 assert.equal(seatSelection(request,state(0,0),4),null);
 assert.equal(seatSelection(request,state(0,0),1.5),null);
 assert.equal(seatSelection(request,{...state(0,0),[request.vent]:num(0,0,6,1)},3),null);
});
test('absolute BMW strip uses signed target and keeps unknown feedback distinct',()=>{
 const s={...fresh,[feedback.target]:num(-2,-3,3,1)};
 assert.deepEqual(seatSelection(feedback,s,3),{level:3,commands:[{entity_id:feedback.target,value:3}]});
 assert.equal(seatSelection(feedback,{...s,[feedback.fault]:{state:'on'}},3),null);
 assert.equal(seatSelection(undefined,s,0),null);
});

test('qualified idle is neutral without inventing measured zero or changing intent',()=>{
 const c={...feedback,idle:'binary_sensor.normal_idle'};
 const idle={...fresh,[c.heat]:{state:'unknown'},[c.vent]:{state:'unknown'},[c.heatFresh]:{state:'off'},[c.ventFresh]:{state:'off'},[c.target]:num(0,-3,3,1),[c.idle]:{state:'on'}};
 assert.deepEqual(seatState(c,idle),{status:'idle',level:null,target:0,heat:null,vent:null});
 assert.equal(seatState(feedback,idle).status,'unavailable');
 assert.deepEqual(seatIntent(c,idle,'warmer'),seatIntent(feedback,idle,'warmer'));
 assert.deepEqual(seatSelection(c,idle,0),seatSelection(feedback,idle,0));
 for(const id of [c.idle,c.fault,c.target,c.heatFresh,c.ventFresh]){
   const missing={...idle};delete missing[id];
   assert.equal(seatState(c,missing).status,'unavailable');
 }
 for(const v of ['off','unknown','unavailable'])assert.equal(seatState(c,{...idle,[c.idle]:{state:v}}).status,'unavailable');
 assert.equal(seatState(c,{...idle,[c.target]:num(1,-3,3,1)}).status,'unavailable');
 assert.equal(seatState(c,{...idle,[c.fault]:{state:'on'}}).status,'fault');
 assert.equal(seatState(c,{...idle,[c.heat]:{state:'2'},[c.heatFresh]:{state:'on'}}).level,2);
 assert.equal(seatState(c,{...idle,[c.vent]:{state:'3'},[c.ventFresh]:{state:'on'}}).level,-3);
 assert.equal(seatState(c,{...idle,[c.heat]:{state:'2'},[c.vent]:{state:'3'},[c.heatFresh]:{state:'on'},[c.ventFresh]:{state:'on'}}).status,'conflict');
 assert.equal(seatState(c,{...idle,[c.heat]:{state:'0'},[c.vent]:{state:'0'},[c.heatFresh]:{state:'on'},[c.ventFresh]:{state:'on'}}).status,'feedback');
 const card={kind:'seats',id:'seats',label:'Seat climate',seats:{secondLeft:c}};
 assert.deepEqual(cardErrors(card),[]);
 assert.ok(dependencies(card).includes(c.idle));
});
