// The sky is a single painted panorama. All geometry, props and animation live in world space.
function createLandscape(canvas) {
  const { clamp, stops, gaps, finish, forks, legAt, bridged } = Trail;
  let current;
  const ground=x=>Trail.elevation(x,current);
  const ctx = canvas.getContext('2d', { alpha:false });
  const panorama = new Image();
  panorama.src = 'snowline/peaks.webp';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { sin, cos, PI, abs, floor, max, min } = Math;
  let c = ctx, W, H, scale, ratio, base, anchor, left, topY;
  let fog = 0, storm = 0, snow = 0;
  const xy = [];
  function random(seed) {
    let v = seed | 0;
    return () => ((v = Math.imul(v,1664525) + 1013904223 | 0) >>> 0) / 4294967296;
  }
  function path(p) {
    c.beginPath();
    c.moveTo(p[0], p[1]);
    for (let i=2; i<p.length; i+=2) c.lineTo(p[i],p[i+1]);
  }
  function poly(fill, ...p) { path(p); c.closePath(); c.fillStyle=fill; c.fill(); }
  function line(stroke, width, ...p) { path(p); c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
  function rect(fill,x,y,w,h) { c.fillStyle=fill; c.fillRect(x,y,w,h); }
  function oval(fill,x,y,w,h=w) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,2*PI); c.fillStyle=fill; c.fill();
  }
  function ramp(y1,y2,...colors) {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,'transparent');
    rect(g,x-r,y-r,2*r,2*r);
  }
  function at(x,y,fn,k=1) {
    c.save(); c.translate(x,y); c.scale(k,k); fn(); c.restore();
  }
  function surface(w,h,draw) {
    const layer = document.createElement('canvas');
    layer.width=w; layer.height=h;
    const old=c;
    c=layer.getContext('2d');
    draw();
    c=old;
    return layer;
  }

  // Build a small set of transparent spruce sprites, with ragged, snow-laden boughs.
  const spruces = Array.from({length:8}, (_,i) => surface(320,650,() => {
    const rand = random(78+i*87);
    const near = i>=4;
    const dark = near ? '#102939' : '#214358';
    const green = near ? '#1d3a48' : '#31596c';
    const ice = near ? '#6590a4' : '#7596aa';
    const light = near ? '#c4d5dd' : '#a2bacc';
    c.translate(160,10);
    poly(dark,-13,640,0,1,13,640);
    for(let j=0;j<48;j++) {
      const h = 546-j*11;
      for (const d of [-1,1]) {
        const b=h-24*rand(), w=(h*.236+8)*(.58+rand()*.52);
        const y=b+w*(.18+rand()*.24);
        c.save(); c.scale(d,1);
        const underside=[w,y-5, w*.9,y+14, w*.89,y+6, w*.72,y+19,w*.69,y+12,
          w*.60,y+21, w*.54,y+9, w*.44,y+22, w*.4,y+11,w*.23,y+19,0,y+6];
        poly(rand()>.3 ? dark : green, -6,b-18,w*.38,b-2,w*.7,y-16,...underside);
        if (rand()>.43) {
          const z = rand()*.4;
          poly(ice, -1,b-14,w*.37,b-9,w*.78,y-17,w*1.03,y-12,
            w*.84,y-3,w*.61,y-6,w*.52,y+1,w*z,b+6,1,b+1);
          if (d<0 || j%3===0) poly(light,0,b-15,w*.4,b-11,w*.79,y-16,w,y-13,w*.7,y-10,w*.4,b-2);
        }
        c.restore();
      }
    }
  }));
  function tree(x,y,h,variant) {
    c.drawImage(spruces[variant],x-h*.247,y-h,h*.494,h);
  }
  const noise = surface(240,240,() => {
    const rand=random(993);
    for(let i=0;i<15000;i++) rect(rand()>.42?'#fcfddd19':'#06253724',240*rand(),240*rand(),1.3,1.3);
  });
  const stipple=ctx.createPattern(noise,'repeat');
  function resize() {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    ratio=min(2,devicePixelRatio||1,max(1,Math.sqrt(3000000/(w*h))));
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    scale=min(h/775,max(.65,w/1420));
    W=w/scale; H=h/scale;
    anchor=W*(w/h<.9 ? .405 : .43);
    base=H*(w/h<.9 ? .66 : .706);
  }
  resize();

  function sky(t,s) {
    rect('#25455b',0,0,W,H);
    const width=max(W*1.02,min(W*2.04,H*1.69)), h=width/2;
    const portrait=W<H;
    const x=(W-width)*(portrait ? .453+s.x/finish*.095 : .35+s.x/finish*.38);
    const y=max(0,base+H*.02-h)+min(0,H*.88-h)*.24;
    if(panorama.naturalWidth) {
      c.drawImage(panorama,x,y,width,h);
      if(y>0) {
        rect(ramp(0,y,'#0a3b4d','#146075'),0,0,W,y+1);
        rect(ramp(y,y+60,'#146075','#14607500'),0,y,W,60);
      }
    }
    // Small birds circle across the valley.
    for(let i=0;i<6;i++) {
      const bx=W*.465+(i-2)*27+sin(t*.12+i*.15)*37-s.x*.03;
      const by=H*.325+abs(3-i)*9+sin(i*71+t*.4)*7;
      const flap=sin(t*3.6+i*1.2)*3.4;
      at(bx,by,()=>poly('#263a47',-10,flap-2,-3,-2,0,0,5,-3,11,flap-4,4,0,0,2,-5,0),1-i*.09);
    }
    rect(ramp(base-28,H,'#47718700','#386079','#243e57'),0,base-28,W,H-base+28);
    for(let j=0;j<2;j++) {
      const step=j ? 46 : 24;
      const drift=s.x*(.1+j*.22);
      const start=floor((drift-anchor)/step);
      c.globalAlpha=j ? .88 : .67;
      for(let i=start-3;i<start+W/step+4;i++) {
        const x=i*step+anchor-drift;
        const height=(j?115:74)*(1.31+sin(i*7.132)*.43+sin(i*35.45)*.17);
        const yy=base+80+cos(i*.35)*27+35*cos(i*.131);
        tree(x,yy,height,abs(i)%4);
      }
    }
    c.globalAlpha=1;
    rect(ramp(base-20,base+124,'#1f3d5400','#1e3a51','#132b40'),0,base-20,W,H);
  }
  function boulder(x,y,w,withSnow=true) {
    at(x,y,()=>{
      poly('#274358',-54,3,-42,-25,-13,-49,26,-42,53,-9,47,4);
      poly('#152f41',-42,2,-16,-19,6,-12,27,-42,53,-9,47,4);
      poly('#46677a',-54,3,-42,-25,-18,-42,7,-39,-20,-20);
      if(withSnow) {
        poly('#a7bbc9',-50,-15,-38,-41,-16,-51,23,-46,47,-21,19,-28,8,-22,-18,-28,-37,-17);
        poly('#ffedcf',-46,-30,-28,-48,-13,-53,25,-47,35,-38,4,-37,-9,-31,-18,-38);
      }
    },w/100);
  }

  // Each ledge ends at the same coordinates as the physics collider.
  const ledges=[];
  let edge=-3000;
  for(const [a,b] of [...gaps,[finish+3000]]) {
    ledges.push([edge,a]);
    edge=b;
  }
  function ledge(a,b) {
    const begin=max(a,left-190), end=min(b,left+W+190);
    const points=[];
    for(let x=begin;x<end;x+=9) points.push(x,ground(x));
    points.push(end,ground(end));
    const bottom=topY+H+520;
    poly(ramp(topY+base-60,bottom,'#38596d','#0e2336','#10273a'),...points,end,bottom,begin,bottom);
    c.save(); c.clip();
    // Interlocking, fractured rock, lit from the west.
    for(let i=floor(begin/93)-1;i<=Math.ceil(end/93);i++) {
      const rand=random(i*83+163);
      const x=i*93, y=ground(x);
      const z=70+rand()*155;
      const k=x-30+rand()*50;
      poly(rand()>.5?'#203a4f':'#1b3448',x-20,y,k+92,y+11,k+64,y+z,k-20,y+z+142,k-54,y+120);
      poly('#345065',x-21,y,x+35,y+4,k+8,y+108,k-46,y+154,k-40,y+71);
      poly('#46667b',x+15,y+15,x+83,y+26,k+36,y+76,k+55,y+46,k-8,y+94);
      poly('#0f273a',x-24,y+z/2,k,y+z*.7,k+40,y+z*.56,k-18,y+z*1.25,k-47,y+z);
      if(rand()>.38) poly('#668299',k,y+24,k+35,y+11,k+24,y+53,k+9,y+81,k+10,y+62);
      if(rand()>.5) poly('#102a3d',k+66,y+50,k+60,y+131,k+89,y+99,k+68,y+144);
    }
    function shelf(color,offset,bump,step) {
      const ridge=[];
      for(let i=floor(begin/step);i<=Math.ceil(end/step);i++) {
        const x=i*step;
        ridge.push(x,ground(x)+offset+bump*(sin(i*17.13)+sin(i*.43)));
      }
      poly(color,...ridge,end,topY-400,begin,topY-400);
    }
    shelf('#5e819a',47,11,24);
    shelf('#9bb7ce',35,7,21);
    shelf('#d0e1e9',23,4,18);
    shelf('#fff0d7',11,2,12);
    for(let i=floor(begin/55);i<=Math.ceil(end/55);i++) {
      const x=i*55,y=ground(x),rand=random(i*907);
      poly('#ffffff92',x,y+2,x+27,y+4,x-25,y+6);
      poly('#788fae77',x-10,y+18,x+27*rand(),y+16,x+37,y+18,x+14,y+20);
      if(rand()>.44) poly('#e3f3ff99',x-3,y+30,x+rand()*4,y+44+rand()*40,x+5,y+30);
    }
    rect(stipple,begin,topY-200,end-begin,H+400);
    c.restore();
    for(const x of [a,b]) {
      if(x<left-30 || x>left+W+30) continue;
      const y=ground(x),d=x===a?-1:1;
      poly('#172a3e',x,y+40,x-d*26,y+100,x-d*5,y+211,x,y+223);
      poly('#8eb1ca',x,y+20,x+d*7,y+25,x+d*2,y+75);
      poly('#fef2d5',x-d*21,y,x+d*4,y+2,x,y+10);
    }
  }

  function camp(t,lit=true) {
    // Guy lines and a backlit canvas ridge tent.
    const shadow='#612f25';
    line('#544739',1.5,-77,-92,-157,1,-157,-8);
    line('#544739',1.5,35,-115,148,1,148,-8);
    poly('#b63e22',-132,-5,-71,-105,31,-119,125,-5,102,2,-129,4);
    poly(ramp(-114,0,'#ffa434','#ff8122','#db501d'),-130,-10,-73,-105,32,-119,-23,-11,-46,-5);
    poly('#fa7523',-130,-9,-72,-105,-93,-39,-47,-7);
    poly('#ffc04a',-108,-43,-74,-105,32,-119,-25,-88,-80,-66);
    poly('#d45322',-44,-5,-17,-61,32,-119,-22,-10);
    poly('#e65818',-28,-5,33,-122,72,-67,125,-6,114,1,1,2);
    poly('#ff9a23',-19,-8,33,-115,112,-7);
    poly('#fbd55a',-7,-9,33,-107,93,-9);
    poly('#813022',9,-7,34,-99,83,-7);
    poly('#44242a',15,-6,34,-96,77,-5);
    poly('#261f28',24,-7,34,-96,47,-48,75,-7);
    poly('#ff8421',33,-92,39,-30,68,-4,52,-3);
    poly('#471e1b',-132,-10,-27,-7,124,-9,126,-4,-24,3,-132,-3);
    line(shadow,2,-132,-7,-73,-105,33,-120,126,-4);
    line('#ffdf87',2,-77,-105,33,-121,-19,-6);
    line('#723720',2.5,-22,-7,-17,-43,33,-120,111,-10);
    line('#73372e',2,-69,-103,-29,-6);
    for (const x of [-97,-49,-30]) {
      line('#ffe3ae',1.1,x,-10,x-27,5);
      line('#7b502e',3,x-27,5,x-28,-1);
    }
    poly('#fff1d7',-84,-88,-74,-106,14,-119,-11,-111,-39,-106,-51,-101,-70,-102);
    // Small maker's insignia on the flysheet.
    line('#fff3bf',2,-85,-45,-77,-57,-69,-45,-65,-52,-60,-45);
    rect('#74432b',-151,-23,36,22);
    rect('#aa6336',-151,-20,27,18);
    line('#704129',3,-148,-19,-127,-4,-148,-4,-127,-19);
    line('#fae8c8',3,-154,-24,-128,-24);
    at(83,0,lantern,.86);
    if(lit) at(161,1,()=>fire(t),1.08);
    else { line('#5b3522',7,143,0,174,-7); line('#7c4828',6,144,-8,174,0); }
  }
  function lantern() {
    glow(0,-20,60,'#ffae3490');
    line('#502e1e',2,-7,-25,-5,-34,5,-34,7,-25);
    rect('#382a20',-8,-26,16,23);
    rect('#ffb127',-7,-22,14,15);
    rect('#fff4a7',-4,-21,7,12);
    rect('#473227',-10,-26,20,4);
    rect('#473227',-10,-6,20,5);
  }
  function fire(t) {
    glow(0,-17,80+sin(t*7)*7,'#ff9228c5');
    for(let i=-2;i<=2;i++) boulder(i*13,i%2,18,false);
    line('#442729',8,-21,-5,20,-17);
    line('#87401d',7,18,-4,-21,-14);
    for(let j=0;j<8;j++) {
      const a=t*6+j*3.3,x=sin(j*7.7)*12;
      const h=22+8*sin(a)+13*cos(j);
      poly(j<4?'#ff5a0a':'#ffb516',x-9,-10,x-5,-h*.7-7,x-7+cos(a)*8,-h-12,x+7,-h*.6,x+9,-10);
    }
    poly('#fff3a3',-9,-9,-5,-28,1,-21,4,-37+sin(t*8)*7,9,-13,3,-8);
    for(let i=0;i<12;i++) {
      const v=(t*.45+i*.25+i*i*.115)%1;
      oval('rgba(255,192,77,'+(1-v)+')',sin(i*13+v*7)*14+v*v*18,-25-v*73,1.6-v);
    }
  }
  function pennant(t,x,y,k=1) {
    at(x,y,()=>{
      const wave=sin(t*4)*4;
      poly('#cb4326',0,0,17,-2+wave,34,0,55,-3-wave,45,9-wave,51,18-wave,32,19,17,16+wave,0,21);
      poly('#ff7942',0,0,17,-2+wave,34,0,55,-3-wave,33,5,17,3+wave,0,6);
      poly('#f5602a',0,2,17,1+wave,17,15+wave,0,20);
    },k);
  }
  function sign(t) {
    line('#472f24',10,-4,1,0,-110,-1,-179);
    line('#b57741',3,-7,-2,-3,-104,-4,-179);
    pennant(t,0,-176,1.13);
    poly('#5a3825',-53,-103,36,-110,62,-93,38,-73,-55,-68);
    poly('#a76939',-53,-106,38,-113,60,-95,38,-79,-54,-73);
    poly('#804329',-53,-91,33,-98,56,-93,39,-80,-54,-73);
    line('#442a24',1.5,-51,-89,52,-96);
    line('#e4af68',1.1,-41,-98,-12,-100,1,-104,29,-105);
    poly('#fff2d4',-56,-99,-55,-108,-35,-111,-18,-110,-7,-114,32,-116,48,-108,23,-107,-10,-103,-35,-104);
    line('#fce8bc',5,6,-92,40,-94);
    line('#fce8bc',4,30,-102,42,-94,32,-85);
    oval('#372829',-40,-91,3);
    boulder(-19,1,37);
    boulder(8,1,44);
    boulder(30,0,20);
  }
  function marker(t) {
    line('#252e39',5,0,0,0,-63);
    line('#f08042',5,0,-27,0,-50);
    line('#f2ece1',5,0,-40,0,-45);
    pennant(t,1,-63,.5);
  }
  function radio(t,on,n) {
    for(const d of [-1,1]) {
      line('#243547',2,d*79,-3,0,-148);
      line('#344357',7,d*25,-1,d*7,-82,d*3,-152);
      line('#a84025',6,d*10,-75,d*6,-99);
      line('#fff1d2',4,d*8,-85,d*6,-99);
      line('#452f2b',3,d*20,-4,-d*11,-60,d*8,-106);
    }
    line('#2a3847',5,0,-115,0,-187);
    line('#24394b',5,-23,-145,23,-145);
    for(const x of [-20,-10,0,10,20]) line('#304657',3,x,-156,x,-135);
    rect('#26323b',-25,-67,50,55);
    rect('#b2552d',-22,-63,43,46);
    rect('#ffd894',-21,-62,41,4);
    rect('#302f32',-16,-54,31,20);
    c.fillStyle=on?'#a7ffe4':'#ffd389';c.font='bold 15px monospace';c.textAlign='center';c.save(); if(Trail.direction(current)<0) c.scale(-1,1); c.fillText('0'+n,0,-39); c.restore();
    const lamp=on?'#50ffc1':'#ff7025';
    glow(0,-187,43+sin(t*6)*6,lamp+'b4');
    oval(lamp,0,-187,7);oval('#fffade',0,-188,3);
    pennant(t,1,-130,.7);
    boulder(-50,1,59);boulder(29,1,24);
  }
  function hut(t,large) {
    rect('#743823',-123,-119,241,119);
    for(let j=0;j<11;j++) rect('#995733',-124,-113+11*j,244,7);
    poly('#602c21',-142,-109,-54,-170,68,-170,143,-110);
    poly('#233a4b',-153,-102,-60,-185,71,-185,-9,-102);
    rect('#382725',56,-207,26,73);
    poly('#392524',-16,-104,69,-183,146,-111,140,-99,69,-163,0,-98);
    poly('#fceace',-154,-106,-63,-189,71,-189,152,-107,132,-113,69,-175,-7,-101,-80,-108);
    rect('#3d281f',37,-80,53,80);
    rect('#e68430',43,-77,40,75);
    for(const x of [-95,-29]) {
      glow(x+16,-58,45,'#ffb73b88');
      rect('#311e1d',x-5,-83,45,49);
      rect('#ffce69',x,-79,35,40);
      rect('#6f3825',x+16,-79,4,40);rect('#6f3825',x,-62,35,5);
    }
    if(large) at(-149,0,()=>fire(t));
  }

  function dog(t,running) {
    const f=running ? sin(t*17) : 0;
    for(const x of [-14,13]) {
      line('#8a4732',6,x,-18,x+f*6,-1);
      line('#ffe0ab',6,x,-18,x-f*6,-2);
    }
    line('#f3aa57',7,-13,-20,-26,-23,-30,-32+sin(t*8)*3);
    line('#ffebc3',6,-30,-32+sin(t*8)*3,-28,-38+sin(t*8)*3);
    oval('#c76f32',-1,-20,20,11);
    oval('#ffe5bb',12,-19,8,10);
    oval('#dd4328',13,-27,9,4);
    poly('#d17b3d',7,-29,5,-46,14,-40,20,-42,24,-48,25,-34,33,-31,28,-25,14,-26);
    poly('#fff3d2',15,-26,26,-33,33,-31,28,-24,17,-24);
    oval('#1d232a',21,-35,1.8);
    oval('#1d232a',32,-31,2.2);
  }
  function hiker(t,s) {
    const f=s.grounded ? sin(s.step)*min(1,abs(s.vx)/155) : -.77;
    const bob=s.grounded ? -abs(f)*3+sin(t*3)*.9 : -2;
    const navy='#152732';
    c.scale(s.facing,1);
    c.lineJoin='round';c.lineCap='round';
    for (const side of [-1,1]) {
      const a=side*f;
      const footY=s.grounded ? -4-max(0,-side*cos(s.step))*abs(f)*8 : (side===1?-18:-6);
      const foot=side*5+a*14;
      const knee=foot*.55+4+abs(a)*6;
      const shade=side<0?'#122432':'#293b44';
      line(navy,12,-2,-36+bob,knee,footY*.5-18,foot,footY-4);
      line(shade,9,-2,-36+bob,knee,footY*.5-18,foot,footY-4);
      line('#86462b',9,foot,footY-6,foot+3,footY-1);
      line('#17232b',5,foot-4,footY+1,foot+9,footY+1);
      line('#d99151',1.7,foot-3,footY-8,foot+4,footY-8);
    }
    c.translate(0,bob);
    if(abs(s.vx)>235) c.transform(1,0,-.1,1,0,0);
    // Parka, pack frame, bed roll, scarf, cap and goggles.
    poly('#83311d',-10,-69,10,-66,16,-37,12,-31,-13,-32,-17,-47);
    poly('#e6521e',-10,-69,9,-66,15,-40,10,-35,-15,-37,-15,-49);
    poly('#ff8530',0,-68,8,-66,14,-50,9,-43,-1,-55);
    line('#623123',2,10,-63,13,-39);
    line(navy,5,-14,-36,13,-35);
    rect('#f5cc7a',6,-39,5,4);
    const flutter=sin(t*5)*4;
    poly('#d7341b',0,-68,-15,-65,-34,-70+flutter,-56,-65+flutter,-50,-61+flutter,
      -54,-56+flutter,-36,-61+flutter,-23,-56,-7,-58);
    poly('#f55122',-14,-65,-34,-70+flutter,-56,-65+flutter,-35,-67+flutter,-18,-62);
    poly('#28353a',-29,-67,-13,-68,-6,-63,-10,-33,-28,-33,-33,-39);
    poly('#725035',-28,-63,-16,-65,-13,-60,-15,-37,-29,-38,-31,-42);
    rect('#ad7440',-31,-59,15,11);
    rect('#a9723d',-32,-46,10,7);
    line('#343830',3,-24,-62,-24,-51);
    line('#ffc476',2,-29,-59,-18,-59);
    line('#152a33',12,-29,-67,-13,-67);
    line('#608582',8,-29,-68,-13,-68);
    line('#24363a',2,-25,-72,-25,-64,-19,-64,-19,-72);
    line('#2f3837',4,-11,-65,-4,-45,7,-40);
    oval('#9c371e',0,-68,17,11);
    oval('#ff6924',0,-70,16,10);
    oval('#462e28',5,-79,13,13);
    poly('#f19b5e',1,-78,17,-83,18,-78,21,-75,18,-74,16,-69,5,-69);
    oval('#f17526',3,-87,14,11);
    poly('#ffac37',-11,-86,-7,-95,3,-99,12,-96,17,-88,7,-91);
    line('#913423',5,-10,-85,18,-84);
    line('#1b3036',6,-7,-81,17,-81);
    line('#f7c468',2,10,-82,17,-82);
    oval('#ffe2aa',-1,-79,2.5,3.5);
    line('#4a2823',6,6,-72,16,-71);
    line('#b3371c',5,-5,-68,12,-67);
    // The pole pivots in the wrist and plants in the snow on the down stroke.
    const hand=13-f*11, hy=-48+abs(f)*4;
    line('#27323a',2.4,hand+2,hy-6,hand+f*18+8,s.grounded ? -bob : -15);
    line('#b8ced0',1,hand+2,hy-2,hand+f*15+7,-17);
    line('#513632',13,-5,-60,-8-f*6,-46,hand-4,hy);
    line('#fb7421',10,-6,-61,-9-f*6,-48,hand-5,hy-1);
    line('#ffb64a',3,-7,-62,-13-f*5,-51);
    oval(navy,hand,hy,5.5,6);
    rect('#5a5347',hand-4,hy-5,6,2);
  }
  function forkSign(t) {
    line('#472b22',8,0,0,0,-125);
    line('#be7c49',2,-2,-123,-2,0);
    for (const j of [0,1]) {
      const y=-96+j*37;
      c.save(); c.translate(0,y); c.rotate(j ? .13 : -.15);
      poly('#482d20',-37,-15,30,-15,48,0,30,18,-37,18);
      poly(j?'#257375':'#b65b29',-35,-13,30,-13,45,0,30,14,-35,14);
      line('#ffe2b4',3,6,0,32,0,25,-6);
      line('#ffe2b4',3,32,0,25,6);
      if(j) {
        line('#d5fff0',2,-25,-7,-25,9,-25,1,-7,1,-7,-7,-7,9);
        line('#d5fff0',1.6,-25,-5,-16,-2,-7,-5);
      } else poly('#fff2ce',-29,6,-19,-9,-13,0,-9,-6,-3,6);
      c.restore();
    }
    pennant(t,0,-125,.57);
    boulder(-6,0,32);
  }
  function bridge(a,b,lowered,t) {
    const y=ground(a),dy=ground(b)-y,w=b-a;
    at(a,y,()=>{
      for(const x of [-12,w+12]) {
        const h=x<0 ? 0:dy;
        line('#392622',9,x,h+9,x,h-64);
        line('#b87948',3,x-2,h+7,x-2,h-62);
        rect('#ffdfaa',x-6,h-66,12,6);
        rect('#ea8129',x-5,h-55,10,10);
      }
      c.save();
      if(!lowered) c.rotate(-1.15);
      else c.transform(1,dy/w,0,1,0,0);
      line('#322a29',9,-3,7,w+4,7);
      for(let x=0;x<w;x+=14){
        rect('#774329',x,0,13,11); rect('#dea563',x,-3,13,6);
        line('#573629',2,x,-44+sin(PI*x/w)*11,x,0);
      }
      for(let j=0;j<2;j++) {
        const rope=[];
        for(let x=0;x<=w+15;x+=6) rope.push(x-6,-46-j*3+sin(PI*x/w)*11);
        line(j?'#ecc186':'#4a2c22',j?2:4,...rope);
      }
      c.restore();
      if(!lowered) {
        line('#462a22',5,-42,0,-42,-28,-24,-50);
        glow(-24,-50,30+4*sin(4*t),'#ffb529bb');
        oval('#ffac3a',-24,-50,8);
      }
    });
  }
  function timber(t) {
    glow(0,-20,48+sin(t*3)*8,'#ffd33980');
    for (const [x,y] of [[-19,-9],[0,-9],[19,-9],[-10,-24],[10,-24],[0,-39]]) {
      oval('#562f22',x,y,10);oval('#efa958',x-1,y-1,7);oval('#985029',x-1,y-1,3);
    }
    const y=-64+sin(4*t)*5;
    poly('#eb8338',-9,y+1,0,y-10,9,y+1,0,y+10);
    poly('#fff1ac',-6,y,0,y-7,6,y,0,y+7);
  }
  function cableway(s) {
    const {from,to}=Trail.cable;
    const cableY=x=>ground(from)-286+(x-from)/(to-from)*(ground(to)-ground(from));
    line('#162b39',4,from,cableY(from),to,cableY(to));
    line('#ffd292',1,from,cableY(from)-3,to,cableY(to)-3);
    for (const x of [from,to]) {
      at(x,ground(x),()=>{
        line('#313843',12,-42,0,-10,-285,10,-285,42,0);
        for(let j=0;j<5;j++) {
          const y=-j*56,w=40-j*6;
          line('#324856',6,-w,y,w-6,y-56,6-w,y-56,w,y);
        }
        rect('#5a3832',-55,-297,110,12);rect('#e6edf2',-57,-300,114,4);
        rect('#533725',-59,-8,118,8);
      });
    }
    const x=s.arrived?to:s.ride?s.x:from;
    const y=cableY(x);
    at(x,y,()=>{
      line('#202c37',6,0,0,0,45);
      oval('#202c37',0,0,11); oval('#ad8966',0,0,5);
      poly('#742e24',-61,50,-50,36,50,36,61,50,61,127,51,140,-50,140,-61,127);
      rect('#d24f21',-58,46,116,82);rect('#ffc253',-58,109,116,7);
      rect('#ffe6ca',-54,37,108,5);
      rect('#1b3f50',-51,52,102,50);
      for(let j=-48;j<50;j+=34) poly('#6eacb9',j,55,j+29,55,j+29,70,j,95);
      if(s.ride) {
        at(-16,122,()=>hiker(0,{...s,grounded:true,vx:0,facing:1}),.73);
        if(s.dog) at(20,105,()=>dog(0,false),.85);
      }
      rect('#dc5725',-54,103,108,6);
      for(const dx of [-15,16]) rect('#702d24',dx,50,4,54);
    });
  }
  function campScene(canvas,t,s,lit) {
    // A separate campsite scene leaves room for the touch controls on short displays.
    if(!canvas.clientWidth) return;
    const height=Math.round(840*canvas.clientHeight/canvas.clientWidth);
    if(canvas.height!==height) canvas.height=height;
    const extra=height/2-135;
    const old=c;
    c=canvas.getContext('2d');
    c.setTransform(2,0,0,2,0,extra*2);
    rect(ramp(-extra,125,'#0d2941','#356582','#de9274'),0,-extra,420,135+extra);
    const rand=random(752);
    for(let i=0;i<110;i++) oval('#ffedd5',rand()*420,rand()*(80+extra)-extra,.4+rand()*1.1);
    const moonY=34-extra*.8;
    glow(335,moonY,80,'#ffebb584');oval('#ffefc1',335,moonY,16+extra*.048);
    c.save();c.translate(0,110);c.scale(1,1+extra/145);c.translate(0,-110);
    poly('#2c495e',0,93,83,48,110,64,180,20,238,59,270,47,345,89,420,60,420,134,0,134);
    poly('#abb9c8',112,64,180,20,221,48,183,37,193,51,165,38,140,57);
    c.restore();
    for(let j=0;j<23;j++) tree(20*j,127,48+rand()*49+extra*(.07+.25*Math.abs(j-10)/10),j%4);
    rect(ramp(108,135,'#c4ddea','#324858'),0,108,420,28);
    at(138,111,()=>camp(t,lit),.71);
    at(300,116,()=>hiker(t,{...s,grounded:true,vx:0,facing:-1}),.86);
    if(s.dog) at(347,117,()=>{c.scale(-1,1);dog(t,false);},1);
    if(lit) glow(252,91,68,'#ff762265');
    c=old;
  }
  function terrain(s,t) {
    // Foreground clusters leave an opening toward the valley at the campsite.
    const campScale=clamp(W/1260,.55,1.18);
    for(const [x,h,i] of [[-614,535,5],[-514,405,6],[-435,266,1],[-386,328,4],[-304,234,2],[-235,177,3],
      [302,154,0],[432,224,2],[525,315,4],[636,410,5],[764,273,7]]) {
      if(x*campScale<left-200) continue;
      const X=x*campScale;
      tree(X,ground(X)+8,h*max(.84,campScale),i);
    }
    for(let i=max(6,floor(left/145)-2);i<(left+W)/145+2;i++) {
      const rand=random(i*173);
      const x=i*145+rand()*81;
      // Preserve the silhouette of the jump, including space for overhanging branches.
      if (gaps.some(([a,b])=>x>a-122 && x<b+84)) continue;
      const sparse=s.routes[legAt(x)]===1;
      if(rand()>(sparse ? .86 : .32)) {
        tree(x,ground(x)+8,115+rand()*260,i%8);
        tree(x+56,ground(x+56)+12,87+rand()*120,(i+2)%4);
      }
      if(rand()>.54) boulder(x,ground(x)+6,42+rand()*95);
    }
    for(let i=floor(left/82);i<(left+W)/82;i++) {
      const rand=random(441*i);
      const x=i*82+rand()*60;
      if(gaps.some(([a,b])=>x>a-47 && x<b+47) || abs(x)<93) continue;
      if(rand()>.68) boulder(x,ground(x)+2,22+rand()*40);
      else if(rand()>.37) {
        for(let j=0;j<11;j++) {
          const a=rand()*42-21;
          line(j%2?'#445363':'#b39067',1.6,x,ground(x)+5,x+a*.61,ground(x)-6,x+a,ground(x)-rand()*22-6);
        }
      }
    }
    if(left<300) {
      at(-337*campScale,0,()=>camp(t),campScale);
      const x=326*campScale;
      at(x,ground(x),()=>sign(t),max(.76,campScale));
    }
    forks.forEach(({x,wood},i)=>{
      if(i>0 && x>left-80 && x<left+W+80) at(x,ground(x),()=>forkSign(t));
      if(wood && s.routes[i]===0 && !s.collected[i]) at(wood,ground(wood),()=>timber(t));
    });
    for(const [a,b] of gaps) {
      if(s.routes[legAt(a)]===0) continue;
      if(a<left-290 || a>left+W+160) continue;
      at(a-29,ground(a-29),()=>marker(t));
      at(b+11,ground(b+11),()=>marker(t));
    }
    stops.slice(1).forEach(({x},i)=>{
      if(x<left-350 || x>left+W+350) return;
      at(x,ground(x),()=>i<3 ? radio(t,s.reached>i,i+1) : hut(t,true));
    });
    if (s.eventIndex<=1) at(3600,ground(3600),()=>{c.scale(-1,1);dog(t,false);});
    if(s.deals[2]==='stove') at(8650,ground(8650),()=>hut(t,false),.7);
    if(s.deals[3]==='chest') at(13350,ground(13350),()=>{
      rect('#804124',-32,-33,64,33);rect('#c97532',-34,-40,68,12);
      rect('#e9e5d0',-29,-42,58,3);rect('#192c38',-6,-32,12,11);
    });
    for(const [a,b] of ledges) if (a<left+W+3 && b>left-3) ledge(a,b);
    for(const [a,b] of gaps) {
      if (a<left-210 || a>left+W+80 || legAt(a)===3 || s.routes[legAt(a)]!==0) continue;
      bridge(a,b,bridged(s,a),t);
    }
    if(s.routes[3]===0 && left+W>10640) cableway(s);
    if(s.routes[1]===1 && left<6000 && left+W>2650) {
      for(let x=2690;x<6000;x+=29) {
        if(gaps.some(([a,b])=>x>=a-32 && x<b)) continue;
        line('#74d7edb8',7,x,ground(x)+4,x+29,ground(x+29)+4);
        line('#f3fbfd',1,x,ground(x)+3,x+17,ground(x+17)+3);
      }
    }
  }
  function atmosphere(s,dt) {
    const mix=min(1,dt*1.4);
    fog+=((s.sky===2?1:0)-fog)*mix;
    storm+=((s.sky===3?1:0)-storm)*mix;
    snow+=((s.sky===1?1:0)-snow)*mix;
    const night=clamp((s.time-962)/112,0,1);
    rect('rgba(15,34,77,'+(night*.56+storm*.19)+')',0,0,W,H);
    if (fog>.001 || storm>.001 || snow>.001) {
      rect(ramp(0,H,'rgba(159,194,208,'+(.34*storm+.46*fog+.2*snow)+')','rgba(215,230,229,'+(.41*storm+.6*fog+.12*snow)+')','#9cb9cf00'),0,0,W,H);
    }
    if(night>.3) glow(anchor+20,base-74,98,'#ffc3574d');
  }
  function flakes(t,s) {
    const n=(W/1450)*(45+190*snow+510*storm);
    c.lineCap='round';
    for(let i=0;i<n;i++) {
      const v=1+sin(i*729)*.53;
      const x=((i*1313.14+sin(i+t*1.7)*13-t*v*(20+storm*285)-s.x*v*.45)%(W+40)+W+40)%(W+40)-20;
      const y=((i*120.6+t*v*(27+snow*47+storm*100))%(H+20))-10;
      line(i%2?'#fff6e877':'#fffbefbf',1.6*v,x,y,x-storm*10*v,y+v*(storm*5+.64));
    }
  }
  function draw(s,elapsed,dt) {
    const t=reduced?0:elapsed;
    current=s;
    const backwards=Trail.direction(s)<0;
    left=s.x-anchor;
    topY=ground(s.x)-base;
    c.setTransform(scale*ratio,0,0,scale*ratio,0,0);
    sky(t,s);
    c.save();
    if(backwards) { c.translate(W,0); c.scale(-1,1); }
    at(-left,-topY,()=>terrain(s,t));
    atmosphere(s,dt);
    at(-left,-topY,()=>{
      if(s.ride) return;
      if(s.dog) {
        const x=s.x-68;
        const gap=Trail.gapAt(x,s);
        const jump=gap?sin((x-gap[0])/(gap[1]-gap[0])*PI)*49:0;
        at(x,ground(x)-jump,()=>dog(t,abs(s.vx)>5),1.15);
      }
      for (const p of xy) oval('#7d95aa7d',p[0],p[1]+3,6,1.9);
      if(s.grounded && abs(s.x-(xy.at(-1)?.[0]??0))>29) {
        xy.push([s.x,s.y]);
        if(xy.length>16) xy.shift();
      }
      if(s.grounded) oval('#48618381',s.x,s.y+2,28,4);
      at(s.x,s.y,()=>hiker(t,s),1.05);
    });
    c.restore();
    flakes(t,s);
    return {x:(backwards?W-anchor:anchor)*scale,y:(base+s.y-ground(s.x)-120)*scale};
  }
  return { draw, resize, campScene, reset() { xy.length=0; fog=storm=snow=0; } };
}
