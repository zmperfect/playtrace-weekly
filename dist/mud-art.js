"use strict";

function mudJumpSky(c,w,h,d,t) {
  if (!(w>0&&h>0)) return
  const H=500, W=w*H/h, sun=W*.756, sy=143, move=d*H/h
  c.save(); c.scale(h/H,h/H)
  const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
  const poly=(color,...p)=>{c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
  const disc=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,6.284);c.fill()}
  const grad=(y,yy,...colors)=>{const g=c.createLinearGradient(0,y,0,yy);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
  const stamp=(x,y,sx,sy,fn)=>{c.save();c.translate(x,y);c.scale(sx,sy);fn();c.restore()}
  let periodNow=0
  const bank=(color,...p)=>{for(let i=0;i<p.length;i+=2){if(p[i]===0)p[i]=-1;else if(p[i]===periodNow)p[i]+=1}poly(color,...p)}
  function layer(period,offset,draw) {
    periodNow=period
    const dx=((offset%period)+period)%period
    for(let x=-dx;x<W;x+=period){c.save();c.translate(x,0);draw();c.restore()}
  }
  fill(grad(0,288,'#137fb1','#30bed0','#8ce3dc','#fff0b8'),0,0,W,H)
  const glow=c.createRadialGradient(sun,sy,18,sun,sy,200)
  glow.addColorStop(0,'#fff199e8');glow.addColorStop(.44,'#ffe69065');glow.addColorStop(1,'#ffe99000')
  fill(glow,sun-200,0,400,340)
  disc('#fff4aa32',sun,sy,71);disc('#ffeda15e',sun,sy,57);disc(grad(100,185,'#fffbaf','#ffcc54'),sun,sy,43)
  const cloud=()=> {
    poly('#fff9dbac',0,0,16,-3,29,-12,51,-14,71,-31,94,-35,113,-30,136,-14,163,-12,177,-5,209,-3,238,1,100,3)
    poly('#fffef0ce',28,-11,51,-14,71,-31,94,-35,113,-30,126,-21,100,-28,73,-22,60,-12)
    poly('#defbf0b3',36,8,110,5,182,7,104,10)
  }
  layer(1170,move*.009+t*2.3,()=>{
    stamp(17,117,.77,.89,cloud);stamp(289,182,.65,.58,cloud);stamp(620,95,.47,.37,cloud)
    stamp(872,166,1.14,.8,cloud)
    for(let i=0;i<16;i++) {
      const x=(i*271+119)%984,y=85+(i*61)%121
      poly('#ffffff7a',x,y,x+44,y-1.6,x+74+i*4,y,x+26,y+1)
    }
  })
  for(let i=0;i<4;i++){
    const x=sun-123-i*15-15*Math.sin(t*.09),y=128+(i===2?5:i===1?-5:i*2)+Math.sin(t*.9+i)*1.8
    poly('#34636f',x-6,y-2,x-2,y-1.7,x,y,x+3,y-2,x+7,y-2.5,x,y+1.5)
  }
  layer(1240,move*.025,()=>{
    bank(grad(142,268,'#82a9af','#cad5ad'),0,222,69,200,104,172,124,185,176,148,205,166,219,166,298,213,352,191,418,219,519,168,551,191,571,187,679,233,764,207,836,216,940,170,977,190,1009,177,1117,224,1180,205,1240,222,1240,325,0,325)
    poly('#e8dba070',176,148,205,166,219,166,298,213,233,194,226,200,186,168,158,174)
    poly('#f9df9e70',519,168,551,191,571,187,622,209,556,198,548,201)
    poly('#ffdd9d6b',940,170,977,190,1009,177,1060,199,1007,190,981,201)
    bank(grad(196,298,'#628999','#b2aea1'),0,242,78,224,108,228,168,213,206,227,287,188,340,211,371,208,468,247,584,218,649,227,730,201,763,207,800,196,915,234,980,229,1068,212,1148,221,1240,242,1240,331,0,331)
  })
  // Broken caprock, sediment bands and narrow, sunlit faces.
  function mesa(x,y,width,height,p) {
    c.save();c.translate(x,y);c.scale(width/100,height/100)
    poly(p[0],-50,0,-32,-19,-28,-34,-21,-40,-17,-83,-20,-86,-17,-97,-4,-100,18,-99,21,-93,19,-81,16,-80,23,-42,32,-35,35,-21,50,0)
    poly(p[1],-15,-93,17,-98,20,-89,18,-79,15,-78,23,-42,32,-35,34,-21,49,-1,-2,-2,-8,-27,-6,-54,-12,-59,-10,-84)
    poly(p[2],-15,-95,8,-97,4,-81,8,-51,-1,-33,-8,-29,-6,-56,-12,-59,-10,-80)
    poly(p[3],-18,-94,-17,-98,12,-100,19,-98,21,-93,3,-93,-8,-91)
    poly(p[3],11,-91,18,-94,17,-81,13,-80,19,-45,11,-52)
    poly(p[0],-12,-70,17,-75,18,-71,-10,-65)
    poly(p[2],-24,-37,3,-40,21,-45,24,-39,1,-35)
    poly(p[2],-44,-4,-22,-27,0,-26,23,-36,35,-24,17,-25,7,-21)
    poly(p[3],2,-27,23,-36,32,-32,19,-32)
    poly(p[0],-49,0,-25,-16,-10,-12,3,-24,11,-5,27,-17,50,0)
    c.restore()
  }
  function bluff(x,y,width,height,p){
    stamp(x-width/2,y,width/120,height/100,()=>{
      poly(p[0],0,0,11,-19,17,-50,23,-51,25,-73,44,-77,46,-95,60,-97,60,-89,65,-89,66,-98,88,-100,92,-87,88,-81,94,-47,103,-45,106,-23,120,0)
      poly(p[1],32,-69,41,-72,39,-44,45,-33,36,-31,29,-18,27,-39)
      poly(p[1],53,-90,60,-91,63,-42,53,-28,46,-23,51,-63)
      poly(p[1],69,-94,88,-96,90,-86,86,-82,93,-46,80,-49,86,-27,67,-20,61,-30,71,-62)
      poly(p[2],83,-92,90,-96,90,-85,87,-82,94,-46,102,-44,103,-30,85,-34,81,-44)
      poly(p[2],21,-47,32,-48,30,-43,18,-39)
      poly(p[3],45,-95,60,-97,60,-93,47,-92)
      poly(p[3],24,-73,44,-77,43,-73,26,-69)
      poly(p[3],65,-98,88,-100,89,-96,68,-94)
      poly(p[0],54,-64,87,-71,88,-66,51,-60)
      poly(p[1],1,0,25,-28,31,-17,53,-30,52,-19,73,-33,98,-26,107,-20,120,0)
      poly(p[2],20,0,46,-23,42,-12,74,-29,88,-16,106,-20,106,-11,95,-7)
      poly(p[3],52,-11,76,-27,83,-19,75,-23)
    })
  }
  const far=['#b07977','#d98166','#eba069','#ffd28b'], mid=['#91485a','#d75a3e','#eb7742','#ffaf58']
  layer(1270,move*.055,()=>{
    bank('#ac7068',0,286,103,251,197,268,301,244,464,279,581,271,758,243,931,261,1106,243,1270,286,1270,328,0,328)
    mesa(122,298,240,89,far);mesa(358,308,197,99,far);mesa(277,302,59,62,far)
    bluff(562,298,231,101,far);mesa(819,293,100,71,far);bluff(1100,290,319,109,far)
    bank('#d48a60',0,296,95,270,286,280,331,265,467,288,686,266,760,273,903,264,1002,281,1162,261,1270,296,1270,329,0,329)
  })
  fill(grad(270,331,'#ffd99600','#ffcf8775'),0,269,W,61)
  layer(1180,move*.108,()=>{
    bluff(113,328,219,174,mid);mesa(226,329,80,113,mid);bluff(307,322,118,53,mid)
    mesa(646,321,157,139,mid);bluff(724,323,86,96,mid);mesa(995,325,336,134,mid);bluff(1094,326,157,107,mid)
    bank('#9d4350',0,292,70,265,125,301,209,282,256,292,303,289,415,320,578,314,670,283,739,301,891,278,985,286,1095,266,1180,292,1180,334,0,334)
    bank('#eb7843',0,307,59,271,36,300,93,294,129,306,212,287,171,305,281,303,379,322,0,324)
    poly('#ce6442',569,320,689,291,764,309,879,289,1065,278,892,300,1180,310,1180,325)
    bank('#ffbb6e',0,314,121,310,234,318,368,315,509,323,717,315,910,310,1180,314,1180,330,0,330)
  })
  fill(grad(321,389,'#84e1cc','#30b2af','#206f83'),0,321,W,179)
  layer(990,move*.168,()=>{
    bank('#3d7379',0,321,175,321,307,327,182,331,207,334,0,337)
    poly('#417f7e',570,321,990,321,990,337,793,333,871,329)
    for(let i=0;i<45;i++){
      const u=(107*i+102)%916,v=324+(31*i)%37
      poly(i%3?'#b8f3ceab':'#ffedaaa1',u,v,u+23,v-1.15,u+38+i*.6,v)
    }
  })
  function cactus(x,y,k) {
    stamp(x,y,k,k,()=>{
      poly('#154754',-5,0,-6,-22,-15,-23,-19,-28,-19,-44,-16,-47,-13,-45,-12,-32,-6,-31,-6,-64,-3,-69,2,-69,5,-66,6,-42,12,-44,13,-54,16,-57,20,-54,20,-40,16,-36,6,-35,5,0)
      poly('#3d8172',0,-69,4,-67,5,-41,11,-42,4,-39,2,0,0,0)
      poly('#88aa70',15,-55,17,-57,20,-54,19,-41,15,-37,17,-42)
      poly('#88aa70',-18,-44,-16,-47,-13,-45,-12,-32,-15,-34)
    })
  }
  layer(1080,move*.288,()=>{
    bank('#a54237',0,348,122,331,201,344,305,357,455,362,554,347,609,342,694,355,810,346,898,317,991,327,1080,348,1080,500,0,500)
    bank('#542f43',0,353,132,338,190,348,280,364,421,364,561,352,604,351,718,360,839,343,905,325,1080,353,1080,500,0,500)
    cactus(84,352,.89);cactus(114,348,.46);cactus(589,357,.53);cactus(898,336,1.18);cactus(934,343,.6)
    for(let i=0;i<30;i++) {
      const x=(i*137)%1038+16,y=369-(i%9)
      poly('#204951',x-16,y,x-14,y-8,x-9,y-6,x-7,y-13,x,y-14,x+5,y-7,x+12,y-9,x+16,y)
    }
    bank('#273949',0,365,110,345,259,364,484,367,613,352,735,369,903,332,978,344,1080,365,1080,500,0,500)
  })
  c.restore()
}

