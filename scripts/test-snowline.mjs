// Run with node --test scripts/test-snowline.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import T from '../snowline/trail.js';

const dt=1/120;
const idle={x:0,y:0};
const at=({x,y})=>Object.assign(T.create(),{x,y,safeX:x,safeY:y});
const point=(type,index)=>T.points.find(p=>p.type===type && p.index===index);
function step(s,input=idle,ticks=120) {
  for(let i=0;i<ticks;i++) T.advance(s,input,dt);
}
const roundtrip=s=>T.load(T.save(s));

test('opening waits for input, full supplies stay in the bag',()=>{
  const s=T.create(),copy=structuredClone(s);
  step(s,idle,24000);
  for(let i=0;i<3;i++) T.eat(s,i);
  assert.deepEqual(s,copy);
});

for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1],[1,-1],[-1,1],[-1,-1],[1,1]]) {
  test('move '+x+','+y+' at normalized speed, then freely reverse',()=>{
    const s=T.create(),start=T.stops[0];
    step(s,{x,y},26);
    assert.ok(Math.sign(s.x-start.x)===x && Math.sign(s.y-start.y)===y);
    assert.ok(Math.abs(T.distance(s,start)-30)<1);
    step(s,{x:-x,y:-y},26);
    step(s,idle,45);
    assert.ok(T.distance(s,start)<.1);
    assert.equal(s.meters.toFixed(0),'6');
  });
}
test('partial joystick deflection and sprint change speed',()=>{
  const distance=(x,run)=>{
    const s=T.create();
    step(s,{x,y:0,run},50);
    return T.distance(s,T.stops[0]);
  };
  assert.ok(Math.abs(distance(.5,false)*2-distance(1,false))<.01);
  assert.ok(distance(1,true)>distance(1,false));
});
test('walking by the puppy never commits a decision, both ways stay open',()=>{
  const s=T.create();
  step(s,{x:0,y:-1},300);
  assert.equal(T.nearby(s).index,4);
  assert.equal(T.nearby(s).type,'event');
  step(s,{x:0,y:1},300);
  assert.ok(T.distance(s,T.stops[0])<10);
  assert.ok(!s.visited.some(Boolean) && !s.dog);
  assert.equal(T.choose(s,4,0),'');
});
test('rocks, tree trunks and basin boundaries stop travel',()=>{
  for(const p of T.scenery) assert.ok(T.solid(p.x,p.y));
  for(const p of T.points) assert.equal(T.solid(p.x,p.y),false);
  for(const [x,y] of [[-1,100],[100,-1],[T.width+1,100],[100,T.height+1]]) assert.ok(T.solid(x,y));
  const rock=T.scenery.find(p=>p.type==='rock' && p.x>400 && p.y>500 && p.x<3000 && p.y<2600);
  const s=at({x:rock.x-rock.radius-12,y:rock.y});
  step(s,{x:1,y:0},80);
  assert.ok(s.x<=rock.x-rock.radius);
});
test('every marked track is unobstructed except the two bridge crossings',()=>{
  for(const road of T.roads) for(let i=1;i<road.length;i++) {
    const [a,b]=road[i-1], [u,v]=road[i];
    for(let j=0;j<=100;j++) {
      const x=a+(u-a)*j/100,y=b+(v-b)*j/100;
      assert.equal(T.solid(x,y),false,[x,y].toString());
      assert.equal(T.gapAt({bridges:[true,true]},x,y),false);
    }
  }
});
test('open both bridges from either side, then walk back and forth',()=>{
  for(const [i,x] of T.bridges.entries()) for(const side of [1,-1]) {
    const y=T.rift(x);
    const s=at({x,y:y+side*105});
    assert.match(T.interact(s),/木桥/);
    assert.equal(roundtrip(s).bridges[i],true);
    step(s,{x:0,y:-side},160);
    assert.ok((s.y-y)*side<-95);
    step(s,{x:0,y:side},160);
    assert.equal(s.falls,0);
    assert.ok((s.y-y)*side>95);
  }
});
test('a slip returns to the last safe shore, a running leap crosses the crack',()=>{
  const x=1800,y=T.rift(x),north={x:0,y:-1,run:true};
  const s=at({x,y:y+94});
  for(let i=0;i<60 && !s.falls;i++) step(s,north,1);
  assert.ok(s.falls===1 && s.energy<88 && s.time>935 && s.y>y);
  assert.equal(T.gapAt(roundtrip(s)),false);
  T.jump(s);
  step(s,north,86);
  assert.equal(s.falls,1);
  assert.ok(s.grounded && s.y<y-40);
});
test('ice carries momentum, shelter is restricted to snow',()=>{
  const s=at({x:2290,y:1780});
  assert.equal(T.terrain(s),'冰面');
  assert.ok(T.canCamp(s));
  step(s,{x:1,y:0},72);
  const x=s.x;
  step(s,idle,48);
  assert.ok(s.x>x+20);
  T.jump(s);
  assert.equal(T.camp(s,1),false);
});
test('cable works in both directions and resumes mid-ride',()=>{
  for(const [i,seat] of T.cable.entries()) {
    const s=at(seat);
    T.interact(s);
    assert.equal(s.time,936);
    assert.ok(T.canCamp(s));
    step(s,idle,160);
    const saved=roundtrip(s);
    assert.ok(T.distance(saved,s)<.1);
    step(saved,idle,322);
    assert.equal(saved.ride,null);
    assert.ok(T.distance(saved,T.cable[1-i])<.1);
    assert.ok(roundtrip(saved));
  }
});
test('use firewood only once, weather clears, inventory persists',()=>{
  const s=at(point('wood',0));
  T.interact(s);
  T.interact(s);
  assert.equal(s.wood,2);
  s.heat=35;s.sky=3;
  assert.ok(T.camp(s,1));
  assert.equal(s.heat,87);
  assert.equal(s.wood,1);
  assert.equal(s.sky,0);
  assert.equal(s.time,942);
  assert.ok(T.camp(s,2));
  assert.deepEqual(roundtrip(s).bag,[2,2,1]);
  assert.equal(T.camp(s,1),false);
  s.time=1079;s.energy=19;
  assert.equal(T.camp(s,0),false);
});
test('shelter restores limited resources and a clear-weather window delays ridge wind',()=>{
  const s=at(T.stops[3]);
  s.energy=10;s.heat=45;
  assert.ok(T.camp(s,0));
  assert.equal(s.energy,38);
  assert.ok(T.camp(s,1));
  step(s,idle,1200); assert.equal(s.sky,0);
  step(s,idle,600); assert.equal(s.sky,3);
});
test('encounters are dealt once, with a separate dog and parcel',()=>{
  const s=at(point('event',4));
  assert.deepEqual(roundtrip(s).deals,s.deals);
  assert.equal(new Set(s.deals).size,s.deals.length);
  assert.ok(T.choose(s,4,0));
  assert.equal(T.choose(s,4,0),'');
  assert.equal(s.bag[1],1);
  assert.ok(roundtrip(s).dog);
  assert.match(T.encounter(s,9)[0],/包裹/);
});
test('each random effect has a preview, costs cannot overdraft',()=>{
  const s=T.create();
  for(let i=0;i<s.deals.length;i++) {
    for(const [,effect] of T.encounter(s,i).slice(2)) assert.ok(T.effectText(effect,s));
  }
  assert.ok(T.blocked(s,{food:-3}));
  assert.ok(T.blocked(s,{heat:-100}));
  assert.ok(T.blocked(s,{minutes:151}));
  assert.equal(T.blocked(s,{wood:-1}),'');
});
test('compass follows nearest unlit beacon; cabin waits for three unique repairs',()=>{
  const s=at(T.stops[4]);
  assert.match(T.interact(s),/还差/);
  assert.equal(s.outcome,'');
  for(const i of [2,3,1]) {
    Object.assign(s,T.stops[i]);
    assert.equal(T.target(s),T.stops[i]);
    assert.ok(T.interact(s));
    T.interact(s);
    assert.ok(T.target(s)!==T.stops[i]);
  }
  assert.deepEqual(s.order,[2,3,1]);
  assert.equal(T.target(s),T.stops[4]);
  Object.assign(s,T.stops[4]);
  assert.equal(T.interact(s),'平安抵达');
});
for(const [field,outcome] of [['time','暮色降临'],['water','水分耗尽'],['energy','体力耗尽'],['heat','寒冷侵袭']]) {
  test('ending on '+field,()=>{
    const s=T.create();s[field]=field==='time'?1079.999:.0001;
    step(s,{x:1,y:0},2);
    assert.equal(s.outcome,outcome);
  });
}
test('save keeps both coordinates, progress, equipment and decisions',()=>{
  const s=T.create();
  step(s,{x:-1,y:-1},85);
  s.order=[3,1];s.bridges[1]=true;s.collected[4]=true;
  const copy=roundtrip(s);
  assert.equal(T.save(copy),T.save(s));
  assert.equal(s.x,copy.x);assert.equal(s.y,copy.y);
});
test('legacy runs retain supplies, checkpoints, dog and resolved events',()=>{
  const base={safeX:7800,time:997,energy:56,heat:45,water:68,bag:[2,0,1],reached:2,falls:1,
    eventIndex:2,dog:true,sky:1,skyTimer:6,pending:false};
  for(const data of [base,{...base,version:2,wood:2,camps:1,clear:0,collected:[false,true,false]}]) {
    const s=T.load(JSON.stringify(data));
    assert.ok(s.migrated && s.dog && s.visited[4]);
    assert.ok(T.distance(s,T.stops[2])===0);
    assert.deepEqual(s.order,[1,2]);
    assert.deepEqual(s.bag,base.bag);
    assert.equal(s.heat,base.heat);
    assert.equal(roundtrip(s).wood,data.wood??1);
  }
});
test('ignore invalid save, unknown event, duplicate beacon, unsafe position or lift',()=>{
  const base=JSON.parse(T.save(T.create()));
  for(const patch of [{safeY:-2},{safeX:Infinity},{order:[1,1,1]},{version:6},{bag:[1,-1,2]},
    {deals:base.deals.map(()=>'toString')},{ride:{from:2,elapsed:1}},{safeX:1950,safeY:T.rift(1950)}]) {
    assert.equal(T.load(JSON.stringify({...base,...patch})),null);
  }
  assert.equal(T.load('broken'),null);
});

