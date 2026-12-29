"use strict";

// All simulation units are world pixels and seconds. Positive y points down.
// A lap starts at rest in a mud pit. The final 200 px are a soft catch zone.
const mudRace = (() => {
  const length = 1480, duration = 90, gravity = 1630;
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
  const start = x => Math.floor((x + 210) / length) * length;
  function terrain(x) {
    const u = x - start(x);
    if (u < 190) return 0;
    if (u < 840) return -(Math.sin(Math.PI*(u-190)/650)**2) * (11 + 9*Math.sin(u/78));
    if (u <= 990) return -60 * ((u-840)/150)**2;
    if (u <= 1140) return -60 * ((1140-u)/150)**2;
    return 0;
  }
  const floor = x => (terrain(x-57) + terrain(x+57))/2;
  const angle = x => Math.atan2(terrain(x+57)-terrain(x-57),114);
  const meters = s => Math.floor(s.x/32);
  const score = s => s.points + meters(s)*5;
  function gate(n) {
    const pace = Math.min(1,n/20);
    const center = n < 2 ? 0.716 : [0.655,0.775,0.67,0.74,0.57,0.72,0.61,0.8,0.66][n%9];
    const half = n < 2 ? 0.172 : 0.142 - pace*0.043;
    return {lo:center-half, hi:center+half, period:1.46-0.38*pace};
  }
  function obstacles(lap) {
    return (lap % 3 === 0 ? [[800,2],[1160,2]] :
      lap % 3 === 1 ? [[715,1],[790,2],[865,1]] : [[645,1],[775,3],[1130,2]])
      .map(([x,count]) => ({x:x+lap*length,count,hit:false}));
  }
  function initial() {
    return {t:0,lap:0,x:0,y:0,v:0,vy:0,pitch:0,spin:0,air:false,held:false,phase:"pit",
      gate:gate(0),charge:0,lock:0,combo:0,maxCombo:0,perfects:0,crates:0,points:0,
      freeze:0,kick:0,thump:0,flame:0,power:0,flash:0,shudder:0,
      label:"",labelTime:0,hitType:"",feedback:"",feedbackTime:0,ramped:false,boxes:obstacles(0)};
  }
  const green = s => s.charge >= s.gate.lo && s.charge <= s.gate.hi;
  function prompt(s,label,hue,time=0.77) {
    s.label=label;
    s.hitType=hue;
    s.labelTime=time;
  }
  function feedback(s,text,time=0.9) {
    s.feedback=text;
    s.feedbackTime=time;
  }
  function fail(s,over,emit) {
    s.combo=0;
    s.lock=0.26;
    s.thump=0.68;
    s.shudder=0.34;
    s.phase=over ? "stuck" : "pit";
    s.charge=0;
    feedback(s,over ? "松开再试，别蓄太久" : "再按久一点");
    prompt(s,over ? "打滑了" : "松早了","miss",0.55);
    emit("miss");
  }
  function press(s) {
    if (s.held || s.phase==="end") return;
    s.held=true;
    if (s.phase==="pit") s.labelTime=s.feedbackTime=0;
  }
  function release(s,emit) {
    if (!s.held) return;
    s.held=false;
    if (s.phase==="stuck") {s.phase="pit";return;}
    if (s.phase!=="pit" || s.lock>0) return;
    if (s.charge<0.22) {fail(s,false,emit);return;}
    const perfect=green(s);
    const late=s.charge>s.gate.hi;
    s.combo=perfect ? s.combo+1 : 0;
    s.maxCombo=Math.max(s.maxCombo,s.combo);
    if (perfect) ++s.perfects;
    s.power=perfect ? (s.combo%3===0 ? 2 : 1) : 0;
    s.phase="bite";
    s.freeze=perfect ? 0.060 : 0.026;
    s.thump=1;
    s.labelTime=0;
    s.shudder=perfect ? 0.75 : 0.28;
    s.flash=perfect ? 1 : 0.25;
    if (!perfect) feedback(s,late ? "松晚了，下次早一点" : "松早了，下次再等一拍",1.15);
    emit("catch");
  }
  function launch(s,emit) {
    const turbo=s.power===2, perfect=s.power>0;
    const bonus=turbo ? 1000 : perfect ? 400 : 60;
    s.points+=bonus;
    s.phase="run";
    s.v=turbo ? 1180 : perfect ? 975 : 400+170*Math.min(s.charge,1-s.charge+0.16);
    s.vy=turbo ? -622 : perfect ? -640 : -392;
    s.air=true;
    s.kick=1;
    s.thump=0;
    s.flame=turbo ? 1.38 : perfect ? 0.78 : 0.18;
    s.shudder=turbo ? 1.28 : perfect ? 1 : 0.38;
    s.flash=perfect ? 0.9 : 0.2;
    s.charge=0;
    prompt(s,(turbo ? "氮气爆发" : perfect ? "完美弹射" : "弹射")+" +"+bonus,
      turbo ? "turbo" : perfect ? "perfect" : "normal");
    emit(perfect ? "perfect" : "jump");
  }
  function drive(s,dt,emit) {
    const u=s.x - s.lap*length;
    const target = (s.power===2 ? 955 : s.power ? 690 : 385) + (s.held ? 75 : 0);
    if (u<length-200) s.v+=(target-s.v)*(1-Math.exp(-2.3*dt));
    else s.v=Math.max(170, target*Math.sqrt((length-u)/200));
    s.x+=s.v*dt;
    s.spin+=s.v*dt/27;
    const ground=floor(s.x);
    if (!s.ramped && u>=947) {
      s.air=true;
      s.ramped=true;
      s.vy=-Math.min(278,s.v*0.43);
      emit("ramp");
    }
    if (s.air) {
      s.vy+=gravity*dt;
      s.y+=s.vy*dt;
      s.pitch+= (clamp(s.vy*0.00045,-0.28,0.23)-s.pitch)*(1-Math.exp(-15*dt));
      if (s.vy>=0 && s.y>=ground) {
        s.air=false;
        s.thump=clamp(s.vy/540);
        s.shudder=Math.max(s.shudder,s.thump*0.6);
        s.vy=0;
        emit("land");
      }
    }
    if (!s.air) {
      s.y=ground;
      s.pitch+=(angle(s.x)-s.pitch)*(1-Math.exp(-24*dt));
    }
    for (const box of s.boxes) {
      if (box.hit || Math.abs(box.x-s.x)>111 || s.y<terrain(box.x)-box.count*47-6) continue;
      box.hit=true;
      s.points+=box.count*100;
      s.crates+=box.count;
      s.shudder=Math.max(s.shudder,0.48);
      if (!s.power) s.v*=0.8;
      emit("crate",box);
    }
    if (u<length-200 && s.x>=s.lap*length+length-200) emit("splash");
    if (s.x >= (s.lap+1)*length) {
      s.x=++s.lap*length;
      s.phase="pit";
      s.y=s.v=s.vy=s.pitch=s.power=s.flame=0;
      s.air=s.ramped=false;
      s.thump=0.58;
      s.boxes=obstacles(s.lap);
      s.gate=gate(s.lap);
      s.labelTime=s.feedbackTime=0;
      emit("pit");
    }
  }
  function tick(s,dt,emit) {
    if (s.phase==="end") return;
    s.t+=dt;
    if (s.t>=duration-1e-8) {
      s.t=duration;
      s.phase="end";
      s.held=false;
      emit("finish");
      return;
    }
    for (const k of ["lock","labelTime","feedbackTime","flame"]) s[k]=Math.max(0,s[k]-dt);
    s.shudder=Math.max(0,s.shudder-3.8*dt);
    s.flash=Math.max(0,s.flash-7*dt);
    s.thump=Math.max(0,s.thump-5.1*dt);
    s.kick=Math.max(0,s.kick-3.1*dt);
    if (s.phase==="pit" && s.held && !s.lock) {
      const prev=s.charge;
      s.charge+=dt/s.gate.period;
      s.spin+=dt*(5+s.charge*27);
      if (prev<s.gate.lo && s.charge>=s.gate.lo) emit("ready");
      if (s.charge>=1) fail(s,true,emit);
    } else if (s.phase==="bite") {
      s.freeze-=dt;
      if (s.freeze<=dt/2) launch(s,emit);
    } else if (s.phase==="run") drive(s,dt,emit);
  }
  return {length,duration,clamp,start,terrain,meters,score,green,initial,press,release,tick};
})();
