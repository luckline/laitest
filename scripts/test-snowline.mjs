// Run with node --test scripts/test-snowline.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import trail from '../snowline/trail.js';

const dt = 1 / 120;
const walk = { dir: 1, run: false };
function step(s, input = walk, ticks = 1) {
  for (let i = 0; i < ticks; i++) trail.advance(s, input, dt);
}

test('opening panorama waits indefinitely and full supplies are not wasted', () => {
  const s = trail.create();
  step(s, { dir: 0 }, 24000);
  for (let i = 0; i < 3; i++) trail.eat(s, i);
  assert.deepEqual(s, trail.create());
});

function firstFork(option=1,random=()=>0) {
  const s = trail.create();
  step(s,walk,420);
  assert.ok(s.pending && trail.isFork(s));
  assert.ok(trail.choose(s,option,random));
  return s;
}

test('walking off a ledge has one penalty and returns to firm ground on the same side', () => {
  for (const dir of [1, -1]) {
    const s = firstFork();
    const {energy,time} = s;
    const [a, b] = trail.gaps[0];
    s.x = dir === 1 ? a - 45 : b + 45;
    s.y = trail.elevation(s.x,s);
    for (let i = 0; i < 200 && !s.falls; i++) step(s, { dir });
    assert.equal(s.falls, 1);
    assert.ok(s.grounded && (dir === 1 ? s.x < a : s.x > b));
    assert.ok(energy-s.energy>16 && energy-s.energy<17);
    assert.ok(s.time>time+7 && s.time<time+9);
  }
});

test('a save during flight restarts on stable ground and between-event saves keep the choice', () => {
  const s = firstFork();
  s.x = trail.gaps[0][0] - 49;
  step(s, walk, 17);
  s.jumpBuffer = .14;
  step(s, walk, 32);
  assert.ok(trail.gapAt(s.x));
  const restored = trail.load(trail.save(s));
  assert.ok(restored.grounded && !trail.gapAt(restored.x));
  assert.equal(restored.energy, s.energy);
  assert.equal(trail.load('{}'), null);
  const savedDeal = s.deals[0];
  assert.equal(savedDeal,'cairn');
  s.pending = true;
  const paused = trail.load(trail.save(s));
  step(paused, walk, 1000);
  assert.equal(paused.time, s.time);
  assert.equal(paused.deals[0],savedDeal);
  assert.ok(trail.choose(paused, 0));
  assert.equal(trail.choose(paused, 0),'');
  assert.deepEqual(paused.bag, [1,2,2]);
  assert.equal(paused.eventIndex, 1);
  assert.equal(paused.wood,2);
});

test('cannot pass an unlit station or collect the same bonus twice', () => {
  const s = firstFork();
  s.pending=true;
  trail.choose(s,1);
  s.x = trail.stops[1].x - 170;
  assert.ok(!trail.interact(s));
  step(s, walk, 600);
  assert.equal(s.reached, 0);
  assert.ok(trail.nearby(s));
  assert.ok(trail.interact(s));
  assert.ok(!trail.interact(s));
  assert.equal(s.reached, 1);
});

for (const [stat, ending] of [['energy','体力耗尽'], ['water','水分耗尽'], ['heat','寒冷侵袭'], ['time','暮色降临']]) {
  test(ending + ' ends the run until restart', () => {
    const s = trail.create();
    s[stat] = stat === 'time' ? trail.deadline - .01 : .00001;
    step(s);
    assert.equal(s.outcome, ending);
    const snapshot = structuredClone(s);
    step(s, walk, 240);
    trail.eat(s,0);
    assert.deepEqual(s,snapshot);
    assert.equal(trail.create().outcome, '');
  });
}

test('camp spends time, firewood and supplies exactly once per action', () => {
  const s=trail.create();
  const start=s.time;
  Object.assign(s,{energy:30,heat:24,sky:3});
  assert.ok(trail.camp(s,0));
  assert.deepEqual([s.energy,s.heat,s.wood,s.time],[58,36,1,start+8]);
  assert.ok(trail.camp(s,1));
  assert.deepEqual([s.energy,s.heat,s.wood,s.time,s.sky,s.clear],[72,88,0,start+20,0,14]);
  assert.equal(trail.camp(s,2),false);
  s.wood=1;
  assert.ok(trail.camp(s,2));
  assert.deepEqual([s.wood,s.bag[0],s.camps,s.time],[0,2,3,start+30]);
  const saved=trail.load(trail.save(s));
  assert.equal(saved.camps,3);
  s.time=trail.deadline-6;
  assert.equal(trail.camp(s,0),false);
  assert.equal(s.time,trail.deadline-6);
});

test('cannot camp in flight, on a bridge or at an open decision',()=>{
  const s=firstFork(0);
  s.x=trail.gaps[0][0];
  assert.equal(trail.camp(s,1),false);
  s.x=800;
  s.grounded=false;
  assert.equal(trail.camp(s,1),false);
  s.grounded=true;
  s.pending=true;
  assert.equal(trail.camp(s,1),false);
  assert.equal(s.wood,1);
});

test('lighting a fire clears the ridge blizzard temporarily',()=>{
  const s=Object.assign(trail.create(),{x:6900,reached:2,routes:[1,1,1],eventIndex:2});
  step(s);
  assert.equal(s.sky,3);
  trail.camp(s,1);
  step(s,{dir:0},120*13);
  assert.equal(s.sky,0);
  step(s,{dir:0},120*2);
  assert.equal(s.sky,3);
});

