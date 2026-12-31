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

test('walking off a ledge has one penalty and returns to firm ground on the same side', () => {
  for (const dir of [1, -1]) {
    const s = trail.create();
    const [a, b] = trail.gaps[0];
    s.x = dir === 1 ? a - 45 : b + 45;
    s.y = trail.elevation(s.x);
    for (let i = 0; i < 200 && !s.falls; i++) step(s, { dir });
    assert.equal(s.falls, 1);
    assert.ok(s.grounded && (dir === 1 ? s.x < a : s.x > b));
    assert.ok(s.energy < 84 && s.energy > 83);
    assert.ok(s.time > trail.create().time + 7);
  }
});

test('a save during flight restarts on stable ground and between-event saves keep the choice', () => {
  const s = trail.create();
  s.x = trail.gaps[0][0] - 49;
  step(s, walk, 17);
  s.jumpBuffer = .14;
  step(s, walk, 32);
  assert.ok(trail.gapAt(s.x));
  const restored = trail.load(trail.save(s));
  assert.ok(restored.grounded && !trail.gapAt(restored.x));
  assert.equal(restored.energy, s.energy);
  assert.equal(trail.load('{}'), null);
  s.pending = true;
  const paused = trail.load(trail.save(s));
  step(paused, walk, 1000);
  assert.equal(paused.time, s.time);
  trail.choose(paused, 0);
  trail.choose(paused, 0);
  assert.deepEqual(paused.bag, [2,1,2]);
  assert.equal(paused.eventIndex, 1);
  assert.ok(paused.dog);
});

test('cannot pass an unlit station or collect the same bonus twice', () => {
  const s = trail.create();
  s.x = trail.stops[1].x - 170;
  assert.equal(trail.interact(s), false);
  step(s, walk, 600);
  assert.equal(s.reached, 0);
  assert.ok(trail.nearby(s));
  assert.ok(trail.interact(s));
  assert.equal(trail.interact(s), false);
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

for (const run of [false, true]) {
  test('complete all ten gaps, three beacons and the final hut ' + (run ? 'running alone' : 'walking with the dog'), () => {
    let s = trail.create();
    let jumps = 0;
    let sawStorm = false;
    for (let n = 0; n < 120 * 120 && !s.outcome; n++) {
      if (s.pending) trail.choose(s, run ? 1 : 0);
      if (trail.nearby(s)) {
        trail.interact(s);
        if (s.outcome) break;
        s = trail.load(trail.save(s));
      }
      if (s.grounded && trail.gaps.some(([x]) => s.x < x && s.x >= x-29)) {
        s.jumpBuffer = .14;
        jumps++;
      }
      trail.items.forEach((item, i) => {
        if (s[item.stat] < 30) trail.eat(s,i);
      });
      step(s,{ dir:1, run });
      if (s.sky === 3) sawStorm = true;
    }
    assert.equal(s.outcome, run ? '平安抵达' : '一起回家');
    assert.equal(s.falls, 0);
    assert.equal(jumps, 10);
    assert.equal(s.reached, 4);
    assert.equal(s.eventIndex, 3);
    assert.ok(sawStorm);
  });
}