function mudJumpCar(c,s={}) {
  const N="#101f3b", D="#293b57", Y="#ffbd19", W="#fff7c5", A="#ff7521", T="#33d9eb";
  const tau=Math.PI*2, spin=s.spin||0, tilt=s.tilt||0, boost=s.boost||0;
  const dy=10*(s.compression||0)-6*(s.lift||0);
  const fill=(col,edge,w)=>{if(col){c.fillStyle=col;c.fill()}if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}};
  function path(a,col,edge,w=2,closed=true) {
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(closed)c.closePath();fill(col,edge,w);
  }
  const line=(a,col,w=2)=>path(a,null,col,w,false);
  function dot(x,y,r,col,edge,w=2){c.beginPath();c.arc(x,y,r,0,tau);fill(col,edge,w)}
  function box(x,y,w,h,r,col,edge,l=2){c.beginPath();c.roundRect(x,y,w,h,r);fill(col,edge,l)}
  function shine(x,y,r,a,b,col,w){c.beginPath();c.arc(x,y,r,a,b);fill(null,col,w)}
  c.save();c.lineJoin="round";c.lineCap="round";
  // Articulated suspension, anchored on the chassis and the fixed axle assembly.
  for(const dir of [-1,1]){
    line([dir*10,-11+dy,dir*40,4,dir*57,0],N,8);
    line([dir*10,-12+dy,dir*40,3,dir*57,-1],"#7c93a2",2);
  }
  c.save();c.translate(0,dy);c.rotate(tilt);
  if(boost>0){
    const b=boost*(.95+.05*Math.sin(spin*3));
    c.save();c.translate(-87,-15);c.scale(b,.55+.45*b);
    path([3,-6,-17,-11,-11,-6,-42,-8,-32,-4,-61,1,-29,4,-39,10,-13,6,-17,10,2,6],"#ff5527");
    path([0,-5,-23,-6,-17,-3,-48,1,-19,3,-26,7,1,5],"#ffcc21");
    path([0,-3,-14,-3,-10,-1,-31,1,-11,2,0,4],"#ffffe4");c.restore();
  }
  box(-91,-21,21,12,3,"#7387a0",N,3);
  box(-94,-20,6,11,2,boost?"#ffcb54":"#455570",N,2);
  // Tubular bed bars and compact cab.
  line([-82,-40,-42,-64,-24,-63],N,8);line([-82,-41,-42,-65,-24,-64],"#637896",2.4);
  line([-58,-41,-55,-57,-38,-43],N,4);
  path([-44,-41,-33,-67,-25,-71,11,-71,20,-66,40,-41],Y,N,4);
  path([-38,-42,-29,-65,9,-65,27,-42],"#12618a",N,3);
  path([-34,-45,-27,-63,6,-63,22,-45],"#1aaccf");
  path([-23,-63,6,-63,14,-54,-30,-49],T);
  path([-8,-63,1,-63,-15,-45,-24,-45],"#8cffff");
  path([6,-62,9,-59,-4,-45,-8,-45],"#cbffff");
  line([-17,-63,-20,-45],N,3.5);
  path([14,-65,19,-64,36,-43,30,-43],"#86f7ff",N,2);
  line([-25,-69,9,-69,16,-66],W,2.5);
  line([-36,-71,14,-71,20,-68],N,3);
  line([-24,-68,9,-68],"#ffcf3c",2.25);
  for(const x of [-21,-10,1,12]){box(x-4,-79,9,8,3,W,N,2.5);line([x-1,-76,x+2,-76],"#ffffff",2)}
  // Flared arches with inset black wheel wells.
  path([-87,-43,-39,-44,33,-44,70,-41,84,-35,88,-19,81,-13,25,-8,21,-2,-21,-2,-26,-10,-85,-16,-89,-27],N,N,4);
  for(const dir of [-1,1]){
    const x=dir*57;
    c.beginPath();c.arc(x,-1,33,Math.PI,2*Math.PI);fill("#152339",N,4);
  }
  path([-88,-43,34,-44,69,-41,84,-35,86,-24,79,-22,65,-33,52,-35,38,-30,26,-14,22,-4,-22,-4,-29,-20,-41,-31,-57,-35,-70,-31,-83,-20,-88,-26],Y,N,3);
  path([-24,-22,24,-36,23,-7,18,-4,-21,-4],A);
  path([-86,-37,-42,-39,-29,-30,-11,-6,-21,-6,-43,-30,-66,-34,-83,-24],"#f54d31");
  path([-42,-42,-34,-42,-8,-6,-14,-6],"#fffbda");
  path([-29,-41,-22,-41,-9,-23,-16,-23],N);
  path([-23,-27,-18,-38,19,-38,22,-31,17,-8,-18,-8],"#183053");
  path([-24,-13,16,-38,21,-38,20,-31,-15,-8,-21,-8],"#155776");
  path([31,-42,69,-39,80,-34,46,-36,29,-18],A);
  path([28,-40,45,-40,32,-34,23,-23],T);
  line([-85,-41,-39,-41,30,-42,67,-39],W,2.6);
  line([-21,-3,21,-3],N,4);line([-18,-5,18,-5],"#ff9e1c",2);
  // Outlined race number, drawn as vectors to keep it legible at small scale.
  c.save();c.transform(1,0,-.16,1,-3.6,-23);
  const num=[[-12,-10,-6,-10,-3,-7,-3,7,-6,10,-12,10,-15,7,-15,-7,-12,-10],[2,-10,15,-10,7,10]];
  for(const [color,width] of [[N,8],["#fffdf4",4.6]])for(const a of num)line(a,color,width);
  c.restore();
  box(19,-49,11,7,2,N,N,1.5);box(22,-48,7,3,1,T);
  box(-91,-40,7,13,2,"#ff3e39",N,2.5);box(-90,-38,4,4,1,"#ffc290");
  path([73,-36,84,-35,86,-28,79,-28],Y,N,2.5);
  box(81,-25,10,15,2,D,N,3);line([84,-21,89,-21],"#8f9eac",2);
  for(const dir of [-1,1]){
    const x=57*dir;
    c.save();c.translate(0,-Math.max(0,dy+tilt*x-5));
    shine(x,0,34,3.41,6.02,N,9);shine(x,-1,34,3.45,5.99,"#f58915",5.8);
    shine(x,-2,34,4.05,5.94,"#ffda4e",3.7);shine(x,-2,35,4.60,5.27,"#fff4a0",1.4);
    if(dir===1){path([74,-29,85,-27,86,-22,80,-22],W,N,1.5);line([77,-27,83,-26],"white",1.8)}
    c.restore();
    const ax=dir*41,ay=-31,dx=dir*28-ax,dd=-4-dy-dir*28*tilt-ay,L=Math.hypot(dx,dd);
    c.save();c.translate(ax,ay);c.rotate(-Math.atan2(dx,dd));
    box(-3,0,6,L,2,"#b8e7e9",N,2);
    const spring=[];for(let i=0;i<10;i++)spring.push(i%2?5:-5,2+(L-4)*i/9);
    line(spring,N,5);line(spring,"#ff3235",3.2);
    for(let i=0;i<5;i++)line([1,2+(L-4)*(2*i+.7)/9,3.2,2+(L-4)*(2*i+.85)/9],"#ffae73",1.25);
    dot(0,L,3,"#879aad",N,1.5);c.restore();
  }
  c.restore();
  for(const x of [-57,57]){
    c.save();c.translate(x,0);dot(0,0,23.25,"#223049",N,2.9);
    c.save();c.rotate(spin);c.fillStyle=N;
    for(let i=0;i<16;i++){c.fillRect(-3.55,-26.75,7.1,4.9);c.rotate(tau/16)}
    c.fillStyle="#37435e";
    for(let i=0;i<16;i++){c.fillRect(-2.6,-25.25,4.9,1.4);c.rotate(tau/16)}
    c.restore();shine(0,0,21.5,3.8,6.22,"#50617a",2);shine(0,0,19,.45,2.7,N,2);
    dot(0,0,15.1,"#d3e0e6",N,2.6);dot(0,0,12.2,N);shine(0,0,13.9,4.1,6.1,"white",1.2);
    c.rotate(spin);for(let i=0;i<5;i++){path([-2,0,-3,-12,3,-12,2,0],"#94afbf");c.rotate(tau/5)}
    dot(0,0,6.5,Y,N,2);dot(0,0,2.6,N);c.restore();
  }
  c.restore();
}
