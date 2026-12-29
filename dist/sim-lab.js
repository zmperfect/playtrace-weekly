"use strict";

const simModes = {
  truck: {
    title: "重型卡车", pair: ["空载", "满载"], duration: 13,
    task: "先加速，向右换一条道，再让车头尽量贴近黄线停下。超过黄线就算越线。",
    hint: "演示中两辆车都加到 72 km/h，再同时刹车。比较从踩刹车到停下各走了多远。手动再试一次，提前松开方向键，看看满载车还会往右走多远。",
    controls: {left:"← 左转", right:"右转 →", up:"↑ 油门", down:"↓ 刹车"}
  },
  flight: {
    title: "飞机降落", pair: ["无风", "侧风向右"], duration: 10,
    task: "飞机自动下降，左右修正航迹。10 秒后触地，试着让 B 落在中线左右 2 米以内。",
    hint: "演示不做修正，观察 B 的影子逐渐远离中线。手动时试试短按几次左键，每次松手后等机翼回平。两架飞机一起响应，留意同样的修正对 A 有什么影响。",
    controls: {left:"← 向左修正", right:"向右修正 →"}
  },
  mud: {
    title: "泥地脱困", pair: ["高抓地力", "低抓地力"], duration: 12,
    task: "12 秒内驶过 20 米泥地。先给大油，再换轻油，看车轮转得慢下来时，车身能不能追上去。",
    hint: "演示前 4 秒给大油，再切到轻油。盯着轮辋的亮色标记和路边的树，看空转和前进的区别。手动时试着只给轻油，让两辆车都通过终点。",
    controls: {left:"← 轻油 45%", right:"大油 100% →"}
  }
};

function simulationRoute() {
  return /^#sim-lab\/(truck|flight|mud)$/.exec(location.hash)?.[1] || "";
}

function simLink(lab) {
  const a = element("a", "race-launch sim-link", simModes[lab].title + " A/B");
  a.href = "#sim-lab/" + lab;
  a.append(icon("arrow"));
  return a;
}

function vehicleHubLink() {
  const a = element("a", "race-launch", "载具手感 · 全部专题");
  a.href = libraryUrl({genre:vehicleTag});
  a.append(icon("arrow"));
  return a;
}

function renderVehicleNav(nav, filters) {
  const topics = element("div", "race-groups sim-topics");
  const labs = element("div", "sim-tabs");
  for (const genre of vehicleTopics) {
    const n = libraryRows.filter(g => genresOf(g).includes(genre)).length;
    const a = element("a", "", genre + (n ? " · " + n : ""));
    a.href = libraryUrl({genre, view:filters.view});
    if (filters.genre === genre) a.setAttribute("aria-current", "page");
    topics.append(a);
  }
  const album = element("a", "race-album", filters.view ? "返回专题" : "进入画廊交叉筛选");
  album.href = libraryUrl({genre:filters.genre, q:filters.q, view:filters.view ? "" : "art"});
  if (filters.genre !== racingTag) labs.append(...Object.keys(simModes).map(simLink));
  if (filters.genre !== simulationTag) labs.append(racingLabLink());
  labs.append(album);
  nav.replaceChildren(topics, labs);
  if (!filters.view && filters.genre !== racingTag) nav.append(mudJumpFeature());
  if (filters.genre === racingTag) nav.append(racingGroups(filters));
  if (filters.genre === simulationTag) nav.append(racingGroups(filters, ["飞行与降落","公路货运","泥地越野","山路操控","铁路驾驶"]));
}

// Fixed steps and a shared input sample keep both sides on the same clock.
// These are deliberately exaggerated game controls, not real vehicle data.
function simInitial(lab, b) {
  return {b, t:0, done:false, d:0, x:lab === "truck" ? -1.8 : 0, vx:0, v:lab === "truck" ? 10 : 0,
    roll:0, wind:b ? 1.2 : 0, alt:28, gas:0, spin:0, slip:0, brake:false, brakeAt:null};
}

function simDemo(lab, t) {
  if (lab === "truck") return {up:t < 5.55, right:t >= 2.7 && t < 4.2, down:t >= 5.55};
  if (lab === "mud") return {right:t < 4, left:t >= 4};
  return {};
}

function simStep(lab, s, keys, dt) {
  if (s.done) return;
  const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const limit = (v, max) => Math.min(max, Math.max(-max, v));
  const follow = (v, target, tau) => v + (target - v) * (1 - Math.exp(-dt/tau));
  s.t += dt;
  if (lab === "truck") {
    s.brake = !!keys.down;
    if (s.brake && s.brakeAt === null) s.brakeAt = s.d;
    if (!s.brake) s.brakeAt = null;
    const accel = s.brake ? (s.b ? -3.6 : -8) : keys.up ? (s.b ? 2 : 4) : -0.45;
    s.v = Math.min(20, Math.max(0, s.v + accel * dt));
    s.vx = follow(s.vx, steer * 2.4, s.b ? 0.78 : 0.22);
    s.vx = limit(s.vx, s.v * 0.24);
    s.x = limit(s.x + s.vx * dt, 3.7);
    s.d += s.v * dt;
    s.done = s.v === 0;
  } else if (lab === "flight") {
    s.roll = follow(s.roll, steer * 0.32, 0.35);
    s.vx = follow(s.vx, s.roll * 11 + s.wind, 0.42);
    s.x = limit(s.x + s.vx * dt, 20);
    s.alt = Math.max(0, 28 - 2.8 * s.t);
  } else {
    s.gas = keys.right ? 1 : keys.left ? 0.45 : 0;
    const grip = s.b ? 0.48 : 1;
    const slip = Math.max(0, s.gas - grip) / 0.65;
    s.slip = follow(s.slip, slip, 0.22);
    const pull = Math.min(grip,s.gas) * (1 - s.slip);
    s.v = Math.max(0, Math.min(4, s.v + (7.6 * pull - 0.6 - s.v) * dt));
    s.d = Math.min(20, s.d + s.v * dt);
    s.spin += (s.v + s.slip * 9) * dt / 0.85;
    s.done = s.d >= 20;
  }
  if (s.t >= simModes[lab].duration - 1e-8) {
    s.done = true;
    if (lab === "flight") s.alt = 0;
  }
}

