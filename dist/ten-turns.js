/* 十回合征服 — deterministic rules, shared by the reader and Node checks. */
(() => {
  "use strict";
  const water=[21,23,25,27],homes=[43,5],cap=7;
  const specs=[
    {name:"盾兵",hp:8,price:3,speed:2,range:1,damage:3,vs:2,role:"克骑"},
    {name:"弓手",hp:4,price:4,speed:2,range:3,damage:2,vs:0,role:"克盾"},
    {name:"骑兵",hp:6,price:5,speed:3,range:1,damage:3,vs:1,role:"克弓"},
    {name:"城堡",hp:11,speed:0,range:0}
  ];
  const x=p=>p%7,y=p=>Math.floor(p/7);
  const dist=(p,q)=>Math.abs(x(p)-x(q))+Math.abs(y(p)-y(q));
  const neighbors=p=>[p-7,p+7,p-1,p+1].filter(q=>q>=0&&q<49&&dist(p,q)===1&&!water.includes(q));
  const at=(g,p)=>g.units.find(u=>u.p===p);
  const army=(g,side)=>g.units.filter(u=>u.side===side&&u.type!==3);
  const income=(g,s)=>2+2*g.mines.filter(m=>m.owner===s).length;
  function add(g,side,type,p,fresh=false){
    const u={id:g.serial++,side,type,p,hp:specs[type].hp,moved:fresh,attacked:fresh};
    g.units.push(u);
    return u;
  }
  function fresh(hard=false){
    const g={hard,turn:1,side:0,ap:3,state:"playing",gold:[4,4],serial:1,units:[],
      mines:[22,26].map(p=>({p,owner:-1})),kills:[0,0],taken:[0,0],hired:false};
    for(const s of [0,1]){
      add(g,s,3,homes[s]);
      add(g,s,0,s?12:36);
      add(g,s,1,s?4:44);
      add(g,s,2,s?11:37);
    }
    return g;
  }
  function routes(g,u){
    const paths=new Map([[u.p,[]]]);
    for(const [p,path] of paths){
      if(path.length>=specs[u.type].speed)continue;
      for(const q of neighbors(p)){
        const block=at(g,q);
        if(paths.has(q)||block&&(block.side!==u.side||block.type===3))continue;
        paths.set(q,[...path,q]);
      }
    }
    for(const p of paths.keys())if(at(g,p))paths.delete(p);
    return paths;
  }
  function battle(u,target){
    const spec=specs[u.type],siege=target.type===3;
    const advantage=target.type===spec.vs;
    const damage=Math.min(target.hp,spec.damage+(advantage?2:siege&&u.type===0?1:0));
    const counter=!siege&&damage<target.hp&&dist(u.p,target.p)<=specs[target.type].range
      ? Math.min(u.hp,specs[target.type].vs===u.type?2:1):0;
    return {damage,counter,advantage};
  }
  function actions(g){
    if(g.ap<=0||g.state!=="playing")return [];
    const list=[],s=g.side,units=army(g,s);
    for(const u of units){
      if(!u.attacked)for(const v of g.units){
        if(v.side!==s&&dist(u.p,v.p)<=specs[u.type].range)list.push({kind:"attack",id:u.id,to:v.p});
      }
      if(!u.moved)for(const to of routes(g,u).keys())list.push({kind:"move",id:u.id,to});
    }
    if(!g.hired&&units.length<cap){
      const bases=[homes[s],...g.mines.filter(m=>m.owner===s).map(m=>m.p)];
      const spots=new Set(bases.flatMap(neighbors).filter(p=>!at(g,p)));
      for(let type=0;type<3;type++)if(g.gold[s]>=specs[type].price){
        for(const to of spots)list.push({kind:"buy",type,to});
      }
    }
    return list;
  }
  function endTurn(g){
    if(g.side===1){
      if(g.turn===10){g.state="timeout";return {kind:"finish"};}
      g.turn++;
    }
    g.side=1-g.side;g.ap=g.side&&!g.hard?2:3;g.hired=false;
    for(const u of army(g,g.side))u.moved=u.attacked=false;
    // The first round starts with the same budget for both commanders.
    const pay=g.turn===1?0:income(g,g.side);
    g.gold[g.side]+=pay;
    return {kind:"end",side:g.side,pay};
  }
  function apply(g,a){
    if(g.state!=="playing"||!a)return null;
    if(a.kind==="end")return endTurn(g);
    const option=actions(g).find(v=>v.kind===a.kind&&v.id===a.id&&v.type===a.type&&v.to===a.to);
    if(!option)return null;
    const {kind,to,id}=option,s=g.side;
    g.ap--;
    if(kind==="buy"){
      const u=add(g,s,option.type,to,true);
      g.gold[s]-=specs[u.type].price;g.hired=true;
      return {kind,to,id:u.id,side:s,type:u.type};
    }
    const u=g.units.find(v=>v.id===id),e={kind,id,side:s,type:u.type,from:u.p,to};
    if(kind==="move"){
      e.path=routes(g,u).get(to);
      u.p=to;u.moved=true;
      const mine=g.mines.find(m=>m.p===to);
      if(mine&&mine.owner!==s){
        mine.owner=s;g.taken[s]++;e.captured=true;
      }
    }else{
      const target=at(g,to),b=battle(u,target);
      u.attacked=true;target.hp-=b.damage;u.hp-=b.counter;
      Object.assign(e,b,{victim:target.type,kill:!target.hp,fallen:!u.hp});
      if(e.kill){
        if(target.type===3)g.state=s?"lost":"won";
        else g.kills[s]++;
      }
      if(e.fallen)g.kills[1-s]++;
      g.units=g.units.filter(v=>v.hp>0);
    }
    return e;
  }
  function ai(g){
    const opts=actions(g);
    if(!opts.length)return {kind:"end"};
    const s=g.side,goal=homes[1-s],team=army(g,s),foes=army(g,1-s);
    const danger=foes.some(u=>dist(u.p,homes[s])<=2);
    const score=a=>{
      if(a.kind==="buy"){
        const near=foes.some(u=>dist(u.p,a.to)<=2&&specs[a.type].vs===u.type);
        return (team.length<2?68:team.length<4?24:6)+ (near?7:0)-dist(a.to,goal)
          +(a.type===(g.turn+s)%3?3:0);
      }
      const u=team.find(v=>v.id===a.id),spec=specs[u.type];
      if(a.kind==="attack"){
        const v=at(g,a.to),b=battle(u,v);
        if(v.type===3)return b.damage===v.hp?300:62+b.damage;
        return 33+4*b.damage-3*b.counter+(b.damage===v.hp?24:0)+(dist(v.p,homes[s])<3?11:0);
      }
      if(dist(u.p,goal)<=spec.range)return -20;
      const mine=g.mines.find(m=>m.p===a.to&&m.owner!==s);
      const progress=dist(u.p,goal)-dist(a.to,goal);
      const reach=!u.attacked&&g.ap>1;
      const shot=reach&&foes.some(v=>dist(a.to,v.p)<=spec.range);
      const siege=reach&&dist(a.to,goal)<=spec.range;
      const defend=danger&&foes.some(v=>dist(v.p,homes[s])<=2&&dist(a.to,v.p)<=spec.range);
      return (mine?46:0)+progress*4+(shot?14:0)+(siege?34:0)+(defend?24:0)
        + (u.type===1&&shot?2:0)-(u.attacked?4:0)-dist(a.to,goal)*.19;
    };
    let best={kind:"end"},bestScore=0;
    for(const a of opts){const value=score(a);if(value>bestScore){bestScore=value;best=a;}}
    return best;
  }
  if(typeof module==="object"&&module.exports){
    module.exports={fresh,actions,apply,ai,specs,at,dist,water,battle,routes,army,income,cap};
    return;
  }

  const art=window.TenArt,ink="#172c2e",gold="#ffdb55",sea="#4edfff",coral="#ff6354";
  const center=p=>[x(p)*60+30,y(p)*60+30];
  const cellName=p=>"ABCDEFG"[x(p)]+(y(p)+1);
  const camp=s=>s===0?"蓝方":s===1?"红方":"中立";
  function canvas(w,h,paint){
    const el=element("canvas");el.width=w*2;el.height=h*2;
    const c=el.getContext("2d");c.scale(2,2);paint?.(c);
    el.setAttribute("aria-hidden","true");return el;
  }
  function place(c,X,Y,k,fn){
    c.save();c.translate(X,Y);c.scale(k,k);fn();c.restore();
  }
  function drawBoard(c){
    const field=canvas(420,420,window.paintMarchField);
    function label(s,X,Y,col="#fff7d6",size=13){
      c.font="900 "+size+"px system-ui,sans-serif";c.textAlign="center";c.lineJoin="round";
      c.lineWidth=3.5;c.strokeStyle="#112436";c.strokeText(s,X,Y);
      c.fillStyle=col;c.fillText(s,X,Y);
    }
    function box(X,Y,w,h,r,fill,border,line=2){
      c.beginPath();c.roundRect(X,Y,w,h,r);c.fillStyle=fill;c.fill();
      if(border){c.lineWidth=line;c.strokeStyle=border;c.stroke();}
    }
    function badge(u){
      const w=u.type===3?39:33;
      box(-w/2-4,18,w+8,10,4,ink);
      box(-w/2-2,20,(w-6)*u.hp/specs[u.type].hp,6,2,u.side?coral:sea);
      label(u.hp,w/2-2,27,"white",11);
    }
    function piece(u,t,X,Y,k,alive=true){
      place(c,X,Y,k,()=>{
        if(u.type===3)art.castle(c,u.side,t);
        else art.unit(c,u.type,u.side,t);
        if(alive)badge(u);
      });
    }
    function ring(p,bg,border,wide=2){
      const [X,Y]=center(p);
      box(X-28,Y-28,56,56,7,bg,border,wide);
    }
    function path(p,q,k){
      const a=center(p),b=center(q);
      return a.map((n,i)=>n+(b[i]-n)*k);
    }
    return (g,selected,options,inspect,e,t,progress)=>{
      c.drawImage(field,0,0,420,420);
      const pulse=(Math.sin(t*5)+1)/2;
      for(const m of g.mines){
        const [X,Y]=center(m.p);
        if(m.owner!==-1)ring(m.p,m.owner?"#ff5a453b":"#0bbcff4a",m.owner?"#c53524":"#087ecd",3);
        if(!at(g,m.p)){
          place(c,X,Y-1,1,()=>art.mine(c,m.owner,t));label("+2",X,Y+24,gold,14);
        }
      }
      const hero=g.units.find(u=>u.id===selected);
      if(hero)ring(hero.p,"#fff6b076","#fff7c3",3);
      if(inspect!=null){
        const v=at(g,inspect);ring(inspect,"#ffe7a366",gold,3);
        if(v?.side&&v.type!==3)for(let p=0;p<49;p++){
          if(p!==inspect&&dist(p,v.p)<=specs[v.type].range&&!water.includes(p))ring(p,"#ff5a452e","#b83b3888",1.5);
        }
      }
      for(const a of options){
        const p=a.to,[X,Y]=center(p);
        if(a.kind==="attack")ring(p,"#f7393777","#df3027",3);
        else if(a.kind==="buy"){
          ring(p,"#fff07270","#fff2aa",2);
          label("+",X,Y+9,"#fffabc",26);
        }else if(g.mines.some(m=>m.p===p)){
          ring(p,"#fdf38a21",gold,3);
          label("占",X-18,Y-10,gold,14);
        }else{
          ring(p,"#6ee4ff4d","#d7fcffb5",1.4);
          const r=4+pulse*1.25;
          box(X-r,Y-r,2*r,2*r,r,"#edffff","#207298",2);
        }
      }
      const progress2=Math.min(1,progress*1.9);
      const impact=e?.kind==="attack"&&progress2>=1;
      const who=e?.kind==="attack"&&e.fallen&&!impact?[...g.units,{id:e.id,type:e.type,p:e.from,side:e.side,hp:e.counter}]:g.units;
      for(const u of who){
        let [X,Y]=center(u.p),k=1;
        const mine=g.mines.find(m=>m.p===u.p);
        if(u.id===e?.id&&e.kind==="move"){
          const a=[e.from,...e.path],i=Math.min(a.length-2,Math.floor(progress*e.path.length));
          const f=progress*e.path.length-i;
          [X,Y]=path(a[i],a[i+1],f);Y-=Math.sin(f*Math.PI)*8;
        }
        if(u.id===e?.id&&e.kind==="buy")k=.45+.55*Math.min(1,progress*2)+.12*Math.sin(progress*Math.PI);
        if(e?.kind==="attack"){
          if(u.id===e.id&&u.type!==1&&progress2<1){
            [X,Y]=path(e.from,e.to,.52*Math.sin(progress2*Math.PI));
          }
          if(u.p===e.to&&impact)X+=Math.sin(progress*28)*3;
        }
        if(u.id===selected)Y-=1.4*pulse;
        c.save();
        if(!u.side&&u.type!==3&&u.attacked&&u.moved&&!g.side)c.globalAlpha=.68;
        piece(u,t,X,Y,k);c.restore();
        if(mine){
          box(X-28,Y-28,20,14,4,ink);
          label("+2",X-18,Y-17,gold,11);
        }
        if(!u.side&&u.type!==3&&u.attacked&&u.moved&&!g.side)label("✓",X+19,Y-10,"#fff",17);
      }
      if(hero)for(const a of options)if(a.kind==="attack"){
        const [X,Y]=center(a.to),v=at(g,a.to),b=battle(hero,v);
        box(X-27,Y-28,54,17,5,b.damage===v.hp?"#96252c":"#bb372b",ink,1);
        label(b.damage===v.hp?"击破":(b.advantage?"克 ":"")+"−"+b.damage,X,Y-15,"#fff5b1",13);
      }
      if(!e)return;
      const [X,Y]=center(e.to);
      if(e.kind==="attack"){
        if(!impact){
          if(e.kill)piece({type:e.victim,side:1-e.side},t,X,Y,1,false);
          if(e.type===1){
            const [A,B]=path(e.from,e.to,progress2),[U,V]=center(e.from);
            place(c,A,B-26*Math.sin(Math.PI*progress2),1,()=>{
              c.rotate(Math.atan2(Y-V,X-U));
              box(-13,-2,20,4,2,gold,ink,1.5);
              c.fillStyle="white";c.fill(new Path2D("M1 -5L13 0L1 5Z"));
            });
          }
        }else{
          const f=(progress-.52)/.48;
          place(c,X,Y,1,()=>{
            for(let i=0;i<9;i++){
              c.rotate(Math.PI*2/9);
              box(8+f*21,-2,12*(1-f),4,2,i%2?gold:"white");
            }
          });
          label("−"+e.damage,X,Math.max(18,Y+2-f*21),gold,22);
          if(e.counter){
            const [A,B]=center(e.from);
            label("−"+e.counter,A,Math.max(18,B+2-f*19),"#ffede3",17);
          }
        }
      }else if(e.captured&&progress>.62)label("+2 金",X,Y-16,gold,16);
    };
  }
  window.tenTurnsFeature=()=>{
    const a=element("a","mj-feature tt-feature");a.href="#ten-turns";
    a.innerHTML="<span><b>十回合征服</b><small>每回合 3 点行动 · 单指攻城</small></span><strong>试玩 ↗</strong>";
    a.prepend(canvas(114,68,c=>{
      place(c,81,32,1.16,()=>art.castle(c,1));
      place(c,31,38,1.18,()=>art.unit(c,2,0));
    }));
    return a;
  };

  let leave;
  window.stopTenTurns=()=>{leave?.();leave=null;};
  window.tenTurns=()=>{
    window.stopTenTurns();
    const root=element("section","tt-game");root.id="ten-turns";
    root.innerHTML=[
      '<div class="tt-menu"><a href="'+libraryUrl({genre:tbsTag})+'">← 回合制策略 TBS</a>',
      '<button class="tt-audio" aria-pressed="true">音效开</button><button class="tt-help">玩法</button><button class="tt-new">重开</button></div>',
      '<div class="tt-shell"><div class="tt-head"><h1>十回合<i>征服</i></h1>',
      '<button class="tt-mode" aria-label="切换难度">普通</button><b class="tt-count"></b></div>',
      '<div class="tt-status"><span class="tt-money"><i></i><b></b><small></small></span><span class="tt-side"></span>',
      '<span class="tt-ap" role="img"><i></i><i></i><i></i></span></div>',
      '<div class="tt-field"><div role="group" class="tt-grid" aria-label="七乘七战场，从下方蓝城出发，十回合内攻破上方红城"></div></div>',
      '<div class="tt-tip" aria-live="polite"></div>',
      '<div class="tt-shop" role="group" aria-label="招兵，选择兵种后点金色加号"></div>',
      '<div class="tt-row"><button class="tt-undo">↶ 撤销</button><button class="tt-end">结束回合 →</button></div>',
      '</div><dialog aria-labelledby="tt-title"></dialog>'
    ].join("");
    const q=s=>root.querySelector(s),dlg=q("dialog"),grid=q(".tt-grid"),shop=q(".tt-shop");
    const board=canvas(420,420),paint=drawBoard(board.getContext("2d"));
    q(".tt-field").prepend(board);
    const end=q(".tt-end"),undo=q(".tt-undo"),tip=q(".tt-tip"),mode=q(".tt-mode"),sound=q(".tt-audio");
    const count=q(".tt-count"),wallet=q(".tt-money b"),rate=q(".tt-money small"),side=q(".tt-side"),ap=q(".tt-ap");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opening="盾兵已选 · 点左矿占领，十回合内攻破红城";
    let g=fresh(),selected=at(g,36).id,hire=null,inspect=null,options=[],msg=opening,history=[];
    let effect=null,nextAt=0,showEnd=false,frameId,clock=0,last=0,disposed=false,enabled=true,audio;
    const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
    const current=()=>g.units.find(u=>u.id===selected);
    function blocked(){
      if(disposed||dlg.open||g.side!==0||g.state!=="playing")return true;
      // The previous action is already committed. A new tap can finish its animation.
      if(effect){effect=null;refresh();}
      return false;
    }
    function unlock(){
      if(!enabled)return;
      try{
        audio??=new (window.AudioContext||window.webkitAudioContext)();
        if(audio.state==="suspended")audio.resume().catch(()=>{});
      }catch{}
    }
    function tone(from,to,seconds=.1,volume=.055,type="sine"){
      if(!enabled||!audio||audio.state!=="running")return;
      const start=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
      osc.type=type;osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+seconds);
      gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+seconds);
      osc.connect(gain).connect(audio.destination);osc.start();osc.stop(start+seconds+.01);
    }
    function clear(){selected=hire=inspect=null;}
    function describe(p){
      const u=at(g,p),m=g.mines.find(m=>m.p===p),a=options.find(a=>a.to===p);
      const parts=[cellName(p)];
      if(m)parts.push(camp(m.owner)+"金矿");
      if(u)parts.push(camp(u.side)+specs[u.type].name+" "+u.hp+"血");
      if(!m&&!u)parts.push(water.includes(p)?"河水":p===24?"木桥":"草地");
      if(a)parts.push(a.kind==="move"?(m?"占矿":"移动"):a.kind==="buy"?"招募"+specs[a.type].name:"攻击");
      return parts.join(" ");
    }
    function refresh(){
      const legal=actions(g);
      options=!g.side&&!effect?legal.filter(a=>hire!==null?a.type===hire&&a.kind==="buy":a.id===selected):[];
      const human=!g.side,all=army(g,0),over=g.state!=="playing";
      const done=!g.ap||!legal.length;
      set(mode,g.hard?"挑战":"普通");set(count,"第 "+g.turn+" / 10 回合");
      set(wallet,String(g.gold[0]));set(rate,"+"+income(g,0)+" / 回合");
      set(side,over?"战斗结束":human?"蓝方行动":"红方行动");
      ap.setAttribute("aria-label","剩余 "+g.ap+" 点行动");
      [...ap.children].forEach((v,i)=>v.classList.toggle("on",i<g.ap));
      root.classList.toggle("tt-red",!human);
      set(tip,msg);set(end,g.side?"对手行动中":g.turn===10?"结束决战 →":"结束回合 →");
      undo.disabled=!history.length||!human||over;
      end.disabled=!human||over;
      end.classList.toggle("tt-glow",human&&done);
      for(const [p,b] of buttons.entries()){
        const s=describe(p);if(b.getAttribute("aria-label")!==s)b.setAttribute("aria-label",s);
        b.classList.toggle("tt-target",options.some(a=>a.to===p));
      }
      for(const [i,b] of buyers.entries()){
        b.classList.toggle("tt-poor",done||g.hired||!human||all.length>=cap||specs[i].price>g.gold[0]);
        b.setAttribute("aria-pressed",String(hire===i));
      }
    }
    function handle(e){
      effect={...e,start:clock,len:reduced?.06:e.kind==="attack"?.46:e.kind==="move"?.29:.22};
      const name=camp(e.side)+specs[e.type].name;
      if(e.kind==="buy"){
        msg=name+"已就位 · 下回合可以行动";tone(290,760,.15);
      }else if(e.kind==="move"){
        msg=e.captured?camp(e.side)+"拿下"+(e.to===22?"左":"右")+"矿 · 每回合多 2 金":name+"移至 "+cellName(e.to);
        if(e.captured)tone(485,1270,.22);else tone(200,96,.105,.06,"triangle");
      }else{
        msg=name+(e.advantage?"克制":"攻击")+specs[e.victim].name+" −"+e.damage+(e.kill?" · 击破！":e.counter?" · 反击 −"+e.counter:"");
        if(e.fallen)msg+=" · 阵亡";
        tone(e.type===1?620:180,75,.12,.055,"triangle");
      }
      if(!e.side&&g.state==="playing"){
        const u=current(),legal=actions(g);
        if(!u||!legal.some(a=>a.id===u.id))clear();
        else if(e.kind==="move"&&legal.some(a=>a.id===u.id&&a.kind==="attack"))msg+=" · 点红框进攻";
        if(!g.ap||!legal.length){msg+=" · 请结束回合";clear();}
      }
      refresh();
    }
    function perform(a){
      history.push({g:JSON.stringify(g),selected});
      const e=apply(g,a);
      if(!e){history.pop();return;}
      if(e.kind==="buy")clear();
      handle(e);
    }
    function inform(s){msg=s;refresh();}
    function tap(p){
      if(blocked())return;
      unlock();
      const a=options.find(v=>v.to===p);
      if(a){perform(a);return;}
      const u=at(g,p),mineral=g.mines.find(m=>m.p===p);
      if(hire!==null&&!u){inform("点己方城堡或矿旁的金色加号招兵");return;}
      clear();
      if(!u){
        if(water.includes(p))inform("这里是河水 · 走两座矿岛或中间的桥");
        else if(mineral)inform(camp(mineral.owner)+"金矿 · 把兵移上去，每回合多收 2 金");
        else inform(!g.ap?"行动点已用完，点结束回合":"先点蓝军，再点白点移动或红框攻击");
        return;
      }
      const spec=specs[u.type];
      if(u.side||u.type===3){
        inspect=p;
        inform(u.type===3?camp(u.side)+"城堡 · "+u.hp+" 血 · "+(u.side?"攻破这里获胜":"别让红军攻破这里"):
          "红方"+spec.name+" · "+u.hp+" 血 · "+spec.role+" · 红色为当前射程");
      }else if(!g.ap)inform("行动点已用完 · 结束回合或撤销上一步");
      else{
        selected=u.id;
        const choices=actions(g).filter(v=>v.id===u.id),attack=choices.some(v=>v.kind==="attack");
        if(!choices.length)inform(spec.name+"本回合无法继续行动，换一支队伍");
        else inform(spec.name+" · "+spec.role+" · "+(attack?"点红框攻击，数字为伤害":u.attacked?"还能移动一次":"点亮格移动，射程 "+spec.range+" 格"));
      }
      tone(384,535,.075,.032);
    }
    function recruit(i){
      if(blocked())return;
      unlock();
      if(hire===i){clear();inform("招兵已取消，点蓝军继续");return;}
      clear();
      if(!g.ap)inform("行动点已用完 · 结束回合或撤销");
      else if(g.hired)inform("每回合只能招一队 · 下回合再招");
      else if(army(g,0).length>=cap)inform("最多同时指挥 7 队，先让前线行动");
      else if(g.gold[0]<specs[i].price)inform("还差 "+(specs[i].price-g.gold[0])+" 金 · 占矿可以增加收入");
      else if(!actions(g).some(a=>a.kind==="buy"))inform("城堡和矿边没有空地，先移开一队兵");
      else{
        hire=i;tone(332,615);
        inform("招"+specs[i].name+" · 点金色加号落兵 · 消耗 1 点行动");
      }
    }
    const buttons=Array.from({length:49},(_,p)=>{
      const b=element("button");b.onclick=()=>tap(p);grid.append(b);return b;
    });
    const buyers=specs.slice(0,3).map((s,i)=>{
      const b=element("button");
      b.setAttribute("aria-label","招募"+s.name+"，"+s.price+"金");
      b.innerHTML="<span>"+s.name+" <small>"+s.role+"</small></span><b><i></i>"+s.price+"</b>";
      b.prepend(canvas(54,43,c=>place(c,26,23,.91,()=>art.unit(c,i,0))));
      b.onclick=()=>recruit(i);shop.append(b);return b;
    });
    function reset(hard){
      g=fresh(hard);clear();selected=at(g,36).id;
      effect=null;history=[];showEnd=false;nextAt=0;
      dlg.close();inform(opening);
    }
    function popup(kind){
      if(dlg.open||(g.state!=="playing"&&kind!=="result"))return;
      const result=kind==="result",win=g.state==="won",help=kind==="help",change=kind==="mode";
      const title=element("h2","",help?"十回合内攻破红城":change?"选择难度":!result?"重新开局？":win?"红城攻下了！":g.state==="lost"?"蓝城失守":"十回合已用完");
      title.id="tt-title";dlg.replaceChildren(title);
      const line=(s,b)=>{
        const p=element("p");if(b)p.append(element("b","",b+"　"));p.append(document.createTextNode(s));dlg.append(p);
      };
      if(help){
        line("你带领下方蓝军。每回合 3 点，移动、进攻、招兵各花 1 点。点蓝军再点亮格，每队每回合能走一次、打一次。","行动");
        line("盾兵走 2 格，克骑兵，攻城打 4。骑兵走 3 格，克弓手。弓手走 2 格，射程 3 格，克盾兵。按上下左右数格。","克制");
        line("红框标出伤害。克制多打 2 血。目标存活且够得着你会反击 1 血，反克则回击 2 血。点红军看当前射程。","战斗");
        line("停在矿上即占领，离开仍有效。每回合收 2 金，每座矿再加 2 金。点兵种，再点城堡或矿旁的加号。每回合限招一队，下轮可用，最多 7 队。","增援");
        line("行动后可以撤销。点结束回合后红军行动，普通模式 2 点，挑战模式 3 点。第十轮结束仍未攻破红城就失败。","胜负");
      }else if(result){
        const hp=at(g,5)?.hp||0;
        line("第 "+g.turn+" 回合 · 占矿 "+g.taken[0]+" 次 · 击破 "+g.kills[0]+" 队");
        line(win?(g.hard?"试试还能提前几个回合拿下红城。":"试试挑战模式，红方每轮也有 3 点行动。"):
          "红城剩 "+hp+" 血。试试第一回合让盾兵抢左矿、骑兵上桥，弓手跟进。盾兵每次攻城能打 4 血。");
      }else line(change?"普通模式红方每回合 2 点行动，挑战模式 3 点。选择后会开启新局。":"当前对局将结束，重新从第一回合开始。");
      const row=element("div","tt-buttons");
      const button=(label,fn)=>{const b=element("button","",label);b.onclick=fn;row.append(b);};
      if(change){button("普通",()=>reset(false));button("挑战",()=>reset(true));}
      else if(!help)button(result?"再来一局":"重新开始",()=>reset(g.hard));
      if(result){
        button(g.hard?"普通模式":"挑战模式",()=>reset(!g.hard));
        button("回专题",()=>{location.hash=libraryUrl({genre:tbsTag});});
      }else button(help?"知道了":"取消",()=>dlg.close());
      dlg.append(row);dlg.showModal();
    }
    dlg.oncancel=e=>{if(g.state!=="playing")e.preventDefault();};
    undo.onclick=()=>{
      if(!history.length||g.side||g.state!=="playing"||dlg.open)return;
      const prev=history.pop();g=JSON.parse(prev.g);effect=null;
      clear();selected=prev.selected;inform("已撤销 · 行动点和金币已恢复");tone(420,215);
    };
    end.onclick=()=>{
      if(g.side||g.state!=="playing"||dlg.open)return;
      unlock();effect=null;history=[];clear();
      apply(g,{kind:"end"});nextAt=clock+.36;tone(315,175,.15);
      inform("红方行动 · "+g.ap+" 点");
    };
    q(".tt-help").onclick=()=>popup("help");
    q(".tt-new").onclick=()=>popup("restart");mode.onclick=()=>popup("mode");
    sound.onclick=()=>{
      enabled=!enabled;sound.setAttribute("aria-pressed",String(enabled));
      set(sound,enabled?"音效开":"音效关");if(enabled){unlock();tone(350,630);}
    };
    function frame(now){
      if(disposed)return;
      frameId=requestAnimationFrame(frame);
      if(dlg.open||document.hidden){last=now;return;}
      if(!effect&&now-last<45)return;
      clock+=Math.min(.1,(now-last)/1000);last=now;
      let fraction=effect?Math.min(1,(clock-effect.start)/effect.len):0;
      if(effect?.kind==="attack"&&fraction>.5&&!effect.hit){
        effect.hit=true;tone(effect.kill?205:139,35,.21,.11,"triangle");
      }
      if(effect&&fraction>=1){
        effect=null;nextAt=clock+.31;refresh();
      }
      if(!effect&&clock>=nextAt){
        if(g.state!=="playing"&&!showEnd){
          showEnd=true;tone(330,g.state==="won"?920:64,.45,.08);popup("result");
        }else if(g.side&&g.state==="playing"){
          const event=apply(g,ai(g));
          if(event.kind==="end"){
            inform("轮到蓝方 · 收入 "+event.pay+" 金 · 点蓝军下令");tone(328,612,.12);
          }else if(event.kind==="finish"){
            inform("回合结束");nextAt=clock+.2;
          }else{handle(event);fraction=0;}
        }
      }
      paint(g,selected,options,inspect,effect,reduced?0:clock,fraction);
    }
    leave=()=>{
      disposed=true;cancelAnimationFrame(frameId);
      if(dlg.open)dlg.close();audio?.close().catch(()=>{});
    };
    refresh();paint(g,selected,options,inspect,null,0,0);
    frameId=requestAnimationFrame(frame);
    return root;
  };

})();
