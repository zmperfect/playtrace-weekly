"use strict";

// Camera, suspension and particles only observe the fixed-step simulation.
function mudRaceScene(canvas, reduced) {
  const c=canvas.getContext("2d");
  const {length,terrain,clamp}=mudRace;
  const ink="#15213a", cream="#fff6cf";
  let width=1,height=1,ratio=1,zoom=1,drift=0,clock=0,particles=[],dustTime=0;
  function size() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    width=w; height=h;
    ratio=Math.min(window.devicePixelRatio||1,2,1440/w,840/h);
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
  }
  function rect(color,x,y,w,h) {
    c.fillStyle=color; c.fillRect(x,y,w,h);
  }
  function line(color,w,...points) {
    c.strokeStyle=color; c.lineWidth=w; c.beginPath(); c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  function poly(color,...points) {
    c.fillStyle=color; c.beginPath(); c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fill();
  }
  function oval(color,x,y,w,h) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
  }
  function stripe(x,y,w,h) {
    rect(ink,x,y,w,h);
    for (let i=0;i<w/h*2;i++) rect(cream,x+i*h/2,y+(i%2)*h/2,h/2,h/2);
  }
  function sign(x,y) {
    c.save(); c.translate(x,y); c.rotate(0.048);
    rect(ink,-5,-85,10,85);rect("#9ca6a6",-2,-85,3,82);
    rect(ink,-45,-93,90,50);rect("#ffca33",-42,-90,84,44);
    rect("#fff28c",-40,-88,80,3);
    for (let j=-34;j<25;j+=25) poly(ink,j,-84,j+12,-84,j+25,-68,j+12,-52,j,-52,j+12,-68);
    c.restore();
  }
  function flag(x,y,n) {
    c.save(); c.translate(x,y); c.rotate(-0.09);
    rect(ink,-3,-138,6,138);rect("#ffd081",-2,-137,2,125);
    rect(ink,-3,-5,8,8);
    const a=Math.sin(clock*5+n)*4;
    poly("#e34528",0,-135,75,-135+a,58,-108+a,75,-84+a,0,-84);
    poly("#ff812a",0,-135,75,-135+a,66,-122+a,0,-118);
    stripe(0,-133,20,48);
    poly(cream,28,-126,39,-126,54,-111,39,-95,28,-95,42,-111);
    c.restore();
  }
  function wood(x,y) {
    rect("#412433",x-24,y-47,48,49);
    rect("#eb8838",x-21,y-44,42,42);
    rect("#8a3e28",x-16,y-39,32,32);
    for (let i=-11;i<=10;i+=10) rect("#b85625",x+i,y-37,7,30);
    line("#ffbd50",5,x-18,y-4,x+18,y-41);
    line("#753421",7,x-18,y-39,x+18,y-3);
    line("#ff9c30",5,x-18,y-41,x+18,y-5);
    rect("#ffda76",x-21,y-44,42,3);
    for(const dx of [-19,16]) for(const dy of [-42,-7]) rect("#613137",x+dx,y+dy,3,3);
  }
  function ground(l,r,s) {
    const left=Math.floor(l/10)*10-20,right=r+20;
    // Road, crash barriers, gate flags and the exposed ochre road cut.
    for(let x=Math.floor(l/length)*length;x<r+length;x+=length) {
      if (x+length<l) continue;
      sign(x+260,terrain(x+260));
      if (x+943>l && x+800<r) flag(x+935,terrain(x+935),x);
      for(let i=0;i<7;i++) {
        const a=x+364+i*61, y=terrain(a);
        if(a+61<l||a>r) continue;
        rect("#603343",a+8,y-44,8,55);
        rect("#f4cf85",a+10,y-44,2,38);
        const y2=terrain(a+61);
        line(ink,19,a,y-31,a+61,y2-31);
        line(i%2 ? cream : "#fa5932",11,a,y-32,a+61,y2-32);
      }
      flag(x-176,0,x);
    }
    function layer(color,offset,rough=0) {
      c.beginPath();c.moveTo(left,550);
      for (let x=left;x<right+10;x+=10) c.lineTo(x,terrain(x)+offset+rough*(Math.sin(x*0.059)+Math.cos(x*0.026)));
      c.lineTo(right+10,550);c.fillStyle=color;c.fill();
    }
    layer("#4a2737",-7);
    layer("#ffe096",-4);
    layer("#e28a42",0);
    layer("#ac4c33",12,1.5);
    layer("#853530",21,2);
    layer("#582a36",32,3);
    layer("#36263a",56,5);
    for(let x=Math.floor(l/39)*39;x<r;x+=39) {
      const y=terrain(x),a=Math.sin(x*3),b=Math.cos(x);
      poly("#ffbf62",x,y+4,x+12,y+3,x+22+10*a,y+7,x+11,y+8);
      poly("#713439",x,y+48+10*b,x+8,y+39+10*b,x+33,y+50+10*b,x+26,y+55+10*b);
      rect("#211e34",x,y+80+25*a,12+b*8,4);
      if (x-mudRace.start(x)>844 && x-mudRace.start(x)<989) {
        line("#ffdf61",6,x,y+18,x+13,y+16,x+9,y+28);
      }
    }
    for(let x=mudRace.start(l);x<r+210;x+=length) {
      oval("#4d2731",x,9,212,32);
      oval("#824330",x,4,202,25);
      oval("#a75937",x,1,189,17);
      for(let i=-5;i<=5;i++) {
        const dx=i*34,dy=Math.sin(i*17+clock*3)*2;
        oval("#753530",x+dx,11+dy,17,3);
        oval("#f9ab53",x+dx-5,-3-dy,13,1.6);
        if(i%2===0)oval("#e58341",x+dx+2,14-dy,7,1.8);
      }
    }
    for (const b of s.boxes) {
      if (!b.hit && b.x<r+30 && b.x>l-30)
        for (let j=0;j<b.count;j++) wood(b.x,terrain(b.x)-j*47);
    }
  }
  function spray(x,y,n,type,force=1) {
    const rand=Math.random;
    const colors={
      mud:["#612929","#a44a2a","#753228","#cf6735","#ffae55"],
      wood:["#72332a","#fb9336","#ffc755","#e59a59"],
      dust:["#fff1af","#ffcf82","#eb8f44"],
      fire:["#fff7aa","#ff8c25","#ffdc40","#ffef87"]
    }[type];
    for(let i=0;i<(reduced?n*0.36:n);i++) {
      const wood=type==="wood",light=type==="fire";
      const life=0.27+rand()*0.42;
      particles.push({x:x+rand()*18-9,y,life,max:life,type,
        vx:(wood ? rand()*750-120 : -40-rand()*440)*force,
        vy:-(65+rand()*(light?240:wood?510:370))*force,
        rot:rand()*6,turn:rand()*18-9,
        size:(wood?6:light?2:3)+rand()*(wood?11:light?5:9),
        color:colors[Math.floor(rand()*colors.length)]});
    }
    if (particles.length>164) particles.splice(0,particles.length-164);
  }
  function trigger(s,type,box) {
    if(type==="crate") {
      for(let i=0;i<box.count;i++) spray(box.x,terrain(box.x)-23-47*i,12,"wood");
      particles.push({type:"bonus",x:box.x,y:terrain(box.x)-75,life:0.63,max:0.63,vy:-140,vx:200,text:"+"+100*box.count});
    } else if (type==="perfect" || type==="jump") {
      spray(s.x-55,0,type==="perfect"?40:16,"mud",1.22);
      spray(s.x+40,0,15,"mud");
      spray(s.x-70,-25,28,"fire");
    } else if (type==="splash" || type==="miss" || type==="pit") {
      spray(s.x,0,24,"mud",type==="splash"?1.25:0.8);
    } else if (type==="land") spray(s.x-48,s.y,18,"dust",0.75);
  }
  function advance(s,dt) {
    clock+=dt;
    const speed=clamp(s.v/900);
    const zoomTo=1+(reduced ? 0 : s.charge*0.115-speed*0.245-s.kick*0.06);
    zoom+=(zoomTo-zoom)*(1-Math.exp(-(s.kick?15:6)*dt));
    drift+=(speed-drift)*(1-Math.exp(-6*dt));
    dustTime+=dt;
    if (dustTime>0.039) {
      dustTime=0;
      if (s.charge>0 && s.phase==="pit") spray(s.x-65,0,2,"mud",0.25+s.charge*0.55);
      if (!s.air && s.v>10) spray(s.x-63,s.y,2,s.x-mudRace.start(s.x)<190 ? "mud" : "dust",0.55);
    }
    for (const p of particles) {
      p.life-=dt;
      p.x+=p.vx*dt; p.y+=p.vy*dt;
      if (p.type!=="bonus") {p.vy+=dt*930;p.rot+=dt*p.turn;}
    }
    particles=particles.filter(p=>p.life>0);
  }
  function drawParticles() {
    for (const p of particles) {
      const fade=clamp(3*p.life/p.max);
      c.save(); c.translate(p.x,p.y);
      if (p.type==="bonus") {
        c.fillStyle="#ffed72";c.strokeStyle=ink;c.lineWidth=6;
        c.font="italic 900 32px Arial"; c.textAlign="center";c.globalAlpha=fade;
        c.strokeText(p.text,0,0);c.fillText(p.text,0,0);
      } else {
        c.globalAlpha=fade*(p.type==="dust"?0.64:1);
        c.rotate(p.rot);
        const r=p.size;
        if (p.type==="wood") {
          rect("#703138",-r,-r/3,r*2,r*0.83);
          rect(p.color,-r,-r/2,r*2,r*0.77);
        } else if (p.type==="fire") rect(p.color,-r,-2,r*3,4);
        else {
          oval(p.color,0,0,r,r*0.75);
          if(p.type==="mud") oval("#ffe39e88",0,-r*0.35,r*0.36,r*0.15);
        }
      }
      c.restore();
    }
  }
  function paint(s) {
    const w=width,h=height;
    c.setTransform(ratio,0,0,ratio,0,0);
    c.save();
    c.lineJoin="round";
    const shake=reduced?0:s.shudder*Math.min(w*0.013,8);
    const scale=Math.min(w/432,h/410)*zoom;
    const base=h*0.756;
    // Let the truck surge ahead before the camera catches up.
    const burst=reduced ? 0 : s.kick * (1-Math.exp(-10*(1-s.kick)));
    const focus=w*(0.365-0.066*drift)+Math.min(w*0.168,123)*burst*(s.power ? 1 : 0.55);
    const offset=focus-s.x*scale;
    mudJumpSky(c,w,h,s.x*0.72,clock);
    c.translate(shake*Math.cos(clock*150),shake*Math.sin(clock*187)*0.7);
    c.translate(offset,base);
    c.scale(scale,scale);
    const left=-offset/scale-35,right=(w-offset)/scale+35;
    ground(left,right,s);
    const gap=clamp((terrain(s.x)-s.y)/130);
    oval("rgba(34,18,37,"+(0.55-gap*0.32)+")",s.x,terrain(s.x),100-gap*40,10-gap*4);
    const stuck=s.phase==="pit" || s.phase==="stuck" || s.phase==="bite";
    const force=stuck ? s.charge : 0;
    const bob=reduced ? 0 : Math.sin(clock*95)*force*2.3;
    const sink=stuck ? 7+5*force : 0;
    if (s.flame && !reduced) {
      for(let i=0;i<4;i++) {
        const dy=s.y-74+i*18;
        const trail=(120+30*Math.sin(clock*22+i)+25*i)*clamp(s.flame*3);
        poly(i%2 ? "#fff3a2cc" : "#ffb534ca",s.x-44,dy,s.x-45-trail,dy+7,s.x-44,dy+8);
      }
    }
    c.save(); c.translate(s.x,s.y-27+sink+bob); c.rotate(s.pitch);
    mudJumpCar(c,{spin:s.spin,compression:clamp(force*0.79+s.thump),
      lift:clamp(gap*0.75+s.kick),boost:clamp(s.flame*2),tilt:-s.kick*0.086+s.thump*0.047+bob*0.006});
    c.restore();
    if (stuck) {
      for (const a of [-57,57]) for (let i=-2;i<=2;i++) {
        const dy=Math.sin(clock*8+i)*2;
        oval(i%2?"#7c3727":"#ad5428",s.x+a+i*13,4+dy,11,4+force*6);
        oval("#ee9346",s.x+a+i*13,1+dy-force*5,5,1.8);
      }
    }
    drawParticles();
    if (!reduced && s.kick>0) {
      const radius=(1-s.kick)*200+34;
      c.globalAlpha=s.kick*0.9;
      c.strokeStyle=s.power?"#fffc95":"#ffffff";
      c.lineWidth=9*s.kick;
      c.beginPath();c.ellipse(s.lap*length,-25,radius*1.5,radius*0.85,0,0,Math.PI*2);c.stroke();
    }
    c.restore();
    if (!reduced && (s.kick>0 || s.flame>0.33)) {
      for(let i=0;i<20;i++) {
        const fraction=(i*0.618+clock*1.8)%1;
        const x=w*(1-fraction),y=h*(0.13+0.77*((i*13)%21)/21);
        const len=w*(0.04+0.05*Math.cos(i+1)**2);
        poly("#fffac57d",x,y,x+len,y-1,x+len*0.85,y+2);
      }
    }
    if (!reduced && s.flash>0) rect("rgba(255,239,150,"+s.flash*0.23+")",0,0,w,h);
  }
  function reset(){particles=[];dustTime=drift=clock=0;zoom=1;}
  return {size,paint,advance,trigger,reset};
}
