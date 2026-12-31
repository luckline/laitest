(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const landscape = createLandscape($('scene'));
  const { items, stops, gaps, skies, events, finish, clock } = Trail;
  const saveKey = 'snowline.run.v1';
  const muteKey = 'snowline.mute';
  let persistent = true;
  function storage(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch { persistent=false; }
  }
  let saved;
  try { saved = Trail.load(storage(saveKey)); } catch { storage(saveKey, null); }
  let state = saved || Trail.create();
  let soundOn = storage(muteKey) !== '1';
  let audio;
  // Short, synthesized interaction sounds. No autoplay or external audio requests.
  function enableSound() {
    if (!soundOn || !window.AudioContext) return;
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(()=>{});
  }
  function fx(from,to,length,volume=.055) {
    if (!soundOn || !audio || audio.state !== 'running') return;
    const t=audio.currentTime;
    const tone=audio.createOscillator(), gain=audio.createGain();
    tone.type='triangle';
    tone.frequency.setValueAtTime(from,t);
    tone.frequency.exponentialRampToValueAtTime(to,t+length);
    gain.gain.setValueAtTime(volume,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    tone.connect(gain).connect(audio.destination);
    tone.start(); tone.stop(t+length);
  }
  function syncSound() {
    $('sound').querySelector('use').setAttribute('href',soundOn?'#loud':'#quiet');
    $('sound').setAttribute('aria-pressed',String(soundOn));
    $('sound').title=soundOn?'关闭音效':'打开音效';
  }
  syncSound();
  $('sound').onclick=()=>{
    soundOn=!soundOn; syncSound(); storage(muteKey,soundOn?'0':'1'); enableSound(); fx(520,700,.13);
  };
  function save() {
    if (state.outcome) storage(saveKey,null);
    else if (state.active) storage(saveKey,Trail.save(state));
  }
  const down = new Set();
  const touchButtons = Array.from(document.querySelectorAll('#touch button'));
  const slots = Array.from(document.querySelectorAll('[data-slot]'));
  const meters = Array.from(document.querySelectorAll('[data-stat]'));
  const nodes = Array.from(document.querySelectorAll('#track i'));
  nodes.forEach((node,i)=>node.style.left=stops[i].x/finish*100+'%');
  const panel=$('panel');
  let screen='', elapsed=0, noticeUntil=0, previousHint='', autosave=0;
  function clearKeys() {
    down.clear();
    state.jumpBuffer=0;
    touchButtons.forEach(b=>b.classList.remove('down'));
  }
  function notify(message, seconds=2.4) {
    $('notice').textContent=message;
    $('notice').hidden=false;
    noticeUntil=elapsed+seconds;
  }
  function resume() {
    panel.close();
    screen='';
    clearKeys();
    $('scene').focus();
    if(state.pending) encounter();
  }
  function show(type,tag,title,description,options) {
    screen=type;
    clearKeys(); save();
    $('eyebrow').textContent=tag;
    $('panelTitle').textContent=title;
    $('description').innerHTML=description;
    $('options').replaceChildren();
    for(const [text,cb,info,disabled] of options) {
      const button=document.createElement('button');
      button.textContent=text;
      if(info) {
        const note=document.createElement('small');
        note.textContent=info; button.append(note);
      }
      button.disabled=!!disabled;
      button.onclick=cb;
      $('options').append(button);
    }
    if(!panel.open) panel.showModal();
    panel.scrollTop=0;
    $('options').querySelector('button:enabled').focus({preventScroll:true});
  }
  function reset() {
    storage(saveKey,null);
    state=Trail.create();
    landscape.reset();
    noticeUntil=0; autosave=0; previousHint='';
    $('notice').hidden=true;
    resume();
  }
  function confirmRestart() {
    show('confirm','雪岭归途','重新出发？','本次行程将结束，你会带着全部补给回到松鸦营地。',[
      ['保留进度，继续行程',resume],['确认重新开始',reset]
    ]);
  }
  const goal='修复沿途的 3 座信标，在 18:00 前赶到白塔山屋。';
  function pause(first=false) {
    const controls=window.matchMedia('(pointer:coarse),(max-width:800px)').matches ?
      '按住方向键移动，按 ↑ 跳跃。点按物资补给，靠近信标后点亮提示。' :
      'A / D 或方向键移动，空格跳跃，按住 Shift 奔跑。E 互动，1 / 2 / 3 使用补给，M 查看地图。';
    show('pause','雪岭归途　/　'+clock(state.time),first?'上次的旅程':'行程暂停',
      '<p>'+goal+'</p><p>'+controls+'</p><small>'+(persistent?'进度自动保存在当前浏览器。':'浏览器未开放本地存储，本局仅在当前页面保留。')+'虚构场景，仅供娱乐。</small>',[
        ['继续行程',resume],['查看路线',map],['重新开始',confirmRestart]
      ]);
  }
  function map() {
    const rows=stops.map(({x,name},i)=>{
      const remaining=Math.max(0,Math.ceil((x-state.x)/10));
      const text=i<=state.reached?'已抵达':remaining+' m';
      return '<div class="'+(i===state.reached+1?'now':'')+'"><span>'+['起点','01','02','03','终点'][i]+'　'+name+'</span><b>'+text+'</b></div>';
    }).join('');
    show('map','路线地图　/　剩余 '+Math.ceil(Trail.deadline-state.time)+' 分钟','白塔山屋',
      '<p>'+goal+'</p><div class="itinerary">'+rows+'</div><small>红旗标出冰隙两端。靠近边缘时向前跳，奔跑能跳得更远，也更消耗体力。每修复一座信标可恢复 10 点温暖。</small>',[
        ['继续行程',resume],['操作与存档',()=>pause()]
      ]);
  }
  function encounter() {
    const index=state.eventIndex;
    const event=events[index];
    const options=event.choices.map(([text,info],choice)=>{
      const hungry=index===0 && choice===0 && !state.bag[1];
      return [text,()=>{
        Trail.choose(state,choice);
        if(state.outcome) return result();
        fx(320,500,.18); save(); resume();
        notify(choice===0 ? ['伙伴加入了旅程','炉火恢复了温暖','三种补给各 +1'][index] : '继续向山屋前进');
      },hungry?'口粮不足':info,hungry];
    });
    show('event','途中偶遇　/　'+clock(state.time),event.title,event.body,options);
  }
  function result() {
    const won=state.reached===4;
    const endings={
      '体力耗尽':'双腿再也迈不动了。下次多留一份口粮，试试把奔跑留给宽冰隙。',
      '水分耗尽':'水壶早已见底。记得在水分偏低时使用饮用水。',
      '寒冷侵袭':'寒风穿透了外套。下一次穿过山口前，记得在庇护棚烤火，或喝杯热茶。',
      '暮色降临':'最后一线余晖消失在山脊后。下一次，试着在天黑前少停留几分钟。',
      '一起回家':'炉火亮着。小狗一头扑进守山人的怀里，红项圈上的铃铛响了很久。',
      '平安抵达':'无线电里终于传来清晰的回应。山屋的灯亮了，今夜可以睡个好觉。'
    };
    fx(won?420:170,won?880:55,.55);
    show('end',won?'行程完成':'行程结束',state.outcome,
      '<p>'+endings[state.outcome]+'</p><p>行进 '+Math.round(state.x/10)+' m　·　修复 '+Math.min(3,state.reached)+'/3　·　失足 '+state.falls+' 次</p><small>结束时间 '+clock(state.time)+'　'+(state.dog?'与小狗同行':'独自行走')+'</small>',[
        ['再走一次',reset]
      ]);
  }
  panel.oncancel=e=>{
    e.preventDefault();
    if(['map','pause','confirm'].includes(screen)) resume();
  };
  $('route').onclick=map;
  $('pauseBtn').onclick=()=>pause();
  function consume(i) {
    if(screen) return;
    const count=state.bag[i];
    notify(Trail.eat(state,i),1.35);
    if(state.bag[i]!==count) { save(); fx(210,630,.19); }
  }
  slots.forEach((b,i)=>b.onclick=()=>consume(i));
  function interact() {
    if(screen) return;
    if(!Trail.interact(state)) { notify('靠近下一座信标或山屋后互动',1.5); return; }
    if(state.outcome) return result();
    notify(stops[state.reached].name+'已修复　'+state.reached+' / 3');
    save(); fx(550,1000,.3);
  }
  $('action').onclick=interact;
  const allowed = ['KeyA','KeyD','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','ArrowUp','KeyW','KeyE','KeyM','KeyP','Escape','Digit1','Digit2','Digit3'];
  function press(key) {
    down.add(key);
    if(['Space','KeyW','ArrowUp'].includes(key)) state.jumpBuffer=.14;
    else if(key==='KeyE') interact();
    else if(key.startsWith('Digit')) consume(Number(key.at(-1))-1);
    else if(key==='KeyM') map();
    else if(key==='Escape'||key==='KeyP') pause();
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!allowed.includes(e.code)) return;
    if(screen) {
      if((e.code==='KeyM'&&screen==='map'||e.code==='KeyP'&&screen==='pause')&&!e.repeat) resume();
      if(e.repeat && e.code==='Space') e.preventDefault();
      return;
    }
    e.preventDefault();
    if(e.repeat) return;
    enableSound(); press(e.code);
  });
  window.addEventListener('keyup',e=>down.delete(e.code));
  window.addEventListener('pointerdown',enableSound);
  for(const b of touchButtons) {
    const key=b.dataset.key;
    b.onpointerdown=e=>{
      e.preventDefault();
      if(screen) return;
      b.setPointerCapture(e.pointerId);
      b.classList.add('down'); press(key);
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{
      down.delete(key); b.classList.remove('down');
    };
  }
  window.addEventListener('contextmenu',e=>{ if(!screen) e.preventDefault(); });
  function background() {
    clearKeys();
    if(!screen && state.active) pause();
  }
  window.addEventListener('blur',background);
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) background(); });

  const text = (el,value) => { if(el.textContent!==value) el.textContent=value; };
  function hud(position) {
    const s=state;
    const target=stops[Math.min(s.reached+1,4)];
    const zone=s.x<1700?'松鸦营地':s.x<5200?'杉林小径':s.x<6790?'冰湖岸边':s.x<10500?'风啸山口':'白塔山谷';
    text($('place'),zone+' · '+Math.round(2180-Trail.elevation(s.x)*.8)+' m');
    text($('target'),target.name);
    text($('meters'),Math.max(0, Math.ceil((target.x-s.x)/10))+' m');
    $('distance').style.width=(s.x/finish*100).toFixed(2)+'%';
    nodes.forEach((node,i)=>{
      node.classList.toggle('done',i<=s.reached);
      node.classList.toggle('next',i===s.reached+1);
    });
    text($('time'),clock(s.time));
    $('time').style.color=s.time>1060?'#ff9966':'';
    text($('weatherText'),skies[s.sky].name+' · '+skies[s.sky].temp+'°C');
    $('sky').setAttribute('href',['#sun','#snow','#fog','#snow'][s.sky]);
    meters.forEach(m=>{
      const n=Math.max(0,Math.ceil(s[m.dataset.stat]));
      text(m.querySelector('b'),String(n));
      m.querySelector('.rail div').style.width=n+'%';
      m.classList.toggle('low',n<=25);
    });
    slots.forEach((b,i)=>{
      text(b.querySelector('b'),'×'+s.bag[i]);
      b.classList.toggle('empty',!s.bag[i]);
    });
    $('help').style.opacity=s.active ? .72 : 1;
    let hint='';
    if(Trail.nearby(s)) hint=s.reached===3?'进入山屋':'修复信标';
    if(previousHint!==hint) {
      $('action').innerHTML='<kbd>E</kbd>'+hint;
      previousHint=hint;
    }
    $('action').hidden=!hint;
    if(hint) {
      $('action').style.left=position.x+'px';
      $('action').style.top=position.y+'px';
    }
    if(elapsed>noticeUntil) $('notice').hidden=true;
  }
  function tick(dt) {
    const s=state;
    const right=down.has('ArrowRight')||down.has('KeyD');
    const left=down.has('ArrowLeft')||down.has('KeyA');
    const run=down.has('ShiftLeft')||down.has('ShiftRight');
    const input={dir:Number(right)-Number(left),run};
    const { x, falls, sky, grounded, step }=s;
    const prev=[s.water,s.energy,s.heat];
    Trail.advance(s,input,dt);
    if(s.outcome) return result();
    if(s.pending) return encounter();
    if(!s.active) return;
    if(falls!==s.falls) {
      notify('失足滑坠　体力 −16　时间 +7 分钟');
      fx(100,40,.3);
      clearKeys();
    } else if(grounded && !s.grounded && s.vy<0) fx(120,260,.16);
    else if(!grounded && s.grounded) fx(100,33,.13);
    else if(Math.floor(step/Math.PI)!==Math.floor(s.step/Math.PI)) fx(95,40,.076,.025);
    if(x===0 && s.x>0 && s.time<931) notify('点亮 3 座信标，18:00 前到达山屋',3.4);
    if(s.sky!==sky) notify(['云开雪霁','开始飘雪，留意温暖值','山雾渐浓，留意红旗','风雪将至，温暖消耗加快'][s.sky]);
    if(gaps.some(([a])=>x<a-230 && s.x>=a-230)) notify('前方冰隙，在红旗旁向前跳',1.45);
    items.forEach((item,i)=>{
      if(prev[i]>25 && s[item.stat]<=25) notify(item.label+'偏低，使用'+item.name,2.3);
    });
    if((autosave+=dt)>2) { save(); autosave=0; }
  }
  let last=performance.now(),accumulator=0,dirty=true;
  const step=1/120;
  function frame(now) {
    const dt=Trail.clamp((now-last)/1000,0,.1);
    last=now;
    if(!screen) {
      elapsed+=dt;
      accumulator+=dt;
      while(accumulator>=step && !screen) {
        tick(step); accumulator-=step;
      }
      dirty=true;
    }
    if(dirty) {
      hud(landscape.draw(state,elapsed,dt));
      dirty=false;
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{ landscape.resize(); dirty=true; });
  window.addEventListener('load',()=>{ dirty=true; });
  if(saved) {
    if(state.pending) encounter(); else pause(true);
  }
  requestAnimationFrame(frame);
})();