test('reveal only nearby places, including the starting junction before moving',()=>{
  const s=T.create();
  assert.ok(T.discovered(s,T.stops[0]));
  assert.ok(T.discovered(s,point('event',1)));
  assert.ok(!T.discovered(s,point('event',4)));
  assert.ok(T.stops.slice(1).every(p=>!T.discovered(s,p)));
  assert.equal(s.explored.size,1);
});

test('walking through fog reveals the path in both directions and persists it',()=>{
  const s=T.create();
  step(s,{x:0,y:-1},305);
  const furthest={x:s.x,y:s.y};
  assert.ok(T.discovered(s,point('event',4)));
  assert.ok(T.discovered(s,T.stops[0]));
  step(s,{x:0,y:1},305);
  step(s,idle,50);
  assert.ok(T.distance(s,furthest)>350);
  const copy=roundtrip(s);
  assert.deepEqual(copy.explored,s.explored);
  assert.ok(T.discovered(copy,furthest));
  assert.ok(T.discovered(copy,point('event',4)));
  assert.ok(!T.discovered(copy,T.stops[4]));
  const count=copy.explored.size;
  step(copy,idle,1000);
  assert.equal(copy.explored.size,count);
  assert.ok(!T.discovered(T.create(),furthest));
});

test('a cable ride explores its actual path, even across a save',()=>{
  const s=at(T.cable[0]);
  T.interact(s);
  assert.ok(!T.discovered(s,T.cable[1]));
  step(s,idle,240);
  const midway={x:s.x,y:s.y};
  const resumed=roundtrip(s);
  step(resumed,idle,245);
  for(const p of [...T.cable,midway]) assert.ok(T.discovered(resumed,p));
  assert.ok(!T.discovered(resumed,T.stops[1]));
});