function simMetrics(lab, s) {
  const pos = x => Math.abs(x) < 0.05 ? "居中" : (x < 0 ? "偏左 " : "偏右 ") + Math.abs(x).toFixed(1) + " m";
  if (lab === "flight") return (s.done ? "触地" : "高度 " + s.alt.toFixed(1) + " m") + "  ·  " + pos(s.x);
  if (lab === "mud") return (s.d >= 20 ? s.t.toFixed(2) + " 秒脱困" : s.d.toFixed(1) + " / 20 m") + "  ·  打滑 " + Math.round(100*s.slip) + "%";
  const line = (s.d <= 125 ? "距线 " : "越线 ") + Math.abs(125 - s.d).toFixed(1) + " m";
  return Math.round(s.v * 3.6) + " km/h  ·  " + line;
}

function simResults(lab, pair) {
  return pair.map((s,i) => {
    let msg;
    if (lab === "truck") {
      msg = s.v > 0 ? "未停稳" : s.d > 125 ? "越线" : Math.abs(s.x-1.8) > 1 ? "未对准右车道" : "右道停车";
      if (s.brakeAt !== null) msg += "，制动滑行 " + (s.d - s.brakeAt).toFixed(1) + " 米";
    } else if (lab === "flight") {
      msg = (Math.abs(s.x) <= 2 ? "落在目标区" : "落在目标区外") + "，偏差 " + Math.abs(s.x).toFixed(1) + " 米";
    } else {
      msg = s.d >= 20 ? s.t.toFixed(2) + " 秒通过" : "还差 " + (20 - s.d).toFixed(1) + " 米";
    }
    return (i ? "B " : "A ") + msg;
  }).join("　/　");
}

