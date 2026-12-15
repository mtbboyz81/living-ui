import test from 'node:test';
import assert from 'node:assert/strict';
import {seatState,cardErrors,dependencies,designErrors,toDashboard,defaultTheme} from '../src/model.mjs';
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