test('an old overhead save reveals recorded places without drawing a shortcut between them',()=>{
  const v=JSON.parse(T.save(T.create()));
  v.version=3;
  delete v.explored;
  v.safeX=750; v.safeY=1910;
  v.order=[2]; v.visited[7]=true; v.collected[4]=true; v.bridges[1]=true;
  const s=T.load(JSON.stringify(v));
  for(const p of [s,T.stops[0],T.stops[2],point('event',7),point('wood',4)]) assert.ok(T.discovered(s,p));
  assert.ok(T.discovered(s,point('bridge',1)));
  assert.ok(!T.discovered(s,{x:2100,y:1800}));
  assert.deepEqual(roundtrip(s).explored,s.explored);
});

test('fog cells at map edges stay in bounds and invalid saves cannot draw outside the map',()=>{
  const base=JSON.parse(T.save(T.create()));
  for(const explored of [undefined,null,[-1],[1.5],[999999],['3']]) {
    assert.equal(T.load(JSON.stringify({...base,explored})),null);
  }
  // The four exact corners are blocked by the outer ring of rocks.
  for(const [x,y] of [[0,37],[T.width,37],[0,T.height-37],[T.width,T.height-37],[1500,T.height]]) {
    const copy=roundtrip(at({x,y}));
    assert.ok(copy);
    assert.ok(T.discovered(copy,copy));
    assert.ok(!T.discovered(copy,{x:T.width-x,y}));
  }
});

