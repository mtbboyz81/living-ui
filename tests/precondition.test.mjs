import test from 'node:test';
import assert from 'node:assert/strict';
import {preconditionState,preconditionContract as ids} from '../src/model.mjs';
const now=Date.parse('2026-12-16T00:00:00Z');
const states=(mode='idle',timer='idle',can=true,script='off')=>({[ids.status]:{state:mode,attributes:{can_start:can}},[ids.timer]:{state:timer,attributes:{finishes_at:'2026-12-16T00:29:01Z'}},[ids.toggle]:{state:script}});
test('hidden until local controller contract exists',()=>assert.equal(preconditionState({}).visible,false));
test('idle start follows authoritative local guard',()=>{assert.equal(preconditionState(states()).canStart,true);assert.equal(preconditionState(states('idle','idle',false)).canStart,false);assert.equal(preconditionState(states('idle','idle',true,'on')).canStart,false);});
test('active session displays confirmed mode and time, supports cancel',()=>{const d=preconditionState(states('heat','active',false),now);assert.equal(d.mode,'heat');assert.equal(d.active,true);assert.equal(d.minutes,30);assert.equal(d.canCancel,true);assert.equal(d.canStart,false);});
test('stopping and unavailable are not startable',()=>{for(const mode of ['stopping','unavailable'])assert.equal(preconditionState(states(mode)).canStart,false);});
