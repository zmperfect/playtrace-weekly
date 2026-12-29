"use strict";

function racingLabLink() {
  const link = element("a", "race-launch", "速度感 A/B 试驾");
  link.href = "#racing-lab";
  link.append(icon("arrow"));
  return link;
}

function renderRacingNav(nav, filters) {
  const group = element("div", "race-groups");
  const pool = filteredLibrary({ ...filters, q: "" });
  const groups = ["公路跑山", "街头追逐", "赛道与拉力", "漂移与喷气", "另类竞速"];
  for (const name of ["", ...groups]) {
    const count = pool.filter(g => !name || g.raceStudy?.group === name).length;
    if (name && !count && name !== filters.q) continue;
    const link = element("a", "", (name || "全部") + " · " + count);
    link.href = libraryUrl({ ...filters, q: name });
    if (filters.q === name) link.setAttribute("aria-current", "page");
    group.append(link);
  }
  const album = element("a", "race-album", filters.view ? "返回专题" : "进入画廊交叉筛选");
  album.href = libraryUrl({ genre: racingTag, q: filters.q, view: filters.view ? "" : "art" });
  nav.replaceChildren(racingLabLink(), album, group);
}

// One fixed-step simulation feeds both cameras. Projection and vibration never
// feed back into speed, steering, surface detection, or the automatic line.
(() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const { sin, cos, PI, abs } = Math;
  const lap = 24;
  const dt = 1 / 120;
  const road = z => 24 * sin(z / 83) + 6 * sin(z / 39) + 32 * cos(z / 175);
  const tangent = z => 24 / 83 * cos(z / 83) + 6 / 39 * cos(z / 39) - 32 / 175 * sin(z / 175);
  const height = z => 1.7 * sin(z / 47) + 4.3 * sin(z / 105);
  const curve = z => (tangent(z + 8) - tangent(z - 8)) / 16;
  function autoSpeed(t) {
    const keys = [[0,65],[5,202],[8,202],[10,99],[12,105],[16,215],[19,215],[21,85],[24,65]];
    const i = keys.findIndex(k => k[0] > t);
    if (i < 1) return 65;
    const [a, v] = keys[i - 1], [b, w] = keys[i];
    return v + (w - v) * (1 - cos(PI * (t - a) / (b - a))) / 2;
  }
  const rough = z => z % 190 > 165;
  const startState = (manual=false) => ({ tick: 0, z: 0, v: 65, x: manual ? 0 : -.75, steering: 0, roll: 0, bump: 0, brake: false });
  function advance(s, manual, keys) {
    s.tick++;
    if (!manual && s.tick === lap / dt) {
      Object.assign(s, startState());
      return;
    }
    const v0 = s.v;
    if (manual) {
      const throttle = keys.has("gas"), stop = keys.has("brake");
      const steer = Number(keys.has("right")) - Number(keys.has("left"));
      s.steering += (steer - s.steering) * (1 - Math.exp(-9 * dt));
      // The chassis tracks the road tangent. Input adjusts the lateral line.
      const drift = curve(s.z) * s.v * s.v / 90;
      s.x = clamp(s.x + (7 * s.steering - drift) * dt * Math.min(1, s.v / 55), -5, 5);
      const accel = stop ? -74 : throttle ? 44 - s.v * .085 : -11;
      s.v = clamp(s.v + (accel - (abs(s.x) > 4.2 ? s.v * .45 : 0)) * dt, 0, 220);
    } else {
      s.v = autoSpeed(s.tick * dt);
      s.x = 1.25 * sin(s.z / 59) - .75 * cos(s.z / 37);
      s.steering = .24 * cos(s.z / 59);
    }
    s.z += s.v / 3.6 * dt;
    s.brake = manual ? keys.has("brake") : s.v < v0 - .03;
    s.bump += ((rough(s.z) || abs(s.x) > 4.15 ? 1 : 0) - s.bump) * .11;
    s.roll += (clamp(curve(s.z) * s.v * s.v / 140 + s.steering, -1, 1) - s.roll) * .055;
  }

  function draw(ctx, s, fov, shake) {
    const W = 960, H = 510;
    const focal = 480 / Math.tan(fov * PI / 360);
    const strength = shake ? (s.v / 220) ** 1.65 * (2.9 + s.bump * 7) : 0;
    const t = s.tick * dt;
    const h = 205, near = 2.5, far = 350;
    const xBase = road(s.z), yBase = height(s.z);
    const slope = tangent(s.z), ySlope = (height(s.z + 12) - yBase) / 12;
    const line = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    const poly = (color, ...p) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.closePath(); ctx.fill();
    };
    const gradient = (y0, y1, ...colors) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    };
    const oval = (x, y, rx, ry, color) => {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 2 * PI); ctx.fillStyle = color; ctx.fill();
    };
    ctx.setTransform(ctx.canvas.width/W, 0, 0, ctx.canvas.height/H, 0, 0);
    ctx.save();
    ctx.translate(strength * (.6*sin(t*63)+.4*cos(t*39)), strength*(sin(t*78)+.3*cos(t*51)));
    ctx.translate(480, 260);
    ctx.rotate(strength * .0011 * cos(t*44));
    ctx.translate(-480, -260);
    line(-35, -30, 1030, 260, gradient(0,218,"#2f849e","#84c8cf","#ffe5ad"));
    const sun = 710 - slope * focal * .55;
    const glow = ctx.createRadialGradient(sun,122,16,sun,122,174);
    glow.addColorStop(0,"#fff6be"); glow.addColorStop(1,"#ffdc9200");
    line(sun-180,-40,360,340,glow);
    oval(sun,122,37,37,"#fff8d6");
    for (let i=0;i<8;i++) {
      const x = (i*293+231) % 1150 - 75 - 70*slope, y = 25 + (i*47)%107;
      poly("#ffffff69", x,y, x+42,y-3,x+70,y-7,x+103,y-2,x+180,y,x+72,y+1);
    }
    // Layered silhouettes behind the coastal highway.
    for (let k=0;k<3;k++) {
      const pts=[-40,220];
      for (let x=-40;x<=1020;x+=20) {
        const a=x+slope*focal*(.62+k*.14)+k*36;
        const rise=clamp(1-a/850,0,1);
        const y=173+19*k-(38+56*rise)*rise + (23*sin(a/67)+10*cos(a/28)+4*sin(a*.21))*(.38+rise);
        pts.push(x,y);
      }
      poly(["#779898","#537e81","#2a626a"][k],...pts,1020,222);
    }
    line(-40,212,1040,347,gradient(212,460,"#77c4bb","#278b97","#155369"));
    for(let i=0;i<22;i++) line(sun+sin(i*33)*i*4,216+i*2.7,i*2+11,1.4,"#ffebac88");
    const project = d => {
      const z = s.z+d, q=focal/d;
      return {x:480+(road(z)-xBase-slope*d-s.x*.78)*q,
              y:h+(2.65+yBase-height(z)+ySlope*d)*q,q,z};
    };
    function band(a,b,l,r,color) {
      poly(color,a.x+a.q*l,a.y,a.x+a.q*r,a.y,b.x+b.q*r,b.y,b.x+b.q*l,b.y);
    }
    function tree(x,y,u,i) {
      const size=(5.5+sin(i*64)*2.1)*u, w=size*.16;
      line(x-.1*u,y-size*.42,.2*u,size*.44,"#473b32");
      poly("#173d37",x,y-size,x-w,y-size*.32,x-w*.6,y-size*.14,x+w*.7,y-size*.15,x+w,y-size*.45);
      poly("#35604b",x,y-size,x+w,y-size*.45,x+w*.7,y-size*.15,x+.08*w,y-size*.23);
      poly("#6b8050",x,y-size,x+w,y-size*.45,x+w*.31,y-size*.63);
    }
    function sign(x,y,u,dir) {
      line(x-.07*u,y-u*2,.14*u,2*u,"#56584d");
      line(x-.77*u,y-2.6*u,1.54*u,1.4*u,"#f4ae39");
      ctx.save(); ctx.translate(x,y-1.9*u); ctx.scale(dir*u,u);
      poly("#262d2f",-.5,-.55,.05,-.55,.54,0,.05,.55,-.5,.55,0,0); ctx.restore();
    }
    const step=2.5;
    let a=project(far);
    for(let i=Math.floor((s.z+far)/step); i>=Math.floor((s.z+near)/step); i--) {
      const d=Math.max(near,i*step-s.z), b=project(d), u=b.q, x=b.x, y=b.y;
      if (b.y > 610 && a.y>610) break;
      if (a.y <= b.y) {
        band(a,b,-180,6.45,i%3 ? "#8b984e":"#9ba559");
        band(a,b,-6.45,6.45,"#dbb473");
        band(a,b,-5.35,5.35,i%2 ? "#3b444c":"#3c454d");
        band(a,b,-3.95,-2.1,"#343e461f");band(a,b,1.98,3.9,"#2b30351c");
        if(rough(i*step)) band(a,b,-5,5,"#bd9c7540");
        if(i%4===0) band(a,b,-.078,.078,"#ffefbc");
        for (const side of [-1,1]) {
          band(a,b,side*4.85,side*5.29,i%2?"#ef5635":"#f3e5c3");
          band(a,b,side*4.69,side*4.83,"#eeeacf");
          if(rough(i*step)) band(a,b,side*4.3,side*4.5,"#efab41");
        }
      }
      if (d>5) {
        const rail=x+5.88*u, last=a.x+5.88*a.q;
        line(rail-.065*u,y-.81*u,.13*u,.84*u,"#464e4b");
        poly("#b9c5bf",rail,y-.81*u,last,a.y-.81*a.q,last,a.y-.52*a.q,rail,y-.52*u);
        poly("#556667",rail,y-.56*u,last,a.y-.56*a.q,last,a.y-.46*a.q,rail,y-.46*u);
        if(i%4===0 || i%7===1) tree(x-(8.2+sin(i)*1.7)*u,y,u,i);
        if(i%9===0) tree(x-12.6*u,y,u*1.46,i+4);
        if(i%4===1) {
          line(x-5.9*u,y-.95*u,.15*u,.95*u,"#fff1ce");
          line(x-5.9*u,y-.79*u,.15*u,.26*u,"#242d37");
        }
        if(i%5===0 && abs(curve(b.z))>.004) {
          const dir=Math.sign(curve(b.z));
          sign(x-dir*6.25*u,y,u,dir);
        }
        if(i%38===28) {
          for(const side of [-1,1]) {
            const px=x+side*5.66*u;
            line(px,y-u*4.65,.09*u,4.65*u,"#182e37");
            poly("#f15d2e",px,y-u*4.65,px+u*1.05,y-u*4.28,px+u*.84,y-u*1.85,px,y-u*2.12);
            line(px,y-u*3.93,.86*u,.15*u,"#fff6ba");
          }
        }
      }
      a=b;
    }
    // Rear three-quarter details are fixed to the chase mount, as the lens pulls back.
    ctx.save();
    ctx.translate(480+s.x*17,408+sin(t*49)*s.bump*1.4);
    ctx.rotate(-s.roll*.034);
    oval(0,2,114,14,"#14222a83");
    for(const k of [-1,1]) {
      line(k*76-15,-26,30,36,"#141925");
      line(k*79-3,-31,6,33,"#303239");
    }
    poly("#b73819",-98,-46,-85,-68,-53,-95,-39,-100,45,-100,60,-93,85,-69,98,-49,95,-10,83,-2,-82,-2,-96,-13);
    poly("#ffbb38",-95,-47,-84,-68,-57,-72,-45,-96,44,-96,61,-72,83,-68,95,-47,90,-18,-90,-18);
    poly("#1d303d",-62,-69,-44,-93,44,-93,62,-69);
    poly("#54848d",-54,-75,-43,-91,40,-91,15,-85);
    poly("#fa7425",-96,-42,-76,-65,76,-65,96,-42,90,-17,-90,-17);
    poly("#ffca5b",-98,-47,-90,-55,90,-55,98,-47);
    line(-75,-67,6,15,"#1d2b32");line(69,-67,6,15,"#1d2b32");
    poly("#182938",-98,-69,-89,-74,89,-74,98,-69,94,-64,-94,-64);
    poly("#181c27",-94,-45,94,-45,90,-28,-90,-28);
    for(const side of [-1,1]) {
      ctx.save();ctx.scale(side,1);
      poly("#1f333d",76,-72,95,-76,99,-70,80,-65);
      for(const x of [42,58,74]) {
        ctx.shadowColor="#ff2419"; ctx.shadowBlur=s.brake?17:3;
        line(x,-41,11,8,s.brake?"#fff2c6":"#ff3827");
      }
      ctx.restore();
      oval(side*62,-10,11,6,"#8d9998"); oval(side*62,-10,8,5,"#151825");
    }
    line(-21,-29,42,14,"#ffe8c0");line(-16,-24,32,4,"#343b39");
    line(-28,-10,56,6,"#202a32");ctx.restore();
    ctx.restore();
  }
  window.racingLab = function racingLab() {
    window.stopRacingLab?.();
    const root = element("section","race-lab");
    root.id = "racing-lab";
    const back = element("a","guide-back","← 返回赛车手感");
    back.href = libraryUrl({genre:racingTag});
    const title = element("h1","","速度感 A/B 试驾");
    const intro = element("p","race-intro","同一辆车、同一时刻。先盯着护栏看速度，再盯着弯道出口，比较哪个镜头更容易看清路线。");
    const stage = element("div","race-stage");
    const hud = element("div","race-hud");
    const speed = element("strong"), roadLabel = element("span"), timeLabel = element("span");
    hud.append(speed,element("small","","km/h"),roadLabel,timeLabel);
    const views = element("div","race-views");
    const cameras = ["A","B"].map(key => {
      const box = element("div","race-camera");
      const canvas = element("canvas");
      canvas.width=960;canvas.height=510;
      canvas.setAttribute("aria-label",key+" 镜头下的海岸公路");
      const caption=element("span","race-caption");
      box.append(canvas,caption);views.append(box);
      return {box, caption, ctx:canvas.getContext("2d",{alpha:false})};
    });
    const progress=element("div","race-progress"), meter=element("i");
    progress.append(meter);
    const transport=element("div","race-transport");
    const drive=element("div","race-driving");
    const keyboard = new Set(), pointers = new Map(), taps = new Map();
    let s=startState(), manual=false, playing=false, frame=0, last=0, debt=0;
    // Even a short tap between animation frames gets a small input pulse.
    const keys = {has: key => keyboard.has(key) || (taps.get(key) || 0) > s.tick || [...pointers.values()].includes(key)};
    const clearInputs = () => { keyboard.clear(); pointers.clear(); taps.clear(); };
    let view="AB", mode="fov";
    const events = new AbortController(), signal = events.signal;
    const start=button("race-start","开始试驾",()=>run(!playing));
    const reset=button("","从头再跑",()=>restart(true));
    transport.append(start,reset);
    function toggleButtons(parent, label, items, read, change) {
      const group=element("div","race-choice");
      group.setAttribute("role","group");
      group.setAttribute("aria-label",label);
      for (const [key,text] of items) {
        const b=button("",text,()=>{change(key);sync()});
        b.dataset.choice=key;group.append(b);
      }
      parent.append(group);
      return () => {
        for(const b of group.children) b.setAttribute("aria-pressed",String(b.dataset.choice===read()));
      };
    }
    const showView=toggleButtons(transport,"镜头布局",[["A","A"],["B","B"],["AB","同屏对照"]],()=>view,key=>{view=key});
    stage.append(hud,views,progress,transport,drive);
    const controls=element("div","race-controls");
    const settings=element("div"), path=element("div");
    settings.append(element("h3","","B 镜头效果"));
    path.append(element("h3","","驾驶方式"));
    const showMode=toggleButtons(settings,"B 镜头效果",[["fov","动态视野"],["shake","镜头震动"],["both","两项全开"],["off","全部关闭"]],()=>mode,key=>{
      mode=key;
      if(view==="A") view="B";
    });
    const showPath=toggleButtons(path,"驾驶方式",[["auto","自动试跑"],["manual","自己开"]],()=>manual?"manual":"auto",key=>{
      if(manual!==(key==="manual")) { manual=key==="manual"; restart(false); }
    });
    const modeHelp=element("p"), pathHelp=element("p");
    settings.append(modeHelp);path.append(pathHelp);controls.append(settings,path);
    const keysHelp=element("p","race-keys","空格开始或暂停，按 1 / 2 / 3 切换 A、B、同屏。震动敏感时可只试动态视野。");
    root.append(back,title,intro,stage,controls,keysHelp);

    function paint() {
      const scaled=clamp((s.v-65)/150,0,1);
      const lens=mode==="both"||mode==="fov";
      const vibrating=mode==="both"||mode==="shake";
      const fov=64+scaled*23;
      for(const [i,c] of cameras.entries()) {
        if(c.box.hidden)continue;
        const angle=i&&lens?fov:64;
        const shake=i&&vibrating;
        const text=(i?"B":"A")+"   "+Math.round(angle)+"° · "+(shake?"震动开":"震动关");
        if(c.caption.textContent!==text)c.caption.textContent=text;
        draw(c.ctx,s,angle,shake);
      }
      const v=String(Math.round(s.v));
      if(speed.textContent!==v)speed.textContent=v;
      const state=s.v===0?"停车":abs(s.x)>4.15?"压到路肩":rough(s.z)?"粗糙路面":s.brake?"刹车减速":s.v>185?"高速巡航":"海岸公路";
      if(roadLabel.textContent!==state)roadLabel.textContent=state;
      const pos=manual?Math.round(s.z)+" m":(s.tick*dt).toFixed(1)+" / "+lap+" s";
      if(timeLabel.textContent!==pos) timeLabel.textContent=pos;
      meter.style.transform="scaleX("+(manual?s.v/220:s.tick*dt/lap)+")";
    }
    function sync() {
      showMode();showView();showPath();
      cameras[0].box.hidden=view==="B";cameras[1].box.hidden=view==="A";
      views.classList.toggle("race-single",view!=="AB");
      drive.hidden=!manual;
      modeHelp.textContent={
        fov:"B 的水平视野随车速从 64° 扩到 87°。看两侧树木进入画面的时机。",
        shake:"两边都固定 64°。只让 B 随速度轻震，橙色路段会更颠。",
        both:"B 同时拉宽视野、加入震动。留意过弯前能否稳稳看清箭头。",
        off:"现在两个镜头完全相同。打开一种效果再比较。"
      }[mode];
      pathHelp.textContent=manual?"按住 ↑ 加速、↓ 刹车，← → 调整走线。车会沿道路转向，压路肩会减速。":"每 24 秒重复同一条路线和速度曲线。试着在 200 km/h 附近暂停，切换效果。";
      paint();
    }
    function tick(now) {
      if (!root.isConnected) { window.stopRacingLab?.(); return; }
      debt+=Math.min((now-last)/1000,.1);last=now;
      while(debt>=dt){advance(s,manual,keys);debt-=dt}
      paint();frame=requestAnimationFrame(tick);
    }
    function run(on) {
      if(playing===on)return;
      playing=on;cancelAnimationFrame(frame);
      start.textContent=on?"暂停":s.tick?"继续试驾":"开始试驾";
      if(on){last=performance.now();frame=requestAnimationFrame(tick)}
      else clearInputs();
    }
    function restart(go) {
      run(false);clearInputs();s=startState(manual);debt=0;
      start.textContent="开始试驾";paint();if(go)run(true);
    }
    const arrows={ArrowLeft:"left",ArrowRight:"right",ArrowDown:"brake",ArrowUp:"gas"};
    for(const [key,text] of [["left","← 左"],["right","右 →"],["brake","刹车"],["gas","加速"]]) {
      const tap = () => { taps.set(key,s.tick+22);run(true); };
      const b=button("",text,e=>{ if (!e.detail) tap(); });
      b.addEventListener("pointerdown",e=>{
        e.preventDefault();b.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId,key);tap();
      });
      const release=e=>pointers.delete(e.pointerId);
      for(const evt of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(evt,release);
      b.addEventListener("contextmenu",e=>e.preventDefault());
      drive.append(b);
    }
    document.addEventListener("keydown",e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      if(manual && arrows[e.key]) {
        e.preventDefault();keyboard.add(arrows[e.key]);taps.set(arrows[e.key],s.tick+12);run(true);
      } else if(e.code==="Space" && !(e.target.closest("button,a") && e.target.matches(":focus-visible") && e.target!==start)) {
        e.preventDefault();if(!e.repeat)run(!playing);
      } else if(["1","2","3"].includes(e.key)) {
        view=["A","B","AB"][Number(e.key)-1];sync();
      }
    },{signal});
    document.addEventListener("keyup",e=>keyboard.delete(arrows[e.key]),{signal});
    window.addEventListener("blur",()=>run(false),{signal});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)run(false)},{signal});
    window.addEventListener("pagehide",()=>run(false),{signal});
    window.stopRacingLab=()=>{run(false);events.abort();window.stopRacingLab=null};
    sync();
    return root;
  };
})();
