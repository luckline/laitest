// World coordinates are in pixels. Down is positive, and y is the boot sole.
const Trail = (() => {
  const stops = [
    { x: 0, name: '松鸦营地' },
    { x: 2350, name: '林海信标' },
    { x: 6100, name: '冰湖信标' },
    { x: 10100, name: '风口信标' },
    { x: 13900, name: '白塔山屋' }
  ];
  const finish = stops.at(-1).x;
  const items = [
    { name: '饮用水', stat: 'water', label: '水分', value: 40 },
    { name: '口粮', stat: 'energy', label: '体力', value: 40 },
    { name: '热茶', stat: 'heat', label: '温暖', value: 45 }
  ];
  const skies = [
    { name: '晴', temp: -5, cold: 0.46 },
    { name: '飘雪', temp: -9, cold: 0.9 },
    { name: '山雾', temp: -7, cold: 0.75 },
    { name: '风雪', temp: -16, cold: 1.85 }
  ];
  const profile = [
    [-1600, -130], [-600, 0], [300, 0], [840, -60], [1420, -60], [1920, -152],
    [2520, -152], [2740, -100], [3300, -100], [3760, -212], [4520, -212], [4870, -141],
    [5440, -141], [5840, -80], [6400, -80], [7000, -175], [7460, -175], [7920, -280],
    [8480, -280], [8940, -355], [9500, -355], [9870, -450], [10380, -450],
    [10800, -345], [11200, -345], [11600, -385], [12100, -385], [12600, -246],
    [13100, -246], [13650, -135], [14500, -135], [15500, -285]
  ];
  const gaps = [[1130,1220],[2930,3040],[4100,4222],[5050,5150],
    [7160,7292],[8120,8245],[9130,9270],[10900,11014],[11815,11963],[12715,12838]];
  const events = [
    { x: 3520, title: '雪里的脚印', body: '一只戴着红项圈的小狗蜷在树下。它的名牌上刻着「白塔山屋」，和你要去的地方一样。', choices: [
      ['分一份口粮，带它回家', '口粮 −1，获得同行伙伴'], ['留下路标，独自前行', '保留口粮']
    ] },
    { x: 6740, title: '山口的庇护棚', body: '山脊上的风越来越急。巡林人留下的铁皮棚里，还有一炉温热的炭火。', choices: [
      ['进去烤火', '温暖 +35，耗时 12 分钟'], ['趁天亮继续赶路', '直接进入风雪区']
    ] },
    { x: 11400, title: '最后一只补给箱', body: '锁扣冻住了。撬开箱盖取些补给，还是把时间留给最后一段山路？', choices: [
      ['撬开箱盖', '饮用水、口粮、热茶各 +1，耗时 8 分钟'], ['继续赶路', '不消耗时间']
    ] }
  ];
  const start = 15 * 60 + 30;
  const deadline = 18 * 60;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function elevation(x) {
    for (let i = 1; i < profile.length; i++) {
      const [b, y] = profile[i];
      if (x <= b) {
        const [a, prev] = profile[i - 1];
        return prev + (y - prev) * clamp((x - a) / (b - a), 0, 1);
      }
    }
    return profile.at(-1)[1];
  }
  function gapAt(x) {
    return gaps.find(([left, right]) => x > left && x < right);
  }
  function create() {
    return {
      x: 0, y: 0, vx: 0, vy: 0, facing: 1, step: 0, grounded: true, grace: 0,
      time: start, active: false, energy: 100, water: 100, heat: 100, bag: [2,2,2],
      reached: 0, falls: 0, eventIndex: 0, dog: false, sky: 0, skyTimer: 12,
      outcome: '', pending: false, jumpBuffer: 0, safeX: 0, falling: false
    };
  }
  function save(s) {
    const { safeX, time, energy, water, heat, bag, reached, falls, eventIndex, dog, sky, skyTimer, pending } = s;
    return JSON.stringify({ safeX, time, energy, water, heat, bag, reached, falls, eventIndex, dog, sky, skyTimer, pending });
  }
  function load(json) {
    const v = JSON.parse(json);
    const valid = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
    const count = (n, max) => Number.isInteger(n) && valid(n, max);
    if (!v || !valid(v.safeX, finish) || gapAt(v.safeX) || !valid(v.time, deadline) ||
        v.time < start || !['energy','water','heat'].every(k => valid(v[k],100)) ||
        !Array.isArray(v.bag) || v.bag.length !== items.length || !v.bag.every(n => count(n,9)) ||
        !count(v.reached,3) || !count(v.eventIndex,3) || !count(v.falls,99) ||
        !count(v.sky,3) || !valid(v.skyTimer,30) || typeof v.dog !== 'boolean' ||
        typeof v.pending !== 'boolean' || (v.pending && !events[v.eventIndex])) return null;
    const s = create();
    for (const key of Object.keys(JSON.parse(save(s)))) s[key] = v[key];
    return Object.assign(s, { active:true, x:v.safeX, y:elevation(v.safeX) });
  }
  function check(s) {
    if (s.time >= deadline) {
      s.time = deadline;
      s.outcome = '暮色降临';
    }
    else if (s.energy <= 0) s.outcome = '体力耗尽';
    else if (s.heat <= 0) s.outcome = '寒冷侵袭';
    else if (s.water <= 0) s.outcome = '水分耗尽';
    else if (s.reached === 4) s.outcome = s.dog ? '一起回家' : '平安抵达';
  }
  function eat(s,i) {
    if (s.outcome || s.pending) return '';
    const item = items[i];
    if (!s.bag[i]) return item.name + '已用完';
    if (s[item.stat] >= 99.5) return item.label + '已满';
    const gain = Math.min(item.value, 100 - s[item.stat]);
    s[item.stat] += gain;
    s.bag[i]--;
    return item.label + ' +' + Math.round(gain);
  }
  function nearby(s) {
    return s.grounded && Math.abs(stops[s.reached + 1]?.x - s.x) < 106;
  }
  function interact(s) {
    if (s.pending || s.outcome || !nearby(s)) return false;
    s.reached++;
    s.heat = Math.min(100, s.heat + 10);
    check(s);
    return true;
  }
  function choose(s, option) {
    if (!s.pending || s.outcome) return;
    if (option === 0) {
      if (s.eventIndex === 0) {
        if (!s.bag[1]) return;
        s.bag[1]--;
        s.dog = true;
      } else if (s.eventIndex === 1) {
        s.heat = Math.min(100,s.heat + 35);
        s.time += 12;
      } else {
        s.bag = s.bag.map(n => n + 1);
        s.time += 8;
      }
    }
    s.pending = false;
    s.eventIndex++;
    check(s);
  }
  function weather(s,dt) {
    s.skyTimer -= dt;
    if (s.x > 6800 && s.x < 8950) {
      s.sky = 3;
      s.skyTimer = 1;
    } else if (s.skyTimer <= 0) {
      s.sky = (s.sky + 1 + Math.floor(Math.random() * 2)) % (s.x > 6000 ? 4 : 3);
      s.skyTimer = 9 + Math.random() * 7;
    }
  }
  // Called at a fixed 120 Hz. The clock stays still until the first movement.
  function advance(s, input, dt) {
    if (s.pending || s.outcome) return;
    if (input.dir || s.jumpBuffer > 0) s.active = true;
    if (!s.active) return;
    s.time += dt * 1.42;
    weather(s,dt);
    const sprint = input.run && input.dir;
    const speed = sprint ? 285 : 202;
    const target = input.dir * speed;
    const accel = (s.grounded ? 1900 : 1150) * dt;
    s.vx += clamp(target - s.vx, -accel, accel);
    if (input.dir) s.facing = input.dir;
    if (s.jumpBuffer > 0 && (s.grounded || s.grace > 0)) {
      s.vy = -486;
      s.grounded = false;
      s.grace = s.jumpBuffer = 0;
      s.energy -= 2.4;
    }
    s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
    const prevX = s.x;
    // Keep the next radio mast in reach even if the player runs straight past it.
    const end = stops[s.reached + 1].x + (s.reached === 3 ? 0 : 65);
    s.x = clamp(s.x + s.vx * dt, 0, end);
    const gap = gapAt(s.x);
    const floor = elevation(s.x);
    if (s.grounded && gap) {
      s.grounded = false;
      s.grace = 0.11;
    }
    s.grace = Math.max(0, s.grace - dt);
    let rescued = false;
    if (!s.grounded) {
      s.vy += 980 * dt;
      s.y += s.vy * dt;
      if (gap && s.y > floor + 14) s.falling = true;
      if (!gap && !s.falling && s.y >= floor && s.vy >= 0) {
        s.vy = 0;
        s.grounded = true;
      }
      if (s.falling) {
        s.x = prevX;
        if (s.y > floor + 240) {
          const [a,b] = gapAt(prevX);
          s.x = s.safeX > a ? b + 92 : a - 92;
          rescued = true;
          s.falls++;
          s.energy -= 16;
          s.time += 7;
          s.vx = s.vy = 0;
          s.falling = false;
          s.grounded = true;
        }
      }
    }
    const distance = rescued ? 0 : Math.abs(s.x - prevX);
    if (s.grounded) {
      s.y = elevation(s.x);
      s.step += distance / 11;
      const edge = gaps.find(([a,b]) => Math.abs(s.x-a)<2 || Math.abs(s.x-b)<2);
      if (!edge) s.safeX = s.x;
    }
    s.energy -= distance * (sprint ? 0.0087 : 0.0059);
    s.water -= distance * 0.0066 + dt * 0.26;
    s.heat -= skies[s.sky].cold * dt * (input.dir ? 1 : 1.35);
    if (s.grounded && s.x >= events[s.eventIndex]?.x) s.pending = true;
    check(s);
  }
  function clock(time) {
    return Math.floor(time/60) + ':' + String(Math.floor(time%60)).padStart(2,'0');
  }
  return { stops, items, skies, events, gaps, finish, deadline, clamp, elevation, gapAt,
    create, save, load, eat, nearby, interact, choose, advance, clock };
})();
if (typeof module !== 'undefined') module.exports = Trail;