test('branch changes the terrain, event pool, bridge and available wood',()=>{
  const a=firstFork(0), b=firstFork(1), c=firstFork(0,()=>.97);
  assert.notEqual(trail.elevation(1000,a),trail.elevation(1000,b));
  assert.notEqual(a.deals[0],c.deals[0]);
  assert.notEqual(a.deals[0],b.deals[0]);
  step(a,walk,520);
  assert.equal(trail.action(a),'放下吊桥');
  assert.ok(trail.gapAt(1160,a));
  trail.interact(a);
  assert.ok(!trail.gapAt(1160,a));
  assert.ok(trail.gapAt(1160,b));
  step(a,walk,530);
  trail.choose(a,1);
  step(a,walk,200);
  assert.equal(trail.action(a),'拾取柴火');
  trail.interact(a);
  assert.equal(a.wood,2);
  assert.equal(trail.action(trail.load(trail.save(a))),'');
});

test('v1 save keeps its current encounter, supplies and remaining forks',()=>{
  const old={safeX:3522,time:978,energy:52,water:73,heat:81,bag:[2,2,1],
    reached:1,falls:1,eventIndex:0,dog:false,sky:2,skyTimer:5,pending:true};
  const s=trail.load(JSON.stringify(old));
  assert.equal(s.deals[s.eventIndex],'dog');
  assert.equal(s.x,3522);
  assert.equal(s.energy,52);
  assert.equal(s.time,978);
  assert.deepEqual(s.routes,[1,1]);
  trail.choose(s,0);
  assert.ok(s.dog);
  assert.equal(s.bag[1],1);
  assert.ok(trail.isFork(s));
  assert.equal(trail.load('{'),null);
  assert.equal(trail.load(JSON.stringify({...s,version:2,deals:['undefined','dog']})),null);
});

test('trade cannot spend unavailable supplies or give a double reward',()=>{
  const s=firstFork(0,()=>.99);
  assert.equal(s.deals[0],'trader');
  s.pending=true;
  s.bag[0]=0;
  assert.ok(!trail.choose(s,0));
  assert.ok(s.pending);
  assert.ok(trail.choose(s,1));
  assert.equal(s.bag[1],2);
});

for (let mask=0;mask<16;mask++) {
  test('route '+mask.toString(2).padStart(4,'0')+' reaches the hut with real collisions and save restores',()=>{
    let s=trail.create(), jumps=0, rideSaved=false, sawStorm=false;
    const choices=[0,1,2,3].map(i=>mask>>i&1);
    for(let n=0;n<16000&&!s.outcome;n++) {
      if(s.pending){
        const i=s.eventIndex;
        const fork=trail.isFork(s);
        assert.ok(trail.choose(s,fork?choices[i]:i===1?0:1,()=>0));
        if(fork) assert.equal(trail.direction(s),i===1 && !choices[i]?-1:1);
        s=trail.load(trail.save(s));
      }
      if(trail.action(s)){
        trail.interact(s);
        if(s.outcome) break;
        s=trail.load(trail.save(s));
      }
      if(s.ride && s.x>11840 && !rideSaved) {
        s=trail.load(trail.save(s));
        assert.ok(s.ride && !s.grounded);
        rideSaved=true;
      }
      if(s.grounded && trail.gaps.some(([x])=>s.x<x && s.x>=x-29 && !trail.bridged(s,x))){
        s.jumpBuffer=.14;
        jumps++;
      }
      trail.items.forEach((item,i)=>{ if (s[item.stat]<32) trail.eat(s,i); });
      step(s);
      if(s.sky===3) sawStorm=true;
    }
    assert.equal(s.outcome,'一起回家');
    assert.equal(s.falls,0);
    assert.equal(jumps,choices[0]+choices.slice(1).reduce((a,b)=>a+3*b,0));
    assert.equal(s.reached,4);
    assert.equal(s.eventIndex,4);
    if(choices[2]) assert.ok(sawStorm);
    assert.equal(rideSaved,!choices[3]);
  });
}

test('running the old ten-gap challenge alone remains possible with one bottle',()=>{
  const s=trail.create();
  let jumps=0;
  for(let i=0;i<12000 && !s.outcome;i++){
    if(s.pending) trail.choose(s,1,()=>0);
    if(trail.action(s)) trail.interact(s);
    if(s.grounded && trail.gaps.some(([x])=>s.x<x && s.x>=x-38)) {
      s.jumpBuffer=.14; jumps++;
    }
    trail.items.forEach(({stat},n)=>{ if(s[stat]<30) trail.eat(s,n); });
    step(s,{dir:1,run:true});
  }
  assert.equal(s.outcome,'平安抵达');
  assert.equal(jumps,10);
  assert.equal(s.falls,0);
});

test('a rider who missed the departure can still take the snow slope',()=>{
  const s=Object.assign(trail.create(),{x:trail.cable.from,routes:[1,1,1,0],deals:['cairn','dog','radio','chest'],
    time:trail.deadline-15,eventIndex:3,reached:3});
  assert.match(trail.interact(s),/落日雪坡/);
  assert.equal(s.routes[3],1);
  assert.equal(s.ride,false);
  assert.ok(trail.gapAt(10950,s));
});