function simulationLab(lab) {
  const mode = simModes[lab];
  const root = element("section","race-lab sim-lab");
  root.dataset.sim = lab;
  const draw = {truck:drawSimTruck, flight:drawSimFlight, mud:drawSimMud}[lab];
  const events = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, {signal:events.signal});
  const back = element("a","guide-back","← 返回模拟驾驶");
  back.href = libraryUrl({genre:simulationTag});
  const tabs = element("div","sim-tabs");
  tabs.append(back,...Object.keys(simModes).filter(k => k !== lab).map(simLink),racingLabLink());
  if (lab === "mud") tabs.append(mudJumpLink());
  const stage = element("div","race-stage");
  const bar = element("div","race-progress"), fill = element("i");
  bar.append(fill);
  const pair = element("div","race-views");
  const hud = element("div","sim-hud"), status = element("strong"), clock = element("span");
  hud.append(status,clock);
  const views = mode.pair.map((name,i) => {
    const box = element("div","race-camera");
    const canvas = element("canvas");
    canvas.width=720;
    canvas.height=380;
    const label = (i ? "B  " : "A  ") + name;
    canvas.setAttribute("aria-label",label);
    const stats = element("div","sim-metric"), metric = element("span");
    stats.append(element("b","",label),metric);
    box.append(stats,canvas);
    pair.append(box);
    return {c:canvas.getContext("2d"),metric};
  });
  const transport = element("div","race-transport");
  const demo = button("", "自动演示", () => start(true));
  const manual = button("race-start","自己开", () => start(false));
  const pause = button("", "暂停", () => togglePause());
  const reset = button("", "重置", () => resetLab());
  const pad = element("div","race-driving");
  const result = element("p","sim-results");
  result.setAttribute("aria-live","polite");
  const help = element("div","sim-help");
  help.append(element("h3","","再试一次"),element("p","",mode.hint));
  transport.append(manual,demo,pause,reset);
  stage.append(hud,bar,pair,transport,pad,result);
  root.append(tabs,element("h1","",mode.title + " A/B"),element("p","race-intro",mode.task),
    stage,help,element("p","race-keys","方向键或按住屏幕按钮控制两边，空格暂停。参数为手感实验而设，与真实驾驶数据无关。"));
  const dt = 1/120, maxTicks = Math.round(mode.duration/dt);
  let states, ticks, phase, automatic, frame, last, remainder;
  const controls = new Map(), held = new Map(), pulse = new Map();
  const arrows = {ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
  function clearKeys() {
    held.clear();
    pulse.clear();
  }
  function readKeys() {
    if (automatic) return simDemo(lab,ticks*dt);
    const keys = {};
    for (const key of held.values()) keys[key] = true;
    for (const [key,end] of pulse) if (ticks < end) keys[key] = true;
    return keys;
  }
  function paint() {
    const keys = readKeys(), active = [];
    for (const [key,control] of controls) {
      const on = !!keys[key] && phase === "running";
      control.classList.toggle("sim-pressed",on);
      if (on) active.push(control.textContent);
    }
    const tag = automatic ? "演示" : "手动";
    status.textContent = phase === "ready" ? "A / B　同步操控" : phase === "paused" ? tag + " · 已暂停" :
      phase === "over" ? tag + " · 本轮结束" : tag + " · " + (active.join(" + ") || (lab === "flight" ? "保持航向" : "松开油门"));
    clock.textContent = (ticks*dt).toFixed(1) + " / " + mode.duration + " s";
    fill.style.transform = "scaleX(" + ticks/maxTicks + ")";
    states.forEach((s,i) => {
      const {metric,c} = views[i];
      metric.textContent = simMetrics(lab,s);
      draw(c,s);
    });
  }
  function state(next) {
    phase = next;
    pause.disabled = phase === "ready" || phase === "over";
    pause.textContent = phase === "paused" ? "继续" : "暂停";
    manual.textContent = phase === "ready" || automatic ? "手动试玩" : "重新试玩";
    demo.textContent = automatic ? "重新演示" : "自动演示";
    result.textContent = phase === "over" ? simResults(lab,states) : phase === "ready" ?
      "按方向键或下方按钮直接试玩，也可以先看一次演示。" : automatic ?
      "两侧输入完全相同。按任一驾驶键可从起点手动试玩。" : "两侧同步响应。按住持续操作，松开停止输入。";
  }
  function resetLab() {
    cancelAnimationFrame(frame);
    clearKeys();
    automatic = false;
    ticks = remainder = 0;
    states = [simInitial(lab,0),simInitial(lab,1)];
    state("ready");
    paint();
  }
  function advance(now) {
    if (phase !== "running" || !root.isConnected) return;
    remainder += Math.max(0,Math.min((now - last)/1000,0.12));
    last = now;
    while (remainder >= dt && ticks < maxTicks) {
      const input = readKeys();
      for (const s of states) simStep(lab,s,input,dt);
      remainder -= dt;
      ++ticks;
      if (ticks === maxTicks || states.every(s => s.done)) {
        clearKeys();
        state("over");
        break;
      }
    }
    paint();
    if (phase === "running") frame = requestAnimationFrame(advance);
  }
  function run() {
    state("running");
    last = performance.now();
    frame = requestAnimationFrame(advance);
  }
  function start(demoMode) {
    resetLab();
    automatic = demoMode;
    run();
  }
  function togglePause() {
    if (phase === "running") {
      cancelAnimationFrame(frame);
      clearKeys();
      state("paused");
      paint();
    } else if (phase === "paused") run();
  }
  function press(id,key) {
    if (automatic || phase === "ready" || phase === "over") start(false);
    else if (phase === "paused") run();
    held.set(id,key);
    // Even a tap shorter than one paint frame should move the vehicle.
    pulse.set(key,ticks+18);
  }
  for (const [key,text] of Object.entries(mode.controls)) {
    const control = button("",text,e => {
      if (!e.detail && !e.pointerType) {
        press("tap",key);
        held.delete("tap");
      }
    });
    listen(control,"pointerdown",e => {
      if (e.button !== 0) return;
      e.preventDefault();
      control.setPointerCapture(e.pointerId);
      press(e.pointerId,key);
    });
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
      listen(control,type,e => held.delete(e.pointerId));
    }
    listen(control,"contextmenu",e => e.preventDefault());
    controls.set(key,control);
    pad.append(control);
  }
  listen(window,"keydown",e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
    const key = arrows[e.key];
    if (controls.has(key)) {
      e.preventDefault();
      if (!e.repeat) press(e.code,key);
    } else if (e.code === "Space" && !e.target.closest?.("button,a")) {
      e.preventDefault();
      if (!e.repeat) togglePause();
    }
  });
  listen(window,"keyup",e => held.delete(e.code));
  function leave() {
    if (phase === "running") togglePause();
  }
  listen(window,"blur",leave);
  listen(document,"visibilitychange",() => { if (document.hidden) leave(); });
  window.stopSimLab = () => {
    cancelAnimationFrame(frame);
    events.abort();
    window.stopSimLab = null;
  };
  resetLab();
  return root;
}

