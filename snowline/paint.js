// Ground coordinates stay north-up. Props are sorted by their contact point with the snow.
function createLandscape(canvas) {
  const { clamp, stops, roads, rift, width, height } = Trail;
  const ctx = canvas.getContext('2d', { alpha:false });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { sin, cos, PI, abs, floor, max, min } = Math;
  let c = ctx, W, H, scale, ratio, base, anchor;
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
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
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
    const light = near ? '#ecf3f3' : '#c6e4ef';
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
        if (rand()>.23) {
          const z = rand()*.4;
          poly(ice, -1,b-14,w*.37,b-9,w*.78,y-17,w*1.03,y-12,
            w*.84,y-3,w*.61,y-6,w*.52,y+1,w*z,b+6,1,b+1);
          if (d<0 || j%2===0) poly(light,0,b-15,w*.4,b-11,w*.79,y-16,w,y-13,w*.76,y-4,w*.54,b+4,w*.4,b-1);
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
    scale=min(1.16,max(.5,min(w/680,h/635)));
    W=w/scale; H=h/scale;
    anchor=W*.5;
    base=H*(w<h?.475:.55);
  }
  resize();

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

  // Paint the snow once. Only the visible crop and upright sprites are composited per frame.
  const density=.7;
  const land=surface(width*density,height*density,()=>{
    const r=random(112);
    c.scale(density,density);
    rect(ramp(0,height,'#9cbdd1','#d9e6e7','#abcddc','#dae6e6'),0,0,width,height);
    for(let j=0;j<220;j++) {
      glow(width*r(),height*r(),120+r()*520,r()<.4?'#608fb550':'#fffbdf92');
    }
    for(let j=0;j<1250;j++) {
      const x=width*r(),y=height*r(),a=40+r()*110;
      poly('#628eab20',x-a,y+a*.24,x-a*.2,y-12,x+a*.7,y-22,x+a,y-18,x,y+1);
      poly('#fffdef83',x-a*.77,y+a*.1,x-a*.2,y-12,x+a*.7,y-22,x+a*.1,y-20);
    }
    c.lineJoin='round'; c.lineCap='round';
    for(const [color,w] of [['#f8faf2aa',131],['#95aabe88',108],['#abbdc4',95],['#ded1ba',86],['#e8dfca',68]]) {
      for(const road of roads) line(color,w,...road.flat());
    }
    for(let i=0;i<18000;i++) {
      const x=width*r(),y=height*r();
      oval(i%3?'#fffdf6b0':'#507f9845',x,y,r()*5+1,r()*1.6+.7);
    }
    for(const road of roads) for(let i=1;i<road.length;i++) {
      const [x,y]=road[i-1],dx=road[i][0]-x,dy=road[i][1]-y,d=Math.hypot(dx,dy);
      at(x,y,()=>{
        c.rotate(Math.atan2(dy,dx));
        for(let k=0;k<d;k+=4) {
          const side=r()<.5?1:-1;
          oval(k%8?'#bfaa8f65':'#fff8e3b0',k,side*(22+r()*28),3+r()*19,r()*4+1);
          if(k%16===0 && r()<.7) oval('#827f7255',k,(k%32?-5:5)+12*sin(k*.019),6,3);
        }
      });
    }
    at(2290,1780,()=>{
      for(const [a,b,color] of [[579,369,'#7699ad'],[575,367,'#f5fbf8'],[561,351,ramp(-350,350,'#4995ae','#87dadd','#589dbb')]]) oval(color,0,0,a,b);
      c.clip();
      for(let i=0;i<450;i++) {
        const x=r()*1180-590,y=r()*700-350;
        poly('#e5ffff36',x,y,x+95,y-44,x+55,y-18,x-12,y+15);
        if(i%13===0) line('#e4ffff8d',1+r()*3,x,y,x-50,y+15,x-88,y+9,x-120,y+27,x-155,y+18);
        oval('#ebffff94',x,y,3+r()*17,1+r());
      }
      for(let i=0;i<160;i++) {
        const a=r()*PI*2;
        oval('#f0faf4cc',560*cos(a),350*sin(a),10+r()*46,6+r()*18);
      }
    });
    const top=[],bottom=[];
    for(let x=1180;x<=2570;x+=10) {
      top.push(x,rift(x)-39);
      bottom.unshift(x,rift(x)+39);
    }
    const crack=[...top,...bottom];
    line('#f5ffff',29,...crack); line('#77a7bf',10,...crack);
    poly('#153553',...crack);
    for(let j=0;j<top.length-2;j+=2) {
      const x=top[j],y=top[j+1];
      poly(j%4?'#438da5':'#5cb2c6',x,y,x+10,top[j+3],x+7,y+18+r()*27);
    }
    for(let j=0;j<1850;j++) {
      const x=width*r(),y=height*r();
      if(Trail.ellipse(x,y)<1 || Trail.onRoad(x,y) || (x>1180 && x<2570 && abs(y-1190)<50)) continue;
      if(j%3===0) boulder(x,y,7+r()*17);
      else {
        oval('#7395a85a',x+7,y,12,4);
        for(let k=-2;k<3;k++) line(k%2?'#947b54':'#baa478',1.5,x+k*2,y,x+k*6,y-5-14*r());
      }
    }
    for(const {x,y,type,size} of Trail.scenery) {
      if(type==='tree') {
        at(x,y,()=>{
          poly('#446e9257',-30,-4,19,-9,95,26,75,29,140,54,126,60,190,91,77,64,93,62,15,44,36,38,-11,27);
          oval('#40678d42',0,6,50,21);
        },size/166);
      } else oval('#48628660',x+size*.2,y+6,size*.57,size*.21);
    }
  });
  function snowfield(s) {
    const x=s.x-anchor,y=s.y-base;
    rect('#84a8be',x-1,y-1,W+2,H+2);
    if(x<0 || y<0 || x+W>width || y+H>height) {
      for(let j=floor(y/79);j<(y+H)/79+2;j++) for(let i=floor(x/133);i<(x+W)/133+2;i++) {
        const u=i*133+sin(j*13+i*75)*34,v=j*79+cos(j*17+i*12)*25;
        if(u<0 || u>width || v<0 || v>height) boulder(u,v,202+43*sin(j+i*14));
      }
      rect('#7495b497',x,y,W,H);
    }
    // A border of low, inaccessible crags rings the playable basin.
    c.drawImage(land,0,0,width,height);
    c.globalAlpha=.38;
    rect(stipple,x,y,W,H);
    c.globalAlpha=1;
    for(const bx of Trail.bridges) {
      const y=Trail.rift(bx);
      at(bx,y,()=>{
        const open=s.bridges[Trail.bridges.indexOf(bx)];
        if(open) {
          for(let i=-6;i<=6;i++) {
            rect('#543523',-47,i*11-6,94,11);
            rect(i%2?'#b07748':'#c68a51',-46,i*11-6,92,9);
            rect('#f2bf81',-45,i*11-6,90,2);
          }
          for(const d of [-1,1]) line('#563d31',4,d*46,-90,d*46,49);
        }
        for(const d of [-1,1]) for(const side of [-1,1]) {
          rect('#483122',side*46-6,d*69-28,12,31);
          rect('#ffedbe',side*46-6,d*69-29,12,4);
          if(!open && side<0) {
            oval('#974222',-46,d*69-18,14); oval('#ffe6a4',-46,d*69-18,9);
            line('#493427',4,-52,d*69-22,-39,d*69-13);
          }
        }
      });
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
    c.fillStyle=on?'#a7ffe4':'#ffd389';c.font='bold 15px monospace';c.textAlign='center';c.fillText('0'+n,0,-39);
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
      c.save(); c.translate(0,y); c.rotate(j ? .13 : -.15); if(j) c.scale(-1,1);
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
  function timber(t) {
    glow(0,-20,48+sin(t*3)*8,'#ffd33980');
    for (const [x,y] of [[-19,-9],[0,-9],[19,-9],[-10,-24],[10,-24],[0,-39]]) {
      oval('#562f22',x,y,10);oval('#efa958',x-1,y-1,7);oval('#985029',x-1,y-1,3);
    }
    const y=-64+sin(4*t)*5;
    poly('#eb8338',-9,y+1,0,y-10,9,y+1,0,y+10);
    poly('#fff1ac',-6,y,0,y-7,6,y,0,y+7);
  }
  function car(moving,s) {
    at(0,-172,()=>{
      line('#202c37',6,0,0,0,45);
      oval('#202c37',0,0,11); oval('#ad8966',0,0,5);
      poly('#742e24',-61,50,-50,36,50,36,61,50,61,127,51,140,-50,140,-61,127);
      rect('#d24f21',-58,46,116,82);rect('#ffc253',-58,109,116,7);
      rect('#ffe6ca',-54,37,108,5);
      rect('#1b3f50',-51,52,102,50);
      for(let j=-48;j<50;j+=34) poly('#6eacb9',j,55,j+29,55,j+29,70,j,95);
      if(moving) {
        at(-16,122,()=>hiker(0,{...s,grounded:true,vx:0,facing:1}),.73);
        if(s.dog) at(20,105,()=>dog(0,false),.85);
      }
      rect('#dc5725',-54,103,108,6);
      for(const dx of [-15,16]) rect('#702d24',dx,50,4,54);
    },.8);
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
  function verticalHiker(t,s) {
    const front=s.vertical>0;
    const f=s.grounded?sin(s.step)*min(1,abs(s.vy)/135):.8;
    const bob=-abs(f)*4+sin(t*3);
    const ink='#132935';
    c.lineCap='round';
    for(const d of [-1,1]) {
      const foot=-4+f*d*7;
      line(ink,14,d*8,-33,d*10,foot);
      line('#83422a',12,d*10,foot-6,d*10,foot);
      line('#142431',5,d*10-5,foot,d*10+5,foot);
      line('#feaf50',2,d*10-3,foot-7,d*10+3,foot-7);
      const hand=-38+bob-f*d*8;
      line(ink,3,d*23,hand-8,d*31,hand+39);
      line('#94361c',16,d*12,-57+bob,d*21,hand);
      line('#ff8227',12,d*12,-57+bob,d*21,hand);
      oval(ink,d*21,hand+2,7,8);
    }
    c.translate(0,bob);
    oval('#953518',0,-44,20,24);
    rect('#ce3e18',-17,-60,34,34);
    rect('#ff7021',-15,-60,28,31);
    line('#ffb840',3,-13,-55,-13,-36);
    line(ink,3,0,-62,0,-28);
    line('#4b3828',5,-13,-60,-8,-43,8,-43,13,-60);
    oval('#b82c13',0,-63,19,9);
    poly('#ee481d',-7,-65,-26,-61,-41,-67+sin(t*4)*5,-37,-54+sin(t*4)*5,-17,-54,0,-58);
    oval('#432b23',0,-74,17,16);
    if(front) {
      oval('#ffb66d',0,-74,14,12);
      line(ink,9,-15,-76,15,-76);
      for(const d of [-1,1]) line('#ffdd87',3,d*5,-77,d*10,-77);
      oval('#693629',0,-68,5,1.7);
    }
    oval('#ec531e',0,-85,18,13);
    oval('#ff9a2d',-4,-88,13,9);
    line('#943b1b',6,-17,-82,17,-82);
    line('#ffb938',3,-16,-84,12,-84);
    if(!front) {
      rect(ink,-17,-62,34,37);
      rect('#925934',-14,-58,28,29);
      rect('#dd9144',-14,-57,28,9);
      rect('#5b3929',-10,-43,20,13);
      rect('#bd8340',-9,-43,18,9);
      line(ink,14,-15,-64,15,-64);
      line('#568789',10,-15,-65,15,-65);
      line('#a5cdbe',2,-15,-68,13,-68);
      for(const d of [-1,1]) line(ink,3,d*10,-70,d*10,-59);
    }
  }
  function label(value,x,y,color='#ffdc94') {
    c.textAlign='center'; c.font='bold 17px system-ui';
    const w=c.measureText(value).width+26;
    c.beginPath(); c.roundRect(x-w/2,y-17,w,31,10);
    c.fillStyle='#112f41ec'; c.fill();
    c.fillStyle=color; c.fillText(value,x,y+5);
  }
  function clue(t,p) {
    if(p.index===4) at(0,0,()=>dog(t,false),1.35);
    else {
      for(let i=0;i<4;i++) oval('#627a85aa',-50+i*12,(i%2)*9,5,8);
      rect('#543123',-23,-28,46,30);rect('#b46832',-21,-25,42,24);
      poly('#fffae7',-26,-24,-21,-33,-5,-35,22,-31,25,-24,16,-21,-1,-25,-15,-20);
      for(const d of [-1,1]) rect('#443028',d*14-2,-25,5,25);
      rect('#ffda77',-4,-16,8,8);
    }
    const y=(p.index===4?-83:-66)+sin(3*t)*4;
    oval('#173347',0,y,18); oval('#ffc067',0,y,15);
    c.fillStyle='#173347'; c.font='bold 22px system-ui';c.textAlign='center';c.fillText('?',0,y+8);
  }
  function prop(t,s,p) {
    const {x,y,type,index,size,variant}=p;
    const overlap=y>s.y && y-s.y<size && abs(x-s.x)<size*.43;
    if(type==='tree') {
      if(overlap) c.globalAlpha=.32;
      c.drawImage(spruces[variant],x-size*.38,y-size,size*.76,size);
      c.globalAlpha=1;
      return;
    }
    if(type==='rock') {
      if(overlap) c.globalAlpha=.48;
      boulder(x,y+size*.18,size);
      c.globalAlpha=1;
      return;
    }
    at(x,y,()=>{
      if(type==='flag') return marker(t);
      if(type==='sign') return at(0,0,()=>forkSign(t),.85);
      if(type==='bridge') return;
      if(type==='player') {
        oval('#36527389',0,3,27,10);
        if(s.jump) c.translate(0,-52*sin(PI*s.jump/.68));
        if(s.vertical) verticalHiker(t,s); else hiker(t,s);
        return;
      }
      if(type==='dog') {
        oval('#375c7444',0,2,26,9);
        c.scale(s.facing,1); dog(t,Math.hypot(s.vx,s.vy)>10); return;
      }
      if(type==='car') return car(!!s.ride,s);
      if(type==='lift') {
        line('#234054',9,-27,0,-6,-172,7,-172,27,0);
        for(let i=0;i<4;i++) line('#234054',5,-25+i*5,-42*i,20-i*5,-42*i-42);
        rect('#a74327',-46,-175,92,10); rect('#fff2d2',-46,-178,92,4);
        label('缆车',0,-209);
        return;
      }
      if(!['tower','hut','camp'].includes(type) && !Trail.available(s,p)) return;
      if(y>s.y && y-s.y<180 && abs(x-s.x)<(type==='hut'?145:type==='camp'?111:44)) c.globalAlpha=.48;
      const w=type==='hut'?140:type==='camp'?110:type==='tower'?55:31;
      oval('#30556f5c',w*.24,3,w*1.28,w*.26);
      if(type==='camp') at(0,0,()=>camp(t),.71);
      if(type==='hut') { hut(t,true); label('白塔山屋',0,-233); }
      if(type==='wood') timber(t);
      if(type==='tower') {
        const on=s.order.includes(index);
        radio(t,on,index); label((on?'✓ ':'')+stops[index].name,0,-222,on?'#84f3ce':'#ffdc94');
      }
      if(type==='event') clue(t,p);
    });
  }
  const objects=[...Trail.scenery,...Trail.points.filter(p=>p.type!=='camp'),
    {type:'camp',x:1632,y:2345},{type:'sign',x:1887,y:2385},
    ...Trail.flags.map(([x,y])=>({type:'flag',x,y}))];
  for(let x=1180;x<=2570;x+=180) for(const d of [-1,1]) {
    if(!Trail.bridges.some(b=>abs(x-b)<95)) objects.push({x,y:Trail.rift(x)+d*55,type:'flag'});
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
  // Both charts share one north-up terrain layer and one persistent fog mask.
  const chartScale=.25;
  const atlas=surface(width*chartScale,height*chartScale,()=>{
    c.scale(chartScale,chartScale);
    c.drawImage(land,0,0,width,height);
    for(const p of Trail.scenery) if(p.type==='tree') {
      poly('#225364ae',p.x-40,p.y+15,p.x,p.y-73,p.x+40,p.y+15);
    }
    c.lineJoin='round';c.lineCap='round';
    for(const road of roads) line('#87512e',36,...road.flat());
    for(const road of roads) line('#ffd381',17,...road.flat());
    for(const x of Trail.bridges) line('#173853',48,x,rift(x)-37,x,rift(x)+37);
    c.setLineDash([32,20]);
    line('#19394a',18,...Trail.cable.flatMap(p=>[p.x,p.y]));
    c.setLineDash([]);
    for(const p of Trail.cable) oval('#234458',p.x,p.y,45);
  });
  const mist=surface(atlas.width,atlas.height,()=>{});
  let mapped=null,stampCount=0;
  const landmarks=[...stops,...Trail.points.filter(p=>p.type==='event')];
  const known=new Set();
  function updateMist(s) {
    if(mapped===s.explored && stampCount===mapped.size) return;
    const old=c;
    c=mist.getContext('2d');
    c.save();
    c.scale(chartScale,chartScale);
    if(mapped!==s.explored) {
      mapped=s.explored;
      stampCount=0;
      known.clear();
      rect(ramp(0,height,'#25465c','#102a40','#244057'),0,0,width,height);
      const r=random(584);
      for(let i=0;i<265;i++) glow(r()*width,r()*height,80+r()*390,i%3?'#a6cadd30':'#07243965');
      rect(stipple,0,0,width,height);
      for(let x=300;x<width;x+=300) line('#d6effa1a',3,x,0,x,height);
      for(let y=300;y<height;y+=300) line('#d6effa1a',3,0,y,width,y);
    }
    // Erase only new patches. Retracing the same path never enlarges its radius.
    c.globalCompositeOperation='destination-out';
    for(const id of Array.from(mapped).slice(stampCount)) {
      const {x,y}=Trail.tileCenter(id);
      const radius=Trail.sight;
      const brush=c.createRadialGradient(x,y,radius*.72,x,y,radius);
      brush.addColorStop(0,'#000');
      brush.addColorStop(1,'#0000');
      oval(brush,x,y,radius);
    }
    stampCount=mapped.size;
    for(const p of landmarks) if(!known.has(p) && Trail.discovered(s,p)) known.add(p);
    c.restore();
    c=old;
  }
  // Route samples are appended as you travel. Keep the geometry across animation frames.
  let routePoints,routePath,drawn;
  function drawTrace(s,small) {
    if(s.trace.length<2) return;
    if(routePoints!==s.trace) {
      routePoints=s.trace;
      routePath=new Path2D();
      routePath.moveTo(...s.trace[0]);
      drawn=1;
    }
    while(drawn<s.trace.length) routePath.lineTo(...s.trace[drawn++]);
    c.save();
    c.lineCap='round'; c.lineJoin='round';
    c.setLineDash(small?[24,49]:[31,59]);
    c.strokeStyle='#fff8ed'; c.lineWidth=small?34:41; c.stroke(routePath);
    c.strokeStyle='#ca2042'; c.lineWidth=small?24:28; c.stroke(routePath);
    c.restore();
  }

  const dialCenter=180, dialRadius=159, dialScale=.34;
  // Invert the exact projection used to render the canvas, including its CSS scaling.
  function mapPoint(canvas,s,small,clientX,clientY) {
    const box=canvas.getBoundingClientRect();
    if(!box.width || !box.height) return null;
    const u=(clientX-box.left)/box.width, v=(clientY-box.top)/box.height;
    if(u<0 || u>1 || v<0 || v>1) return null;
    let x=u*width,y=v*height,scale=box.width/width;
    if(small) {
      const dx=u*canvas.width-dialCenter,dy=v*canvas.height-dialCenter;
      if(Math.hypot(dx,dy)>dialRadius) return null;
      x=s.x+dx/dialScale;
      y=s.y+dy/dialScale;
      scale=box.width/canvas.width*dialScale;
    }
    if(x<0 || x>width || y<0 || y>height) return null;
    const p={x,y};
    // Hit test the visible flag as well as its anchor beneath the player.
    if(s.pin) {
      const flag=flagPosition(s,small);
      if(Trail.distance(p,s.pin)*scale<10 || (flag && Trail.distance(p,flag)*scale<12)) return {remove:true};
    }
    if(Trail.distance(p,s)*scale<7) return {x:s.x,y:s.y};
    return p;
  }
  function flagPosition(s,small) {
    const d=Trail.distance(s,s.pin);
    if(small && d*dialScale>dialRadius-30) return null;
    const radius=small?28/dialScale:108;
    let {x,y}=s.pin;
    // Separate markers at the same spot so the flag and the player both remain visible.
    if(d<radius*2) {
      if(d>10) {
        x=s.x+(x-s.x)*radius*2/d;
        y=s.y+(y-s.y)*radius*2/d;
      } else {
        x=s.x+(s.x>width-3*radius?-1:1)*radius*1.55;
        y=s.y+(s.y<3*radius?1:-1)*radius*1.55;
      }
    }
    if(!small) { x=clamp(x,radius,width-radius); y=clamp(y,radius,height-radius); }
    return {x,y};
  }
  function flagMarker(s,small) {
    const p=flagPosition(s,small);
    if(!p) return;
    const size=small?1/dialScale:108/28;
    line('#0e3849',6*size,s.pin.x,s.pin.y,p.x,p.y);
    at(p.x,p.y,()=>{
      oval('#0d3141',0,0,28);
      oval('#43f1d3',0,0,23);
      line('#0d3141',4,-10,-14,-10,14);
      poly('#0d3141',-10,-13,14,-13,8,-5,14,3,-10,3);
    },size);
  }
  function miniPin(s) {
    const x=(s.pin.x-s.x)*dialScale,y=(s.pin.y-s.y)*dialScale;
    const d=Math.hypot(x,y);
    if(d>dialRadius-30) {
      // Point toward flags that no longer fit on the dial.
      at(0,0,()=>{
        c.rotate(Math.atan2(x,-y));
        const arrow=[0,-156,26,-108,0,-120,-26,-108];
        c.lineJoin='round';
        poly('#45ffdc',...arrow);
        line('#0c3547',7,...arrow,0,-156);
      });
    }
  }
  function chart(s,small) {
    updateMist(s);
    c.drawImage(atlas,0,0,width,height);
    for(const [i,x] of Trail.bridges.entries()) {
      const y=rift(x);
      if(s.bridges[i]) {
        line('#693c22',54,x,y-88,x,y+88);
        line('#f7bf78',29,x,y-88,x,y+88);
      } else {
        for(const d of [-1,1]) oval('#c24e28',x,y+d*68,30);
      }
    }
    c.drawImage(mist,0,0,width,height);
    drawTrace(s,small);
    for(const p of known) {
      const {x,y}=p;
      if(small && (abs(x-s.x)>510 || abs(y-s.y)>510 || Trail.distance(s,p)<104)) continue;
      if(p.type==='event') {
        if(!Trail.available(s,p)) continue;
        oval('#543523',x,y,60);
        oval('#ffc663',x,y,47);
        c.fillStyle='#18334a'; c.textAlign='center'; c.font='bold 82px system-ui';c.fillText('?',x,y+30);
      } else {
        const i=stops.indexOf(p),lit=s.order.includes(i);
        const color=lit?'#75ffcb':i===0?'#fff5d4':'#ffbc54';
        oval('#122e42',x,y,small?65:91);
        oval(color,x,y,small?48:61);
        if(small) {
          if(i===0 || i===4) poly('#18374a',x-32,y+20,x,y-30,x+32,y+20);
          else oval('#18374a',x,y,19);
        } else at(x,y+(i===0?221:-183),()=>label((lit?'✓ ':'')+p.name,0,0,color),6.6);
      }
    }
  }
  function overview(canvas,s) {
    const old=c;
    c=canvas.getContext('2d');
    c.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    chart(s,false);
    if(s.pin) flagMarker(s,false);
    const x=clamp(s.x,95,width-95),y=clamp(s.y,95,height-95);
    oval('#ea533355',x,y,157);oval('#fff',x,y,95);oval('#db3523',x,y,66);
    at(190,225,()=>{
      poly('#122d41',-90,22,0,-193,90,22,0,-22);
      poly('#ffcf80',-65,0,0,-162,65,0,0,-50);
      c.fillStyle='#fff4d8'; c.textAlign='center';c.font='bold 99px system-ui';c.fillText('北',0,116);
    });
    c=old;
  }
  function minimap(canvas,s) {
    const old=c;
    c=canvas.getContext('2d');
    // A fixed 360px backing store remains sharp on high-density phone screens.
    c.setTransform(1,0,0,1,dialCenter,dialCenter);
    rect('#102839',-180,-180,360,360);
    c.save();
    c.beginPath(); c.arc(0,0,dialRadius,0,PI*2); c.clip();
    rect('#4c6271',-160,-160,320,320);
    c.scale(dialScale,dialScale);
    c.translate(-s.x,-s.y);
    chart(s,true);
    if(s.pin) flagMarker(s,true);
    c.restore();
    if(s.pin) miniPin(s);
    c.strokeStyle='#ffedc18c'; c.lineWidth=2;
    c.beginPath(); c.arc(0,0,dialRadius,0,PI*2); c.stroke();
    for(let i=1;i<36;i++) {
      at(0,0,()=>{
        c.rotate(i*PI/18);
        line(i%9?'#e0edec8c':'#ffd58c',i%9?2:5,0,-174,0,i%3?-168:-161);
      });
    }
    oval('#102839',0,-154,23);
    c.fillStyle='#ffce77';c.textAlign='center';c.font='bold 31px system-ui';c.fillText('N',0,-144);
    let angle=Math.atan2(s.vertical?0:s.facing,-s.vertical);
    if(s.ride) {
      const {x,y}=Trail.cable[1-s.ride.from];
      angle=Math.atan2(x-s.x,s.y-y);
    } else if(Math.hypot(s.vx,s.vy)>1) angle=Math.atan2(s.vx,-s.vy);
    at(0,0,()=>{
      c.rotate(angle);
      oval('#702f2060',0,0,36);
      poly('#fff',-22,-8,0,-47,22,-8);
      oval('#fff',0,0,26);
      poly('#d93820',-14,-9,0,-34,14,-9);
      oval('#d93820',0,0,19);
      oval('#fff0d1',0,0,6);
    });
    c=old;
  }
  // Invert the camera in CSS pixels, before the canvas device-pixel-ratio transform.
  function scenePoint(s,clientX,clientY) {
    const box=canvas.getBoundingClientRect();
    const dx=(clientX-box.left)*W/box.width-anchor;
    const dy=(clientY-box.top)*H/box.height-base;
    const lift=s.jump?52*sin(PI*s.jump/.68):0;
    if(abs(dx)<max(30,16/scale) && dy>=-105-lift && dy<=20) return null;
    const x=s.x+dx,y=s.y+dy;
    // Touching a raised icon or tower label should take the hiker to its base.
    const sizes={event:[45,105],wood:[40,80],tower:[64,240],lift:[58,230],hut:[132,254],bridge:[36,48]};
    for(const p of Trail.points) {
      if(!Trail.available(s,p)) continue;
      const [w,h]=sizes[p.type];
      if(abs(p.x-x)>w || y>p.y+15 || y<p.y-h) continue;
      if(p.type==='bridge') return {x:Trail.bridges[p.index],y:p.y};
      const side=s.x<=p.x?-1:1;
      return {x:p.x+side*72,y:p.y+30};
    }
    return {x,y};
  }
  function destination(s,t) {
    const points=s.walk.path, goal=points.at(-1);
    c.save();
    c.lineCap='round';
    c.setLineDash([1,16/scale]);
    const path=[s.x,s.y,...points.flatMap(p=>[p.x,p.y])];
    line('#154359a6',5/scale,...path);
    line('#fff9dc',2.5/scale,...path);
    c.setLineDash([]);
    at(goal.x,goal.y,()=>{
      const r=13+sin(t*6)*2;
      oval('#143a4c88',0,0,r+2);
      c.beginPath(); c.arc(0,0,r,0,2*PI);
      c.strokeStyle='#fff3c9'; c.lineWidth=2.5; c.stroke();
      oval('#ffb34c',0,0,5);
    },1/scale);
    c.restore();
  }
  function draw(s,elapsed,dt) {
    const t=reduced?0:elapsed;
    c.setTransform(scale*ratio,0,0,scale*ratio,0,0);
    c.save();
    c.translate(anchor-s.x,base-s.y);
    snowfield(s);
    const [a,b]=Trail.cable;
    line('#1b3a4a',4,a.x,a.y-172,b.x,b.y-172);
    if(s.grounded && !s.ride && (!xy.length || Trail.distance(s,xy.at(-1))>26)) {
      xy.push({x:s.x,y:s.y,angle:Math.atan2(s.vy,s.vx)});
      if(xy.length>26) xy.shift();
    }
    xy.forEach((p,i)=>at(p.x,p.y,()=>{
      c.rotate(p.angle); oval('#4360767a',0,i%2?-6:6,7,3.8);
    }));
    if(s.walk) destination(s,t);
    const visible=objects.filter(p=>abs(p.x-s.x)<W*.5+205 && p.y>s.y-base-80 && p.y<s.y+H-base+285);
    if(!s.ride) {
      visible.push({type:'player',x:s.x,y:s.y});
      if(s.dog) {
        const p=xy.at(-3);
        visible.push({type:'dog',x:p?.x??s.x-s.facing*58,y:p?.y??s.y+18});
      }
    }
    const carPos=s.ride?s:Trail.distance(s,a)<Trail.distance(s,b)?a:b;
    visible.push({type:'car',x:carPos.x,y:carPos.y});
    visible.sort((a,b)=>a.y-b.y);
    for(const p of visible) prop(t,s,p);
    c.restore();
    atmosphere(s,dt);
    flakes(t,s);
  }
  return { draw, resize, campScene, minimap, overview, mapPoint, scenePoint, clearTracks() { xy.length=0; }, reset() { xy.length=0; fog=storm=snow=0; } };
}
