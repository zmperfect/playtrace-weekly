/* 边拆边守 • one simulation step per 1/60 second, distances in board pixels. */
(() => {
  "use strict";
  const price = 8, duration = 120, work = 2.4;
  const center = i => ({x:i%7*60+30, y:Math.floor(i/7)*60+30});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const range = level => [0,109,126,148,168][level];
  const road = d => {
    // Measured in tiles from the left edge to the flag.
    if (d < 6.5) return {x:d*60, y:90};
    if (d < 8.5) return {x:390, y:90+(d-6.5)*60};
    if (d < 14.5) return {x:390-(d-8.5)*60, y:210};
    if (d < 16.5) return {x:30, y:210+(d-14.5)*60};
    return {x:30+(d-16.5)*60,y:330};
  };
  const tileIds = Array.from({length:49},(_,i)=>i).filter(i=>!(Math.floor(i/7)%2) && i!==20 && i!==28);
  const tower = level => ({kind:"tower",level,cool:0,angle:-1.35,recoil:0});
  const free = () => ({kind:"free"});
  function fresh(rng=Math.random) {
    const g = {time:0,life:8,gold:8,bombs:1,kills:0,spent:0,opened:0,merged:0,
      status:"ready",selected:null,tiles:[],enemies:[],spawned:0,nextSpawn:1,nextDrop:14,
      rng,loot:[],events:[],chain:0};
    for(const i of tileIds) g.tiles[i]=[3,14,18,31,33,44,46].includes(i)?free():{kind:"crate"};
    g.tiles[16]=tower(1);
    spawn(g,0.65);
    return g;
  }
  function spawn(g,d=0) {
    const n=g.spawned++, late=g.time>=100, age=g.time/100;
    const type=g.time>20 && n%8===6?"tank":g.time>9 && n%4===3?"fast":"normal";
    const hp=Math.round((3+age*8+age*age*15)*(type==="tank"?2.5:type==="fast"?0.68:1));
    const speed=(type==="fast"?2.34:type==="tank"?0.87:1.32)+age*.46;
    g.enemies.push({...road(d),type,d,hp,max:hp,speed,flash:0});
    g.nextSpawn=g.time+(late ? .29 : 1.3-age*.81)*(n%6===5?1.45:1);
  }
  function notify(g,text) {g.events.push({kind:"hint",text});}
  function fx(g,kind,i,text="") {g.events.push({kind,...center(i),text});}
  function reward(g,i) {
    if(!g.loot.length) {
      g.loot=["tower","bomb","tower","gold","gold","gold","gold","gold","gold"];
      for(let j=g.loot.length-1;j>0;j--){
        const k=Math.floor(g.rng()*(j+1));
        [g.loot[j],g.loot[k]]=[g.loot[k],g.loot[j]];
      }
    }
    const item=g.loot.pop();
    g.tiles[i]=item==="tower"?tower(1):free();
    g.gold+=item==="gold"?6:3;
    if(item==="bomb") g.bombs++;
    g.opened++;
    fx(g,"loot",i,item==="tower"?"隐藏炮塔 +3":item==="bomb"?"炸弹 +1  金币 +3":"金币 +6");
  }
  function tap(g,i) {
    const tile=g.tiles[i];
    if(!tile || !["ready","running"].includes(g.status)) return;
    g.status="running";
    const prev=g.selected;
    g.selected=null;
    if(tile.kind==="crate"){
      const active=g.tiles.find(t=>t?.target===i);
      if(active){
        delete active.target;
        tile.left=0;
        fx(g,"cancel",i,"回防");
        return;
      }
      const pick=tileIds.filter(k=>g.tiles[k].kind==="tower" && g.tiles[k].target==null)
        .sort((a,b)=>distance(center(a),center(i))-distance(center(b),center(i)))[0];
      if(pick==null) return notify(g,"炮塔都在拆箱，再点施工中的箱子就能回防");
      g.tiles[pick].target=i;
      tile.left=work;
      fx(g,"work",i);
    } else if(tile.kind==="free"){
      if(g.gold<price) return notify(g,"还差 "+(price-g.gold)+" 金币，点木箱让炮塔拆箱");
      g.gold-=price;
      g.tiles[i]=tower(1);
      fx(g,"build",i,"新炮塔");
    } else if(tile.target!=null){
      g.tiles[tile.target].left=0;
      delete tile.target;
      fx(g,"cancel",i,"回防");
    } else if(i!==prev){
      if(tile.level===4) return notify(g,"已满级，炮弹会溅射到附近敌人");
      if(prev!=null && g.tiles[prev].level===tile.level){
        g.tiles[prev]=free();
        g.tiles[i]=tower(tile.level+1);
        g.merged++;
        fx(g,"merge",i,"合成 "+(tile.level+1)+" 级！");
      } else {
        g.selected=i;
        fx(g,"select",i);
      }
    }
  }
  function bomb(g) {
    if(g.status!=="running" || !g.bombs || !g.enemies.length || g.chain>0) return;
    g.bombs--;g.spent++;g.selected=null;
    const line=[...g.enemies].sort((a,b)=>b.d-a.d);
    line.forEach((e,i)=>{ e.fuse=i*.055; });
    g.chain=line.length*.055+.25;
    g.events.push({kind:"bomb",count:line.length});
  }
  function hit(g,e,damage,blast=false) {
    if(e.hp<=0) return;
    e.hp-=damage;
    e.flash=.095;
    if(e.hp>0) return;
    g.kills++;
    const gold=g.kills%4===0 || e.type==="tank";
    if(gold) g.gold++;
    g.events.push({kind:blast?"blast":"kill",x:e.x,y:e.y,text:gold?"+1":""});
  }
  function step(g,dt) {
    if(g.status!=="running") return;
    g.time=Math.min(duration,g.time+dt);
    g.chain=Math.max(0,g.chain-dt);
    if(g.time>=g.nextDrop && g.time<100){
      g.nextDrop+=14;
      const pool=tileIds.filter(i=>g.tiles[i].kind==="free");
      for(let n=0;n<3 && pool.length>3;n++){
        const i=pool.splice(Math.floor(g.rng()*pool.length),1)[0];
        g.tiles[i]={kind:"crate"};
        fx(g,"drop",i);
      }
    }
    if(g.time>=g.nextSpawn) spawn(g);
    for(const e of g.enemies){
      e.flash=Math.max(0,e.flash-dt);
      if(e.fuse!=null){
        e.fuse-=dt;
        if(e.fuse<=0) hit(g,e,e.hp,true);
        continue;
      }
      e.d+=e.speed*dt;
      Object.assign(e,road(e.d));
      if(e.d>=22.5){
        g.life=Math.max(0,g.life-1);
        e.hp=0;
        g.events.push({kind:"leak",x:385,y:330,text:"-1"});
      }
    }
    for(const i of tileIds){
      const t=g.tiles[i];
      if(t.kind!=="tower") continue;
      t.recoil=Math.max(0,t.recoil-dt*6);
      t.cool-=dt;
      const from=center(i), busy=t.target!=null;
      let aim;
      if(busy) {
        const box=g.tiles[t.target];
        box.left-=dt;
        if(box.left<=0){
          reward(g,t.target);
          delete t.target;
          continue;
        }
        aim=center(t.target);
      } else {
        for(const e of g.enemies){
          if(e.hp>0 && e.fuse==null && (!aim || e.d>aim.d) && distance(from,e)<=range(t.level)) aim=e;
        }
      }
      if(!aim) continue;
      t.angle=Math.atan2(aim.y-from.y, aim.x-from.x);
      if(t.cool>0) continue;
      t.recoil=1;
      t.cool=busy ? .32 : [0,.52,.46,.42,.38][t.level];
      g.events.push({kind:"shot",...from,toX:aim.x,toY:aim.y,busy,level:t.level});
      if(!busy){
        const damage=[0,1,2.4,5,11][t.level];
        hit(g,aim,damage);
        if(t.level>=3) for(const e of g.enemies){
          if(e!==aim && e.fuse==null && distance(aim,e)<43) hit(g,e,damage*.45);
        }
      }
    }
    g.enemies=g.enemies.filter(e=>e.hp>0);
    if(!g.life) g.status="lost";
    else if(g.time>=duration-1e-8) {g.time=duration;g.status="won";}
  }
  if(typeof module==="object" && module.exports){
    module.exports={fresh,tap,bomb,step,center,range,tileIds,price,duration,work,road};
    return;
  }

  const art = window.BreakArt;
  function badge(draw,w=58,h=58) {
    const c=element("canvas");
    c.width=w*2;c.height=h*2;
    const ctx=c.getContext("2d");
    ctx.scale(2,2);ctx.translate(w/2,h/2);
    draw(ctx);
    c.setAttribute("aria-hidden","true");
    return c;
  }
  window.breakGuardFeature=()=>{
    const a=element("a","mj-feature bg-feature");
    a.href="#break-guard";
    a.innerHTML="<span><b>边拆边守</b><small>拆箱造塔 · 坚守两分钟</small></span><strong>试玩 ↗</strong>";
    a.prepend(badge(c=>{
      c.translate(-23,5);art.crate(c,true);c.translate(44,-5);
      art.tower(c,3,-.7,0);
    },104,64));
    return a;
  };

  let dispose;
  window.stopBreakGuard=()=>{dispose?.();dispose=null;};
  window.breakGuard=()=>{
    window.stopBreakGuard();
    const root=element("section","bg-game");
    root.id="break-guard";
    root.innerHTML=[
      '<div class="bg-menu"><a href="'+libraryUrl({genre:defenseTag})+'">← 塔防与阵地防守</a>',
      '<button class="bg-sound">音效开</button><button class="bg-help">玩法</button><button class="bg-pause">暂停</button></div>',
      '<div class="bg-shell"><div class="bg-head"><h1>边拆<i>边守</i></h1><span class="bg-wave"></span><b class="bg-clock"></b></div>',
      '<div class="bg-meter"><div></div></div>',
      '<div class="bg-map"><canvas width="840" height="840" aria-hidden="true"></canvas><div class="bg-input" role="group" aria-label="点箱拆除、点加号建塔、依次点两座同级炮塔合成"></div></div>',
      '<div class="bg-strip"><span><i>♥</i> 城防 <b></b></span><span><i></i> 金币 <b></b></span><span>击退 <b></b></span></div>',
      '<div class="bg-hint" aria-live="polite"></div>',
      '<div class="bg-actions"><div class="bg-guide"><b>点箱拆除　点＋建塔 · '+price+' 金</b><span>依次点两座同级塔，合到第二处</span></div>',
      '<button class="bg-bomb"><i aria-hidden="true"></i><span>连环炸弹</span><b></b></button></div></div>',
      '<dialog aria-labelledby="bg-heading"></dialog>'
    ].join("");
    const q=s=>root.querySelector(s);
    const field=q(".bg-map canvas"),ctx=field.getContext("2d"),grid=q(".bg-input"),dlg=q("dialog");
    const clock=q(".bg-clock"),wave=q(".bg-wave"),meter=q(".bg-meter div"),hint=q(".bg-hint");
    const [life,gold,kills]=root.querySelectorAll(".bg-strip b");
    const nuke=q(".bg-bomb"),count=nuke.querySelector("b");
    const quiet=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const terrain=document.createElement("canvas");
    terrain.width=terrain.height=840;
    const grass=terrain.getContext("2d");grass.scale(2,2);art.terrain(grass);
    ctx.scale(2,2);
    const crates=[false,true].map(b=>badge(c=>art.crate(c,b),60,60));
    const buttons=[],particles=[];
    let g=fresh(),raf,last=0,remainder=0,time=0,shake=0,enabled=true,audio,late=false,msg="",until=0,lastPop=-1;
    const label=(el,text)=>{if(el.textContent!==String(text)) el.textContent=text;};
    function unlock(){
      if(!enabled)return;
      try{
        audio??=new (window.AudioContext||window.webkitAudioContext)();
        if(audio.state==="suspended") audio.resume().catch(()=>{});
      }catch{enabled=false;label(q(".bg-sound"),"音效关");}
    }
    function sound(f,end,duration,vol=.06,type="sine"){
      if(!enabled || !audio || audio.state!=="running")return;
      const now=audio.currentTime,o=audio.createOscillator(),v=audio.createGain();
      o.type=type;
      o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(end,now+duration);
      v.gain.setValueAtTime(vol,now);v.gain.exponentialRampToValueAtTime(.0001,now+duration);
      o.connect(v);v.connect(audio.destination);o.start(now);o.stop(now+duration+.01);
    }
    function say(text,seconds=1.7){msg=text;until=time+seconds;}
    function inputs(){
      for(const i of tileIds){
        const t=g.tiles[i],el=buttons[i];
        const name=t.kind==="free"?"建塔 "+price+" 金币":t.kind==="crate"?(t.left?"取消拆箱":"拆木箱"):
          t.level+" 级炮塔"+(t.target!=null?"，点按回防":g.selected===i?"，已选中":"");
        if(el.dataset.state!==name){
          el.dataset.state=name;
          el.setAttribute("aria-label",(1+Math.floor(i/7))+" 行 "+(1+i%7)+" 列，"+name);
        }
      }
    }
    function hud(){
      const remaining=Math.ceil(duration-g.time);
      label(life,g.life);label(gold,g.gold);label(kills,g.kills);
      label(count,"×"+g.bombs);
      label(clock,"0"+Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0"));
      label(wave,late?"虫潮来袭":g.status==="ready"?"保卫城堡":g.time<20?"先锋小队":g.time<65?"重甲出没":"虫群集结");
      meter.style.transform="scaleX("+((duration-g.time)/duration)+")";
      nuke.disabled=g.status!=="running" || !g.bombs || !g.enemies.length || g.chain>0;
      const chosen=g.tiles[g.selected],busy=g.tiles.filter(t=>t.target!=null).length;
      const partner=chosen && g.tiles.some(t=>t!==chosen && t.level===chosen.level && t.target==null);
      label(hint,chosen ? (partner?"点另一座发光的 "+chosen.level+" 级塔，合到那里":"暂时没有可合成的同级塔，再点一次取消") :
        time<until?msg:g.status==="ready"?"点任意木箱或＋号开局，守住 2 分钟":
        busy?busy+" 座塔正在拆箱，再点箱子可立刻回防":
        g.enemies.some(e=>e.d>17)?"有虫子快到城堡了！检查最后一段路":
        late?"最后 20 秒，守住城堡！":g.gold>=price?"金币够了，点＋号建塔，或合成更强的塔":
        "点木箱赚金币，拆箱的炮塔会暂时停火");
    }
    function feedback(){
      if(!g.events.length)return;
      for(const e of g.events){
        const k=e.kind;
        if(k==="hint"){say(e.text);continue;}
        if(k==="bomb"){say("连锁引爆！锁定 "+e.count+" 只虫子");shake=5;sound(160,24,.5,.17,"triangle");continue;}
        if(k==="shot"){
          if(time-lastPop>.1){sound(e.busy?275:420,90,.07,.023,"triangle");lastPop=time;}
        }else if(k==="build"||k==="select"||k==="work"||k==="cancel") sound(320,580,.12);
        else if(k==="blast"){shake=Math.max(shake,2);sound(185,32,.22,.1,"triangle");}
        else if(k==="leak"){shake=5;sound(220,56,.36,.12,"sawtooth");}
        else if(k==="loot"||k==="merge"){
          shake=k==="merge"?3:1;
          sound(k==="merge"?420:620,1450,.23,.1);
          if(k==="merge")say("合成成功！"+(e.text.includes("2 级")?"再合一级就能打出范围伤害":"炮弹会炸到旁边的虫子"));
        }
        if(k!=="select")particles.push({...e,born:time,life:k==="shot" ? .12 : e.text ? .87 : .4});
      }
      g.events.length=0;
      inputs();
    }
    function circle(x,y,r,fill,stroke,width=2){
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
    }
    function line(x,y,X,Y,color,width){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    function paint(){
      ctx.save();
      ctx.lineCap="round";ctx.lineJoin="round";
      if(!quiet && shake>.15)ctx.translate(Math.sin(time*152)*shake,Math.cos(time*132)*shake);
      ctx.drawImage(terrain,0,0,420,420);
      const selected=g.tiles[g.selected];
      if(selected){
        const {x,y}=center(g.selected);
        circle(x,y,range(selected.level),"#f0feff36","#ecffff",2.5);
      }
      for(const i of tileIds){
        const {x,y}=center(i),t=g.tiles[i];
        if(t.target!=null) {
          const end=center(t.target);
          ctx.setLineDash([4,7]);ctx.lineDashOffset=-time*35;
          line(x,y,end.x,end.y,"#fffba5",3);ctx.setLineDash([]);
        }
      }
      for(const i of tileIds){
        const {x,y}=center(i),t=g.tiles[i];
        ctx.save();ctx.translate(x,y);
        if(t.kind==="free"){
          const can=g.gold>=price;
          circle(0,1,19,can?"#27533dc9":"#33663e77",can?"#fbffc2":"#f8ffcc99",2.2);
          const color=can?"#ffffdb":"#ffffff9e";
          line(-8,1,8,1,color,4.6);line(0,-7,0,9,color,4.6);
        } else if(t.kind==="tower"){
          if(selected && selected.level===t.level && t.target==null){
            circle(0,0,26+Math.sin(time*6)*1.4,"#faf781aa",t===selected?"#fff":"#ffe548",4);
          }
          art.tower(ctx,t.level,t.angle,t.recoil);
        } else {
          if(t.left && !quiet) ctx.translate(1.6*Math.cos(time*55),0);
          ctx.drawImage(crates[t.left>0 && t.left<work*.7?1:0],-30,-30,60,60);
          if(t.left){
            line(-20,20,20,20,"#413047",9);
            line(-20,20,20-40*t.left/work,20,"#ffea57",5);
          }
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(390,330);art.base(ctx,time);ctx.restore();
      for(const e of g.enemies){
        ctx.save();ctx.translate(e.x,e.y);
        if(e.d>=8.5 && e.d<16.5) ctx.scale(-1,1);
        if(e.flash>0)ctx.scale(.93,1.08);
        art.enemy(ctx,e.type,time+e.d*.12);
        if(e.flash>0)circle(0,-3,13,"#ffffdf99");
        if(e.fuse!=null)circle(0,0,20,null,"#ff6e26",3);
        ctx.restore();
        if(e.hp<e.max || e.type==="tank"){
          line(e.x-12,e.y-21,e.x+12,e.y-21,"#382943",5.5);
          line(e.x-12,e.y-21,e.x-12+24*e.hp/e.max,e.y-21,"#ff7659",3);
        }
      }
      for(let i=particles.length-1;i>=0;i--){
        const e=particles[i],age=time-e.born,p=age/e.life;
        if(p>1){particles.splice(i,1);continue;}
        const {x,y,kind}=e;
        ctx.save();ctx.globalAlpha=Math.min(1,(1-p)*3);
        if(kind==="shot"){
          const dx=e.toX-x,dy=e.toY-y;
          line(x+dx*.28,y+dy*.28,e.toX,e.toY,e.busy?"#ffde4a":"#fffbb9",2);
          circle(e.toX,e.toY,3+e.level*1.4,"#fffdd0",e.busy?"#ed7229":"#f7ab23");
        }else{
          const blast=kind==="blast",big=blast || kind==="merge",r=big?53:29;
          const col=kind==="leak"?"#ff5b4e":big?"#ffda36":"#fffaca";
          if(age<.35){
            const a=age/.35;
            ctx.globalAlpha=1-a;
            circle(x,y,6+r*a,blast?"#ff8b24d0":null,col,big?7:3);
            if(!quiet)for(let j=0;j<8;j++){
              const dx=Math.cos(j*2.4+i)*r,dy=Math.sin(j*2.4+i)*r;
              circle(x+dx*a,y+dy*a+12*a*a,4*(1-a),j%2?col:"#fff");
            }
          }
          if(e.text){
            ctx.globalAlpha=Math.min(1,3*(1-p));
            ctx.font="900 16px sans-serif";ctx.textAlign="center";
            const w=ctx.measureText(e.text).width/2+5;
            const X=Math.max(w,Math.min(420-w,x)),Y=Math.max(18,y-9-p*35);
            ctx.lineWidth=4;ctx.strokeStyle="#2c2135";ctx.strokeText(e.text,X,Y);
            ctx.fillStyle=kind==="leak"?"#ffa085":"#fff695";ctx.fillText(e.text,X,Y);
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function dialog(mode) {
      if(dlg.open)return;
      const end=mode==="end",help=mode==="help",won=g.status==="won";
      dlg.replaceChildren();
      const title=element("h2","",help?"怎么玩":!end?"已暂停":won?"城堡守住了！":"城堡失守");
      title.id="bg-heading";dlg.append(title);
      if(help){
        const tips=[
          [c=>art.crate(c,true),"点木箱","最近的空闲炮塔会停火 "+work+" 秒。再点一次取消。箱里除了金币，还可能有炮塔或炸弹。"],
          [c=>art.tower(c,1,-.7,0),"点＋号","花 "+price+" 金币建塔，自动攻击射程内最靠前的虫子。弯道能让它多打几次。"],
          [c=>art.tower(c,4,-.7,0),"依次点两座同级塔","合成到第二座的位置。三级开始有溅射，四级封顶。"],
          [c=>art.enemy(c,"tank",0),"守住两分钟","漏一只减一点城防。连环炸弹能清掉已经上路的虫子，最后 20 秒还有一波虫潮。"]
        ];
        for(const [draw,name,text] of tips){
          const p=element("p");p.append(badge(draw),element("b","",name),document.createTextNode(text));dlg.append(p);
        }
      } else {
        const report=element("div","bg-report");
        report.append(element("strong","",Math.floor(g.time)+" 秒 · 击退 "+g.kills+" 只"),
          element("p","","拆箱 "+g.opened+" 次　合成 "+g.merged+" 次　引爆 "+g.spent+" 次"),
          element("p","",!end?"继续时会从当前阵地接着打。":won?"还剩 "+g.life+" 点城防。下一局试试少用一颗炸弹。":
            !g.opened?"先点木箱拿金币，再到弯道补塔。":!g.merged?"试着把两个同级塔合到靠近两段路的位置。":
            g.bombs?"有漏网的虫子时，点连环炸弹就能清场。":"留一颗炸弹到最后的虫潮，炮塔来不及回防时再用。"));
        dlg.append(report);
      }
      const controls=element("div","bg-controls");
      function control(name,fn){
        const button=element("button","",name);
        button.onclick=()=>{unlock();fn();dlg.close();last=0;};
        controls.append(button);
      }
      if(!end)control(help?"知道了":"继续防守",()=>{});
      if(!help)control(end?"再来一局":"重新开始",()=>{
        g=fresh();particles.length=0;shake=0;remainder=0;late=false;until=0;
        root.classList.remove("bg-late");inputs();hud();paint();
      });
      dlg.append(controls);dlg.showModal();
    }
    dlg.oncancel=e=>{if(["won","lost"].includes(g.status))e.preventDefault();};
    for(const i of tileIds){
      const button=element("button");
      button.style.gridColumn=i%7+1;
      button.style.gridRow=Math.floor(i/7)+1;
      button.onclick=()=>{
        if(dlg.open)return;
        unlock();until=0;tap(g,i);feedback();inputs();hud();paint();
      };
      grid.append(button);buttons[i]=button;
    }
    nuke.onclick=()=>{unlock();bomb(g);feedback();hud();};
    q(".bg-pause").onclick=()=>dialog("pause");
    q(".bg-help").onclick=()=>dialog("help");
    q(".bg-sound").onclick=()=>{
      enabled=!enabled;unlock();label(q(".bg-sound"),enabled?"音效开":"音效关");
      sound(290,510,.1);
    };
    function frame(now){
      const delta=last?Math.min(.1,(now-last)/1000):0;
      last=now;
      if(!dlg.open){
        time+=delta;
        if(g.status==="running"){
          remainder+=delta;
          while(remainder>=1/60){step(g,1/60);remainder-=1/60;}
          if(!late && g.time>=100){
            late=true;root.classList.add("bg-late");
            say("虫潮来了！再守 20 秒",2.6);sound(180,720,.36,.08,"triangle");
          }
          feedback();hud();
        }
        shake*=Math.exp(-delta*9);
        paint();
        if(g.status==="lost"||g.status==="won"){
          sound(g.life?370:280,g.life?1200:48,.48,.12,"triangle");dialog("end");
        }
      }
      raf=requestAnimationFrame(frame);
    }
    const leave=()=>{if(g.status==="running" && root.isConnected)dialog("pause");};
    const visibility=()=>{if(document.hidden)leave();last=0;};
    window.addEventListener("pagehide",leave);
    document.addEventListener("visibilitychange",visibility);
    dispose=()=>{
      cancelAnimationFrame(raf);
      window.removeEventListener("pagehide",leave);
      document.removeEventListener("visibilitychange",visibility);
      if(dlg.open)dlg.close();
      audio?.close().catch(()=>{});
    };
    inputs();hud();paint();raf=requestAnimationFrame(frame);
    return root;
  };
})();
