(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const landscape = createLandscape($('scene'));
  const { items, stops, skies, clock } = Trail;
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
  const music = $('music');
  let audio;
  const pausesMusic = mode => ['pause','confirm','end'].includes(mode);
  // Start inside a user gesture. A blocked play can retry on the next tap.
  function enableSound() {
    if (!soundOn || document.hidden || pausesMusic(screen)) return;
    if (music.paused && !music.error) music.play().catch(()=>{});
    if (!window.AudioContext) return;
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(()=>{});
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
    $('sound').title=soundOn?'关闭音乐与音效':'打开音乐与音效';
  }
  syncSound();
  $('sound').onclick=()=>{
    soundOn=!soundOn; syncSound(); storage(muteKey,soundOn?'0':'1');
    if(soundOn) {
      if(music.error) music.load();
      enableSound(); fx(520,700,.13);
    }
    else music.pause();
    notify(soundOn?'♪ '+music.title:'已静音',1.5);
  };
  function save() {
    if (state.outcome) storage(saveKey,null);
    else if (state.active || state.pin) storage(saveKey,Trail.save(state));
  }
  const down = new Set();
  const touchButtons = Array.from(document.querySelectorAll('#touch button'));
  const slots = Array.from(document.querySelectorAll('[data-slot]'));
  const meters = Array.from(document.querySelectorAll('[data-stat]'));
  const nodes = Array.from(document.querySelectorAll('#track i'));
  $('scene').onpointerdown=e=>{
    if(screen || e.button!==0 || state.ride || state.walk?.leap) return;
    e.preventDefault();
    const goal=landscape.scenePoint(state,e.clientX,e.clientY);
    if(!goal) {
      Trail.stop(state);
      if(state.active) save();
      notify(state.active?'已停下':'点一下想去的位置',1);
    } else if(!Trail.walkTo(state,goal)) {
      notify(Trail.bank(state)?'点「跳」越过冰隙，或靠近绞盘放桥':'这里走不过去，试试旁边的空地',1.6);
    }
  };
  const panel=$('panel');
  let screen='', elapsed=0, noticeUntil=0, previousHint='', autosave=0;
  function clearKeys() {
    cancelHold();
    down.clear();
    if(!state.walk?.leap) Trail.stop(state);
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
    enableSound();
    $('scene').focus();
  }
  function show(type,tag,title,description,options) {
    screen=type;
    if(pausesMusic(type)) music.pause();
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
  const goal='按任意顺序修好三座信标，18:00 前到达白塔山屋。箭头指向最近的目标。点小地图放大，长按地图插旗。沿红色虚线可以原路返回。';
  function pause(first=false) {
    const controls=window.matchMedia('(pointer:coarse),(max-width:800px)').matches ?
      '点地面前往，再点别处改道，点人物停下。按住「跑」加速，在冰隙边点「跳」越过。靠近后点提示互动，点帐篷扎营。' :
      '点击地面或用 WASD、方向键移动，点人物停下。空格跳跃，按住 Shift 奔跑。E 互动，1 / 2 / 3 使用补给，M 查看地图，C 扎营。';
    show('pause','雪岭归途　/　'+clock(state.time),first?'上次的旅程':'行程暂停',
      (first && state.migrated?'<p>地图已更新。保留原有物资和信标进度，从'+stops[state.order.length].name+'继续。</p>':'')+'<p>'+goal+'</p><p>'+controls+'</p><small>'+(persistent?'进度自动保存在当前浏览器。':'浏览器未开放本地存储，本局仅在当前页面保留。')+'虚构场景，仅供娱乐。</small>',[
        ['继续行程',resume],['查看路线',map],['重新开始',confirmRestart]
      ]);
  }
  function stats() {
    return '<div class="supplies">'+[['体力',state.energy],['水分',state.water],['温暖',state.heat],['柴火',state.wood]]
      .map(([key,val])=>'<span>'+key+' <b>'+Math.max(0,Math.ceil(val))+'</b></span>').join('')+'</div>';
  }
  function pinDistance() {
    const meters=Math.round(Trail.distance(state,state.pin)/10);
    return meters<5?'已到达':meters+' m';
  }
  function refreshChart() {
    landscape.overview($('chart'),state);
    $('clearPin').hidden=!state.pin;
    if(state.pin) $('clearPin').textContent='清除标记 · '+pinDistance();
  }
  function mark(point) {
    if(!Trail.setPin(state,point)) return;
    if(!state.active && !state.pin) storage(saveKey,null);
    else save();
    fx(point?460:510,point?800:280,.17);
    dirty=true;
    if(screen==='map') refreshChart();
    else notify(!point?'已清除标记':Trail.distance(state,point)<45?'已标记当前位置':'已插旗 · '+pinDistance(),1.6);
  }
  let holding=null,skipTap=false;
  function cancelHold() {
    if(!holding) return;
    clearTimeout(holding.timer);
    holding.cue.remove();
    holding=null;
  }
  function bindMark(element,small) {
    const canvas=small?$('minimap'):element;
    element.oncontextmenu=e=>e.preventDefault();
    element.onpointerdown=e=>{
      if(e.button!==0 || screen!==(small?'':'map')) return;
      if(holding) { cancelHold(); return; }
      if(small) skipTap=true;
      const {pointerId,clientX,clientY}=e;
      // Anchor the flag at press time, even while the map is moving.
      const point=landscape.mapPoint(canvas,state,small,clientX,clientY);
      element.setPointerCapture(pointerId);
      const cue=document.createElement('span');
      cue.className='holdCue';
      cue.style.left=clientX+'px';
      cue.style.top=clientY+'px';
      (small?$('game'):panel).append(cue);
      const timer=setTimeout(()=>{
        cancelHold();
        if(point) mark(point.remove?null:point);
        else if(small) notify('请在地图范围内插旗',1.4);
      },500);
      holding={pointerId,clientX,clientY,cue,timer};
    };
    const moved=e=>Math.hypot(e.clientX-holding.clientX,e.clientY-holding.clientY)>9;
    element.onpointermove=e=>{
      if(holding?.pointerId===e.pointerId && moved(e)) cancelHold();
    };
    element.onpointerup=e=>{
      if(holding?.pointerId!==e.pointerId) return;
      if(small && !moved(e)) skipTap=false;
      cancelHold();
    };
    element.onpointercancel=element.onlostpointercapture=e=>{
      if(holding?.pointerId===e.pointerId) cancelHold();
    };
  }
  function map() {
    show('map','探索地图　/　剩余 '+Math.ceil(Trail.deadline-state.time)+' 分钟','信标 '+state.order.length+' / 3',
      '<canvas id="chart" width="720" height="600" aria-label="北朝上，红点是你，红色虚线是足迹，长按插旗"></canvas>'+
      '<div class="legend"><span><i></i>红色虚线是足迹。长按地图插旗或移动，长按旗子取消。</span>'+
      '<button id="clearPin" hidden></button></div>',[
        ['继续行程',resume],['操作与存档',()=>pause()]
      ]);
    bindMark($('chart'),false);
    $('clearPin').onclick=()=>mark(null);
    refreshChart();
  }
  $('compass').onclick=map;
  function encounter(i) {
    const [title,body,...choices]=Trail.encounter(state,i);
    const options=choices.map(([label,effect],index)=>{
      const reason=Trail.blocked(state,effect);
      return [label,()=>{
        const msg=Trail.choose(state,i,index);
        fx(320,500,.18); save(); resume(); notify(msg);
      },reason||Trail.effectText(effect,state),!!reason];
    });
    const bag=items.map(({name},i)=>name+' ×'+state.bag[i]).join('　');
    show('event','途中偶遇　/　'+clock(state.time),title,body+stats()+'<small>'+bag+'</small>',
      [...options,['稍后再来',resume]]);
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
        [done<0?'先不扎营':'收帐出发',()=>{ resume(); if(done>=0) notify('收帐出发 · '+Trail.zone(state)); }]
      ]);
    landscape.campScene($('campScene'),elapsed,state,fireLit);
  }
  function result() {
    const won=['平安抵达','一起回家'].includes(state.outcome);
    const endings={
      '体力耗尽':'双腿再也迈不动了。下次多留一份口粮，也可以进帐篷休息。',
      '水分耗尽':'水壶早已见底。记得在水分偏低时使用饮用水。',
      '寒冷侵袭':'寒风穿透了外套。下次可以点帐篷生火等风停，或喝杯热茶。',
      '暮色降临':'最后一线余晖消失在山脊后。下一次，试着在天黑前少停留几分钟。',
      '一起回家':'炉火亮着。小狗一头扑进守山人的怀里，红项圈上的铃铛响了很久。',
      '平安抵达':'无线电里终于传来清晰的回应。山屋的灯亮了，今夜可以睡个好觉。'
    };
    const journey=state.order.map(i=>stops[i].name).join(' → ');
    fx(won?420:170,won?880:55,.55);
    show('end',won?'行程完成':'行程结束',state.outcome,
      '<p>'+endings[state.outcome]+'</p><small>'+journey+'</small><p>行进 '+Math.round(state.meters)+' m　·　修复 '+state.order.length+'/3　·　失足 '+state.falls+' 次</p><small>扎营 '+state.camps+' 次　结束时间 '+clock(state.time)+'　'+(state.dog?'与小狗同行':'独自行走')+'</small>',[
        ['再走一次',reset]
      ]);
  }
  panel.oncancel=e=>{
    e.preventDefault();
    if(['map','pause','confirm','camp','event'].includes(screen)) resume();
  };
  bindMark($('route'),true);
  $('route').onclick=e=>{ if(!screen && (!skipTap || e.detail===0)) map(); };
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
    const p=Trail.nearby(state);
    if(p) Trail.stop(state);
    if(p?.type==='event') return encounter(p.index);
    const message=Trail.interact(state);
    if(state.ride) clearKeys();
    if(!message) { notify('靠近路上的设施或物资再互动',1.5); return; }
    if(state.outcome) return result();
    notify(message);
    save(); fx(550,1000,.3);
  }
  $('action').onclick=interact;
  const allowed = ['KeyS','ArrowDown','KeyC','KeyA','KeyD','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','ArrowUp','KeyW','KeyE','KeyM','KeyP','Escape','Digit1','Digit2','Digit3'];
  function press(key,touch=false) {
    down.add(key);
    if(key==='Space' && state.grounded && !state.ride) {
      if(touch) Trail.touchJump(state); else Trail.jump(state);
      fx(120,260,.16);
    }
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
  // Touch browsers grant media playback on release, mouse browsers on press.
  function unlockSound(e) {
    if(!e.target.closest('#sound,#pauseBtn')) enableSound();
  }
  window.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse') unlockSound(e); });
  window.addEventListener('pointerup',e=>{ if(e.pointerType!=='mouse') unlockSound(e); });
  window.addEventListener('touchend',unlockSound,{passive:true});
  for(const b of touchButtons) {
    const key=b.dataset.key;
    b.onpointerdown=e=>{
      e.preventDefault();
      if(screen) return;
      b.setPointerCapture(e.pointerId);
      b.classList.add('down'); press(key,true);
    };
    b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{
      down.delete(key); b.classList.remove('down');
    };
  }
  window.addEventListener('contextmenu',e=>{ if(!screen) e.preventDefault(); });
  function background() {
    music.pause();
    clearKeys();
    if(!screen && state.active) pause();
  }
  window.addEventListener('blur',background);
  window.addEventListener('pagehide',()=>{ music.pause(); save(); });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) background(); });

  const text = (el,value) => { if(el.textContent!==value) el.textContent=value; };
  function hud() {
    const s=state,target=Trail.target(s);
    text($('fuel'),String(s.wood));
    $('pinRange').hidden=!s.pin;
    if(s.pin) text($('pinMeters'),pinDistance());
    const nearGap=s.x>1100 && s.x<2650 && Math.abs(s.y-Trail.rift(s.x))<205;
    $('moveTip').hidden=s.active;
    const message=s.ride?'缆车运行中':!s.active?'点亮三座信标，18:00 前抵达山屋':
      Trail.bank(s) && s.grounded?'冰隙边缘 · 跳跃或放桥':
      nearGap && Trail.gapAt(s,s.x,Trail.rift(s.x))?'冰隙 · 跳跃或靠近绞盘放桥':s.clear>0?'放晴 '+Math.ceil(s.clear)+' 秒':'';
    $('heading').hidden=!message;
    text($('heading'),message);
    text($('place'),Trail.zone(s)+' · '+Trail.terrain(s));
    text($('target'),target.name);
    text($('meters'),Math.ceil(Trail.distance(target,s)/10)+' m');
    $('bearing').style.transform='rotate('+Math.atan2(target.x-s.x,s.y-target.y).toFixed(2)+'rad)';
    text($('count'),'信标 '+s.order.length+'/3');
    nodes.forEach((node,i)=>node.classList.toggle('done',s.order.includes(i+1)));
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
    if(elapsed>noticeUntil) $('notice').hidden=true;
  }
  function tick(dt) {
    const s=state;
    const key=(a,b)=>Number(down.has(a)||down.has(b));
    const input={
      x:key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),
      y:key('ArrowDown','KeyS')-key('ArrowUp','KeyW'),
      run:down.has('ShiftLeft')||down.has('ShiftRight')
    };
    const {falls,sky,grounded,step,ride,walk}=s;
    const prev=[s.water,s.energy,s.heat];
    Trail.advance(s,input,dt);
    if(s.outcome) return result();
    if(!s.active) return;
    if(walk && !s.walk) save();
    if(ride && !s.ride) {
      landscape.clearTracks(); save(); notify('缆车到站');
    } else if(falls!==s.falls) {
      notify('滑入冰隙 · 体力 −13 · 时间 +5 分钟');
      fx(100,40,.3);
      clearKeys();
    } else if(!grounded && s.grounded) fx(100,33,.13);
    else if(Math.floor(step/Math.PI)!==Math.floor(s.step/Math.PI)) fx(95,40,.076,.025);
    if(s.sky!==sky) notify(['云开雪霁','开始飘雪，留意温暖值','山雾渐浓，可打开地图定位','北风岭风雪猛烈，留意温暖值'][s.sky]);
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
      landscape.draw(state,elapsed,dt);
      landscape.minimap($('minimap'),state);
      hud();
      dirty=false;
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',()=>{ clearKeys(); landscape.resize(); dirty=true; });
  window.addEventListener('load',()=>{ dirty=true; });
  if(saved) {
    pause(true);
  }
  requestAnimationFrame(frame);
})();