test('trace records turns and revisits in sequence, not in discovery order',()=>{
  const s=T.create();
  const pointAt=([x,y])=>({x,y});
  const vertices=[];
  for(const [x,y] of [[1,0],[0,-1],[-1,0],[0,1],[1,0]]) {
    step(s,{x,y},97);
    step(s,idle,50);
    vertices.push({x:s.x,y:s.y});
  }
  assert.deepEqual(s.trace[0],[T.stops[0].x,T.stops[0].y]);
  let prev=0;
  for(const vertex of vertices) {
    const i=s.trace.findIndex((p,index)=>index>prev && T.distance(pointAt(p),vertex)<16);
    assert.ok(i>prev);
    prev=i;
  }
  const samples=s.trace.length;
  step(s,idle,600);
  assert.equal(s.trace.length,samples);
  assert.deepEqual(roundtrip(s).trace,s.trace);
});

test('walking, loading and retracing keep the entire outbound path',()=>{
  const s=T.create();
  step(s,{x:0,y:-1},295);
  const copy=roundtrip(s);
  step(copy,{x:0,y:1},295);
  assert.deepEqual(copy.trace.slice(0,s.trace.length),s.trace);
  assert.ok(copy.trace.length>s.trace.length+10);
  assert.ok(copy.trace.at(-1)[1]>copy.trace[0][1]-30);
  assert.ok(copy.trace.some(([,y])=>y<2140));
});

test('falling into the rift does not add a crossing, a cable ride adds real samples',()=>{
  const x=1800,y=T.rift(x);
  const s=at({x,y:y+94});
  for(let i=0;i<60 && !s.falls;i++) step(s,{x:0,y:-1,run:true},1);
  assert.equal(s.falls,1);
  assert.ok(s.trace.length && s.trace.every(([,v])=>v>y+39));
  const ride=at(T.cable[0]);
  T.interact(ride);
  step(ride,idle,200);
  const copy=roundtrip(ride);
  step(copy,idle,285);
  assert.ok(copy.trace.length>45);
  const [a,b]=T.cable;
  for(const [x,y] of copy.trace) assert.ok(Math.abs(x-(b.x+(a.x-b.x)*(y-b.y)/(a.y-b.y)))<2);
  assert.deepEqual(copy.trace.slice(0,ride.trace.length),ride.trace);
});

