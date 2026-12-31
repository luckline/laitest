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
  // A leg starts at a sign and rejoins the main trail at the next beacon.
  // Ratios affect actual travel speed and cold exposure. The lower trails use bridges.
  const forks = [
    { x: 530, name: '松林岔口', bridge: 1130, wood: 1940, paths: [
      { name:'杉林栈道', info:'放下吊桥，林中可拾柴 · 避风', speed:.86, cold:.7, offset:68 },
      { name:'岩脊捷径', info:'跨过 1 道冰隙 · 跑得快，更冷', speed:1.16, cold:1.35, offset:-86 }
    ]},
    { x: 2600, name: '矿谷路牌', bridge: 2930, wood: 4650, paths: [
      { name:'西坡折返道', info:'向左下山，走 3 座木桥 · 可拾柴', speed:.84, cold:.75, offset:98, reverse:true },
      { name:'冰瀑直道', info:'3 道冰隙 · 冰面滑行，松手后有惯性', speed:1.18, cold:1.15, offset:-72, ice:true }
    ]},
    { x: 6460, name: '风口分界', bridge: 7160, wood: 7600, paths: [
      { name:'雾松谷', info:'穿林过桥，避开风暴 · 可拾柴', speed:.8, cold:.62, offset:126 },
      { name:'迎风山脊', info:'3 道冰隙 · 强风雪，适合生火等风停', speed:1.22, cold:1.6, offset:-104 }
    ]},
    { x: 10460, name: '白塔岔口', paths: [
      { name:'旧缆车站', info:'乘缆车跨越山谷 · 耗时 16 分钟，省体力', speed:1, cold:1, offset:0 },
      { name:'落日雪坡', info:'3 道冰隙 · 顺坡加速，适合赶时间', speed:1.24, cold:1.05, offset:-42 }
    ]}
  ];
  const cable = { from:10760, to:13020, minutes:16, seconds:5 };
  const stopsAt = [1650,3520,8590,13300];
  // Each encounter has two actions. The effect is also used to build the cost preview.
  const encounters = {
    pine: ['压弯的松枝','雪压断了几根松枝，枝心还是干的。要停下来劈柴吗？',
      ['把干柴捆好',{minutes:4,wood:2}],['轻装出发',{}]],
    tracks: ['雪兔的足迹','一串小脚印通向半埋的巡林背包。积雪很深，挖开得费些力气。',
      ['挖出背包',{energy:-9,tea:1,food:1}],['绕开雪窝',{}]],
    trader: ['归途的邮差','送信人想用一包口粮换一瓶水。远处传来微弱的犬吠。',
      ['交换物资',{drink:-1,food:1}],['留着水赶路',{}]],
    cairn: ['石堆下的铁罐','风吹开了松雪，露出一个结冰的铁罐。里面的火柴还能用。',
      ['敲开铁罐',{minutes:3,wood:1,tea:1}],['沿原路前进',{}]],
    dog: ['雪里的脚印','一只红项圈小狗蜷在树下。它的名牌上刻着「白塔山屋」，正是你的目的地。',
      ['给它口粮，带它回家',{food:-1,dog:true}],['独自前行',{}]],
    stove: ['山口的庇护棚','巡林人的铁皮棚里还留着一炉炭火。要趁余温烘干衣服吗？',
      ['进去烤火',{minutes:9,heat:35}],['继续赶路',{}]],
    elk: ['林间来客','两头驯鹿横在路中间，慢吞吞地啃着苔藓。绕过它们得爬上一段陡坡。',
      ['安静等它们离开',{minutes:5}],['绕上高坡',{energy:-12}]],
    radio: ['风中的求助','对讲机传来杂音。另一支队伍没看清路标，想听你报一下信标编号。',
      ['停下回电，等风雪过去',{minutes:7,clear:14}],['赶往下一处信标',{}]],
    drift: ['被埋的路标','雪墙挡住了前路。可以花时间清开积雪，也可以顶着风从侧面绕过。',
      ['清开积雪',{minutes:5,wood:1}],['迎风绕过',{heat:-14}]],
    chest: ['最后一只补给箱','锁扣冻住了。撬开箱盖取些补给，还是把时间留给最后一段山路？',
      ['撬开箱盖',{minutes:5,drink:1,food:1,tea:1}],['继续赶路',{}]],
    bell: ['远处的铃铛','山屋的灯忽明忽暗。旧路旁有个铃铛，摇响它能叫来巡林人送热汤。',
      ['摇铃等一等',{minutes:4,energy:22,heat:25}],['朝灯光前进',{}]],
    spring: ['岩壁下的清泉','木勺挂在石壁上，泉眼旁还放着一只保温壶。',
      ['坐下喝一杯',{minutes:3,water:30,heat:15}],['山屋就在前面',{}]],
    parcel: ['小狗找到了包裹','小狗刨出一只油布包。包裹上写着「给风雪里的旅人」。',
      ['打开分给小狗',{minutes:2,energy:30,heat:18}],['把包裹留给后来的人',{}]]
  };
  const pools = [
    [['pine','tracks','trader'],['cairn','trader','tracks']],
    [['dog'],['dog']],
    [['elk','drift','stove'],['radio','drift','stove']],
    [['bell','chest','spring'],['chest','spring','bell']]
  ];
  const campActions = [
    ['钻进睡袋',{minutes:8,energy:28,heat:12}],
    ['生火等风停',{minutes:12,wood:-1,heat:52,energy:14,clear:14}],
    ['融雪烧水',{minutes:10,wood:-1,heat:18,drink:1}]
  ];
  const labels = { minutes:'分钟', wood:'柴火', drink:'饮用水', food:'口粮', tea:'热茶',
    energy:'体力', heat:'温暖', water:'水分' };
  const inventory = ['drink','food','tea'];
  function effectText(effect,s) {
    return Object.entries(effect).map(([k,n])=>{
      if(s && n>0 && ['energy','water','heat'].includes(k)) {
        n=Math.min(n,100-Math.ceil(s[k]));
        if(!n) return '';
      }
      if(k==='minutes') return n+' 分钟';
      if(k==='dog') return '小狗同行';
      if(k==='clear') return '放晴 '+n+' 秒';
      return labels[k]+(n>0?' +':' −')+Math.abs(n);
    }).filter(Boolean).join(' · ') || '不消耗物资和时间';
  }
  function blocked(s,effect) {
    if(effect===campActions[0][1] && s.heat>=99.5 && s.energy>=99.5) return '体力和温暖已满';
    for(const [key,n] of Object.entries(effect)) {
      const i=inventory.indexOf(key);
      if (i>=0 && s.bag[i]+n<0) return labels[key]+'不足';
      if (key==='wood' && s.wood+n<0) return '缺少柴火';
      if (['heat','energy','water'].includes(key) && s[key]+n<=0) return labels[key]+'不足';
      if (key==='minutes' && s.time+n>=deadline) return '天黑前时间不足';
    }
    return '';
  }
  function apply(s,effect) {
    for (const [k,n] of Object.entries(effect)) {
      const i=inventory.indexOf(k);
      if(i>=0) s.bag[i]=clamp(s.bag[i]+n,0,9);
      else if(k==='minutes') s.time+=n;
      else if(k==='dog') s.dog=true;
      else if(k==='clear') { s.sky=0; s.skyTimer=n; s.clear=n; }
      else s[k]=Math.min(k==='wood'?9:100,s[k]+n);
    }
  }
  function legAt(x) { return forks.findLastIndex(f=>f.x<=x); }
  function pathAt(s,x=s.x) {
    const i=legAt(x);
    return forks[i]?.paths[s.routes[i]];
  }
  function direction(s) { return forks[s.routes.length-1]?.paths[s.routes.at(-1)]?.reverse ? -1 : 1; }
  function bridged(s,x) {
    const i=legAt(x);
    return i>=0 && i<3 && s.routes[i]===0 && (forks[i].bridge!==x || s.bridges[i]);
  }
  function canCamp(s) {
    if(s.ride) return '下缆车后再扎营';
    if(!s.grounded || gaps.some(([a,b])=>s.x>a-56 && s.x<b+56)) return '离开桥面和冰隙，在雪地上扎营';
    return '';
  }
  function camp(s,index) {
    const option=campActions[index];
    if(!option || s.pending || s.outcome || canCamp(s) || blocked(s,option[1])) return false;
    apply(s,option[1]);
    s.active=true;
    s.camps++;
    s.vx=0;
    return true;
  }
  const start = 15 * 60 + 30;
  const deadline = 18 * 60;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function elevation(x,s) {
    const i=legAt(x);
    const path=s && forks[i]?.paths[s.routes[i]];
    const rise=path ? path.offset*clamp(Math.min(x-forks[i].x,stops[i+1].x-x)/270,0,1) : 0;
    for (let i = 1; i < profile.length; i++) {
      const [b, y] = profile[i];
      if (x <= b) {
        const [a, prev] = profile[i - 1];
        return rise + prev + (y - prev) * clamp((x - a) / (b - a), 0, 1);
      }
    }
    return profile.at(-1)[1];
  }
  function gapAt(x,s) {
    return gaps.find(([left, right]) => x > left && x < right && !(s && bridged(s,left)));
  }
  function makeState() {
    return {
      x: 0, y: 0, vx: 0, vy: 0, facing: 1, step: 0, grounded: true, grace: 0,
      time: start, active: false, energy: 100, water: 100, heat: 100, bag: [1,2,1],
      reached: 0, falls: 0, eventIndex: 0, dog: false, sky: 0, skyTimer: 12,
      outcome: '', pending: false, jumpBuffer: 0, safeX: 0, falling: false,
      routes:[], deals:[], bridges:[false,false,false], collected:[false,false,false],
      wood:1, clear:0, camps:0, ride:false, arrived:false
    };
  }
  const fields = ['safeX','time','energy','water','heat','bag','reached','falls','eventIndex',
    'dog','sky','skyTimer','pending','routes','deals','bridges','collected','wood','clear','camps','ride','arrived'];
  function save(s) {
    const data={ version:2 };
    for(const key of fields) data[key]=s[key];
    return JSON.stringify(data);
  }
  function migrate(v) {
    // V1 had fixed encounters. Preserve any open decision and only offer forks ahead.
    const s={...makeState(),...v};
    const past=[0,2,3,4][v.eventIndex];
    s.eventIndex=Math.max(past,Number(v.safeX>=forks[0].x));
    if(v.pending) s.eventIndex=v.eventIndex+1;
    const count=Math.max(forks.filter(f=>f.x<=v.safeX).length,s.eventIndex+Number(v.pending),v.reached);
    s.routes=Array(count).fill(1);
    s.deals=['trader','dog','stove','chest'].slice(0,count);
    return s;
  }
  function load(json) {
    let v;
    try { v=JSON.parse(json); } catch { return null; }
    const valid = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
    const count = (n, max) => Number.isInteger(n) && valid(n, max);
    if (!v || !valid(v.safeX,finish) || !valid(v.time,deadline) ||
        v.time < start || !['energy','water','heat'].every(k=>valid(v[k],100)) ||
        !Array.isArray(v.bag) || v.bag.length!==3 || !v.bag.every(n=>count(n,9)) ||
        !count(v.reached,3) || !count(v.eventIndex,v.version===2?4:3) || !count(v.falls,99) ||
        !count(v.sky,3) || !valid(v.skyTimer,30) || typeof v.dog!=='boolean' ||
        typeof v.pending!=='boolean') return null;
    if(v.version===undefined) v=migrate(v);
    else if(v.version!==2) return null;
    const flags=a=>Array.isArray(a) && a.length===3 && a.every(x=>typeof x==='boolean');
    if(!Array.isArray(v.routes) || v.routes.length>4 || !v.routes.every(n=>n===0 || n===1) ||
       !Array.isArray(v.deals) || v.deals.length!==v.routes.length ||
       !v.deals.every(k=>typeof k==='string' && Object.hasOwn(encounters,k)) ||
       v.eventIndex>v.routes.length || v.routes.length-v.eventIndex>1 ||
       (v.pending && v.eventIndex===4) || !flags(v.bridges) || !flags(v.collected) ||
       !count(v.wood,9) || !valid(v.clear,15) || !count(v.camps,30) ||
       typeof v.ride!=='boolean' || typeof v.arrived!=='boolean' ||
       (v.ride && (v.routes[3]!==0 || v.safeX<cable.from || v.safeX>cable.to)) ||
       (!v.ride && gapAt(v.safeX,v))) return null;
    const s=makeState();
    for(const key of fields) s[key]=v[key];
    return Object.assign(s,{active:true,x:s.safeX,y:elevation(s.safeX,s),grounded:!v.ride});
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
  function action(s) {
    if(!s.grounded || s.ride || s.pending || s.outcome) return '';
    if(nearby(s)) return s.reached===3?'进入山屋':'修复信标';
    const i=legAt(s.x);
    if(s.routes[i]!==0) return '';
    if(i===3) return !s.arrived && s.x>=cable.from-130 ? '搭乘缆车 · 16 分钟' : '';
    if(!s.bridges[i] && s.x>=forks[i].bridge-180) return '放下吊桥';
    if(!s.collected[i] && Math.abs(forks[i].wood-s.x)<110) return '拾取柴火';
    return '';
  }
  function interact(s) {
    if(!action(s)) return '';
    const i=legAt(s.x);
    if(nearby(s)) {
      s.reached++;
      s.heat=Math.min(100,s.heat+10);
      check(s);
      return stops[s.reached].name+'已修复　'+s.reached+' / 3';
    }
    if(i===3) {
      if(s.time+cable.minutes>=deadline) {
        s.routes[3]=1;
        s.y=elevation(s.x,s);
        return '来不及等缆车了，改走落日雪坡';
      }
      s.ride=true; s.grounded=false; s.vx=s.vy=0; s.x=s.safeX=cable.from;
      return '缆车出发，下一站白塔山谷';
    }
    if(!s.bridges[i]) {
      s.bridges[i]=true;
      return '吊桥已放下，沿木板通过';
    }
    s.collected[i]=true;
    s.wood++;
    return '柴火 +1 · 点帐篷扎营';
  }
  function isFork(s) { return s.routes.length===s.eventIndex; }
  function eventOptions(s) {
    const choices=encounters[s.deals[s.eventIndex]].slice(2);
    if(choices.every(([,cost])=>blocked(s,cost))) choices.push(['放弃绕行，沿路标缓慢通过',{}]);
    return choices;
  }
  function choose(s, option, random=Math.random) {
    if(!s.pending || s.outcome || !Number.isInteger(option)) return '';
    const i=s.eventIndex;
    let message;
    if(isFork(s)) {
      const path=forks[i].paths[option];
      if(!path) return '';
      const pool=pools[i][option].slice();
      if(i===3 && s.dog) pool.push('parcel');
      s.routes.push(option);
      s.deals.push(pool[Math.floor(random()*pool.length)]);
      s.y=elevation(s.x,s);
      s.facing=1;
      if(i===2 && option===0 && !s.clear) { s.sky=2; s.skyTimer=12; }
      message=(path.reverse?'← 向左走 · ':'向右走 → · ')+path.name;
    } else {
      const choices=eventOptions(s);
      if(!choices[option]) return '';
      const [label,effect]=choices[option];
      if(blocked(s,effect)) return '';
      message=Object.keys(effect).length ? effectText(effect,s) : label;
      apply(s,effect);
      s.eventIndex++;
    }
    s.pending=false; s.vx=0; s.active=true;
    check(s);
    return message;
  }
  function weather(s,dt) {
    s.skyTimer-=dt;
    s.clear=Math.max(0,s.clear-dt);
    if(s.clear>0) { s.sky=0; return; }
    if (s.routes[2]===1 && s.x>6800 && s.x<8950) {
      s.sky=3;
      s.skyTimer=1;
    } else if(s.skyTimer<=0) {
      const count=s.x>6000 && !(s.routes[2]===0 && s.x<10100) ? 4 : 3;
      s.sky=(s.sky+1+Math.floor(Math.random()*2))%count;
      s.skyTimer=9+Math.random()*7;
    }
  }
  function limit(s) {
    const i=s.routes.length-1;
    if(s.routes[i]===0) {
      if(i===3 && !s.arrived) return cable.from;
      if(i<3 && !s.bridges[i]) return forks[i].bridge-64;
    }
    return stops[s.reached+1].x+(s.reached===3?0:65);
  }
  function travelByCable(s,dt) {
    const dx=Math.min(cable.to-s.x,(cable.to-cable.from)*dt/cable.seconds);
    s.x+=dx; s.safeX=s.x;
    s.time+=dx*cable.minutes/(cable.to-cable.from);
    s.y=elevation(s.x,s);
    if(s.x>=cable.to) { s.ride=false; s.arrived=true; s.grounded=true; }
    check(s);
  }
  // Called at a fixed 120 Hz. The clock stays still until the first movement.
  function advance(s, input, dt) {
    if (s.pending || s.outcome) return;
    if(s.ride) return travelByCable(s,dt);
    if (input.dir || s.jumpBuffer > 0) s.active = true;
    if (!s.active) return;
    s.time += dt * 1.32;
    weather(s,dt);
    const sprint = input.run && input.dir;
    const path=pathAt(s);
    const speed = (sprint ? 285 : 202)*(path?.speed || 1);
    const target = input.dir * speed;
    const accel = (s.grounded ? (path?.ice && !input.dir ? 460 : 1900) : 1150) * dt;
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
    const end=limit(s);
    const begin=s.arrived ? cable.to : (forks[s.routes.length-1]?.x ?? 0);
    s.x=clamp(s.x+s.vx*dt,begin,end);
    if (s.x===end || s.x===begin) s.vx=0;
    const gap = gapAt(s.x,s);
    const floor = elevation(s.x,s);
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
      s.y = elevation(s.x,s);
      s.step += distance / 11;
      s.safeX = s.x;
    }
    s.energy -= distance * (sprint ? 0.0087 : 0.0059);
    s.water -= distance * 0.0066 + dt * 0.26;
    s.heat -= skies[s.sky].cold * dt * (input.dir ? 1 : 1.35)*(path?.cold || 1);
    const trigger=isFork(s) ? forks[s.eventIndex]?.x : stopsAt[s.eventIndex];
    if (s.grounded && s.x>=trigger) s.pending=true;
    check(s);
  }
  function clock(time) {
    return Math.floor(time/60) + ':' + String(Math.floor(time%60)).padStart(2,'0');
  }
  return { stops, items, skies, gaps, finish, deadline, clamp, elevation, gapAt, forks, encounters, eventOptions,
    campActions, stopsAt, cable, legAt, pathAt, direction, bridged, canCamp, camp, effectText,
    blocked, isFork, action, create:makeState, save, load, eat, nearby, interact, choose, advance, clock };
})();
if (typeof module !== 'undefined') module.exports = Trail;
