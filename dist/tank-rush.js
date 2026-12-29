/* 两分钟坦克大战 — the same fixed-step battle runs in the reader and Node tests. */
(() => {
  "use strict";
  const W=400,H=448,limit=120,cap=15,dt=1/60;
  const specs=[
    {name:"轻坦",tag:"快攻",price:4,hp:48,speed:86,range:83,damage:8,reload:.73,r:10},
    {name:"重坦",tag:"扛伤",price:7,hp:121,speed:52,range:89,damage:21,reload:1.27,r:13},
    {name:"火箭车",tag:"溅射",price:8,hp:43,speed:64,range:139,damage:23,reload:1.72,r:11}
  ];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  function base(side) {
    return {x:200,y:side?39:H-39,hp:1250,max:1250,side,r:30,hq:true,angle:side?Math.PI/2:-Math.PI/2,cool:0,flash:0,kick:0};
  }
  const group=(g,s)=>g.units.filter(u=>u.side===s && u.hp>0);
  const income=(g,s)=>3+2*g.mines.filter(m=>m.owner===s).length;
  function spawn(g,side,type,x,y) {
    const p=specs[type],angle=side?Math.PI/2:-Math.PI/2;
    g.units.push({id:g.serial++,side,type,x,y,r:p.r,hp:p.hp,max:p.hp,angle,hull:angle,
      flash:0,kick:0,cool:.14,motion:0,trail:0});
  }
  function fresh(){
    const g={time:0,state:"ready",bases:[base(0),base(1)],mines:[80,320].map(x=>({x,y:H/2,owner:-1,level:0})),
      units:[],serial:0,gold:[12,8],produced:[0,0],kills:[0,0],taken:0,events:[],shots:[],
      nextPay:3,nextBuy:1.8,goal:{x:200,y:H-109},target:null,holding:false,raid:0,regroup:0};
    for(const s of [0,1]){
      spawn(g,s,0,175,s?89:H-89);spawn(g,s,0,225,s?89:H-89);
      spawn(g,s,1,200,s?112:H-112);
    }
    return g;
  }
  const active=g=>g.state==="ready"||g.state==="playing";
  function buy(g,type,side=0){
    const p=specs[type];
    if(!active(g)||!p||g.gold[side]<p.price||group(g,side).length>=cap)return false;
    g.state="playing";g.gold[side]-=p.price;
    const n=g.produced[side]++;
    const x=200+(n%2?1:-1)*(48+(n%3)*18),y=side?60:H-60;
    spawn(g,side,type,x,y);g.events.push({kind:"buy",side,x,y,type});
    return true;
  }
  function order(g,x,y,holding=false) {
    if(!active(g)||!Number.isFinite(x)||!Number.isFinite(y))return;
    g.state="playing";g.holding=holding;
    const point={x:clamp(x,15,W-15),y:clamp(y,16,H-16)};
    const home=dist(point,g.bases[0])<43;
    const mine=g.mines.find(m=>dist(m,point)<47);
    const aim=dist(g.bases[1],point)<50 ? g.bases[1] :
      !mine && !home && group(g,1).filter(u=>dist(u,point)<21).sort((a,b)=>dist(a,point)-dist(b,point))[0];
    g.target=aim||null;
    g.goal=home?{x:200,y:H-104}:mine?{x:mine.x,y:mine.y}:aim?{x:aim.x,y:aim.y}:point;
    if(!holding)g.events.push({kind:"order",...g.goal,focus:!!aim});
  }
  function directAI(g) {
    const enemies=group(g,0),own=group(g,1);
    const intruder=enemies.sort((a,b)=>a.y-b.y)[0];
    const threatened=intruder && intruder.y<144;
    const staging=g.time<15 || (g.time<90 && g.time%32<9);
    const mine=g.mines[g.time<15?0:g.raid%2];
    g.ai=threatened ? {x:intruder.x,y:Math.max(85,intruder.y)} :
      staging ? {x:mine.x,y:mine.y} : {x:200,y:H-102};
    if(!threatened && own.length<2 && g.time<80)g.ai={x:200,y:112};
    g.nextOrder=g.time+1;
  }
  function move(g,team,s) {
    const focus=s?null:g.target,goal=s?g.ai:g.goal;
    const dir=s?1:-1;
    // Heavy hulls lead the formation. Rocket trucks stop one row farther back.
    team.sort((a,b)=>[1,0,2][a.type]-[1,0,2][b.type]||a.id-b.id);
    const columns=Math.min(5,Math.ceil(Math.sqrt(team.length*1.35)));
    for(let i=0;i<team.length;i++){
      const u=team[i],p=specs[u.type],row=Math.floor(i/columns);
      const width=Math.min(columns,team.length-row*columns);
      const offset=(i%columns-(width-1)/2)*29;
      const depth=(row-(Math.ceil(team.length/columns)-1)/2)*27;
      let tx=goal.x+offset,ty=goal.y-dir*(depth+(u.type===2?19:0));
      if(focus){
        const gap=focus.r+p.range-17;
        const dx=clamp(u.x-focus.x,-gap*.8,gap*.8);
        tx=focus.x+clamp(offset+dx*.24,-gap*.75,gap*.75);
        ty=focus.y+Math.sqrt(Math.max(0,gap*gap-(tx-focus.x)**2));
        if(dist(focus,u)<p.range+focus.r-4 && !g.holding){tx=u.x;ty=u.y;}
      }
      const dx=clamp(tx,14,W-14)-u.x,dy=clamp(ty,16,H-16)-u.y;
      const len=Math.hypot(dx,dy);
      if(len>1.5){
        const step=Math.min(p.speed*dt,len);
        u.x+=dx*step/len;u.y+=dy*step/len;
        u.hull=Math.atan2(dy,dx);u.motion+=step;u.trail+=step;
        if(u.trail>11){
          g.events.push({kind:"track",x:u.x,y:u.y,angle:u.hull});u.trail=0;
        }
      }
    }
  }
  function separate(g){
    const all=[...g.units,...g.bases];
    for(let i=0;i<g.units.length;i++){
      const u=all[i];
      for(let j=i+1;j<all.length;j++){
        const b=all[j],r=u.r+b.r+1;
        if(Math.abs(u.x-b.x)>r || Math.abs(u.y-b.y)>r)continue;
        const d=dist(u,b);
        if(d>=r)continue;
        const gap=(r-d)*(b.hq?1:.5),x=d?(u.x-b.x)/d:1,y=d?(u.y-b.y)/d:0;
        u.x+=x*gap;u.y+=y*gap;
        if(!b.hq){b.x-=x*gap;b.y-=y*gap;}
      }
      u.x=clamp(u.x,13,W-13);u.y=clamp(u.y,16,H-16);
    }
  }
  function capture(g){
    for(const m of g.mines){
      const near=s=>g.units.some(u=>u.side===s && dist(m,u)<47);
      const blue=near(0),red=near(1);
      m.contested=blue&&red;
      if(blue===red)continue;
      const side=blue?0:1;
      m.level=clamp(m.level+(blue?1:-1)*dt/2,-1,1);
      if(m.owner===0 && m.level<=0 || m.owner===1 && m.level>=0)m.owner=-1;
      if(Math.abs(m.level)>.9999 && m.owner!==side){
        m.owner=side;
        if(!side)g.taken++;
        else g.raid++;
        g.events.push({kind:"capture",x:m.x,y:m.y,side});
      }
    }
  }
  function fire(g,u,foes){
    const p=u.hq?{range:136,reload:.9,damage:13}:specs[u.type];
    u.cool-=dt;u.kick=Math.max(0,u.kick-6*dt);u.flash=Math.max(0,u.flash-7*dt);
    if(!u.side && !u.hq && g.holding)return;
    const can=e=>e && e.hp>0 && dist(e,u)<=p.range+e.r;
    let target=!u.side && !u.hq && can(g.target)?g.target:null;
    if(!target) {
      for(const e of foes)if(can(e)&&(!target || dist(e,u)<dist(target,u)))target=e;
      if(!u.hq && !target && can(g.bases[1-u.side]))target=g.bases[1-u.side];
    }
    if(!target){if(!u.hq)u.angle=u.hull;return;}
    u.angle=Math.atan2(target.y-u.y,target.x-u.x);
    if(u.cool>0)return;
    u.cool=p.reload;u.kick=1;
    const rocket=u.type===2;
    const x=u.x+Math.cos(u.angle)*(u.r+4),y=u.y+Math.sin(u.angle)*(u.r+4);
    g.shots.push({x,y,target,side:u.side,rocket,power:p.damage});
    g.events.push({kind:"fire",x,y,side:u.side,rocket});
  }
  function hurt(g,t,damage) {
    if(t.hp<=0)return;
    t.hp=Math.max(0,t.hp-damage);t.flash=1;
    if(!t.hp){
      if(!t.hq)g.kills[1-t.side]++;
      g.events.push({kind:"boom",x:t.x,y:t.y,side:t.side,hq:t.hq});
    }
  }
  function resolve(g){
    g.shots=g.shots.filter(s=>{
      const t=s.target,d=dist(s,t),speed=(s.rocket?222:365)*dt;
      if(d>speed+t.r*.62){
        s.x+=(t.x-s.x)*speed/d;s.y+=(t.y-s.y)*speed/d;
        return true;
      }
      hurt(g,t,s.power);
      if(s.rocket)for(const e of g.units){
        if(e.side!==s.side && e!==t && dist(e,t)<46)hurt(g,e,Math.round(s.power*.5));
      }
      g.events.push({kind:"hit",x:s.x,y:s.y,rocket:s.rocket});
      return false;
    });
    g.units=g.units.filter(u=>u.hp>0);
    if(g.target?.hp<=0)g.target=null;
  }
  function tick(g){
    if(g.state!=="playing")return;
    g.time=Math.min(g.time+dt,limit);
    if(g.time+1e-7>=g.nextPay){
      for(let i=0;i<2;i++)g.gold[i]+=income(g,i);
      g.events.push({kind:"pay",amount:income(g,0)});
      g.nextPay+=3;
    }
    if(g.time>=g.nextBuy){
      const plan=[0,1,0,2,1,0,1,2];
      const type=plan[g.produced[1]%plan.length];
      if(buy(g,type,1))g.nextBuy=g.time+2.2;
      else g.nextBuy=g.time+.4;
    }
    if(!g.ai || g.time>=g.nextOrder)directAI(g);
    // A player with no tanks can always rebuild a small group at home.
    if(!g.units.some(u=>!u.side) && g.time>=g.regroup){
      spawn(g,0,0,160,H-70);
      g.regroup=g.time+12;
      g.goal={x:200,y:H-103};g.target=null;
      g.events.push({kind:"backup"});
    }
    const blue=group(g,0),red=group(g,1);
    if(g.target){g.goal={x:g.target.x,y:g.target.y};}
    move(g,blue,0);move(g,red,1);
    separate(g);capture(g);
    for(const u of [...g.units,...g.bases])fire(g,u,u.side?blue:red);
    resolve(g);
    if(g.bases[0].hp<=0)g.state="lost";
    else if(g.bases[1].hp<=0)g.state="won";
    else if(g.time>=limit-1e-7){g.time=limit;g.state="timeout";}
  }
  if(typeof module==="object"&&module.exports){
    module.exports={fresh,order,buy,tick,group,income,specs,dt,limit,cap};
    return;
  }

  const art=window.TankArt,blue="#36daff",red="#ff4b50",ink="#182039",sun="#ffdd54";
  function canvas(w,h,draw) {
    const el=element("canvas");el.width=w*2;el.height=h*2;
    el.setAttribute("aria-hidden","true");
    const c=el.getContext("2d");c.scale(2,2);draw?.(c);return el;
  }
  function at(c,x,y,draw){c.save();c.translate(x,y);draw(c);c.restore();}
  function icon(c,type,x,y,k,angle=-.56){
    at(c,x,y,()=>{
      c.scale(k,k);
      art.tank(c,{type,side:0,hull:angle,angle,flash:0,kick:0,motion:0});
    });
  }
  window.tankRushFeature=()=>{
    const a=element("a","mj-feature tr-feature");
    a.href="#tank-rush";
    a.innerHTML="<span><b>两分钟坦克大战</b><small>单指带队 · 抢矿拆基地</small></span><strong>试玩 ↗</strong>";
    a.prepend(canvas(112,70,c=>{
      at(c,80,34,()=>art.mine(c,{x:0,owner:-1},0));
      icon(c,1,34,37,1.86);
    }));
    return a;
  };

  function renderer(c,quiet){
    const terrain=canvas(W,H,window.paintDunes);
    let fx=[],shake=0;
    function mark(e,life){
      fx.push({...e,life,age:0});
    }
    function event(e){
      const big=e.kind==="boom",impact=e.kind==="hit";
      if(big||impact||e.kind==="fire"){
        const r=big?(e.hq?55:27):impact?(e.rocket?19:12):7;
        mark({...e,kind:"blast",r},big?.52:impact?.22:.105);
        if(!quiet&&(big||impact&&e.rocket)){
          shake=Math.max(shake,big?3.1:1.1);
          for(let i=0;i<(big?11:5);i++){
            const a=Math.random()*Math.PI*2,v=r*(2+Math.random()*4);
            mark({...e,kind:"spark",vx:v*Math.cos(a),vy:v*Math.sin(a)},.19+Math.random()*.21);
          }
        }
      }else if(e.kind==="track")mark(e,1.55);
      else if(e.kind==="order")mark(e,.43);
      else if(e.kind==="capture")mark({...e,kind:"label",text:e.side?"敌方占矿":"占矿 +2",y:e.y-39},1.18);
      else if(e.kind==="pay")mark({kind:"label",x:273,y:H-34,text:"+"+e.amount,side:0},.92);
      else if(e.kind==="buy")mark({...e,kind:"label",text:"+"+specs[e.type].name},.75);
    }
    function circle(x,y,r,fill,stroke,lw=2){
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);
      if(fill){c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
    }
    function label(text,x,y,color="#fff5cb",size=13){
      c.font="900 "+size+"px system-ui,sans-serif";c.textAlign="center";c.lineJoin="round";
      c.strokeStyle=ink;c.lineWidth=4;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
    }
    function health(u){
      const w=u.hq?75:22,h=u.hq?6:3;
      const y=Math.round(u.y+(u.hq?(u.side?30:-36):-u.r-7)),x=Math.round(u.x-w/2);
      c.fillStyle=ink;c.fillRect(x-1,y-1,w+2,h+2);
      c.fillStyle=u.side?red:blue;c.fillRect(x,y,Math.ceil(w*u.hp/u.max),h);
      if(u.hq){
        c.fillStyle=ink;
        for(let i=1;i<5;i++)c.fillRect(x+i*15,y,1,h);
        label(Math.ceil(100*u.hp/u.max)+"%",x+w+25,y+8,"#fff",12);
      }
    }
    function draw(g,t,elapsed){
      c.save();
      shake=Math.max(0,shake-elapsed*18);
      if(shake)c.translate((Math.random()*2-1)*shake,(Math.random()*2-1)*shake);
      c.drawImage(terrain,0,0,W,H);
      for(const f of fx)f.age+=elapsed;
      fx=fx.filter(f=>f.age<f.life);
      for(const f of fx)if(f.kind==="track")at(c,f.x,f.y,()=>{
        c.rotate(f.angle);c.globalAlpha=.27*(1-f.age/f.life);c.fillStyle="#783b22";
        for(let i=-4;i<=4;i+=4){c.fillRect(i,-9,2,4);c.fillRect(i,5,2,4);}
      });
      for(const m of g.mines){
        const color=m.owner===-1?"#fff2af":m.owner?red:blue;
        circle(m.x,m.y,47,color+"44","#6338208a",4);
        c.setLineDash([6,4]);circle(m.x,m.y,47,null,color,2.7);c.setLineDash([]);
        if(m.level){
          c.beginPath();c.arc(m.x,m.y,47,-Math.PI/2,Math.PI*(2*Math.abs(m.level)-.5));
          c.strokeStyle=m.level>0?blue:red;c.lineWidth=5;c.stroke();
        }
        at(c,m.x,m.y,()=>art.mine(c,m,t));
      }
      const ready=g.state==="ready",dest=ready?g.mines[0]:g.goal,pulse=Math.sin(t*5);
      const allies=group(g,0);
      if(allies.length&&active(g)){
        const mid=n=>allies.reduce((sum,u)=>sum+u[n],0)/allies.length;
        const x=mid("x"),y=mid("y"),a=Math.atan2(dest.y-y,dest.x-x),len=Math.hypot(dest.x-x,dest.y-y);
        const color=g.target?"#ffe45a":"#b9ffff";
        if(len>46)at(c,x,y,()=>{
          c.rotate(a);c.setLineDash([5,7]);c.lineDashOffset=-t*26;
          c.beginPath();c.moveTo(16,0);c.lineTo(len-20,0);
          c.lineWidth=4;c.strokeStyle="#21425d9e";c.stroke();c.lineWidth=2.3;c.strokeStyle=color;c.stroke();
        });
        if(!ready&&(!g.target||g.holding)){
          circle(dest.x,dest.y,12+2*pulse,"#229eff55",ink,4);
          circle(dest.x,dest.y,12+2*pulse,null,color);
          circle(dest.x,dest.y,3,color);
        }
      }
      for(const u of g.bases)if(u.hp>0){at(c,u.x,u.y,()=>art.hq(c,u,t));health(u);}
      for(const u of g.units)at(c,u.x,u.y,()=>art.tank(c,u));
      for(const u of g.units)if(u.hp<u.max)health(u);
      if(g.target)at(c,g.target.x,g.target.y,()=>{
        const r=g.target.r+8+pulse*2;
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);
          c.beginPath();c.moveTo(-7,-r-6);c.lineTo(0,-r+3);c.lineTo(7,-r-6);c.closePath();
          c.fillStyle=sun;c.fill();c.lineWidth=1.7;c.strokeStyle=ink;c.stroke();
        }
      });
      if(ready){
        label("击破红方基地",94,46,"#ffdbb6",14);
        label("我方",132,411,"#c8faff",14);
        label("点这里抢矿",80,151,"#fff4bb",15);
        at(c,80,164+3*pulse,()=>{
          c.beginPath();c.moveTo(-9,-4);c.lineTo(0,3);c.lineTo(9,-4);
          c.lineJoin="round";c.lineCap="round";c.strokeStyle=ink;c.lineWidth=7;c.stroke();
          c.lineWidth=3.5;c.strokeStyle=sun;c.stroke();
        });
      }
      for(const s of g.shots)at(c,s.x,s.y,()=>{
        c.rotate(Math.atan2(s.target.y-s.y,s.target.x-s.x));
        c.fillStyle=s.rocket?"#ff7b20":s.side?"#f85731":"#009de6";c.fillRect(s.rocket?-21:-10,-2,s.rocket?22:11,4);
        c.fillStyle="#fffad3";c.fillRect(-8,-1,8,2);
        circle(0,0,s.rocket?4:2.5,s.rocket?sun:"#fffbda",ink,1);
      });
      for(const f of fx)if(f.kind!=="track")at(c,f.x,f.y,()=>{
        const p=f.age/f.life;
        c.globalAlpha=Math.min(1,2.4*(1-p));
        if(f.kind==="order")circle(0,0,8+p*32,null,f.focus?sun:"#ecffff",3);
        if(f.kind==="label")label(f.text,0,-p*21,f.side?"#ffb89c":sun,14);
        if(f.kind==="spark")circle(f.vx*f.age,f.vy*f.age+210*f.age**2,2.3-p*1.8,sun,"#e44924",1);
        if(f.kind==="blast"){
          const r=f.r*(.42+.65*Math.sin(p*2.6));
          circle(0,0,r,null,"#ffecd7",1.7);
          for(let j=0;j<5;j++){
            c.rotate(2*Math.PI/5);
            circle(0,-p*r*.63,r*(.52-.25*p),p>.65?"#834833":"#ff771c","#bf3e25",1);
          }
          circle(0,0,r*(1-p)*.68,sun);
          circle(0,0,r*(1-p)*.48,"#ffffe8");
        }
      });
      c.restore();
    }
    return {draw,event,clear(){fx=[];shake=0;}};
  }

  let dispose;
  window.stopTankRush=()=>{dispose?.();dispose=null;};
  window.tankRush=()=>{
    window.stopTankRush();
    const root=element("section","tr-game");
    root.id="tank-rush";
    root.innerHTML=[
      '<div class="tr-menu"><a href="'+libraryUrl({genre:rtsTag})+'">← 即时战略 RTS</a>',
      '<button class="tr-sound" aria-pressed="true">音效开</button><button class="tr-help">玩法</button><button class="tr-pause">暂停</button></div>',
      '<div class="tr-shell"><div class="tr-head"><h1>两分钟<i>坦克大战</i></h1><b class="tr-time"></b></div>',
      '<div class="tr-meter"><div></div></div>',
      '<div class="tr-map" role="group" aria-label="战场，点目的地或拖动指挥蓝方，松手自动开火"></div>',
      '<div class="tr-hud"><span><i></i><b></b><small></small></span><span>部队 <b></b></span><span>击毁 <b></b></span></div>',
      '<div class="tr-shop" role="group" aria-label="兵营，点击造车"></div>',
      '<div class="tr-tip" aria-live="polite"></div></div>',
      '<dialog aria-labelledby="tr-title"></dialog>'
    ].join("");
    const q=s=>root.querySelector(s),dlg=q("dialog"),field=q(".tr-map"),sound=q(".tr-sound");
    const clock=q(".tr-time"),meter=q(".tr-meter div"),tip=q(".tr-tip"),rate=q(".tr-hud small");
    const [coins,count,kills]=root.querySelectorAll(".tr-hud b");
    const board=canvas(W,H);field.append(board);
    const quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint=renderer(board.getContext("2d"),quiet);
    let g=fresh(),paused=false,closed=false,pointer=null,raf,last=0,acc=0,t=0,endAt=0;
    let text="",until=0,audio,enabled=true,lastFire=-1,lastHit=-1;
    function unlock(){
      if(!enabled)return;
      try {
        audio??=new (window.AudioContext||window.webkitAudioContext)();
        if(audio.state==="suspended")audio.resume().catch(()=>{});
      }catch{ /* Silent play is always possible. */ }
    }
    function ping(a,b,len,level,type="sine"){
      if(!enabled||!audio||audio.state!=="running")return;
      const now=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
      osc.type=type;osc.frequency.setValueAtTime(a,now);osc.frequency.exponentialRampToValueAtTime(b,now+len);
      gain.gain.setValueAtTime(level,now);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
      osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+len+.01);
    }
    function notify(msg,duration=1.7){text=msg;until=g.time+duration;}
    function events(){
      for(const e of g.events){
        paint.event(e);
        if(e.kind==="fire"&&t-lastFire>.065){
          ping(e.rocket?450:176,39,e.rocket?.22:.11,.049,"triangle");lastFire=t;
        }else if(e.kind==="hit"&&t-lastHit>.07){
          ping(88,26,.11,.044,"sawtooth");lastHit=t;
        }else if(e.kind==="boom"){
          ping(140,22,.34,.15,"triangle");ping(74,24,.26,.055,"sawtooth");
        }else if(e.kind==="capture"){
          if(!e.side)ping(490,1120,.24,.07);
          notify((e.x<200?"左矿":"右矿")+(e.side?"被红方占领":"已占领，每 3 秒多得 2 金"));
        }else if(e.kind==="backup")notify("增援轻坦已到家，先补兵再出发！",2.5);
        else if(e.kind==="buy"&&!e.side)ping(224,660,.11,.07,"triangle");
        else if(e.kind==="order")ping(680,e.focus?195:390,.075,.035);
      }
      g.events.length=0;
    }
    function set(el,str){if(el.textContent!==str)el.textContent=str;}
    function hud(){
      const left=Math.ceil(limit-g.time),n=group(g,0).length;
      set(clock,Math.floor(left/60)+":"+String(left%60).padStart(2,"0"));
      clock.classList.toggle("urgent",left<=20);
      meter.style.transform="scaleX("+(1-g.time/limit)+")";
      set(coins,String(g.gold[0]));set(rate,"+"+income(g,0)+" / 3秒");
      set(count,n+"/"+cap);set(kills,String(g.kills[0]));
      shop.forEach((btn,i)=>{
        btn.classList.toggle("tr-poor",specs[i].price>g.gold[0]||n>=cap);
      });
      let msg="先点左矿，再造车 · 拖动带队，松手开火";
      if(!active(g))msg=g.state==="won"?"红方基地已击破！":g.state==="lost"?"蓝方基地失守":"时间到";
      else if(g.holding)msg="松手开火 · 对准敌人可以集火";
      else if(g.time<until)msg=text;
      else if(g.state==="playing"){
        if(!n)msg="点下方造车，增援会在基地集结";
        else if(g.units.some(u=>u.side&&u.y>H-124))msg="基地受袭！点蓝方基地回防";
        else if(g.target?.hq)msg="正在攻打红方基地 · 新车自动赶往前线";
        else if(g.mines.some(m=>m.contested))msg="矿区交战 · 试试造火箭车打成群的敌人";
        else if(!g.mines.some(m=>m.owner===0))msg="清空矿圈内的敌军，留在圈里占矿";
        else msg="点红方基地集火 · 点空地让部队就近攻击";
      }
      set(tip,msg);
    }
    function reset(){
      g=fresh();paint.clear();pointer=null;until=0;text="";endAt=0;acc=0;
      t=0;lastFire=lastHit=-1;last=0;
    }
    function resume(restart=false){
      if(restart)reset();
      paused=false;dlg.close();last=0;hud();unlock();
    }
    function modal(mode){
      if(dlg.open||closed)return;
      paused=true;pointer=null;g.holding=false;
      const help=mode==="help",end=!active(g),won=g.state==="won";
      const h=element("h2","",help?"单指指挥":!end?"已暂停":won?"红方基地已摧毁！":g.state==="lost"?"蓝方基地失守":"时间到，未能攻破基地");
      h.id="tr-title";dlg.replaceChildren(h);
      if(help){
        for(const [name,desc] of [
          ["你指挥下方的蓝军","首次下令或造车后开始计时。在两分钟内打掉上方红色基地，守住自己的基地。"],
          ["拖动带队，松手开火","点空地让全队过去，按住拖动时停火。松手后边走边打。点敌车或红方基地集中火力，点己方基地回防。"],
          ["抢矿造车","每 3 秒收 3 金。矿圈里只有己方时，2 秒占中立矿，4 秒夺敌矿。每座矿多给 2 金，离开后仍有效。"],
          ["轻坦快，重坦顶前排","火箭车能打到目标周围的车。点下方按钮造车，最多同时 15 辆。全灭时可获一辆轻坦增援，冷却 12 秒。"]
        ]){
          const p=element("p");p.append(element("b","",name),document.createTextNode(desc));dlg.append(p);
        }
      }else{
        dlg.append(element("p","tr-score",Math.ceil(g.time)+" 秒 · 击毁 "+g.kills[0]+" 辆 · 占矿 "+g.taken+" 次"),
          element("p","",end?(won?"下一局试试先拿两座矿，再让重坦掩护火箭车推进。":"先在左矿迎敌，重坦配火箭车。等队伍壮大，再点红方基地集火。"):"对局已冻结，继续后从原处接着打。"));
      }
      const actions=element("div","tr-controls");
      const button=(name,go)=>{const b=element("button","",name);b.onclick=go;actions.append(b);};
      if(end){
        button("再来一局",()=>resume(true));
        button("返回专题",()=>{location.hash=libraryUrl({genre:rtsTag});});
      }else{
        button(help?"知道了":"继续",()=>resume());
        if(!help)button("重新开始",()=>resume(true));
      }
      dlg.append(actions);dlg.showModal();
    }
    dlg.oncancel=e=>{e.preventDefault();if(active(g))resume();};
    sound.onclick=()=>{
      enabled=!enabled;set(sound,enabled?"音效开":"音效关");sound.setAttribute("aria-pressed",String(enabled));
      if(enabled){unlock();ping(460,770,.12,.06);}
    };
    q(".tr-help").onclick=()=>{if(active(g))modal("help");};
    q(".tr-pause").onclick=()=>modal("pause");
    const shop=specs.map((p,i)=>{
      const button=element("button");
      button.setAttribute("aria-label","生产"+p.name+"，"+p.price+"金");
      button.innerHTML="<span>"+p.name+" <small>"+p.tag+"</small></span><b><i></i>"+p.price+"</b>";
      button.prepend(canvas(54,39,c=>icon(c,i,24,21,1.32,-.44)));
      button.onclick=()=>{
        if(paused||!active(g))return;
        unlock();
        if(!buy(g,i)){
          notify(group(g,0).length>=cap?"部队已满，最多同时 15 辆":"还差 "+(p.price-g.gold[0])+" 金，每 3 秒结算一次");
          ping(122,82,.16,.06);
        }else events();
        hud();
      };
      q(".tr-shop").append(button);return button;
    });
    function point(e,hold){
      const box=field.getBoundingClientRect();
      const x=(e.clientX-box.left)*W/box.width,y=(e.clientY-box.top)*H/box.height;
      order(g,x,y,hold);
    }
    field.onpointerdown=e=>{
      if(pointer!==null||paused||!active(g)||e.button!==0)return;
      unlock();pointer=e.pointerId;field.setPointerCapture(pointer);point(e,true);
    };
    field.onpointermove=e=>{if(e.pointerId===pointer)point(e,true);};
    field.onpointerup=e=>{
      if(pointer!==e.pointerId)return;
      pointer=null;point(e,false);events();hud();
    };
    field.onlostpointercapture=field.onpointercancel=e=>{
      if(e.pointerId===pointer){pointer=null;g.holding=false;}
    };
    field.oncontextmenu=e=>e.preventDefault();
    for(const [title,x,y] of [["占领左矿",80,224],["占领右矿",320,224],["集火红方基地",200,39],["回防蓝方基地",200,H-39]]){
      const b=element("button");b.setAttribute("aria-label",title);b.style.left=x/W*100+"%";b.style.top=y/H*100+"%";
      b.onclick=e=>{
        if(e.detail!==0||paused||!active(g))return;
        unlock();order(g,x,y);events();hud();
      };
      field.append(b);
    }
    function frame(now){
      if(closed)return;
      raf=requestAnimationFrame(frame);
      if(paused||last&&g.state==="ready"&&now-last<40)return;
      const elapsed=last?Math.min((now-last)/1000,.18):0;
      t+=elapsed;last=now;
      if(g.state==="playing"){
        acc+=elapsed;
        while(acc>=dt&&active(g)){tick(g);acc-=dt;}
        events();hud();
        if(!active(g)){
          endAt=t+.68;pointer=null;
          ping(g.state==="won"?320:255,g.state==="won"?880:49,.56,.12,"triangle");
        }
      }
      paint.draw(g,t,elapsed);
      if(endAt&&t>=endAt)modal("finish");
    }
    function hide(){if(g.state==="playing")modal("pause");}
    function visibility(){if(document.hidden)hide();}
    window.addEventListener("pagehide",hide);
    document.addEventListener("visibilitychange",visibility);
    dispose=()=>{
      closed=true;cancelAnimationFrame(raf);
      window.removeEventListener("pagehide",hide);
      document.removeEventListener("visibilitychange",visibility);
      if(dlg.open)dlg.close();
      audio?.close().catch(()=>{});
    };
    hud();paint.draw(g,0,0);raf=requestAnimationFrame(frame);
    return root;
  };
})();