test('placing, moving and clearing a pin do not consume time or reveal fog',()=>{
  const s=T.create();
  const pin={x:310,y:720};
  assert.ok(T.setPin(s,pin));
  pin.x=0;
  assert.equal(s.pin.x,310);
  const copy=roundtrip(s);
  assert.deepEqual(copy.pin,s.pin);
  assert.equal(copy.active,false);
  step(copy,idle,700);
  assert.equal(copy.time,s.time);
  assert.ok(!T.discovered(copy,copy.pin));
  assert.ok(T.setPin(copy,T.stops[4]));
  assert.deepEqual(copy.explored,s.explored);
  assert.equal(copy.pin.x,T.stops[4].x);
  assert.ok(T.setPin(copy,null));
  assert.equal(roundtrip(copy).pin,null);
  assert.equal(T.create().pin,null);
  assert.deepEqual(T.create().trace,[]);
});

test('legacy exploration without ordered samples resumes the trace at the saved position',()=>{
  const s=T.create();
  step(s,{x:0,y:-1},300);
  const legacy=JSON.parse(T.save(s));
  legacy.version=4;
  for(const k of ['trace','pin','active']) delete legacy[k];
  const copy=T.load(JSON.stringify(legacy));
  assert.deepEqual(copy.explored,s.explored);
  assert.equal(copy.pin,null);
  assert.deepEqual(copy.trace,[]);
  step(copy,{x:1,y:0},40);
  assert.deepEqual(copy.trace[0],[Math.round(s.safeX),Math.round(s.safeY)]);
});

test('invalid flag coordinates and malformed trace samples are rejected',()=>{
  const s=T.create(),base=JSON.parse(T.save(s));
  for(const pin of [{x:-1,y:30},{x:'100',y:80},{x:4500,y:20},{x:1,y:NaN},{}]) {
    assert.equal(T.setPin(s,pin),false);
    assert.equal(T.load(JSON.stringify({...base,pin})),null);
  }
  for(const trace of [null,[[1]],[[10,-1]],[[1,1,1]],[[true,20]],Array(10001).fill([1,2])])
    assert.equal(T.load(JSON.stringify({...base,trace})),null);
});

function walkToRest(s,run=false) {
  for(let i=0;i<1400 && (s.walk || !s.grounded);i++) step(s,{...idle,run},1);
  assert.equal(s.walk,null,'the tap route should finish');
  assert.equal(s.falls,0);
  assert.ok(Number.isFinite(s.x) && Number.isFinite(s.y));
}
test('a single tap keeps walking without held keys and stops at its world position',()=>{
  for(const [dx,dy] of [[-150,0],[190,0],[0,-325],[0,150],[-140,-115],[152,170]]) {
    const s=T.create(),p={x:s.x+dx,y:s.y+dy};
    assert.ok(T.walkTo(s,p));
    walkToRest(s);
    step(s,idle,70);
    assert.ok(T.distance(s,p)<.1);
    assert.ok(s.meters>0 && s.trace.length>1);
  }
});

test('a fresh tap replaces the old one, stopping and a reload both cancel movement',()=>{
  const s=T.create();
  T.walkTo(s,{x:2090,y:2470});
  step(s,idle,55);
  assert.ok(s.x>1850);
  const p={x:1650,y:2440};
  T.walkTo(s,p);
  step(s,idle,55);
  const reloaded=roundtrip(s);
  assert.equal(reloaded.walk,null);
  T.stop(s);
  step(s,idle,80);step(reloaded,idle,80);
  assert.equal(T.distance(s,reloaded),0);
  T.walkTo(s,p);
  walkToRest(s);
  assert.ok(T.distance(s,p)<.1);
});

test('tapping on a tree approaches it, tapping beyond obstacles selects clear legs',()=>{
  const s=T.create(),p={x:1505,y:2840};
  assert.ok(T.walkTo(s,p));
  assert.ok(s.walk.path.length>1);
  walkToRest(s);
  assert.ok(T.distance(s,p)<.1);
  const tree=T.scenery.find(o=>o.type==='tree' && T.distance(s,o)<165);
  assert.ok(T.walkTo(s,tree));
  walkToRest(s);
  assert.ok(!T.solid(s.x,s.y) && T.distance(s,tree)<50);
});