function drawSimTruck(c, s) {
  c.save();
  const m = 14, front = 189, lane = 3.6 * m, cx = 360, tx = cx + lane / 2;
  const yAt = d => front + (s.d - d) * m, stop = yAt(125), delta = 125 - s.d;
  const paint = s.b ? "#ffbc55" : "#78e4bf", dark = s.b ? "#9c551c" : "#206858";
  const rnd = n => { const a = Math.sin(n * 31.41 + 0.89) * 43657.9; return a - Math.floor(a); };
  function box(x,y,w,h,color,r=0) {
    c.fillStyle=color; if(!r) { c.fillRect(x,y,w,h); return; }
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }
  function oval(x,y,w,h,color,angle=0) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,angle,0,2*Math.PI); c.fill();
  }
  function path(p,color,width=0) {
    c.beginPath(); c.moveTo(p[0],p[1]); for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  function rows(step,draw,margin=70) {
    for(let i=Math.floor((s.d+(front-380-margin)/m)/step);i<=(s.d+(front+margin)/m)/step;i++)draw(yAt(i*step),i);
  }
  c.globalAlpha=1; c.setLineDash([]); c.lineJoin="round"; c.lineCap="round";
  // Woodland and a stream fixed to the road's world coordinates.
  box(0,0,720,380,"#8fa664");
  rows(2,(y,i)=>{
    for(let j=0;j<14;j++){
      const a=i*31+j,x=rnd(a)*720;
      oval(x,y,14+26*rnd(a+18),4+22*rnd(a+15),j%2?"#55784332":"#d2d76c45",-.35);
      oval(x-10,y+5,3,1.3,"#e5deb499",-.55);
    }
  });
  const creek=[], stream=d=>110+24*Math.sin(d*.19)+15*Math.sin(d*.39);
  rows(.55,(y,i)=>creek.push(stream(i*.55),y));
  for(const [w,col] of [[85,"#677c4d"],[71,"#c5b891"],[60,"#56978d"],[45,"#428785"],[32,"#317778"]])path(creek,col,w);
  rows(1.25,(y,i)=>{
    const x=stream(i*1.25),a=x+(i%2?1:-1)*(27+rnd(i)*10),r=3+rnd(i+5)*5;
    oval(a+3,y+2,r+1,r*.78,"#284e4766"); oval(a,y,r,r*.8,"#999a80"); oval(a-2,y-2,r*.74,r*.48,"#dbcfb3");
    path([x-4,y,x,y-5,x+4,y-11],"#b2e1cc88",1.5);
  });
  // Asphalt, shoulders, tyre wear and guard rails. Lane width is 3.6 m.
  for(const [w,col] of [[94,"#708947"],[83,"#b1ad84"],[74,"#c7bf9f"],[68,"#777b68"],[65,"#555d54"],[58,"#454e4b"]])box(cx-w,0,w*2,380,col);
  for(const side of [-1,1]){
    const at=x=>cx+side*x;
    for(const x of [lane/2-11,lane/2+11])box(at(x)-4,0,8,380,"#27343438");
    box(at(lane)-1.2,0,2.4,380,"#f6efd3"); box(at(78)-2,0,4,380,"#5a644c");
    box(at(78)-2,0,2,380,"#dfe3ce");
    rows(4,(y,i)=>{
      box(at(78)-3,y,6,7,"#777f71",1);box(at(78)-3,y,5,3,"#f2eeca",1);
      box(at(61)-2,y,4,14,i%2?"#faf4de":"#c6845e");
    });
  }
  rows(6,y=>box(cx-1.1,y,2.2,32,"#f4edd8"));
  rows(.8,(y,i)=>{for(let j=0;j<4;j++)box(305+110*rnd(i*5+j),y,1.5,2.4,"#c6cdc31d");});
  // Irregular evergreen crowns, with a darker skirt and a sunlit tip.
  rows(3,(y,i)=>{
    for(let j=0;j<12;j++){
      const n=i*19+j,x=(j<5?j*54:450+(j-5)*46)+22*rnd(n),yy=y+27*rnd(n+27);
      if(x>720+30||Math.abs(x-stream(i*3))<45||rnd(n+20)<.14)continue;
      const r=14+18*rnd(2*n),green=rnd(n+13)>.46;
      oval(x+12,yy+13,r*.97,r*.81,"#183d354d",.4);
      const shades=green?["#285c48","#387454","#629451","#9db95e"]:["#18473c","#2a624d","#428260","#70a578"];
      for(let k=0;k<4;k++){
        const p=[]; for(let f=0;f<16;f++){
          const a=f*Math.PI/8+n+k*.36,b=r*(1-.22*k)*(f%2 ? .67 : 1)*(1+.14*Math.sin(n+f*11));
          p.push(x-k*1.8+Math.cos(a)*b,yy-k*3+Math.sin(a)*b*.87);
        } path(p,shades[k]);
      }
    }
  });
  // Target and stopping edge. The near edge of the paint is exactly d = 125.
  const markerY=Math.min(167,Math.max(129,stop+23));
  for(let j=0;j<3&&stop<147;j++){
    const y=markerY-13+j*12;
    path([tx-10,y+6,tx,y,tx+10,y+6],paint,3);
  }
  if(stop>-1&&stop<389){
    box(cx-lane,stop-8,lane*2,8,"#ffd45b");
    for(let x=cx-lane+2;x<cx+lane-6;x+=12)path([x,stop-1,x+4,stop-7],"#c69027",2);
  }
  // Articulated rig. Keep the front bumper centred at the simulated position.
  c.save(); c.translate(cx+s.x*m,front); c.rotate(Math.atan2(s.vx,Math.max(6,s.v))*.7);
  box(-12,19,24,64,"#192828",3);
  for(const h of [12,54,66])for(const side of [-1,1])box(side*15-3,h,6,10,"#172324",2);
  c.save(); c.translate(0,60); c.rotate(-Math.atan2(s.vx,Math.max(6,s.v))*.34);
  box(-12,-8,36,121,"#15232170",4); box(-17,-11,34,120,"#192f30",3);
  for(const h of [72,85,98])for(const side of [-1,1])box(side*16-2,h,4,10,"#1b2426",1);
  box(-17,-11,34,115,dark,2);box(-16,-11,30,113,paint,2);
  box(-15,-10,2,111,"#ffffff8a");box(11,-10,2,111,"#1b392c55");
  for(let y=-6;y<101;y+=6){box(-12,y,22,2,"#20363320");box(-12,y+2,22,1,"#ffffff5e");}
  for(const x of [-14,8]){
    box(x,105,6,3,s.brake?"#ff4934":"#9e4236",1);
    if(s.brake)oval(x+3,109,7,4,"#ff482d60");
  }
  box(-4,105,8,2,"#fff4d5"); c.restore();
  box(-12,4,37,44,"#13282177",5);box(-17,0,34,44,dark,5);box(-16,0,31,40,paint,5);
  for(const side of [-1,1]){
    box(side*18-3,10,6,6,"#12282a",2);box(side*11-3,1,6,3,"#fff9c5",1);
  }
  box(-14,6,28,15,"#163e46",3);path([-13,8,3,8,-6,18,-13,18],"#749b9a");
  box(-13,19,26,19,"#fffcdb63",4);box(-9,23,18,10,paint,3);
  for(let j=0;j<3;j++)box(-6,25+j*2.5,12,1,"#193b373f");c.restore();
  function tag(x,y,w,label,color,dest){
    path([dest,y,x<cx?x+w:x,y],"#1c302a",4);path([dest,y,x<cx?x+w:x,y],color,1.5);
    oval(dest,y,3,3,color);box(x,y-14,w,28,"#152b29f5",8);
    c.fillStyle=color;c.font='bold 14px "Microsoft YaHei",sans-serif';c.textAlign="center";c.textBaseline="middle";
    c.fillText(label,x+w/2,y+.5);
  }
  const sy=Math.max(23,Math.min(357,stop));
  tag(149,sy,137,delta<0?"已越线 "+(-delta).toFixed(delta>-.1?2:1)+" m":(stop<0?"↑ ":"")+"停车线 "+delta.toFixed(1)+" m","#ffdc6b",cx-lane);
  tag(443,markerY,96,"右侧目标",paint,tx+21);
  c.restore();
}

