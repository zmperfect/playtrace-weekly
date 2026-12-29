// 两分钟自走棋 · 8 rounds, with simultaneous hits on an explicit timeline.
(function () {
  "use strict";
  const prep=10000, fight=5000, period=prep+fight;
  const units=[
    {name:"铁卫",hp:39,power:5,color:"#80dfff",note:"每次受击减伤 2 点"},
    {name:"火狐",hp:24,power:9,color:"#ff9a62",note:"每 3 次攻击，最后一击伤害翻倍"},
    {name:"夜鸦",hp:23,power:7,color:"#bf9aff",note:"优先追击血量最低的敌人"},
    {name:"电团",hp:26,power:6,color:"#ffe454",note:"偶数次出手电击目标两侧"},
    {name:"芽医",hp:30,power:4,color:"#80efad",note:"奇数次出手前治疗受伤最重的队友"},
    {name:"鼓蛙",hp:28,power:5,color:"#ff9ad8",note:"在场时给相邻队友加攻击"}
  ];
  // Tens encode stars beyond the first. A dash in a lineup is an open lane.
  const foes=[
    [0,-1,1],[3,4,2],[1,5,11],[12,13,4],
    [14,10,12],[11,15,13],[20,14,11],[13,25,21]
  ];
  const goal=5;
  const maxTime=period*foes.length;
  function stars(n){return n>=9?3:n>=3?2:1;}
  function fighter(id,star){
    if(id<0)return null;
    const base=units[id],factor=[0,1,1.55,2.35][star],hp=Math.round(base.hp*factor);
    return {id,star,hp,max:hp,power:Math.round(base.power*factor)};
  }
  function teams(s){
    return [s.line.map(id=>fighter(id,stars(s.owned[id]))),
      foes[s.round].map(k=>fighter(k%10,1+Math.floor(k/10)))];
  }
  function fresh(){
    return {line:[0,-1,1],owned:[1,1,0,0,0,0],gold:4,shop:[0,5,0],
      started:false,paused:false,end:false,time:0,round:0,phase:"prep",beat:0,
      board:null,log:[],wins:0,streak:0,best:0,result:null};
  }
  const alive=p=>p && p.hp>0;
  const ids=[0,1,2];
  const canPlan=s=>!s.end && !s.paused && s.phase==="prep";
  function deal(s,rng){
    // A shop cannot offer more copies than a player still needs.
    const pool=[];
    s.owned.forEach((n,id)=>{
      for(let i=0;i<Math.min(2,9-n);i++)pool.push(id);
    });
    s.shop=ids.map(()=>pool.length?pool.splice(Math.floor(rng()*pool.length),1)[0]:-1);
  }
  function buy(s,k,rng=Math.random){
    const id=s.shop[k];
    if(!canPlan(s) || !ids.includes(k) || !(id>=0) || !s.gold || s.owned[id]>=9)return false;
    s.started=true;
    s.gold--;
    s.owned[id]++;
    s.shop[k]=-1;
    const empty=s.line.indexOf(-1);
    if(empty>=0 && !s.line.includes(id))s.line[empty]=id;
    if(s.shop.every(x=>x===-1))deal(s,rng);
    return true;
  }
  function refresh(s,rng=Math.random){
    if(!canPlan(s) || !s.gold || !s.shop.some(x=>x!==-1))return false;
    s.started=true;s.gold--;deal(s,rng);return true;
  }
  function place(s,id,k){
    if(!canPlan(s) || !Number.isInteger(id) || !s.owned[id] || !ids.includes(k) || s.line[k]===id)return false;
    const from=s.line.indexOf(id);
    if(from>=0)s.line[from]=s.line[k];
    s.line[k]=id;
    return true;
  }
  function target(row,lane,hunt){
    const options=ids.filter(i=>alive(row[i]));
    return options.sort((a,b)=>(hunt && row[a].hp-row[b].hp) || Math.abs(a-lane)-Math.abs(b-lane) || a-b)[0];
  }
  function volley(board,beat){
    const changes=[];
    // Both teams act from the same state. Even a unit KO'd on this beat gets its hit.
    board.forEach((friends,side)=>{
      if(beat%2===0)return;
      for(const p of friends){
        if(!alive(p) || p.id!==4)continue;
        const k=ids.filter(j=>alive(friends[j]) && friends[j].hp<friends[j].max)
          .sort((a,b)=>(friends[b].max-friends[b].hp)-(friends[a].max-friends[a].hp))[0];
        if(k===undefined)continue;
        const q=friends[k],amount=Math.min(4+3*p.star,q.max-q.hp);
        q.hp+=amount;
        changes.push({side,k,delta:amount,kind:"heal"});
      }
    });
    board.forEach((friends,side)=>{
      const foes=board[1-side];
      friends.forEach((p,lane)=>{
        if(!alive(p))return;
        const k=target(foes,lane,p.id===2);
        if(k===undefined)return;
        let power=p.power;
        for(const j of [lane-1,lane+1]){
          const q=friends[j];
          if(alive(q)&&q.id===5)power+=1+q.star;
        }
        const hit=(j,raw,kind)=>{
          const q=foes[j];
          if(!alive(q))return;
          const armor=q.id===0 ? 2 : 0;
          changes.push({side:1-side,k:j,delta:-Math.max(1,raw-armor),kind,from:lane,id:p.id});
        };
        const crit=p.id===1&&beat%3===0;
        hit(k,power*(crit?2:1),crit?"crit":p.id===2?"hunt":"hit");
        if(p.id===3 && beat%2===0){
          hit(k-1,Math.ceil(power*.6),"arc");
          hit(k+1,Math.ceil(power*.6),"arc");
        }
      });
    });
    for(const e of changes)if(e.delta<0){
      const q=board[e.side][e.k];
      q.hp=Math.max(0,q.hp+e.delta);
    }
    return changes;
  }
  function tally(board){
    const [a,b]=board.map(row=>row.filter(alive));
    const sum=row=>row.reduce((v,p)=>v+p.hp,0);
    return Math.sign(a.length-b.length || sum(a)-sum(b));
  }
  function review(s){
    if(s.wins===foes.length)return s.line.includes(0)?"全胜！下一局试试不带铁卫守擂。":"全胜！换个阵容再试一次。";
    if(s.line.includes(-1))return "下次先凑齐三个不同的棋子，空位少一个就能多一次出手。";
    if(s.result>0)return "最后一轮守住了。下次在第 "+(s.log.findIndex(x=>x<=0)+1)+" 轮提前调整站位，试试延长连胜。";
    if(s.line[2]!==0)return "对面右路的火狐每第三击伤害翻倍。下次把铁卫调到它对面。";
    if(s.line[1]!==5)return "右路已有铁卫。把鼓蛙放到中间，能同时给两侧加攻击。";
    if(s.owned[0]<9)return "右路铁卫和中路鼓蛙已经就位。试试把刷新机会留给铁卫，还差 "+(9-s.owned[0])+" 枚升三星。";
    return "铁卫已经满星。试试把左路换成"+(s.line[0]===1?"夜鸦追击残血":"火狐集中爆发")+"。";
  }
  function startBattle(s,emit){
    s.started=true;
    s.time=s.round*period+prep;
    s.phase="fight";
    s.board=teams(s);
    s.beat=0;
    emit({kind:"start"});
  }
  function ready(s,emit=()=>{}){
    if(!canPlan(s))return false;
    startBattle(s,emit);
    return true;
  }
  function advance(s,dt,emit=()=>{},rng=Math.random){
    if(!s.started||s.end||s.paused||!Number.isFinite(dt)||dt<=0)return;
    const stop=Math.min(maxTime,s.time+dt);
    while(!s.end && s.time<stop){
      const base=s.round*period;
      if(s.phase==="prep"){
        if(stop<base+prep){s.time=stop;break;}
        startBattle(s,emit);
      } else if(s.phase==="fight"){
        const next=base+prep+430+s.beat*535;
        if(stop<next){s.time=stop;break;}
        s.time=next;
        const changes=volley(s.board,++s.beat);
        emit({kind:"attack",changes});
        if(s.beat===8 || s.board.some(row=>!row.some(alive))){
          s.result=tally(s.board);
          s.log.push(s.result);
          if(s.result>0){s.wins++;s.streak++;}else s.streak=0;
          s.best=Math.max(s.best,s.streak);
          s.phase="result";
          emit({kind:"result"});
        }
      } else {
        if(stop<base+period){s.time=stop;break;}
        s.time=base+period;
        if(s.time===maxTime){
          s.end=true;emit({kind:"end"});break;
        }
        const income=3+(s.result<0?1:0)+(s.gold>=3?1:0);
        s.round++;
        s.gold+=income;
        s.phase="prep";s.beat=0;s.board=null;s.result=null;
        deal(s,rng);
        emit({kind:"round",income});
      }
    }
  }
  if(typeof module!=="undefined" && module.exports){
    module.exports={units,foes,prep,fight,period,maxTime,goal,fresh,stars,fighter,teams,buy,refresh,place,volley,tally,review,ready,advance};
    return;
  }

  const svg=(w,h,content)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'+content+'</svg>';
  const line=(d,fill,stroke="none",width=0)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const icon=name=>svg(24,24,line({
    sound:"M2 9h5l5-5v16l-5-5H2ZM16 9q3 3 0 6m3-10q7 7 0 14",
    mute:"M2 9h5l5-5v16l-5-5H2ZM16 10l5 5m0-5-5 5",
    pause:"M8 5v14m8-14v14",refresh:"M3 11A9 9 0 0 1 19 6l2 3m0-6v6h-6m6 4a9 9 0 0 1-16 5l-2-3m0 6v-6h6",
    back:"M10 5l-7 7 7 7M4 12h17",go:"M5 5l7 7-7 7m8-14 7 7-7 7"
  }[name],"none","currentColor",name==="pause"?3.6:2.3));
  const coin=svg(32,32,'<circle cx="16" cy="17" r="14" fill="#bd641c"/><circle cx="16" cy="15" r="14" fill="#fff19d"/><circle cx="16" cy="15" r="11" fill="#ffb319"/>'+line("M16 5l3 7 6 3-6 3-3 7-3-7-6-3 6-3Z","#fff68e"));
  function landscape(){
    const sky=Array.from({length:68},(_,i)=>{
      const x=i*379%999,y=i*i*91%439,r=2+i%4;
      return i%6 ? '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fff8e9" opacity=".65"/>' :
        line("M"+x+" "+y+"l4 11 10 4-10 3-4 12-4-12-10-3 10-4Z","#ffefd5");
    }).join("");
    const ground=Array.from({length:10},(_,k)=>line("M500 325L"+(k*242-590)+" 834","none","#d19af133",3)).join("");
    const arches=ids.flatMap(i=>[0,1].map(j=>{
      const x=194+306*i,y=277+j*390,c=j?"#72fff1":"#ff8b9a";
      return '<g transform="translate('+x+' '+y+')"><ellipse rx="133" ry="41" cy="12" fill="#21113e"/>'+
        '<ellipse rx="133" ry="40" fill="#372354" stroke="'+c+'" stroke-width="5"/>'+
        '<ellipse rx="114" ry="30" fill="'+c+'" fill-opacity=".18" stroke="'+c+'" stroke-opacity=".54" stroke-width="3"/></g>';
    })).join("");
    return svg(1000,820,
      '<defs><linearGradient id="ab-sky" x2="0" y2="1"><stop stop-color="#271950"/><stop offset=".34" stop-color="#58449a"/><stop offset=".72" stop-color="#db6995"/><stop offset="1" stop-color="#ffc580"/></linearGradient>'+
      '<linearGradient id="ab-floor" x2="0" y2="1"><stop stop-color="#77417c"/><stop offset=".43" stop-color="#3d2a69"/><stop offset="1" stop-color="#201940"/></linearGradient></defs>'+
      '<path d="M0 0h1000v500H0z" fill="url(#ab-sky)"/>'+sky+
      '<circle cx="843" cy="100" r="115" fill="#ffb5cb22"/><circle cx="843" cy="100" r="88" fill="#ffceed33"/>'+
      line("M881 45a70 70 0 1 0 20 93 61 61 0 0 1-20-93","#fff0bc")+
      line("M-40 287 80 190 139 281 246 231 390 337 527 263 640 340 832 229 971 290 1060 160V450H-40Z","#764179")+
      line("M0 247 146 375 266 314 405 396 577 350 760 385 1000 239V500H0Z","#48285f")+
      line("M0 312 73 348 125 310 218 398H802l119-104 79 29V514H0Z","#2d2057")+
      line("M0 395H1000V820H0Z","url(#ab-floor)")+
      ground+line("M0 478h1000M0 557h1000M0 664h1000M0 807h1000","none","#ccadff22",4)+
      line("M0 404H1000","none","#ffdf8b88",5)+arches);
  }
  const badge=(p)=>'<b class="ab-stars">'+"★".repeat(p.star)+'</b>';
  const scoreText=result=>result>0?"胜利":result<0?"惜败":"平局";
  const album=()=>libraryUrl({genre:autoTag});
  window.autoArenaFeature=()=>{
    const a=element("a","mj-feature ab-feature");
    a.href="#auto-arena";
    a.innerHTML='<span class="ab-art">'+autoPiece(0)+autoPiece(1)+'</span><span><b>两分钟自走棋</b><small>三格排阵 · 三合一升星</small></span><strong>试玩 ↗</strong>';
    return a;
  };
  let cleanup=null;
  window.stopAutoArena=()=>{cleanup?.();cleanup=null;};
  window.autoArena=()=>{
    window.stopAutoArena();
    const root=element("section","ab-game");
    root.id="auto-arena";
    const add=(parent,tag,cls,html)=>{
      const item=element(tag,"ab-"+cls);
      if(html!==undefined)item.innerHTML=html;
      parent.append(item);
      return item;
    };
    const box=(parent,cls,html)=>add(parent,"div",cls,html);
    const button=(parent,cls,html,fn,label)=>{
      const b=add(parent,"button",cls,html);
      b.type="button";b.onclick=fn;
      if(label)b.setAttribute("aria-label",label);
      return b;
    };
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const get=(k,f)=>{try{return Number(localStorage.getItem("arena-v1-"+k)??f)||0;}catch{return f;}};
    const set=(k,v)=>{try{localStorage.setItem("arena-v1-"+k,v);}catch{}};
    let s=fresh(),selected=-1,notice="",report="",record=get("wins",0),audio=!!get("sound",1);
    let last=0,frame=0,disposed=false,ctx;
    function listen(){
      if(!audio)return;
      try{
        ctx??=new (window.AudioContext||window.webkitAudioContext)();
        if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      }catch{}
    }
    function hit(a,b,t=.12,volume=.06){
      if(!audio||ctx?.state!=="running")return;
      const osc=ctx.createOscillator(),amp=ctx.createGain(),now=ctx.currentTime;
      osc.type=a<200?"triangle":"sine";
      osc.frequency.setValueAtTime(a,now);
      osc.frequency.exponentialRampToValueAtTime(b,now+t);
      amp.gain.setValueAtTime(.001,now);
      amp.gain.linearRampToValueAtTime(volume,now+.006);
      amp.gain.exponentialRampToValueAtTime(.0001,now+t);
      osc.connect(amp).connect(ctx.destination);
      osc.start();osc.stop(now+t+.01);
    }
    const menu=box(root,"menu");
    add(menu,"a","back",icon("back")+"自走棋与自动战斗").href=album();
    const mute=button(menu,"mute","",()=>{
      audio=!audio;
      set("sound",Number(audio));showSound();listen();hit(460,900);
    },"音效");
    function showSound(){
      mute.innerHTML=icon(audio?"sound":"mute");mute.setAttribute("aria-pressed",String(audio));
    }
    showSound();
    button(menu,"rules","玩法",()=>overlay("rules"));
    const pause=button(menu,"pause",icon("pause"),()=>overlay("pause"),"暂停");
    const layout=box(root,"layout");
    const stage=box(layout,"stage");
    const head=box(stage,"head");
    add(head,"h1","brand","<i>两分钟</i>自走棋");
    const turn=add(head,"b","turn");
    const timer=add(head,"b","time");
    const scene=box(stage,"scene");
    box(scene,"bg",landscape());
    const who=box(scene,"labels","<span>对手</span><span>我方</span>");
    who.setAttribute("aria-hidden","true");
    const unitsAt=[0,1].map(side=>ids.map(k=>{
      const cell=button(scene,"unit","",()=>tap(side,k));
      cell.dataset.team=side;
      cell.style.left=(19.4+k*30.6)+"%";
      return cell;
    }));
    const phase=box(scene,"phase",'<b></b><span></span><i></i>');
    const fx=box(scene,"fx");
    const status=box(stage,"status",'<b></b><span></span><small>目标 5 胜</small>');
    const pad=box(layout,"pad");
    const benchHead=box(pad,"bar",'<b>我的棋库</b><span>点棋子，再点格子换位</span>');
    const bench=box(pad,"bench");
    const roster=units.map((u,id)=>button(bench,"piece",autoPiece(id)+'<small></small>',()=>choose(id)));
    const tip=box(pad,"tip");
    tip.setAttribute("role","status");
    const shopHead=box(pad,"bar",'<b>招募</b>');
    const purse=add(shopHead,"span","purse",coin+"<b></b>");
    const refreshButton=button(shopHead,"refresh",icon("refresh")+"刷新 "+coin+"1",()=>command("refresh"),"刷新商店，花费 1 金币");
    const shop=box(pad,"shop");
    const cards=ids.map(k=>button(shop,"card","",()=>command("buy",k)));
    const go=button(pad,"go","",()=>command("go"));
    const footer=box(pad,"foot");
    const dialog=add(root,"dialog","modal");
    dialog.setAttribute("aria-labelledby","ab-title");
    const emptySlot='<span class="ab-empty">＋</span><b class="ab-vacant">空位</b>';
    function choose(id){
      if(!canPlan(s))return;
      listen();hit(530,360,.07);
      if(!s.owned[id]){
        selected=-1;
        notice=units[id].name+" · "+units[id].note+"。招募后可上场。";
      } else {
        selected=selected===id?-1:id;
        notice=selected<0?"":units[id].name+" · "+units[id].note+"。点己方格子换位。";
      }
      paint();
    }
    function tap(side,k){
      if(!canPlan(s))return;
      if(side){
        const p=teams(s)[1][k];
        selected=-1;notice=p?"对手"+units[p.id].name+" · "+units[p.id].note+"。":"对面为空位，该路会支援近邻。";
        paint();return;
      }
      if(selected<0){
        if(s.line[k]>=0)choose(s.line[k]);
        else {notice="点下方招募新棋子，优先补空位。";paint();}
        return;
      }
      const moved=place(s,selected,k);
      notice=moved?units[selected].name+"已到"+["左","中","右"][k]+"路。"+units[selected].note+"。":"";
      selected=-1;
      if(moved)hit(340,720);
      paint();
    }
    function command(mode,k){
      if(!canPlan(s))return;
      const now=performance.now();
      if(s.started)tick(now);
      if(!canPlan(s))return;
      listen();
      selected=-1;
      if(mode==="buy"){
        const id=s.shop[k];
        if(!buy(s,k))return;
        const n=s.owned[id],u=units[id],up=n===3||n===9;
        if(up){
          notice=u.name+"升至 "+stars(n)+" 星！攻击和生命提升。";
          hit(410,1520,.31);
          flash(roster[id],"ab-pop");
          const pos=s.line.indexOf(id);
          if(pos!==-1)burst(0,pos,"升星！","#ffe563");
        }else{
          const off=!s.line.includes(id);
          if(off && n===1)selected=id;
        notice=u.name+" · "+(off?(n===1?"点我方格子换上。":"已加入候补，点棋库再点我方换人。"):u.note+"。");
          hit(490,740,.13);
        }
      } else if(mode==="refresh"){
        if(!refresh(s))return;
        notice="已刷新。买空三张可免费补货。";
        hit(700,360,.09);
      } else ready(s,onEvent);
      last=now;
      report="";
      paint();clock();
      if(!frame)frame=requestAnimationFrame(loop);
    }
    function renderCell(side,k,p){
      const cell=unitsAt[side][k];
      const key=p?p.id+"-"+p.star:"blank";
      if(key!==cell.dataset.key){
        cell.dataset.key=key;
        cell.innerHTML=p?badge(p)+'<span class="ab-body">'+autoPiece(p.id)+'</span><span class="ab-life"><i></i><b></b></span>':emptySlot;
      }
      const name=p?units[p.id].name:"空位";
      cell.classList.toggle("ab-out",!!p&&!alive(p));
      cell.classList.toggle("ab-select",!side && selected===p?.id);
      cell.classList.toggle("ab-dest",!side && selected>=0 && p?.id!==selected);
      cell.disabled=!canPlan(s);
      let label=(side?"对手":"我方")+["左","中","右"][k]+"路，"+name;
      if(p){
        cell.querySelector(".ab-life i").style.transform="scaleX("+p.hp/p.max+")";
        cell.querySelector(".ab-life b").textContent=p.hp;
        label+="，"+p.star+" 星，生命 "+p.hp+"，基础攻击 "+p.power;
      }
      cell.setAttribute("aria-label",label);
    }
    const shortNotes=["受击减伤","三击暴击","收割残血","两侧连电","治疗队友","相邻加攻"];
    function paint(){
      const plan=canPlan(s),board=s.board||teams(s);
      root.dataset.mode=s.phase;
      board.forEach((row,side)=>row.forEach((p,k)=>renderCell(side,k,p)));
      turn.textContent="第 "+(s.round+1)+" / 8 轮";
      pause.disabled=!s.started || s.end;
      status.firstChild.textContent=s.wins+" 胜";
      status.children[1].innerHTML=foes.map((_,i)=>'<i class="'+(i<s.log.length?(s.log[i]>0?"ab-win":s.log[i]<0?"ab-loss":"ab-draw"):i===s.round?"ab-now":"")+'"></i>').join("");
      benchHead.lastChild.textContent=selected>=0?"选择我方落点":s.streak>=2?s.streak+" 连胜":"点棋子，再点格子换位";
      roster.forEach((b,id)=>{
        const n=s.owned[id],inPlay=s.line.includes(id);
        b.disabled=!plan;
        b.dataset.place=inPlay?"line":n?"reserve":"missing";
        b.classList.toggle("ab-select",id===selected);
        b.lastChild.textContent=n===9?"满星":n?n+"/"+(n<3?3:9):"未有";
        b.setAttribute("aria-label","棋库"+units[id].name+"，"+(inPlay?"上场":n?"候补":"未招募")+"，已收集 "+n);
        b.setAttribute("aria-pressed",String(id===selected));
      });
      purse.lastChild.textContent=s.gold;
      refreshButton.disabled=!plan||!s.gold;
      cards.forEach((b,k)=>{
        const id=s.shop[k],n=s.owned[id],up=n===2||n===8;
        b.disabled=!plan||!s.gold||id<0;
        b.classList.toggle("ab-fuse",up);
        if(id<0){
          b.innerHTML='<b>已招募</b>';b.setAttribute("aria-label","已招募");
          return;
        }
        const u=units[id];
        b.style.setProperty("--tint",u.color);
        b.innerHTML='<span class="ab-price">'+coin+'1</span>'+autoPiece(id)+'<b>'+u.name+'</b><small>'+(up?"★ 可升星":shortNotes[id])+'</small>';
        b.setAttribute("aria-label","招募"+u.name+"，1 金币，"+(up?"可升星":u.note)+"，第 "+(k+1)+" 张");
      });
      tip.textContent=plan ? notice || (!s.started?"先招募鼓蛙补中路，再买两张铁卫升星。首次消费开始计时。":"点棋库，再点我方格子换人。点对手查看技能。") :
        s.phase==="fight"?report||"双方同时出手。对位目标倒下后，转向最近的敌人。":
        (s.result>0?"拿下这一轮！":s.result===0?"双方打平。":s.round===foes.length-1?"最后一轮没守住。":"这轮没守住，下轮多领 1 金。")+" 还剩 "+s.board[0].filter(alive).length+" 对 "+s.board[1].filter(alive).length+"。";
      go.disabled=!plan;
      go.innerHTML=plan?"立即开战 "+icon("go"):s.phase==="fight"?"自动战斗中":scoreText(s.result);
      footer.textContent=plan?(s.started?"买空免费补货 · 留 3 金下轮多得 1 金":"10 秒备战 + 5 秒交战 · 可提前开战"):"按存活人数判胜，人数相同再比总生命";
    }

    function flash(el,cls){
      if(!el||reduced.matches)return;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    }
    function ephemeral(el){
      el.addEventListener("animationend",e=>{if(e.target===el)el.remove();});
    }
    function burst(side,k,word,color,shift=0){
      if(reduced.matches)return;
      const badge=box(fx,"burst",word);
      badge.style.left=(19.4+30.6*k+shift)+"%";
      badge.style.top=(side?20:68)+"%";
      badge.style.color=color;
      ephemeral(badge);
    }
    function impacts(events){
      const lines=[],values=new Map();
      for(const e of events){
        const x=194+306*e.k,y=e.side?183:573;
        if(e.kind==="heal"){
          burst(e.side,e.k,"+"+e.delta,"#80ffbf",-8);
          continue;
        }
        const x0=194+306*e.from,y0=e.side?533:223;
        const body=unitsAt[1-e.side][e.from].querySelector(".ab-body");
        flash(body,"ab-bump");
        const c=units[e.id].color;
        const d="M"+x0+" "+y0+" Q"+((x0+x)/2+(e.side?-45:45))+" 384 "+x+" "+y;
        lines.push(line(d,"none",c,e.kind==="crit"?25:15),line(d,"none","#fff8d3",5));
        const key=e.side*3+e.k;
        values.set(key,(values.get(key)||0)-e.delta);
      }
      if(!reduced.matches){
        const beam=box(fx,"beam",svg(1000,820,lines.join("")));
        ephemeral(beam);
      }
      for(const [key,damage] of values){
        const side=Number(key>=3),k=key%3;
        burst(side,k,"−"+damage,damage>=16?"#ffdc4e":"#fff",4);
        flash(unitsAt[side][k],"ab-shake");
      }
      const special=events.find(e=>e.side && e.kind==="crit")||
        events.find(e=>e.side && e.kind==="arc")||events.find(e=>!e.side && e.kind==="heal")||
        events.find(e=>e.side&&e.kind==="hunt");
      report=({crit:"火狐打出双倍伤害！",arc:"电团的电弧跳到相邻目标！",heal:"芽医抢在攻击前抬血。",hunt:"夜鸦锁定了血量最低的目标。"})[special?.kind]||
        "第 "+s.beat+" 次交锋，"+s.board[0].filter(alive).length+" 对 "+s.board[1].filter(alive).length+"。";
      hit(special?.kind==="crit"?183:126,38,.16,.12);
    }
    function onEvent(e){
      if(e.kind==="start"){
        selected=-1;notice="";report="";
        hit(310,70,.3);
      }
      if(e.kind==="attack")impacts(e.changes);
      if(e.kind==="result"){
        hit(s.result>0?380:280,s.result>0?1200:65,.34);
        flash(phase,"ab-pop");
      }
      if(e.kind==="round"){
        const hints=[
          "留 3 枚金币，下一轮额外领 1 金。",
          "右路有二星火狐，试试把铁卫换到右边。",
          "夜鸦会盯血量最低的目标，试试芽医。",
          "对面有芽医，试试夜鸦集中追击残血。",
          "把铁卫放到火狐对面，让重击打在盾上。",
          "中路鼓蛙能给两侧同时加攻。",
          "对面有三星火狐。把最能扛的棋子放到右路。",
        ];
        notice="入账 "+e.income+" 金。"+hints[s.round-1];
        fx.replaceChildren();
      }
    }
    function clock(){
      const left=Math.ceil((maxTime-s.time)/1000);
      const dt=s.time-s.round*period;
      const fraction=canPlan(s)?(prep-dt)/prep:(period-dt)/fight;
      const remaining=Math.max(0,Math.ceil((canPlan(s)?prep:period)-dt));
      timer.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
      phase.firstChild.textContent=s.phase==="prep"?(s.started?"备战":"等你招募"):
        s.phase==="fight"?"交战":scoreText(s.result);
      phase.children[1].textContent=s.phase==="result"?s.board.map(row=>row.filter(alive).length).join(" : "):Math.ceil(remaining/1000)+" 秒";
      phase.lastChild.style.transform="scaleX("+Math.max(0,Math.min(1,fraction))+")";
      phase.classList.toggle("ab-urgent",s.started && s.phase==="prep" && remaining<=3000);
      phase.dataset.result=s.phase==="result"?String(s.result):"";
    }
    function tick(now){
      if(disposed||s.paused||s.end||!s.started)return;
      const prev=s.phase,beat=s.beat,r=s.round;
      advance(s,Math.max(0,now-last),onEvent);
      last=Math.max(last,now);
      if(s.phase!==prev || beat!==s.beat || r!==s.round || s.end)paint();
      clock();
      if(s.end)overlay("end");
    }
    function loop(t){
      frame=0;
      if(disposed||s.end||s.paused)return;
      tick(t);
      if(!s.end)frame=requestAnimationFrame(loop);
    }
    function reset(){
      dialog.close();
      fx.replaceChildren();
      s=fresh();notice="";report="";selected=-1;
      paint();clock();
    }
    function resume(){
      if(s.end)return;
      dialog.close();
      s.paused=false;last=performance.now();
      if(s.started&&!frame)frame=requestAnimationFrame(loop);
    }
    function overlay(type){
      if(disposed||dialog.open)return;
      if(type!=="end"&&s.started){
        tick(performance.now());
        if(s.end)return;
      }
      cancelAnimationFrame(frame);frame=0;
      s.paused=!s.end;
      dialog.replaceChildren();
      const title=add(dialog,"h2","title");
      title.id="ab-title";title.tabIndex=-1;
      if(type==="rules"){
        title.textContent="八轮拿下五胜";
        for(const text of [
          "<b>招募。</b>每轮 10 秒备战、5 秒自动交战。首次花金币或点开战才计时。提前开战会跳过剩余备战时间。",
          "<b>升星。</b>每张 1 金，买空免费补货。同名棋子累计 3 枚升二星，9 枚升三星。下轮发 3 金，上轮输了或留够 3 金各多 1 金。",
          "<b>布阵。</b>新棋子自动补空位。点棋库，再点己方格子就能上阵或换位。点对手查看技能。每轮全员回满血。",
          "<b>对战。</b>双方同时攻击，默认先打正对面，再打最近的敌人。最多交手八次，活得多的一方胜，同人数比剩余生命。"
        ])add(dialog,"p","explain",text);
        units.forEach((u,id)=>box(dialog,"bio",autoPiece(id)+"<b>"+u.name+"</b><span>"+u.note+"</span>"));
      }else if(s.end){
        record=Math.max(record,s.wins);set("wins",record);
        title.textContent=s.wins===8?"八战全胜！":s.wins>=goal?"挑战成功！":"再调一调阵形";
        box(dialog,"summary",s.wins+" 胜 / 8 轮 · 最长 "+s.best+" 连胜");
        box(dialog,"final-team",s.line.map(id=>id<0?"":"<div>"+autoPiece(id)+"<strong>"+"★".repeat(stars(s.owned[id]))+"</strong></div>").join(""));
        box(dialog,"rounds",s.log.map(x=>'<b data-win="'+x+'">'+(x>0?"胜":x<0?"负":"平")+'</b>').join(""));
        add(dialog,"p","explain","本机最佳 "+record+" 胜。"+review(s));
      }else{
        title.textContent="已暂停";
        add(dialog,"p","explain",turn.textContent+" · 剩余 "+timer.textContent+" · 本机最佳 "+record+" 胜");
      }
      button(dialog,"confirm",s.end?"再来一局":s.started?"继续游戏":"回到棋盘",s.end?reset:resume);
      if(type==="pause")button(dialog,"again","重新开始",reset);
      if(s.end)add(dialog,"a","again","回到自走棋专题").href=album();
      dialog.showModal();
      if(type==="rules"){title.focus({preventScroll:true});dialog.scrollTop=0;}
    }
    function leave(){if(!s.end&&!s.paused&&s.started)overlay("pause");}
    function hide(){if(document.hidden)leave();}
    function key(e){
      if(e.key==="Escape"&&!dialog.open&&s.started&&!s.end){e.preventDefault();leave();}
    }
    dialog.oncancel=e=>{e.preventDefault();if(!s.end)resume();};
    window.addEventListener("pagehide",leave);
    document.addEventListener("visibilitychange",hide);
    document.addEventListener("keydown",key);
    cleanup=()=>{
      disposed=true;
      cancelAnimationFrame(frame);
      if(dialog.open)dialog.close();
      window.removeEventListener("pagehide",leave);
      document.removeEventListener("visibilitychange",hide);
      document.removeEventListener("keydown",key);
      ctx?.close().catch(()=>{});
    };
    paint();clock();
    return root;
  };
})();