test('keyboard steering takes control and tap walking brakes on ice',()=>{
  const s=at({x:2290,y:1780});
  T.walkTo(s,{x:2000,y:1790});
  step(s,idle,40);
  step(s,{x:1,y:0},50);
  assert.equal(s.walk,null);
  const p={x:2540,y:1860};
  T.walkTo(s,p);walkToRest(s,true);
  step(s,idle,100);
  assert.ok(T.distance(s,p)<.1);
  assert.deepEqual([s.vx,s.vy],[0,0]);
});

test('closed rift stops a ground tap at the bank and touch jump supplies forward motion',()=>{
  for(const sign of [-1,1]) {
    const x=1800,shore=T.rift(x);
    const s=at({x,y:shore+sign*175});
    assert.ok(T.walkTo(s,{x,y:shore-sign*150}));
    walkToRest(s);
    assert.ok(T.bank(s) && (s.y-shore)*sign>39);
    T.touchJump(s);
    walkToRest(s);
    assert.ok((s.y-T.rift(s.x))*sign<-55);
  }
});

test('taps can use open bridges and never clip a rift corner while going around',()=>{
  for(const x of T.bridges) {
    const s=at({x,y:T.rift(x)+93});
    assert.ok(T.interact(s));
    const p={x,y:T.rift(x)-135};
    T.walkTo(s,p);walkToRest(s);
    assert.ok(T.distance(s,p)<.1);
  }
  for(const x of [1274,1291,1325,1342,2396,2510]) for(const sign of [-1,1]) {
    const s=at({x,y:T.rift(x)+168*sign});
    if(T.solid(s.x,s.y)) continue;
    T.walkTo(s,{x,y:T.rift(x)-140*sign});
    walkToRest(s,true);
    assert.ok(!T.gapAt(s));
  }
});

test('taps on invalid coordinates, during a ride or after game over cannot move the player',()=>{
  const s=at(T.cable[0]);
  for(const p of [null,{x:NaN,y:100},{x:40,y:Infinity}]) assert.equal(T.walkTo(s,p),false);
  T.interact(s);assert.ok(s.ride);
  assert.equal(T.walkTo(s,T.stops[0]),false);
  const ended=T.create();ended.outcome='体力耗尽';
  assert.equal(T.walkTo(ended,T.stops[1]),false);
});

// Walk the rendered routes instead of teleporting between checkpoints.
function follow(s,waypoints) {
  for(const [x,y] of waypoints) {
    for(let i=0;i<900 && T.distance(s,{x,y})>10;i++) {
      const d=T.distance(s,{x,y});
      if(T.nearby(s)?.type==='bridge') T.interact(s);
      if(s.water<30) T.eat(s,0);
      if(s.energy<30) T.eat(s,1);
      if(s.heat<30) T.eat(s,2);
      step(s,{x:(x-s.x)/d,y:(y-s.y)/d},1);
      assert.equal(s.outcome,'');
    }
    assert.ok(T.distance(s,{x,y})<=10,'cannot reach '+[x,y]+' from '+[s.x,s.y]);
  }
}
const reverse=path=>path.slice().reverse();
const [south,middle,west,lake,east]=T.roads;
test('complete the outer forest route from west to east without any events',()=>{
  const s=T.create();
  follow(s,reverse(south.slice(0,6)));T.interact(s);
  follow(s,west.slice(0,6));T.interact(s);
  follow(s,west.slice(5));follow(s,reverse(east));T.interact(s);
  follow(s,east);T.interact(s);
  assert.deepEqual(s.order,[1,3,2]);
  assert.equal(s.outcome,'平安抵达');
  assert.equal(s.falls,0);
  assert.equal(s.visited.some(Boolean),false);
});
test('cross east to west via ice, adopt dog, use bridge, reach hut with companion',()=>{
  const s=T.create();
  follow(s,south.slice(5));T.interact(s);
  follow(s,reverse(lake));T.interact(s);
  follow(s,south.slice(0,6));follow(s,middle.slice(0,3));
  follow(s,[[1780,2070]]);
  assert.ok(T.choose(s,4,0));
  follow(s,middle.slice(2));T.interact(s);
  follow(s,west.slice(5));T.interact(s);
  assert.deepEqual(s.order,[2,1,3]);
  assert.equal(s.falls,0);
  assert.equal(s.outcome,'一起回家');
});
