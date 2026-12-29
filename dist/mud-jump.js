"use strict";

function mudJumpLink() {
  const link=element("a","race-launch mud-shortcut","试玩泥潭弹射赛车");
  link.href="#mud-jump";
  link.append(icon("arrow"));
  return link;
}

function mudJumpFeature() {
  const a=element("a","mud-feature");
  a.href="#mud-jump";
  const art=element("canvas");
  art.width=414;art.height=182;
  art.setAttribute("aria-hidden","true");
  const c=art.getContext("2d");
  mudJumpSky(c,414,220,80,0);
  c.translate(202,123);c.rotate(-0.17);c.scale(1.3,1.3);
  mudJumpCar(c,{spin:0.6,boost:1,lift:0.9});
  const text=element("span","mud-feature-title");
  text.append(element("b","","泥潭弹射赛车"),element("small","","单指挑战 · 90 秒"));
  const play=element("strong","", "试玩");
  play.append(icon("arrow"));
  a.append(art,text,play);
  return a;
}

function mudJumpGame() {
  const root=element("section","mud-game");
  root.id="mud-jump";
  root.setAttribute("aria-label","泥潭弹射赛车");
  root.innerHTML=`
    <div class="mud-menu">
      <a class="mud-home">‹ 模拟驾驶</a>
      <span class="mud-record">最佳 <b>0</b></span>
      <button class="mud-volume" aria-label="音效" title="音效">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/><path class="mud-waves" d="M15 9q3 3 0 6m3-10q7 7 0 14"/><path class="mud-mute" d="m16 9 6 6m0-6-6 6"/></svg>
      </button>
      <button class="mud-pause" title="暂停" aria-label="暂停"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke-width="4"/></svg></button>
      <button class="mud-reset" title="重新开始" aria-label="重新开始"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 4 0 6h6M3 10a9 9 0 1 1 1 7"/></svg></button>
    </div>
    <div class="mud-stage">
      <div class="mud-scorebar">
        <span class="mud-left"><small>剩余时间</small><b>1:30</b></span>
        <span class="mud-distance"><small>距离</small><b>0 m</b></span>
        <span class="mud-chain"><small>完美连击</small><b>×0</b></span>
        <span class="mud-score"><small>得分</small><b>000000</b></span>
      </div>
      <div class="mud-view">
        <canvas aria-label="越野车赛道，按住蓄力，进入绿色区域时松手"></canvas>
        <h1 class="mud-logo"><span>泥潭</span><em>弹射赛车</em></h1>
        <div class="mud-pop" hidden></div>
        <div class="mud-combo" hidden></div>
      </div>
      <div class="mud-dashboard">
        <div class="mud-instruments">
          <div class="mud-hint"><b>蓄力</b><span>指针进入绿区就松手</span></div>
          <div class="mud-meter" aria-hidden="true">
            <div class="mud-fill"></div><div class="mud-green"></div><div class="mud-ticks"></div><div class="mud-pin"></div>
          </div>
        </div>
        <button class="mud-throttle" type="button" aria-describedby="mud-directions"><i></i><span>按住蓄力</span><i></i></button>
      </div>
      <div class="mud-cover" hidden>
        <div class="mud-card" role="dialog" aria-labelledby="mud-message">
          <small>泥潭弹射赛车</small>
          <h2 id="mud-message"></h2>
          <p class="mud-summary"></p>
          <p class="mud-recap"></p>
          <div class="mud-actions">
            <button class="mud-again">重新开始</button>
            <button class="mud-go">继续</button>
          </div>
        </div>
      </div>
    </div>
    <div class="mud-foot">
      <p id="mud-directions">按住赛道、油门或空格键，指针进绿区时松手。连续 3 次完美弹射触发氮气。</p>
      <a href="#sim-lab/mud">对比抓地力 A/B ↗</a>
    </div>`;
  const get=sel=>root.querySelector(sel);
  get(".mud-home").href=libraryUrl({genre:simulationTag});
  const stage=get(".mud-stage"),canvas=get("canvas"),pedal=get(".mud-throttle");
  const pauseButton=get(".mud-pause"),resetButton=get(".mud-reset"),volume=get(".mud-volume");
  const cover=get(".mud-cover"),go=get(".mud-go"),again=get(".mud-again"),title=get(".mud-logo");
  const readout=get(".mud-hint b"),tip=get(".mud-hint span"),caption=get(".mud-throttle span");
  const pin=get(".mud-pin"),bar=get(".mud-fill"),target=get(".mud-green"),pop=get(".mud-pop"),badge=get(".mud-combo");
  const timer=get(".mud-left b"),distance=get(".mud-distance b"),points=get(".mud-score b"),chain=get(".mud-chain b");
  const high=get(".mud-record b"),events=new AbortController();
  function listen(node,type,fn) { node.addEventListener(type,fn,{signal:events.signal}); }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const audio=mudJumpSound(),view=mudRaceScene(canvas,reduced);
  const key="playtrace.mudjump.v1";
  let best=0,sound=true;
  try {
    best=Number(localStorage.getItem(key))||0;
    sound=localStorage.getItem(key+".sound")!=="off";
  } catch {}
  function text(node,value) {if(node.textContent!==value) node.textContent=value;}
  function format(n) {return String(n).padStart(2,"0");}
  function save(k,v){try {localStorage.setItem(k,v);} catch {}}
  function volumeUI() {
    volume.setAttribute("aria-pressed",String(sound));
    audio.mute(!sound);
  }
  volumeUI();
  let s=mudRace.initial(),screen="idle",frame,last,elapsed=0,owner=null,lap=-1;
  const step=1/120;
  function show() {
    const idle=screen==="idle",green=mudRace.green(s),active=s.phase==="pit" && s.held;
    const stuck=s.phase==="stuck",run=s.phase==="run",ready=active && green;
    const sec=Math.ceil(mudRace.duration-s.t);
    text(timer,Math.floor(sec/60)+":"+format(sec%60));
    timer.classList.toggle("mud-urgent",sec<=10);
    text(high,String(best));
    text(distance,mudRace.meters(s)+" m");
    text(points,String(mudRace.score(s)).padStart(6,"0"));
    text(chain,"×"+s.combo);
    pauseButton.disabled=screen!=="live";
    resetButton.disabled=screen!=="live";
    title.hidden=!idle;
    pop.hidden=!s.labelTime || idle;
    if(!pop.hidden) {
      if(pop.textContent!==s.label) text(pop,s.label);
      pop.dataset.tone=s.hitType;
      pop.style.opacity=String(Math.min(1,s.labelTime*6));
    }
    badge.hidden=idle || !s.combo || !pop.hidden || s.phase!=="pit";
    if(!badge.hidden) text(badge,"再来 "+(3-s.combo%3)+" 次完美弹射就能触发氮气");
    if (s.lap!==lap) {
      lap=s.lap;
      target.style.left=s.gate.lo*100+"%";
      target.style.width=(s.gate.hi-s.gate.lo)*100+"%";
    }
    const charge=stuck?1:s.charge;
    bar.style.transform="scaleX("+charge+")";
    pin.style.left=charge*100+"%";
    stage.classList.toggle("mud-hot",ready);
    stage.classList.toggle("mud-late",stuck || s.charge>s.gate.hi);
    pedal.classList.toggle("mud-down",s.held);
    text(readout,run ? Math.round(s.v*3.6/32)+" km/h" : active ? Math.floor(charge*100)+"%" : "蓄力");
    text(tip,s.phase==="bite" ? "轮胎咬地" : s.feedbackTime ? s.feedback : stuck ? "先松手，再重新蓄力" :
      run ? s.held ? "入泥后自动蓄力" : "按住加速，提前准备下一次" :
      ready ? "现在松手！" : active && s.charge>s.gate.hi ? "快松手，要打滑了" : "指针进入绿区就松手");
    text(caption,stuck ? "松手重试" : run ? (s.held ? "加速中" : "按住加速") :
      s.phase==="bite" ? "弹射！" : ready ? "松手弹射！" : active ? (s.charge>s.gate.hi ? "快松手" : "继续按住") : "按住蓄力");
    view.paint(s);
  }
  function modal(next) {
    screen=next;
    cover.hidden=false;
    get(".mud-menu").inert=true;
    const end=next==="end",reset=next==="reset";
    const result=mudRace.score(s),record=result>best;
    if (end && record) {
      best=result;
      save(key,String(best));
    }
    text(get("#mud-message"),end ? (record ? "新纪录！" : "冲线！") : reset ? "重新开始？" : "已暂停");
    text(get(".mud-summary"),end ? result+" 分" : reset ? "本局进度将清空" : "还剩 "+Math.ceil(mudRace.duration-s.t)+" 秒");
    text(get(".mud-recap"),end ? mudRace.meters(s)+" 米 · 撞碎 "+s.crates+" 箱 · 完美 "+s.perfects+" 次 · 最高 "+s.maxCombo+" 连击" :
      "继续后按住加速，进绿区松手");
    again.hidden=end;
    text(go,end ? "再来一局" : reset ? "继续本局" : "继续");
    pedal.disabled=true;
    go.focus({preventScroll:true});
  }
  function emit(type,box) {
    view.trigger(s,type,box);
    if(sound) audio.hit(type);
    if(type==="finish") {
      owner=null;
      audio.suspend();
      modal("end");
    }
  }
  // Advance up to pointer-up itself. A release between frames should land
  // on the same part of the gauge on 30, 60 and 120 Hz screens.
  function advance(now) {
    if (screen!=="live") return;
    elapsed+=Math.max(0,Math.min((now-last)*0.001,0.25));
    last=Math.max(now,last);
    while (elapsed>=step && screen==="live") {
      mudRace.tick(s,step,emit);
      view.advance(s,step);
      elapsed-=step;
    }
  }
  function loop(now) {
    if (screen!=="live") return;
    advance(now);
    audio.update(s.v/1030,s.charge,s.air,s.flame);
    show();
    if(screen==="live") frame=requestAnimationFrame(loop);
  }
  function begin() {
    screen="live";
    last=performance.now();
    if (sound) audio.unlock();
    frame=requestAnimationFrame(loop);
  }
  function pause(next="pause") {
    if (screen!=="live") return;
    cancelAnimationFrame(frame);
    owner=null;
    s.held=false;
    if(s.phase==="stuck" || s.phase==="pit") {s.charge=0;s.phase="pit";}
    audio.suspend();
    modal(next);
    show();
  }
  function resume(fresh) {
    cover.hidden=true;
    get(".mud-menu").inert=false;
    pedal.disabled=false;
    owner=null;
    if (fresh) {
      screen="idle"; elapsed=0; lap=-1; s=mudRace.initial(); view.reset();
    } else begin();
    pedal.focus({preventScroll:true});
    show();
  }
  function down(id) {
    if (owner!==null || !cover.hidden) return;
    if (screen==="idle") begin();
    advance(performance.now());
    if (screen!=="live") return;
    owner=id;
    mudRace.press(s);
    show();
  }
  function up(id) {
    if (owner!==id) return;
    owner=null;
    advance(performance.now());
    if (screen!=="live") return;
    mudRace.release(s,emit);
    show();
  }
  for (const zone of [canvas,pedal]) {
    listen(zone,"pointerdown",e=>{
      if(e.button!==0 || owner!==null || !e.isPrimary) return;
      e.preventDefault();
      zone.setPointerCapture(e.pointerId);
      pedal.focus({preventScroll:true});
      down(e.pointerId);
    });
    listen(zone,"pointerup",e=>up(e.pointerId));
    for(const name of ["pointercancel","lostpointercapture"])
      listen(zone,name,e=>{if(owner===e.pointerId) pause();});
    listen(zone,"contextmenu",e=>e.preventDefault());
  }
  listen(window,"keydown",e=>{
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code==="Escape" && screen==="live") {pause();return;}
    if (e.code!=="Space" || !cover.hidden || e.target.closest?.("textarea,input,select,[contenteditable]")) return;
    if(e.target!==pedal && e.target.closest?.("button,a")) return;
    e.preventDefault();
    if(!e.repeat) down("space");
  });
  listen(window,"keyup",e=>{ if(e.code==="Space") up("space"); });
  listen(window,"blur",()=>pause());
  listen(document,"visibilitychange",()=>{if(document.hidden)pause();});
  listen(window,"pagehide",()=>pause());
  listen(pauseButton,"click",()=>pause());
  listen(resetButton,"click",()=>pause("reset"));
  listen(again,"click",()=>resume(true));
  listen(go,"click",()=>resume(screen==="end"));
  listen(volume,"click",()=>{
    sound=!sound;volumeUI();save(key+".sound",sound ? "on":"off");
    if (screen==="live" && sound) audio.unlock();
    if(cover.hidden) pedal.focus({preventScroll:true});
  });
  const resize=()=>{if(root.isConnected){view.size();show();}};
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  window.stopMudJump=()=>{
    cancelAnimationFrame(frame);
    observer.disconnect();
    events.abort();
    audio.destroy();
    window.stopMudJump=null;
  };
  return root;
}
