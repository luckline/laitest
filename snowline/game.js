(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const landscape = createLandscape($('scene'));
  const { items, stops, gaps, skies, forks, finish, clock } = Trail;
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
    panel.dataset.mode=type;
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
      '按住方向键移动，按 ↑ 跳跃。点提示互动，点帐篷扎营。西坡折返道要向左走。' :
      'A / D 或方向键移动，空格跳跃，按住 Shift 奔跑。E 互动，1 / 2 / 3 使用补给，M 查看地图，C 扎营。';
    show('pause','雪岭归途　/　'+clock(state.time),first?'上次的旅程':'行程暂停',
      '<p>'+goal+'</p><p>'+controls+'</p><small>'+(persistent?'进度自动保存在当前浏览器。':'浏览器未开放本地存储，本局仅在当前页面保留。')+'虚构场景，仅供娱乐。</small>',[
        ['继续行程',resume],['查看路线',map],['重新开始',confirmRestart]
      ]);
  }
  const heading = () => Trail.direction(state)<0 ? '← 向左走' : '向右走 →';
  function stats() {
    return '<div class="supplies">'+[['体力',state.energy],['水分',state.water],['温暖',state.heat],['柴火',state.wood]]
      .map(([key,val])=>'<span>'+key+' <b>'+Math.max(0,Math.ceil(val))+'</b></span>').join('')+'</div>';
  }
  function map() {
    const rows=stops.map(({x,name},i)=>{
      const remaining=Math.max(0,Math.ceil((x-state.x)/10));
      const text=i<=state.reached?'已抵达':remaining+' m';
      const route=i>0 && forks[i-1].paths[state.routes[i-1]];
      return '<div class="'+(i===state.reached+1?'now':'')+'"><span>'+['起点','01','02','03','终点'][i]+'　'+name+
        (i>0?'<small>'+(route ? (route.reverse?'← ':'→ ')+route.name : forks[i-1].paths.map(p=>p.name).join(' / '))+'</small>':'')+'</span><b>'+text+'</b></div>';
    }).join('');
    show('map','路线地图　/　剩余 '+Math.ceil(Trail.deadline-state.time)+' 分钟','白塔山屋',
      '<div class="itinerary">'+rows+'</div><small>红旗标记冰隙。走林道时靠近绞盘放桥，途中可以拾柴。帐篷图标上的数字是剩余柴火。</small>',[
        ['继续行程',resume],['操作与存档',()=>pause()]
      ]);
  }
  function routeArt(i,option) {
    const sky=option?'#e6a167':'#5b9aab';
    const ridge=option?'#875850':'#315c70';
    const pine='<path fill="#123745" d="M0 2 7-12 4-12 9-23 6-23 12-40 18-23 15-23 20-12 17-12 24 2Z"/>';
    const wood='<g transform="translate(-3 56)">'+pine+'</g><g transform="translate(12 56) scale(.7)">'+pine+'</g><g transform="translate(72 58) scale(1.3)">'+pine+'</g>';
    const bridge='<path d="M22 39v19m48-19v19M22 43q24 10 48 0M22 54h48" stroke="#613d2d" stroke-width="3" fill="none"/><path d="M23 52h47" stroke="#fdd995" stroke-width="3"/>';
    const car='<path d="M0 4 96 22M44 12v15" stroke="#182835" stroke-width="3"/><rect x="28" y="20" width="32" height="27" rx="5" fill="#e65d2a"/><path fill="#ffe8b6" d="M31 24h11v11H31zm14 0h11v11H45z"/>';
    const flag='<path d="M24 50V19" stroke="#402f28" stroke-width="2"/><path fill="#c74022" d="M25 19l19 5-19 6Z"/>';
    return '<svg class="postcard" viewBox="0 0 96 66" aria-hidden="true"><rect width="96" height="66" fill="'+sky+'"/>'+
      '<circle cx="72" cy="15" r="9" fill="#ffedb9"/><path fill="'+ridge+'" d="M0 47 21 27 31 33 53 9 74 33 80 29 96 41V66H0Z"/>'+
      '<path fill="#fff1d9" d="M32 33 53 9 72 31 53 19 55 25 47 22Z"/><path fill="#142f44" d="M0 42 40 51 46 73 55 52 96 35V66H0Z"/>'+
      '<path fill="#fff0d6" d="M0 41 40 49 41 55 0 47ZM55 51 96 34V41L54 57Z"/>'+(option?flag: i===3?car:wood+bridge)+'</svg>';
  }
  function fork() {
    const i=state.eventIndex;
    const {name,paths}=forks[i];
    show('fork','岔路　0'+(i+1)+' / 04　 ·　'+clock(state.time),name,
      '两条路通往'+stops[i+1].name+'，本段只能选一次。'+stats(),
      paths.map((path,index)=>{
        const late=i===3 && !index && state.time+Trail.cable.minutes>=Trail.deadline;
        return [path.name,()=>{
          const msg=Trail.choose(state,index);
          fx(330,540,.2); save(); resume(); notify(msg,3);
        },late?'天黑前来不及乘车':path.info,late];
      }));
    [...$('options').children].forEach((btn,index)=>{
      const copy=document.createElement('span');
      copy.append(...btn.childNodes);
      btn.append(copy);
      btn.insertAdjacentHTML('afterbegin',routeArt(i,index));
    });
  }
  function encounter() {
    if(Trail.isFork(state)) return fork();
    const [title,body]=Trail.encounters[state.deals[state.eventIndex]];
    const options=Trail.eventOptions(state).map(([label,effect],index)=>{
      const reason=Trail.blocked(state,effect);
      return [label,()=>{
        const msg=Trail.choose(state,index);
        if(state.outcome) return result();
        fx(320,500,.18); save(); resume(); notify(msg);
      },reason||Trail.effectText(effect,state),!!reason];
    });
    const bag=items.map(({name},i)=>name+' ×'+state.bag[i]).join('　');
    show('event','途中偶遇　/　'+clock(state.time),title,body+stats()+'<small>'+bag+'</small>',options);
  }
  let fireLit=false;
  function campsite(done=-1,summary='') {
    const reason=Trail.canCamp(state);
    if(reason) return notify(reason);
    fireLit=done>0;
    const actions=Trail.campActions.map(([label,effect],index)=>{
      const why=Trail.blocked(state,effect);
      const preview=Trail.effectText(effect,state);
      return [label,()=>{
        if(!Trail.camp(state,index)) return;
        fx(180,330,.26); dirty=true; campsite(index,preview);
      },why||preview,!!why];
    });
    const doneText=['睡袋里暖和多了','风雪渐停，炉火正旺','水壶装满了'][done];
    const extra=done<0?'每次只选一项，18:00 前抵达山屋。':'<strong>'+summary+'</strong>';
    show('camp','野外扎营　/　'+clock(state.time)+'　·　还剩 '+Math.ceil(Trail.deadline-state.time)+' 分钟',
      doneText||'搭起帐篷',stats()+'<small>'+extra+'</small>',[
        ...(done<0?actions:[]),
        [done<0?'先不扎营':'收帐出发',()=>{ resume(); if(done>=0) notify(heading()+' · '+stops[state.reached+1].name); }]
      ]);
    landscape.campScene($('campScene'),elapsed,state,fireLit);
  }
  function result() {
    const won=state.reached===4;
    const endings={
      '体力耗尽':'双腿再也迈不动了。下次多留一份口粮，试试把奔跑留给宽冰隙。',
      '水分耗尽':'水壶早已见底。记得在水分偏低时使用饮用水。',
      '寒冷侵袭':'寒风穿透了外套。下次可以点帐篷生火等风停，或喝杯热茶。',
      '暮色降临':'最后一线余晖消失在山脊后。下一次，试着在天黑前少停留几分钟。',
      '一起回家':'炉火亮着。小狗一头扑进守山人的怀里，红项圈上的铃铛响了很久。',
      '平安抵达':'无线电里终于传来清晰的回应。山屋的灯亮了，今夜可以睡个好觉。'
    };
    const journey=state.routes.map((choice,i)=>forks[i].paths[choice].name).join(' · ');
    fx(won?420:170,won?880:55,.55);
    show('end',won?'行程完成':'行程结束',state.outcome,
      '<p>'+endings[state.outcome]+'</p><small>'+journey+'</small><p>行进 '+Math.round(state.x/10)+' m　·　修复 '+Math.min(3,state.reached)+'/3　·　失足 '+state.falls+' 次</p><small>扎营 '+state.camps+' 次　结束时间 '+clock(state.time)+'　'+(state.dog?'与小狗同行':'独自行走')+'</small>',[
        ['再走一次',reset]
      ]);
  }
  panel.oncancel=e=>{
    e.preventDefault();
    if(['map','pause','confirm','camp'].includes(screen)) resume();
  };
  $('route').onclick=map;
  $('camp').onclick=()=>campsite();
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
    const message=Trail.interact(state);
    if(!message) { notify('靠近路上的设施或物资再互动',1.5); return; }
    if(state.outcome) return result();
    notify(message);
    save(); fx(550,1000,.3);
  }
  $('action').onclick=interact;
  const allowed = ['KeyC','KeyA','KeyD','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','ArrowUp','KeyW','KeyE','KeyM','KeyP','Escape','Digit1','Digit2','Digit3'];
  function press(key) {
    down.add(key);
    if(['Space','KeyW','ArrowUp'].includes(key)) state.jumpBuffer=.14;
    else if(key==='KeyE') interact();
    else if(key.startsWith('Digit')) consume(Number(key.at(-1))-1);
    else if(key==='KeyC') campsite();
    else if(key==='KeyM') map();
    else if(key==='Escape'||key==='KeyP') pause();
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!allowed.includes(e.code)) return;
    if(screen) {
      if((e.code==='KeyM'&&screen==='map'||e.code==='KeyP'&&screen==='pause'||e.code==='KeyC'&&screen==='camp')&&!e.repeat) resume();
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
    const path=Trail.pathAt(s);
    const zone=s.arrived?'白塔山谷':(path?.name||'松鸦营地');
    text($('fuel'),String(s.wood));
    $('heading').hidden=!(s.clear>0 || s.ride || Trail.direction(s)<0);
    text($('heading'),s.ride?'缆车运行中':(Trail.direction(s)<0?'← 向左走  ':'')+(s.clear>0?'放晴 '+Math.ceil(s.clear)+' 秒':''));
    text($('place'),zone+' · '+Math.round(2180-Trail.elevation(s.x,s)*.8)+' m');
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
    const hint=Trail.action(s);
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
    const input={dir:Trail.direction(s)*(Number(right)-Number(left)),run};
    const { x, falls, sky, grounded, step, ride }=s;
    const prev=[s.water,s.energy,s.heat];
    Trail.advance(s,input,dt);
    if(s.outcome) return result();
    if(s.pending) return encounter();
    if(!s.active) return;
    if(ride && !s.ride) {
      save(); notify('缆车到站 · 向右前往白塔山屋');
    } else if(falls!==s.falls) {
      notify('失足滑坠　体力 −16　时间 +7 分钟');
      fx(100,40,.3);
      clearKeys();
    } else if(grounded && !s.grounded && s.vy<0) fx(120,260,.16);
    else if(!grounded && s.grounded) fx(100,33,.13);
    else if(Math.floor(step/Math.PI)!==Math.floor(s.step/Math.PI)) fx(95,40,.076,.025);
    if(x===0 && s.x>0 && s.time<931) notify('点亮 3 座信标，18:00 前到达山屋',3.4);
    if(s.sky!==sky) notify(['云开雪霁','开始飘雪，留意温暖值','山雾渐浓，留意红旗','风雪将至，温暖消耗加快'][s.sky]);
    if(!s.ride && gaps.some(([a])=>x<a-230 && s.x>=a-230 && s.routes[Trail.legAt(a)]===1)) notify('前方冰隙，在红旗旁向前跳',1.45);
    items.forEach((item,i)=>{
      if(prev[i]>25 && s[item.stat]<=25) notify(item.label+'偏低，'+(s.bag[i]?'使用'+item.name:'试试扎营'),2.3);
    });
    if((autosave+=dt)>2) { save(); autosave=0; }
  }
  let last=performance.now(),accumulator=0,dirty=true;
  const step=1/120;
  function frame(now) {
    const dt=Trail.clamp((now-last)/1000,0,.1);
    last=now;
    if(screen==='camp'){
      elapsed+=dt;
      landscape.campScene($('campScene'),elapsed,state,fireLit);
    }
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
