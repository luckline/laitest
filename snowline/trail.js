// North is up. The map, physics and compass all use the same ground coordinates.
const Trail = (() => {
  const width=3600, height=3000;
  const stops = [
    {x:1800,y:2460,name:'松鸦营地'},
    {x:540,y:1780,name:'林海信标'},
    {x:3050,y:1920,name:'冰湖信标'},
    {x:1250,y:520,name:'风口信标'},
    {x:2720,y:340,name:'白塔山屋'}
  ];
  const roads=[
    [[540,1780],[750,1910],[852,2140],[1190,2190],[1440,2410],[1610,2460],[1800,2460],[2010,2400],[2250,2240],[2560,2280],[2820,2110],[3050,1920]],
    [[1800,2460],[1800,2220],[1650,2010],[1640,1780],[1730,1610],[1510,1380],[1510,1010],[1290,835],[1250,520]],
    [[540,1780],[405,1510],[550,1180],[940,1010],[1010,745],[1250,520],[1620,430],[2040,580],[2390,440],[2720,340]],
    [[540,1780],[780,1660],[1150,1740],[1360,1620],[1640,1780],[1940,1800],[2280,1750],[2630,1910],[3050,1920]],
    [[3050,1920],[3200,1610],[2970,1390],[3140,1030],[3080,770],[2790,550],[2720,340]],
    [[2970,1390],[2630,1320],[2250,1430],[2250,985],[2040,580]],
    [[940,1010],[1190,945],[1510,1010],[1860,910],[2250,985],[2580,850],[3080,770]],
    [[1730,1610],[1970,1500],[2250,1430]],
    [[1190,2190],[1090,1970],[1150,1740]],
    [[1800,2460],[1890,2650],[2190,2760],[2450,2590],[2560,2280]],
    [[852,2140],[630,2430],[870,2630],[1240,2720],[1440,2410]]
  ];
  const bridges=[1510,2250];
  const cable=[{x:2970,y:1390},{x:2790,y:550}];
  const ellipse=(x,y)=>((x-2290)/560)**2+((y-1780)/350)**2;
  function rift(x) { return 1190+Math.sin(x*.021)*13+Math.sin(x*.052)*5; }
  function crossing(x,y) {
    if(x<1180 || x>2570 || Math.abs(y-rift(x))>39) return -1;
    return bridges.findIndex(b=>Math.abs(x-b)<47);
  }
  function gapAt(s,x=s.x,y=s.y) {
    return x>=1180 && x<=2570 && Math.abs(y-rift(x))<=39 && !s.bridges[crossing(x,y)];
  }
  const segmentList=roads.flatMap(road=>road.slice(1).map(([u,v],i)=>{
    const [x,y]=road[i], dx=u-x,dy=v-y;
    return {x,y,dx,dy,len2:dx*dx+dy*dy};
  }));
  function onRoad(x,y,r=56) {
    return segmentList.some(p=>{
      const a=x-p.x,b=y-p.y;
      const f=Math.max(0,Math.min(1,(a*p.dx+b*p.dy)/p.len2));
      return (a-p.dx*f)**2+(b-p.dy*f)**2<r*r;
    });
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const points=[];
  function add(type,index,x,y) { points.push({type,index,x,y}); }
  stops.forEach(({x,y},i)=>add(i===0?'camp':i===4?'hut':'tower',i,x,y));
  const events=[[1420,2360],[2030,2360],[780,1610],[1350,1630],[1780,2070],[2680,1350],[3080,740],[1690,940],[715,2430],[2090,540]];
  events.forEach(([x,y],i)=>add('event',i,x,y));
  const wood=[[1930,2500],[900,2170],[1440,1395],[2600,2300],[915,980],[2300,920],[3130,1640]];
  wood.forEach(([x,y],i)=>add('wood',i,x,y));
  cable.forEach(({x,y},i)=>add('lift',i,x,y));
  bridges.forEach((x,i)=>{ for(const side of [-1,1]) add('bridge',i,x-48,rift(x)+side*74); });
  const flags=[[1870,2250],[1550,2500],[2340,2700],[1210,2260],[630,1300],[1050,1780],[1450,1090],[2300,1090],[2620,1820],[3000,1160],[1740,510],[2300,500]];
  // Keep the tracks clear. A bucket holds all the trunks and rocks overlapping that cell.
  const scenery=[],cells=new Map();
  const cell=(x,y)=>Math.floor(x/140)+100*Math.floor(y/140);
  function solid(x,y,padding=0) {
    return x<0 || y<0 || x>width || y>height ||
      !!cells.get(cell(x,y))?.some(o=>(o.x-x)**2+(o.y-y)**2<(o.radius+padding)**2);
  }
  function plant(type,x,y,size,variant) {
    const radius=type==='rock'?size*.4:14;
    const obj={type,x,y,size,variant,radius};
    scenery.push(obj);
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
      const key=cell(x+i*140,y+j*140);
      if(!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(obj);
    }
  }
  let seed=432;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function place(x,y,rock=false) {
    if(ellipse(x,y)<1.07 || (x>1120 && x<2630 && Math.abs(y-1190)<95) ||
       onRoad(x,y,rock?128:96) || points.some(p=>distance(p,{x,y})<(p.type==='camp'?270:128)) ||
       flags.some(([u,v])=>(x-u)**2+(y-v)**2<65**2)) return;
    if(cells.get(cell(x,y))?.some(o=>(o.x-x)**2+(o.y-y)**2<(o.radius+(rock?67:40))**2)) return;
    plant(rock?'rock':'tree',x,y,rock?55+rand()*95:88+rand()*132,Math.floor(rand()*8));
  }
  for(let i=0;i<265;i++) {
    const x=rand()*width,y=rand()*height;
    const rock=rand()<(y<1050 ? .53 : .19);
    for(let j=0;j<8;j++) place(x+rand()*350-175,y+rand()*300-150,rock);
  }
  for(let x=-65;x<width+125;x+=85) for(const y of [-50,height+50]) plant('rock',x,y,150,0);
  for(let y=0;y<height+95;y+=75) for(const x of [-50,width+50]) plant('rock',x,y,140,0);
  function terrain(s) {
    if(ellipse(s.x,s.y)<1) return '冰面';
    if(crossing(s.x,s.y)>=0) return '木桥';
    if(onRoad(s.x,s.y)) return '山道';
    return s.x<1300 && s.y>1000?'松林':'深雪';
  }
  function zone(s) {
    if(distance(s,stops[0])<320) return stops[0].name;
    if(distance(s,stops[4])<400) return '白塔山谷';
    if(s.y<1000) return '北风岭';
    if(s.y<1370 && s.x>1100 && s.x<2700) return '蓝冰峡谷';
    if(s.x>1780 && s.y<2260) return '月牙冰湖';
    if(s.x<1300) return '落雪林海';
    return s.y>2500?'鹿鸣坡':'松鸦山径';
  }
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
  function canCamp(s) {
    if(s.ride) return '下缆车后再扎营';
    if(!s.grounded || (s.x>1130 && s.x<2620 && Math.abs(s.y-rift(s.x))<62) ||
       ellipse(s.x,s.y)<1) return '请离开冰面和冰隙，在雪地上扎营';
    return '';
  }
  function camp(s,index) {
    const option=campActions[index];
    if(!option || s.outcome || canCamp(s) || blocked(s,option[1])) return false;
    apply(s,option[1]);
    s.active=true;
    s.camps++;
    s.vx=s.vy=0;
    return true;
  }
  const start = 15 * 60 + 30;
  const deadline = 18 * 60;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  // Quantize the trail, not the player's movement. A revisit adds nothing to the save.
  const tileSize=24, columns=width/tileSize, tileCount=columns*height/tileSize;
  const sight=360;
  function tile({x,y}) {
    const col=clamp(Math.floor(x/tileSize),0,columns-1);
    const row=clamp(Math.floor(y/tileSize),0,height/tileSize-1);
    return row*columns+col;
  }
  function tileCenter(id) {
    return {x:(id%columns+.5)*tileSize,y:(Math.floor(id/columns)+.5)*tileSize};
  }
  function discovered(s,point) {
    // Reveal symbols only inside the clear portion of the feathered fog.
    for(const id of s.explored) {
      const {x,y}=tileCenter(id);
      if((point.x-x)**2+(point.y-y)**2<=(sight*.85)**2) return true;
    }
    return false;
  }
  function restoreExploration(s) {
    // Older saves have no movement history. Recover known places without guessing the route.
    s.explored.add(tile(s));
    for(const i of s.order) s.explored.add(tile(stops[i]));
    bridges.forEach((x,i)=>{ if(s.bridges[i]) s.explored.add(tile({x,y:rift(x)})); });
    for(const p of points) {
      if((p.type==='event' && s.visited[p.index]) || (p.type==='wood' && s.collected[p.index]))
        s.explored.add(tile(p));
    }
  }
  // Fog cells lose order on revisits. Keep a separate, ordered line at map resolution.
  const sampleSpacing=14;
  function recordStep(s,x,y) {
    const last=s.trace.at(-1);
    if(!last || (x-last[0])**2+(y-last[1])**2>=sampleSpacing**2)
      s.trace.push([Math.round(x),Math.round(y)]);
  }
  function inside(x,y) {
    return Number.isFinite(x) && x>=0 && x<=width && Number.isFinite(y) && y>=0 && y<=height;
  }
  function setPin(s,point) {
    if(point!==null && !inside(point?.x,point?.y)) return false;
    s.pin=point===null ? null : {x:Math.round(point.x),y:Math.round(point.y)};
    return true;
  }
  function shuffle(pool) {
    const deck=pool.slice();
    for(let i=deck.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    return deck;
  }
  function makeState() {
    const first=shuffle(['pine','tracks','trader','cairn']);
    const high=shuffle(['stove','elk','radio','drift']);
    const last=shuffle(['chest','bell','spring']);
    return {
      ...position(stops[0]), walk:null,vx:0,vy:0, facing:1,vertical:1, step:0, grounded:true, jump:0,
      time:start,active:false,energy:100,water:100,heat:100,bag:[1,2,1],
      explored:new Set([tile(stops[0])]),trace:[],pin:null,
      order:[],falls:0,dog:false,sky:0,skyTimer:18,outcome:'',meters:0,
      deals:[first[0],first[1],high[0],first[2],'dog',high[1],last[0],high[2],first[3],last[1]],
      visited:events.map(()=>false), bridges:bridges.map(()=>false),collected:wood.map(()=>false),
      wood:1,clear:0,camps:0,ride:null
    };
  }
  function position(p) { return {x:p.x,y:p.y,safeX:p.x,safeY:p.y}; }
  const basics=['time','energy','water','heat','bag','falls','dog','sky','skyTimer'];
  const fields=[...basics,'safeX','safeY','order','meters','deals','visited','bridges','collected','wood','clear','camps','ride'];
  function save(s) {
    const data={version:5,explored:[...s.explored],trace:s.trace,pin:s.pin,active:s.active};
    for(const key of fields) data[key]=s[key];
    return JSON.stringify(data);
  }
  function load(json) {
    let v;
    try { v=JSON.parse(json); } catch { return null; }
    const valid=(n,max)=>Number.isFinite(n) && n>=0 && n<=max;
    const count=(n,max)=>Number.isInteger(n) && valid(n,max);
    const flags=(a,n)=>Array.isArray(a) && a.length===n && a.every(x=>typeof x==='boolean');
    if(!v || !valid(v.time,deadline) || v.time<start || v.time>=deadline ||
       !['energy','water','heat'].every(k=>valid(v[k],100) && v[k]>0) ||
       !Array.isArray(v.bag) || v.bag.length!==3 || !v.bag.every(n=>count(n,9)) ||
       !count(v.falls,999) || !count(v.sky,3) || !valid(v.skyTimer,30) || typeof v.dog!=='boolean') return null;
    const s=makeState();
    s.active=true;
    if(v.version===2 || v.version===undefined) {
      if(!valid(v.safeX,13900) || !count(v.reached,3) || !count(v.eventIndex,4)) return null;
      // Legacy distances cannot locate a point off the old rail. Resume at the last checkpoint.
      for(const k of basics) s[k]=v[k];
      s.order=[1,2,3].slice(0,v.reached);
      s.meters=v.safeX/10;
      if(v.version===2) {
        if(!flags(v.collected,3) || !count(v.wood,9) || !valid(v.clear,15) || !count(v.camps,30)) return null;
        for(const k of ['wood','clear','camps']) s[k]=v[k];
        s.collected.splice(0,3,...v.collected);
      }
      const past=v.version===2?[0,4,5,6]:[0,5,6];
      for(const i of past.slice(0,v.eventIndex)) s.visited[i]=true;
      if(s.dog) s.visited[4]=true;
      Object.assign(s,position(stops[v.reached]),{migrated:true});
      restoreExploration(s);
      return s;
    }
    if(v.version===5) {
      if(typeof v.active!=='boolean' || !Array.isArray(v.trace) || v.trace.length>10000 ||
         !v.trace.every(p=>Array.isArray(p) && p.length===2 && inside(p[0],p[1])) ||
         !setPin(s,v.pin)) return null;
      s.trace=v.trace;
      s.active=v.active;
    }
    if(v.version===4 || v.version===5) {
      if(!Array.isArray(v.explored) || v.explored.length>tileCount ||
         !v.explored.every(id=>count(id,tileCount-1))) return null;
      s.explored=new Set(v.explored);
    } else if(v.version!==3) return null;
    if(!valid(v.safeX,width) || !valid(v.safeY,height) ||
       !Array.isArray(v.order) || new Set(v.order).size!==v.order.length || !v.order.every(i=>[1,2,3].includes(i)) ||
       !valid(v.meters,100000) || !flags(v.bridges,bridges.length) || !flags(v.collected,wood.length) ||
       !flags(v.visited,events.length) || !Array.isArray(v.deals) || v.deals.length!==events.length ||
       !v.deals.every(k=>typeof k==='string' && Object.hasOwn(encounters,k)) ||
       !count(v.wood,9) || !valid(v.clear,15) || !count(v.camps,30) ||
       (v.ride!==null && (!v.ride || !count(v.ride.from,1) || !valid(v.ride.elapsed,4))) ||
       (!v.ride && (solid(v.safeX,v.safeY) || gapAt(v,v.safeX,v.safeY)))) return null;
    for(const key of fields) s[key]=v[key];
    s.x=s.safeX; s.y=s.safeY;
    if(s.ride) travel(s,0);
    if(v.version===3) restoreExploration(s);
    else s.explored.add(tile(s));
    return s;
  }
  function check(s) {
    if (s.time >= deadline) {
      s.time = deadline;
      s.outcome = '暮色降临';
    }
    else if (s.energy <= 0) s.outcome = '体力耗尽';
    else if (s.heat <= 0) s.outcome = '寒冷侵袭';
    else if (s.water <= 0) s.outcome = '水分耗尽';
  }
  function eat(s,i) {
    if (s.outcome) return '';
    const item = items[i];
    if (!s.bag[i]) return item.name + '已用完';
    if (s[item.stat] >= 99.5) return item.label + '已满';
    const gain = Math.min(item.value, 100 - s[item.stat]);
    s[item.stat] += gain;
    s.bag[i]--;
    return item.label + ' +' + Math.round(gain);
  }
  function target(s) {
    const missing=stops.slice(1,4).filter((p,i)=>!s.order.includes(i+1));
    return missing.sort((a,b)=>distance(s,a)-distance(s,b))[0] || stops[4];
  }
  function available(s,p) {
    switch(p.type) {
      case 'camp': return false;
      case 'tower': return !s.order.includes(p.index);
      case 'event': return !s.visited[p.index];
      case 'wood': return !s.collected[p.index];
      case 'bridge': return !s.bridges[p.index];
      default: return true;
    }
  }
  function nearby(s) {
    if(!s.grounded || s.outcome || s.ride) return null;
    let best=null,d=110;
    for(const p of points) {
      const n=distance(s,p);
      if(n<d && available(s,p)) { best=p; d=n; }
    }
    return best;
  }
  function action(s) {
    const p=nearby(s);
    if(!p) return '';
    return {hut:s.order.length===3?'进入山屋':'查看山屋',tower:'修复'+stops[p.index]?.name,
      bridge:'放下木桥',lift:'乘缆车 · 6 分钟',wood:'拾取柴火',
      event:p.index===4?'靠近小狗':'调查足迹'}[p.type];
  }
  function encounter(s,index) {
    const id=s.dog && index===9?'parcel':s.deals[index];
    return encounters[id];
  }
  function choose(s,index,choice) {
    const p=nearby(s);
    if(p?.type!=='event' || p.index!==index || ![0,1].includes(choice)) return '';
    const [label,effect]=encounter(s,index)[choice+2];
    if(blocked(s,effect)) return '';
    const msg=Object.keys(effect).length?effectText(effect,s):label;
    apply(s,effect);
    s.visited[index]=true;
    s.active=true;
    return msg;
  }
  function interact(s) {
    const p=nearby(s);
    if(!p) return '';
    const i=p.index;
    s.active=true;
    switch(p.type) {
      case 'tower':
        s.order.push(i);
        return stops[i].name+'已点亮 · '+(s.order.length===3?'返回白塔山屋':s.order.length+' / 3');
      case 'hut':
        if(s.order.length!==3) return '山屋还没通电，还差 '+(3-s.order.length)+' 座信标';
        s.outcome=s.dog?'一起回家':'平安抵达';
        return s.outcome;
      case 'wood':
        if(s.wood===9) return '柴火已装满';
        s.collected[i]=true; s.wood++;
        return '拾到柴火 +1';
      case 'bridge':
        s.bridges[i]=true;
        return '木桥已放下，可以双向通过';
      case 'lift':
        if(s.time+6>=deadline) return '天黑前来不及乘车';
        recordStep(s,s.x,s.y);
        stop(s);
        s.time+=6;
        s.ride={from:i,elapsed:0}; s.vx=s.vy=0;
        travel(s,0);
        return '缆车出发 · '+(i?'月牙冰湖':'白塔山谷');
      default: return '';
    }
  }
  function travel(s,dt) {
    const a=cable[s.ride.from],b=cable[1-s.ride.from];
    const f=Math.min(1,(s.ride.elapsed+=dt)/4);
    Object.assign(s,position({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}));
    s.explored.add(tile(s));
    if(dt>0) recordStep(s,s.x,s.y);
    s.meters+=dt*distance(a,b)/40;
    if(f===1) s.ride=null;
  }
  function weather(s,dt) {
    s.clear=Math.max(0,s.clear-dt);
    s.skyTimer=Math.max(0,s.skyTimer-dt);
    if(s.clear>0) { s.sky=0; return; }
    if(s.y<850 && s.x<1800) { s.sky=3; s.skyTimer=1; }
    else if(!s.skyTimer) {
      s.sky=(s.sky+1+Math.floor(Math.random()*2))%3;
      s.skyTimer=12+Math.random()*9;
    }
  }
  // Touch destinations are temporary. Never resume an unfinished walk from a save.
  function stop(s) {
    s.walk=null;
    s.vx=s.vy=0;
  }
  function openBridge(s,x) {
    return bridges.some((bx,i)=>s.bridges[i] && Math.abs(x-bx)<=40);
  }
  function bank(s) {
    return s.x>=1180 && s.x<=2570 && Math.abs(s.y-rift(s.x))<=92 && !openBridge(s,s.x);
  }
  function clearLine(s,a,b) {
    const n=Math.ceil(distance(a,b)/6);
    const lip=a.x>1174 && a.x<2576 && !openBridge(s,a.x) ? Math.abs(a.y-rift(a.x)) : Infinity;
    for(let i=1;i<=n;i++) {
      const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;
      if(solid(x,y,2) || gapAt(s,x,y)) return false;
      // Keep a stopping margin at each lip, but allow a walker already there to retreat.
      if(x>1174 && x<2576 && !openBridge(s,x)) {
        const clearance=Math.abs(y-rift(x));
        if(clearance<57 && clearance<=lip) return false;
      }
    }
    return true;
  }
  function pathTo(s,goal) {
    if(clearLine(s,s,goal)) return [goal];
    // Search locally only when a direct walk is blocked. Keep taps from triggering
    // long detours into another valley, and approach the closest safe spot instead.
    const stride=20,limit=distance(s,goal)+230;
    const start={x:s.x,y:s.y,cost:0,score:0};
    const open=[start],costs=new Map([[cellKey(s),0]]);
    let best=start;
    function cellKey(p) { return Math.round(p.y/stride)*256+Math.round(p.x/stride); }
    for(let count=0;open.length && count<900;count++) {
      let i=0;
      for(let k=1;k<open.length;k++) if(open[k].score<open[i].score) i=k;
      const a=open.splice(i,1)[0];
      if(a.cost>costs.get(cellKey(a))) continue;
      const remaining=distance(a,goal);
      if(remaining<distance(best,goal)) best=a;
      if(remaining<60 && clearLine(s,a,goal)) { best={...goal,prev:a};break; }
      for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) {
        if(!dx && !dy) continue;
        const b={x:a.x+dx*stride,y:a.y+dy*stride};
        const key=cellKey(b),cost=a.cost+stride*(dx && dy?Math.SQRT2:1);
        if(cost>=(costs.get(key)??Infinity)) continue;
        const score=cost+distance(b,goal);
        if(score>limit || !clearLine(s,a,b)) continue;
        costs.set(key,cost);
        open.push({...b,cost,score,prev:a});
      }
    }
    // Collapse grid steps into straight, collision-checked legs.
    const path=[];
    for(let p=best;p.prev;) {
      path.unshift({x:p.x,y:p.y});
      let prev=p.prev;
      while(prev.prev && clearLine(s,prev.prev,p)) prev=prev.prev;
      p=prev;
    }
    return path;
  }
  function walkTo(s,p) {
    if(s.ride || s.outcome || !Number.isFinite(p?.x) || !Number.isFinite(p?.y)) return false;
    stop(s);
    const goal={x:clamp(p.x,0,width),y:clamp(p.y,0,height)};
    const obstacle=cells.get(cell(goal.x,goal.y))?.find(o=>distance(o,goal)<o.radius+3);
    if(obstacle) {
      const d=distance(s,obstacle);
      goal.x=obstacle.x+(s.x-obstacle.x)*(obstacle.radius+6)/d;
      goal.y=obstacle.y+(s.y-obstacle.y)*(obstacle.radius+6)/d;
    }
    const path=pathTo(s,goal);
    if(!path.length || distance(s,path.at(-1))<3) return false;
    s.walk={path};
    return true;
  }
  function touchJump(s) {
    if(!s.grounded || s.ride || s.outcome) return;
    // A single press from the bank supplies the forward motion needed for a leap.
    if(bank(s)) {
      const y=rift(s.x)+Math.sign(rift(s.x)-s.y)*74;
      if(solid(s.x,y)) return;
      stop(s);
      s.walk={path:[{x:s.x,y}],leap:true};
    }
    jump(s);
  }
  function jump(s) {
    if(!s.grounded || s.ride || s.outcome) return;
    s.active=true; s.grounded=false; s.jump=.68;
  }
  // Fixed substeps prevent tunnelling. Move axes separately to slide along rocks.
  function advance(s,input,dt) {
    if(s.outcome) return;
    if(s.walk && (input.x || input.y)) stop(s);
    const waypoint=s.walk?.path[0];
    if(waypoint) {
      const d=distance(s,waypoint)||1;
      input={x:(waypoint.x-s.x)/d,y:(waypoint.y-s.y)/d,run:input.run || s.walk.leap};
    }
    const len=Math.hypot(input.x,input.y);
    if(!s.active && !len) return;
    s.active=true;
    if(s.ride) { travel(s,dt); return; }
    weather(s,dt);
    s.time+=dt*.65;
    const ground=terrain(s);
    const speed=(!s.grounded?1:({'深雪':.7,'冰面':1.14,'松林':.82}[ground]||1))*
      (input.run?244:164)/Math.max(1,len);
    const blend=Math.min(1,dt*(ground==='冰面'?4.3:24));
    s.vx+=(input.x*speed-s.vx)*blend;
    s.vy+=(input.y*speed-s.vy)*blend;
    if(!len && Math.hypot(s.vx,s.vy)<.1) s.vx=s.vy=0;
    if(len) {
      if(input.x) s.facing=Math.sign(input.x);
      s.vertical=Math.abs(input.y)>Math.abs(input.x)?Math.sign(input.y):0;
    }
    if(waypoint) {
      // Steer the current speed along the segment. Even on ice we brake at the tap.
      const pace=Math.min(Math.hypot(s.vx,s.vy),distance(s,waypoint)/dt);
      s.vx=input.x*pace; s.vy=input.y*pace;
    }
    const x=s.x,y=s.y;
    if(!solid(x+s.vx*dt,y)) s.x+=s.vx*dt;
    else s.vx=0;
    if(!solid(s.x,y+s.vy*dt)) s.y+=s.vy*dt;
    else s.vy=0;
    const dist=Math.hypot(s.x-x,s.y-y);
    s.meters+=dist/10;
    s.jump=Math.max(0,s.jump-dt);
    s.grounded=!s.jump;
    if(s.grounded) {
      s.step+=dist/10;
      if(gapAt(s)) {
        s.x=s.safeX; s.y=s.safeY; stop(s);
        s.falls++; s.energy-=13; s.time+=5;
      } else if(s.x<1170 || s.x>2580 || Math.abs(s.y-rift(s.x))>55 || crossing(s.x,s.y)>=0) {
        s.safeX=s.x; s.safeY=s.y;
      }
    }
    if(waypoint && s.walk) {
      if(distance(s,waypoint)<.01) {
        s.walk.path.shift();
        if(!s.walk.path.length) stop(s);
      } else if(!dist) stop(s);
    }
    if(dist) {
      s.explored.add(tile(s));
      if(!s.trace.length) recordStep(s,x,y);
      // Only commit landings so failed jumps don't leave false paths across a rift.
      if(s.grounded) recordStep(s,s.x,s.y);
    }
    s.energy-=dist*(input.run ? .009 : .0059);
    s.water-=dist*.0066+dt*.17;
    s.heat-=skies[s.sky].cold*dt*(ground==='松林' ? .55 : ground==='冰面' ? 1.45 : 1);
    check(s);
  }
  function clock(time) {
    return Math.floor(time/60) + ':' + String(Math.floor(time%60)).padStart(2,'0');
  }
  return { width,height,sight,setPin,tileCenter,discovered,stops,items,skies,deadline,clamp,terrain,zone,ellipse,onRoad,roads,rift,bridges,cable,
    points,flags,scenery,solid,gapAt,distance,target,available,encounter,action,nearby,interact,choose,walkTo,stop,touchJump,bank,
    campActions,canCamp,camp,effectText,blocked,create:makeState,save,load,eat,jump,advance,clock };
})();
if (typeof module !== 'undefined') module.exports = Trail;