function drawSimFlight(c, s) {
  c.save();
  const {t,x,vx,roll,alt,wind}=s, warm=!!s.b, accent=warm?'#ffbb54':'#6afad0';
  const h=128-0.8*t, f=510, cx=x*.62, cam=alt+12.8, end=45+(7-t)*55, near=cam*f/(380-h);
  const X=(u,z)=>360+(u-cx)*f/z, Y=z=>h+cam*f/z, wave=Math.sin;
  const box=(color,u,v,w,a)=>{c.fillStyle=color;c.fillRect(u,v,w,a)};
  const poly=(color,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=color;c.fill()};
  const oval=(color,u,v,a,b=a)=>{c.beginPath();c.ellipse(u,v,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill()};
  const fade=(a,b,...cols)=>{const g=c.createLinearGradient(0,a,0,b);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g};
  const light=(u,v,r,color)=>{oval(color+'26',u,v,r*3.1);oval(color+'54',u,v,r*1.8);oval(color,u,v,r)};
  // The camera follows only part of the sideways drift, keeping both runway and aircraft in view.
  box(fade(0,h+20,'#374e77','#9c7c98','#f69a78','#ffd38d'),0,0,720,380);
  const sun=c.createRadialGradient(528,h-44,12,528,h-44,129);
  ['#fff5c7','#ffbd7259','#ffbd7200'].forEach((v,i)=>sun.addColorStop(i/2,v));
  box(sun,380,0,340,h+20);oval('#ffefbf',528,h-44,21);
  for(let i=0;i<10;i++){
    const u=(i*197)%770-75+wind*t*.9,v=h-96+(i*31)%69;
    poly('#ffcfad4a',u,v,u+27,v-2,u+41,v-5,u+70,v-2,u+113,v);
  }
  c.save();c.translate(0,h);
  poly('#c27d7e',0,6,0,-67,84,-44,159,-62,219,-34,258,-42,329,-16,411,-38,452,-25,490,-42,575,-18,702,-69,720,-66,720,8);
  poly('#fcb480',159,-62,219,-34,181,-46,187,-41,158,-52,136,-51);
  poly('#ffc08d',411,-38,452,-25,418,-28,413,-25,389,-27);
  poly('#765e7a',0,6,0,-79,72,-58,142,-32,191,-39,236,-16,297,-21,364,-4,423,-13,509,-23,566,-19,650,-55,720,-48,720,7);
  poly('#43445c',0,6,0,-46,61,-40,141,-16,176,-21,229,-5,361,1,512,-7,625,-24,720,-57,720,8);
  for(let i=0;i<69;i++)oval(i%3?'#ffc181':'#ffe7ba',(i*129.7)%720,-1-(i*17)%5,.7);
  c.restore();
  box(fade(h,380,'#645965','#555445','#283f3d'),0,h,720,380-h);
  function strip(color,l,r,a,b){
    a=Math.max(a,near); if(b<=a)return;
    poly(color,X(l,a),Y(a),X(r,a),Y(a),X(r,b),Y(b),X(l,b),Y(b));
  }
  for(let i=33;i>=-9;i--){
    const z=end+i*45;
    if(z+45<near)continue;
    strip(i%2?'#51443b30':'#deaf6c12',-150,150,z,z+45);
    for(const d of [-1,1]){
      const a=29+(i*i*13+29*d+44)%33;
      strip('#cfa76a23',d*a,d*(a+5),z,z+29);
    }
  }
  // Hangars, beacon tower and taxiway.
  for(const d of [-1,1])strip('#524c4c',d*17,d*130,end+245,end+264);
  for(let i=8;i>=0;i--){
    const z=end+245+i*84, k=f/z,u=X(i%2?70:-67,z),v=Y(z);
    c.save();c.translate(u,v);c.scale(k,k);
    box('#383744',-17,-7,34,7);poly('#8d7781',-18,-7,0,-10,18,-7);
    for(let j=-15;j<16;j+=4)box('#f4b881',j,-5,2,.72);
    if(i===2){box('#51475d',-3,-24,6,16);poly('#252b42',-7,-26,7,-26,5,-21,-5,-21);
      box('#ffbf78',-5,-25,10,1.1);box('#443950',0,-30,.4,5);light(0,-30,.64,'#ff6555')}
    c.restore();
  }
  strip('#262b37',-19,19,end,end+2200);
  strip(fade(h,380,'#776475','#41404b','#242b36'),-18,18,end,end+2200);
  for(const d of [-1,1])strip('#f1ddbf',d*17.2,d*17.45,end,end+2200);
  for(let i=35;i>=0;i--){
    const z=end+60*i;
    strip('#fff0d5',-.32,.32,z+18,z+47);
    for(const d of [-1,1]){
      if(i<9)strip('#ac899216',d*2,d*5,z,z+60);
      if(i===2||i===5)strip('#f7e4ca',d*7,d*10,z+8,z+36);
      for(const q of [z,z+30])if(q>near)light(X(d*18.5,q),Y(q),Math.max(.54,Math.min(2.65,155/q)),i?'#ffe6ac':accent);
    }
  }
  for(let i=-6;i<=6;i++)if(i)strip('#fff0d6',i*2.6-.8,i*2.6+.8,end+2,end+15);
  for(let i=1;i<=13;i++){
    const z=end-i*30;if(z<near)break;
    for(let j=-1;j<=1;j++)light(X(j*1.25,z),Y(z),Math.min(2.5,147/z),i%4?accent:'#ffecc1');
  }
  // A fabric windsock hangs down in still air and extends to the right in a crosswind.
  for(const offset of [-232,0,189,385]){
    const z=end+offset;if(z<near*.44)continue;
    const k=f/z; c.save();c.translate(X(offset===189?27:-27,z),Y(z));c.scale(k,k);
    box('#2c3040',-.13,-7,.26,7);light(0,-7,.27,accent);
    c.translate(0,-6.65);c.rotate((wind>.1 ? .15 : 1.39)+.07*wave(t*5));
    for(let i=0;i<5;i++){const r=.65-i*.08;poly(i%2?'#fff1cf':accent,i,-r,i+1,-r+.08,i+1,r-.08,i,r)}
    c.restore();
  }
  if(wind>.1)for(let i=0;i<5;i++){
    const u=((i*153+t*116)%850)-105,v=25+((i*43)%83);
    poly('#ffefcd9e',u,v,u+65,v-.9,u+83,v,u+59,v+.8);
  }
  const px=X(x,45),py=h+124,sy=Y(45);
  function outline(wing,tail){
    poly(wing,-114,-10,-108,-4,-17,7,17,7,108,-4,114,-10,109,-9,13,-5,-13,-5,-109,-9);
    oval(wing,0,-2,15,16);poly(tail,-3,0,-4,-46,0,-49,4,-46,3,0);
    poly(tail,-42,-19,-38,-14,0,-7,38,-14,42,-19,0,-14);
  }
  if(sy<450){c.save();c.globalAlpha=.52/(1+alt*.32);c.translate(px-alt*.8,sy);c.scale(1,.36);
    oval('#111321',0,1,26,48);outline('#111321','#111321');c.restore()}
  c.save();c.translate(px,py);c.rotate(roll);c.transform(1,0,-Math.max(-.09,Math.min(.09,vx*.025)),1,0,0);
  for(const d of [-1,1]){
    box('#171d2b',d*14-1,6,2,12);oval('#111623',d*14,17.2,3,3.8);
    oval('#b6a79c',d*14,17.2,.96);
    oval('#222535',d*45,7,9,9);oval('#a59aaa',d*45,6,8,8);
    oval('#232335',d*45,6,6.5);oval('#070e1c',d*45,6,4.5);
  }
  outline(fade(-10,9,'#ffe9c4','#b7bac5','#515468'),'#e1d2c3');
  for(const d of [-1,1]){
    poly('#525267',d*16,1,d*102,-5,d*44,3,d*16,7);
    poly(accent,d*98,-8,d*112,-10,d*117,-19,d*116,-7,d*109,-4);
    light(d*114,-9,1.45,d<0?'#ff6157':'#67ffbd');
  }
  oval(fade(-18,14,'#fff0cf','#b3acb2','#40485e'),0,-2,14,16);
  poly('#243146',-4,-46,0,-50,4,-46,5,-8,-5,-8);poly(accent,-4,-43,4,-40,4,-34,-4,-37);
  poly('#fff0d5',-42,-19,-3,-14,3,-14,42,-19,37,-15,0,-9,-37,-15);
  oval('#535569',0,3,5,6);oval('#bab2b0',0,1.5,3.8,4);
  if(t%1.15<.13)light(0,-48,1.85,'#fffacf');
  c.restore();
  c.restore();
}

function drawSimMud(c, s) {
  c.save();
  const {t,b,d,v,spin,slip,gas}=s, nose=377, run=d*34, roadX=nose-run, drive=gas*slip;
  const tone=b?'#f5ad3e':'#70e0b8', dark=b?'#b06524':'#318d79', glint=b?'#ffe295':'#c1ffe2';
  const rnd=i=>{const z=Math.sin(i*73.791+1.91)*4781.1;return z-Math.floor(z)};
  const ground=x=>298+4*Math.sin(x*.036)+2*Math.sin(x*.083)+1.1*Math.sin(x*.19)-Math.min(19,Math.max(0,(x-567)*.17));
  const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  const oval=(x,y,w,h,k)=>{c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()};
  function path(k,p,w=0) {
    c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    if(w){c.strokeStyle=k;c.lineWidth=w;c.stroke()}else{c.closePath();c.fillStyle=k;c.fill()}
  }
  function wash(y,h,a,z){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,z);return g}
  c.lineJoin='round';c.lineCap='round';rect(0,0,720,380,wash(0,205,'#789f9f','#ffe4b5'));
  const sun=486-run*.035, mist=c.createRadialGradient(sun,70,5,sun,70,232);
  mist.addColorStop(0,'#ffdf98eb');mist.addColorStop(1,'#fff0b000');rect(0,0,720,230,mist);
  oval(sun,70,28,28,'#fff6cf');
  for(let i=0;i<2;i++){
    const hill=[-5,230];for(let x=-5;x<743;x+=22){const z=x+run*(.06+.05*i)+151*i;hill.push(x,103+31*i+29*Math.sin(z*.014)+9*Math.sin(z*.044)+6*Math.cos(z*.122))}
    path(i?'#6a9184':'#91aa96',hill.concat(740,230));
  }
  function pine(x,y,h,k,light){
    rect(x-.018*h,y-h*.77,.036*h,h*.78,k);
    for(let j=0;j<5;j++){
      const a=y-h+j*h*.134,r=h*(.065+j*.023),z=a+h*(.262+j*.012);
      path(k,[x,a,x+r*.5,z-h*.09,x+r*.42,z-h*.09,x+r,z,x+r*.38,z-h*.016,x,z+h*.019,x-r*.4,z-h*.026,x-r,z,x-r*.56,z-h*.082,x-r*.73,z-h*.071]);
      path(light,[x,a,x+r*.5,z-h*.09,x+r*.42,z-h*.09,x+r,z,x+r*.22,z-h*.06,x+r*.34,z-h*.06]);
    }
  }
  for(let i=0;i<3;i++){
    const off=run*[.13,.26,.47][i],dx=[15,27,57][i],n=Math.floor(off/dx);
    for(let j=n-2;j<n+720/dx+3;j++){
      const m=j+i*113,x=(j+rnd(m)*.72)*dx-off;
      pine(x,188+i*10+5*Math.cos(m),39+i*21+rnd(m+3)*(39+31*i),['#779982','#4f7869','#315a52'][i],'#ffe8a229');
    }
    rect(0,89,720,127,wash(89,127,'#f3ddab00','#ecd7a549'));
  }
  path('#fff6bd1f',[sun-35,0,sun+24,0,322,232,196,232]);path('#fff6bd14',[sun+45,0,sun+62,0,407,245,330,245]);
  rect(0,207,720,53,wash(207,53,'#8eac99','#56796a'));
  for(let i=0;i<67;i++){const x=(rnd(i)*800-run*.5+800)%800-40;rect(x,208+rnd(i+20)*37,7+42*rnd(i+9),1.4,Math.abs(x-sun)<64?'#ffe6a9b0':'#d1d8b568')}
  for(let i=-1;i<7;i++){
    const x=224*i-run*.69-47+rnd(i+40)*59;if(x< -92||x>812)continue;
    pine(x,246,214+rnd(i)*146,'#21453f','#60835877');rect(x+2,190,3,50,'#b29b6e6b');
  }
  rect(0,245,720,135,wash(245,135,'#806047','#392e28'));
  for(let i=-11;i<36;i++){
    const x=roadX+34*i;if(x< -64||x>780)continue;
    const y=247+rnd(i)*7;oval(x,y,33,11+rnd(i+7)*7,'#445936');oval(x+6,y-6,21,6,'#7f924a');
    for(let j=0;j<5;j++){const u=x+j*6;path(j%2?'#b3af5d':'#576932',[u,y,u-6+rnd(i+j)*12,y-9-rnd(i*j)*18,u+3,y])}
    if(i%5===0&&i!==20){rect(x-3,y-36,7,40,'#594532');rect(x-3,y-36,7,5,'#fff3bb');rect(x-3,y-31,7,5,'#d7663d')}
  }
  for(let i=-34;i<100;i++){
    const x=roadX+i*12;if(x< -75||x>790)continue;
    const y=ground(i*12);oval(x,y-20,22,8,'#59402f');oval(x,y-23,14+rnd(i+22)*18,1.7,'#b29361');
    oval(x,y+3,31,11,i>51?'#927044':'#493528');if(rnd(i)>.63)rect(x,y+4,11+rnd(i)*22,1.8,'#d3bc89a3');
  }
  for(let i=-3;i<9;i++){const x=roadX+i*143+29,y=315+rnd(i)*6;oval(x,y,28+rnd(i+9)*40,3.5,'#886f4c');oval(x-8,y-1,24,1.6,'#d9b57c');rect(x+24,y+1,11,1,'#fae3ae')}
  const finish=roadX+680,fy=ground(680);
  if(finish<730){
    rect(finish-2,fy-138,5,151,'#322f27');rect(finish,fy-138,2,151,'#f4d59b');
    rect(finish,fy-136,78,41,'#ffde78');rect(finish,fy-136,78,13,'#fcf8de');
    for(let i=0;i<12;i++)rect(finish+i*6.5,fy-136+(i%2)*6.5,6.5,6.5,'#203130');
    c.fillStyle='#213634';c.font='bold 16px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('脱困 →',finish+39,fy-108);
  }
  const wheels=[nose-183,nose-42],r=29,sink=3+4*b+4*drive,ys=wheels.map(x=>ground(x-roadX)-r+sink);
  const cy=(ys[0]+ys[1])/2,tilt=Math.atan2(ys[1]-ys[0],141)-gas*.019+drive*.009*Math.sin(t*29);
  c.save();c.translate(nose-112,cy+r-sink);c.rotate(tilt);oval(0,0,127,10,'#1e1a17a8');c.restore();
  c.save();c.translate(nose-112.5,cy+Math.sin(t*23)*drive*1.4);c.rotate(tilt);
  rect(-110,-28,213,29,'#26322f');rect(-108,-7,207,8,'#151d1e');
  for(const x of [-70.5,70.5]){path('#bf9e69',[x-19,-19,x+1,3,x+17,-16],4);rect(x-4,-31,8,28,'#c27d39')}
  rect(-110,-61,111,37,'#3b4340');rect(-107,-59,105,32,wash(-59,30,'#9a865b','#675940'));
  for(let j=0;j<3;j++){const x=-104+j*34;rect(x,-56,30,26,'#504734');rect(x+2,-54,26,22,'#887453');path('#beab78',[x+3,-53,x+27,-33],3)}
  path('#273e3c',[-108,-59,-95,-73,-42,-74,-23,-70,-3,-58]);rect(-92,-72,5,45,'#d38237');rect(-24,-69,5,42,'#d38237');
  path('#142d2d',[-2,-25,-2,-82,45,-82,69,-53,102,-49,109,-35,109,-12,0,-12]);
  path(wash(-81,65,glint,dark),[1,-24,1,-79,43,-79,67,-50,100,-46,105,-35,104,-20]);
  path('#162f34',[6,-74,42,-74,62,-48,6,-48]);path(wash(-72,21,'#96c5c0','#385663'),[9,-71,40,-71,55,-51,9,-51]);
  path('#d2f1e58c',[10,-71,35,-71,14,-51,10,-51]);rect(37,-74,4,26,'#182d30');rect(51,-57,9,10,'#1d3534');
  rect(0,-84,48,5,tone);rect(7,-43,11,3,'#1c3435');rect(-112,-31,113,14,dark);rect(-112,-31,113,4,tone);
  rect(-111,-22,8,6,'#fe653e');rect(99,-41,7,9,'#fff6c1');rect(92,-17,20,7,'#242e2c');rect(100,-16,12,3,'#b7c6bc');
  rect(-31,-16,63,10,'#172525');rect(-25,-12,51,3,'#8d998c');path('#35433c',[5,-17,5,-45,46,-45,46,-25],1.6);
  for(const x of [-70.5,70.5]){path('#182724',[x-38,-2,x-27,-25,x-17,-31,x+19,-31,x+29,-24,x+37,-2],9);path(tone,[x-39,-5,x-26,-29,x-17,-34,x+19,-34,x+29,-27,x+38,-7],4)}
  c.restore();
  wheels.forEach((x,j)=>{
    c.save();c.translate(x,ys[j]);c.rotate(spin);oval(0,0,27,27,'#18201f');
    for(let i=0;i<16;i++){rect(-4,-29,8,5,i%3?'#313331':'#6b5136');c.rotate(Math.PI/8)}
    oval(0,0,21,21,'#0e191b');oval(0,0,16,16,'#959d8b');oval(0,0,13,13,'#384444');
    for(let i=0;i<6;i++){rect(-1.6,-12,3.2,8,'#a2ab97');c.rotate(Math.PI/3)}
    oval(0,0,6,6,'#172123');oval(0,0,3,3,tone);rect(-2,-24,4,6,'#dbc284');c.restore();
    const y=ys[j]+r-sink,force=Math.min(1,.09*v+slip*.74+drive*.18);
    oval(x-6,y+2,32,3+sink*.3,'#5c432e');oval(x-15,y+2,17,1.2,'#c2a271');
    for(let i=0;i<Math.round(force*27);i++){
      const m=i+33*j,f=(t*(1.25+rnd(m)*.8)+rnd(m+2))%1,u=x-18-f*(37+force*86*rnd(m+7)),h=y-4-4*f*(1-f)*force*(18+56*rnd(m+11));
      oval(u,h,(2+rnd(m)*4)*(1-.65*f),1.3+2.9*(1-f),i%3?'#59402a':'#b28b58');
    }
  });
  for(let i=-21;i<78;i++){
    const x=roadX+i*18;if(x< -72||x>756)continue;
    const y=329+rnd(i)*27,r=7+17*rnd(i+22);oval(x,y,r,4+rnd(i)*7,'#332c24');oval(x-2,y-4,r*.65,2.7,'#806244');
    if(rnd(i+63)>.74)for(let j=-4;j<=4;j++)path(j%2?'#38473a':'#696e3d',[x,382,x+j*(7+rnd(i)*5),309+rnd(i+j)*45,x+j*4+6,382]);
  }
  rect(0,327,720,53,wash(327,53,'#18251f00','#17231dde'));
  c.restore();
}
