// 暴富两分钟 · The rules advance in elapsed play time. The renderer never awards money.
(function () {
  "use strict";
  const LIMIT = 120000;
  const PRICE = [0, 60, 80, 100, 120, 0, 100, 60, 120, 80,
                 0, 80, 120, 60, 100, 0, 120, 100, 80, 60];
  const NAMES = ["你", "珊瑚", "小蓝", "阿芋"];
  const steps = [1, 2, 3, 4, 5, 6];
  const roll = rng => Math.floor(rng() * 6) + 1;
  function fresh() {
    return {
      people: NAMES.map((name, id) => ({
        id, name, pos: id * 5, cash: 460, pair: 2, aim: 2, income: 0,
        combo: 0, last: -Infinity, best: 0
      })),
      lots: PRICE.map(price => ({price, owner: -1, level: 0})),
      turn: 0, time: 0, paused: false, end: false, move: null,
      dice: [5], result: "", paid: 0, gain: 0
    };
  }
  function adjacent(s, i, id) {
    return Number(s.lots[i-1]?.owner === id) + Number(s.lots[i+1]?.owner === id);
  }
  function value(lot) {
    return lot.price + (lot.level > 0 ? 35 * (lot.level - 1) : 0);
  }
  function worth(s, p) {
    return s.lots.reduce((sum, lot, i) => lot.owner !== p.id ? sum :
      sum + value(lot) + 25 * adjacent(s,i,p.id), p.cash);
  }
  function ranks(s) {
    return s.people.map(p => ({...p, total:worth(s,p)})).sort((a,b) => b.total - a.total);
  }
  function rent(s, i, time=s.time) {
    const lot = s.lots[i];
    if (lot.owner < 0) return 0;
    return (lot.price / 10 + 5 * (lot.level - 1) + 6 * adjacent(s,i,lot.owner)) * (time >= 90000 ? 2 : 1);
  }
  // Six previews include tolls en route and a possible payday on crossing the port.
  function preview(s,p,n) {
    const i=(p.pos+n)%20, lot=s.lots[i];
    let cash=p.cash;
    for (let k=1;k<=n;k++) {
      const j=(p.pos+k)%20;
      if (j===0) cash+=200;
      if (s.lots[j].owner!==p.id) cash=Math.max(0,cash-rent(s,j,s.time+215+(k-1)*108));
    }
    const link=adjacent(s,i,p.id);
    let word;
    if (!lot.price) word=["+200","双骰","+150","指定"][i/5];
    else if (lot.owner===p.id) word=lot.level<3 ? "升楼" : "+80";
    else if (cash<value(lot)) word="钱不足";
    else if (lot.owner>=0) word=link ? "抢连" : "收购";
    else word=link ? "连街" : "买地";
    return {i,word,link,cost:lot.owner===p.id ? 0 : value(lot)};
  }
  function chooseBot(s,p,rng) {
    if (p.aim && rng()<[0,.14,.08,.11][p.id]) {
      const choices=steps.map(n=>{
        const q=preview(s,p,n);
        const bonus={"抢连":6,"连街":7,"买地":4,"收购":3,"升楼":2,"+150":2}[q.word] || 0;
        return {n,score:bonus+rng()*4};
      });
      p.aim--;
      return {count:choices.sort((a,b)=>b.score-a.score)[0].n, aim:true};
    }
    const extra=p.pair && rng() < (p.id===2 ? .38 : .19);
    if(extra) p.pair--;
    const a=roll(rng), b=extra ? roll(rng) : 0;
    return {count:a+b,aim:extra ? a===b : a===6};
  }
  function play(s, mode, n, rng=Math.random) {
    if (s.move || s.end || s.paused) return false;
    const p=s.people[0];
    if (mode==="aim" && p.aim && steps.includes(n)) {
      p.aim--;
      s.dice=[n];
    } else if (mode==="pair" && p.pair) {
      p.pair--;
      s.dice=[roll(rng),roll(rng)];
    } else if (mode==="single") s.dice=[roll(rng)];
    else return false;
    s.turn++;
    s.result="";
    s.paid=s.gain=0;
    const count=s.dice.reduce((a,b)=>a+b,0);
    const buyout=mode==="aim" || (mode==="single" ? count===6 : s.dice[0]===s.dice[1]);
    const hops=[{count,aim:buyout},...s.people.slice(1).map(q=>chooseBot(s,q,rng))];
    const pace=count>6 ? 80 : 108;
    s.move=hops.map(({count,aim},id)=>({
      id, aim, count, pace:id ? 99 : pace,
      next:s.time+(id ? 260+hops[0].count*pace+25*id : 215)
    }));
    return true;
  }
  function land(s,p,aim,emit) {
    const i=p.pos, lot=s.lots[i];
    let word;
    if (i===0) word="回港领薪 +200";
    else if (i===5) {p.pair++; word="双骰 +1";}
    else if (i===10) {p.cash+=150; word="宝箱 +150";}
    else if (i===15) {p.aim++; word="指定 +1";}
    else if (lot.owner===p.id) {
      if (lot.level<3) {
        lot.level++;
        word="升到 "+lot.level+" 层";
      } else {
        p.cash+=80;
        word="满级分红 +80";
      }
    } else if (lot.owner>=0 && !aim) {
      word="路过"+NAMES[lot.owner]+"的店";
    } else if (p.cash<value(lot)) word="现金不足";
    else {
      const old=lot.owner, cost=value(lot);
      p.cash-=cost;
      if (old>=0) s.people[old].cash+=cost;
      lot.owner=p.id;
      lot.level=Math.max(1,lot.level);
      const links=adjacent(s,i,p.id);
      word=(old<0 ? "买地" : "收购")+(links ? " · 连街 +"+links*50 : " −"+cost);
      emit({kind:"build",i,id:p.id,old,links});
    }
    if (!p.id) s.result=word;
    emit({kind:"land",id:p.id,i,word});
  }
  function hop(s,h,emit) {
    const p=s.people[h.id];
    const i=p.pos=(p.pos+1)%20;
    const owner=s.lots[i].owner;
    emit({kind:"step",id:p.id,i});
    if(i===0) {
      p.cash+=200;
      p.aim++;
      p.pair++;
      emit({kind:"lap",id:p.id,i});
    } else if (owner>=0 && owner!==p.id && p.cash>0) {
      const q=s.people[owner], base=Math.min(p.cash,rent(s,i));
      // The bay pays the combo premium, so a passer only owes the posted toll.
      q.combo=s.time-q.last<=2200 ? Math.min(5,q.combo+1) : 1;
      q.best=Math.max(q.combo,q.best);
      q.last=s.time;
      const income=Math.round(base*(1+(q.combo-1)*.25));
      q.cash+=income;
      q.income+=income;
      p.cash-=base;
      if (!owner) s.gain+=income;
      if (!p.id) s.paid+=base;
      emit({kind:"rent",i,owner,id:p.id,base,income,combo:q.combo});
    }
    if (!--h.count) land(s,p,h.aim,emit);
    h.next+=h.pace;
  }
  function advance(s,dt,emit=()=>{}) {
    if (s.paused || s.end || !s.turn || !(dt>0)) return;
    const stop=Math.min(LIMIT,s.time+dt);
    // Pay each toll in arrival order, even when several frames were dropped.
    while (s.move) {
      const h=s.move.filter(x=>x.count).sort((a,b)=>a.next-b.next)[0];
      if (!h) {s.move=null; emit({kind:"ready"});break;}
      if (h.next>stop) break;
      s.time=h.next;
      hop(s,h,emit);
    }
    s.time=stop;
    if (stop===LIMIT) {
      s.end=true;
      s.move=null;
      emit({kind:"end"});
    }
  }
  if (typeof module!=="undefined" && module.exports) {
    module.exports={fresh,play,advance,adjacent,worth,rent,ranks,preview,LIMIT};
    return;
  }

  // Original miniature harbour illustrations. All coordinates are in board space.
  const ink="#12354a", gold="#ffbc24";
  const colors=[gold,"#ff786e","#66b5ff","#bc93ff"];
  const dark=["#bc570c","#b22e46","#2859bc","#693aad"];
  const pale=["#fff2b7","#ffe3d9","#e2efff","#f2e4ff"];
  const art=(w,body)=>'<svg aria-hidden="true" viewBox="0 0 '+w+' '+w+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
  const path=(d,c,edge="none",weight=0)=>'<path d="'+d+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round"/>';
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
  const box=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
  function face(id) {
    return art(60,dot(30,30,29,"#fff")+dot(30,30,27,ink)+dot(30,30,24,dark[id])+dot(30,27,22,colors[id])+
      box(12,20,36,25,12,"#fff6dd")+dot(23,31,2.8,ink)+dot(37,31,2.8,ink)+
      path("M27 36q3 4 6 0","none",ink,2.4)+dot(17,36,2.4,"#ffac89")+dot(43,36,2.4,"#ffac89")+
      [path("M12 19 11 9l11 5 8-10 8 10 11-5-2 11Z","#ffe566",ink,2.5)+dot(30,15,3,"#ff7741"),
       path("M10 20Q15 4 30 4T50 20Z",colors[1])+path("M19 10h21m-14 5h17","none","#fff",3),
       path("M8 19h44l-8 6H30Z","#3e81da",ink,2)+box(25,8,10,7,2,"white"),
       path("M10 23V6l13 8h14L50 6v17Z",colors[3],ink,2.5)][id]);
  }
  function die(n,fill="#fffdf0") {
    const pips=[[4],[2,6],[2,4,6],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1];
    return art(84,box(3,6,78,76,18,ink)+box(6,7,72,71,15,"#efaa52")+
      box(3,1,78,71,17,ink)+box(6,4,72,65,14,fill)+path("M12 25V18q0-8 9-8h19","none","#fff",5)+
      pips.map(j=>dot(22+j%3*20,17+Math.floor(j/3)*19,n===1 ? 11:6.6,n===1?"#ef6534":ink)).join(""));
  }
  function icon(k) {
    return art(24,path({
      pause:"M8 5v14m8-14v14",audio:"M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14",
      mute:"M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5",back:"M10 5l-7 7 7 7M4 12h17"
    }[k],"none","currentColor",k==="pause"?3.5:2));
  }
  const coin=dot(30,33,25,"#b65315")+dot(30,29,25,"#ffdb55")+dot(30,29,19,"#f5971a")+
    dot(30,31,17,"#ffbc24")+path("M30 15l5 10 10 4-10 5-5 10-5-10-10-5 10-4Z","#fff9a9")+
    path("M12 21q3-8 12-10","none","white",4);
  function corner(i) {
    return [
      path("M14 25h37V11l34 23-34 22V43H14Z","#fff",ink,4),
      '<g transform="translate(13 9) rotate(-14 22 22) scale(.51)">'+die(4).replace('viewBox=','width="84" height="84" viewBox=')+'</g>'+
      '<g transform="translate(47 9) rotate(10 22 22) scale(.51)">'+die(3).replace('viewBox=','width="84" height="84" viewBox=')+'</g>',
      box(19,10,62,45,9,"#9d4e23")+box(22,12,56,36,7,"#ff9e3e")+box(22,23,56,7,0,"#a94c1a")+
        box(30,10,7,43,2,"#fff3a2")+box(63,10,7,43,2,"#fff3a2")+dot(50,27,11,gold)+dot(50,27,5,ink),
      dot(48,33,25,ink)+dot(48,33,22,"#fff")+dot(48,33,16,"#ff6659")+dot(48,33,10,"#fff")+
        dot(48,33,5,"#ff6659")+path("M48 33 73 8m-8 9V6m1 11h11","none",ink,5)
    ][i/5];
  }
  function building(lot,i) {
    const id=lot.owner;
    if(id<0) return path("M13 45 46 30l40 12-32 16Z","#91c76f")+
      path("M13 41 46 25l40 13-32 16Z",i%2?"#bee57e":"#d6ed92")+
      dot(24,33,8,"#3a9e70")+dot(26,29,7,"#76cc64")+box(46,10,4,35,1,"#995d36")+
      path("M50 9 74 17 50 26Z","#f48a4c")+dot(69,42,3,"#fff");
    const y=28-10*(lot.level-1);
    let windows="";
    for(let j=0;j<lot.level;j++) windows+=box(34,y+9+j*10,8,7,1,ink)+box(47,y+9+j*10,8,7,1,ink);
    return box(19,49,62,8,4,"#71512b44")+box(24,y,50,55-y,3,dark[id])+box(26,y,36,54-y,2,"#fffdf1")+
      box(62,y,10,53-y,1,colors[id])+windows+path("M19 "+(y+7)+"l10-10h39l11 10Z",colors[id],ink,3)+
      box(23,y+8,53,4,2,dark[id])+box(40,46,10,9,1,dark[id]);
  }
  function tile(s,i) {
    const l=s.lots[i], id=l.owner;
    const label=!l.price?["起点","双骰","+150","指定"][i/5] : id<0 ? l.price : "租"+rent(s,i);
    const c=!l.price?["#60edb9","#9bdfff","#ffde70","#ffae9e"][i/5] : id>=0?pale[id]:"#fffae9";
    return art(100,box(3,7,94,92,15,"#075064")+box(3,2,94,92,15,id>=0?dark[id]:"#b6bda3")+
      box(3,1,94,87,15,c)+(l.price?building(l,i):corner(i))+
      (id>=0?box(6,57,88,31,10,colors[id]):"")+
      '<text x="50" y="82" font-weight="900" font-size="26" text-anchor="middle" fill="'+ink+'">'+label+'</text>');
  }
  function bay() {
    const waves=Array.from({length:14},(_,i)=>
      path("M"+(90+i*127%366)+" "+(114+i*91%378)+"q9 8 18 0t18 0","none","#e1fffb77",4)).join("");
    const palm=path("M25 83Q50 44 36 22","none","#96532b",9)+
      path("M25 80Q50 44 35 22","none","#ef9d55",4)+
      path("M36 22Q20-2-8 16L9 18l-3 5 26 1Q1 24 0 56l16-15 3 5 16-20Q49 57 68 50L57 35l6 2-22-14Q65 30 83 14Q55 4 40 19Q38-8 16-8Z","#16955d")+
      path("M-5 15Q16 4 35 21Q57 4 80 14L39 22Q18 23 2 52Q7 28 32 23Z","#96db55")+dot(34,26,6,"#ffbf25")+dot(43,25,5,"#d58427");
    return art(600,
      '<defs><linearGradient id="dt-lagoon" x2="0" y2="1"><stop stop-color="#29b6ca"/><stop offset=".6" stop-color="#72ead7"/><stop offset="1" stop-color="#21b6ce"/></linearGradient></defs>'+
      box(0,0,600,600,30,"url(#dt-lagoon)")+waves+
      path("M89 240q36 12 45 55t-50 33M506 251q-76-21-60-63t64-23","#baf9e1")+
      path("M83 245q42 12 45 52t-50 23M514 245q-74-26-59-61t64-13","#ffe291")+
      '<g transform="translate(91 226) scale(.78)">'+palm+'</g><g transform="translate(505 143) scale(-.86 .86)">'+palm+'</g>'+
      path("M100 476Q145 421 188 484L345 537H81Z","#bbffea")+
      path("M99 485Q143 431 186 493L326 540H80Z","#ffe18c")+
      path("M125 463 133 405h22l9 58Z","#fff7da",ink,3)+path("M129 442h30l-2-14h-26Z","#ff6743")+
      box(129,392,30,15,2,ink)+box(134,394,20,10,2,"#ffda4d")+path("M125 392l19-15 19 15Z","#ff704c",ink,3)+
      '<g class="dt-boat">'+path("M432 452l59-6-11 16h-40Z","#ef5c41",ink,3)+
      path("M461 443v-48l-26 48Z","#fff")+path("M467 401l18 39h-18Z","#ffdb55")+
      path("M421 469h46m-49 9h12","none","#eafff0",4)+'</g>'+
      path("M128 184q11-5 18 7 4-16 18-14m250 103q7-5 13 5 3-12 13-11","none","#fff",5));
  }
  const groupUrl=()=>libraryUrl({genre:tabletopTag,q:diceGroup});
  window.diceTownFeature=function() {
    const a=element("a","mj-feature dt-feature");
    a.href="#dice-town";
    a.innerHTML='<span aria-hidden="true" class="dt-art">'+die(5)+art(60,coin)+'</span><span><b>暴富两分钟</b><small>单指掷骰 · 连街收租</small></span><strong>试玩 ↗</strong>';
    return a;
  };

  const fmt=n=>n.toLocaleString("en-US");
  function coord(i) {
    if(i<5) return [i,0];
    if(i<10) return [5,i-5];
    if(i<15) return [15-i,5];
    return [0,20-i];
  }
  let dispose;
  window.stopDiceTown=()=>{dispose?.();dispose=null;};
  window.diceTown=function() {
    window.stopDiceTown();
    const root=element("section","dt-game");
    root.id="dice-town";
    const make=(tag,cls,parent,html)=>{
      const item=element(tag,"dt-"+cls);
      if(html!==undefined) item.innerHTML=html;
      parent.append(item);
      return item;
    };
    const btn=(parent,cls,html,fn,label)=>{
      const b=make("button",cls,parent,html);
      b.type="button";
      b.onclick=fn;
      if (label) b.setAttribute("aria-label",label);
      return b;
    };
    const read=(k,fallback)=>{try{return Number(localStorage.getItem("diceBay-"+k) ?? fallback)||0;}catch{return fallback;}};
    const save=(k,v)=>{try{localStorage.setItem("diceBay-"+k,v);}catch{}};
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    let game=fresh(), aiming=false, running=true, frame=0, sound=!!read("sound",1), ac;
    let best=read("best",0),last=0,startRoll=0,rollFrame=-1,shown=-1,news="",toastEnd=0;
    function ping(hz,tail=0.09,to=hz) {
      if(!sound || !ac || ac.state!=="running") return;
      const osc=ac.createOscillator(), volume=ac.createGain(), t=ac.currentTime;
      osc.type="sine";
      osc.frequency.setValueAtTime(hz,t);
      osc.frequency.exponentialRampToValueAtTime(to,t+tail);
      volume.gain.setValueAtTime(.001,t);
      volume.gain.linearRampToValueAtTime(.08,t+.006);
      volume.gain.exponentialRampToValueAtTime(.0001,t+tail);
      osc.connect(volume).connect(ac.destination);
      osc.start(t);
      osc.stop(t+tail+.01);
    }
    function wake(){
      if(!sound) return;
      try{
        ac??=new (window.AudioContext||window.webkitAudioContext)();
        if(ac.state==="suspended") ac.resume().catch(()=>{});
      }catch{}
    }
    const menu=make("div","menu",root);
    make("a","back",menu,icon("back")+"掷骰与地图经营").href=groupUrl();
    const mute=btn(menu,"sound","",()=>{
      sound=!sound;
      save("sound",Number(sound)); setAudio();
      wake();ping(480,.1,920);
    },"音效");
    function setAudio(){
      mute.innerHTML=icon(sound?"audio":"mute");
      mute.setAttribute("aria-pressed",String(sound));
    }
    setAudio();
    btn(menu,"help","玩法",()=>overlay("help"));
    const pause=btn(menu,"pause",icon("pause"),()=>overlay("pause"),"暂停");
    const layout=make("div","layout",root);
    const board=make("div","board",layout);
    make("div","sea",board,bay());
    const middle=make("div","center",board);
    make("h1","name",middle,"暴富<em>两</em>分钟");
    const clock=make("div","clock",middle,'<b>2:00</b><span>剩余时间</span>');
    const timeline=make("div","track",middle,"<i></i>");
    const cubes=make("div","cubes",middle);
    const info=make("div","info",middle);
    const score=make("div","score",middle);
    const cells=PRICE.map((_,i)=>{
      const [x,y]=coord(i);
      const cell=make("div","cell",board);
      cell.style.left=((x*100+10)/620*100)+"%";
      cell.style.top=((y*100+9)/620*100)+"%";
      return cell;
    });
    const tokens=colors.map((_,id)=>make("div","token",board,face(id)));
    tokens[0].classList.add("dt-me");
    const targets=steps.map(n=>btn(board,"target",String(n),()=>launch("aim",n)));
    const pad=make("div","pad",layout);
    const wallet=make("div","wallet",pad);
    const total=make("div","total",wallet,'<span>我的总资产</span><b></b>');
    const cash=make("div","cash",wallet,"<span>现金</span><b></b>");
    const owns=make("div","owns",wallet,"<span>地产</span><b></b>");
    const rankTitle=make("div","rank-title",pad,'<b>海湾排行榜</b><span></span>');
    const rankings=make("div","ranks",pad);
    const rows=colors.map((color,id)=>{
      const row=make("div","rank",rankings,face(id)+"<b>"+NAMES[id]+"</b><i></i><strong></strong>");
      row.style.setProperty("--owner",color);
      return row;
    });
    const message=make("div","message",pad);
    message.setAttribute("role","status");
    const buttons=make("div","buttons",pad);
    function diceButton(mode,html,label,fn){
      return btn(buttons,mode,'<span>'+html+'</span><b>'+label+'</b><small></small>',fn);
    }
    const single=diceButton("single",die(5),"掷骰子",()=>launch("single"));
    const pair=diceButton("pair",die(2)+die(3),"双骰",()=>launch("pair"));
    const aim=diceButton("aim",art(100,'<g transform="translate(-18 -18) scale(1.45)">'+corner(15)+'</g>'),"指定",()=>{
      if (game.move || !game.people[0].aim || game.end) return;
      aiming=true; repaint();
    });
    const picks=make("div","picks",pad);
    const picksList=steps.map(n=>btn(picks,"choice","<b>"+n+"</b><small></small><span></span>",()=>launch("aim",n)));
    const cancel=btn(message,"cancel","取消",()=>{aiming=false;repaint();});
    const hint=make("span","hint",message);
    const guide=make("div","guide",pad);
    const modal=make("dialog","modal",root);
    modal.setAttribute("aria-labelledby","dt-title");
    modal.addEventListener("cancel",ev=>{ev.preventDefault();if(!game.end) resume();});
    function drawBoard(){
      const p=game.people[0];
      cells.forEach((cell,i)=>{
        const l=game.lots[i], prev=game.lots[i-1];
        const linked=l.owner>=0 && prev?.owner===l.owner;
        const key=[l.owner,l.level,linked,rent(game,i)].join("/");
        if(cell.dataset.tile!==key){
          cell.dataset.tile=key;
          cell.innerHTML=tile(game,i);
          cell.className="dt-cell"+(linked?" dt-link-"+Math.floor(i/5):"");
          cell.style.setProperty("--owner",colors[l.owner]||"transparent");
        }
        cell.classList.toggle("dt-selected",i===p.pos);
        cell.classList.toggle("dt-dim",aiming && !steps.includes((i-p.pos+20)%20));
      });
      for(const q of game.people){
        const el=tokens[q.id], i=q.pos, [x,y]=coord(i);
        const stack=game.people.filter(other=>other.pos===i);
        const slot=stack.indexOf(q);
        const shift=stack.length>1 ? ((slot%2)*2-1)*19 : 0;
        el.style.left=(x*100+60+shift)/6.2+"%";
        el.style.top=(y*100+(stack.length>2 ? slot>1?68:29 : 38))/6.2+"%";
        el.classList.toggle("dt-small",stack.length>1);
      }
      for (let j=0;j<6;j++){
        const b=targets[j];
        b.hidden=!aiming;
        if(!aiming)continue;
        const q=preview(game,p,j+1), [x,y]=coord(q.i);
        b.style.left=(x*100+10)/6.2+"%";
        b.style.top=(y*100+9)/6.2+"%";
        b.setAttribute("aria-label","走 "+(j+1)+" 步，"+q.word+(q.cost?"，地价 "+q.cost:""));
        picksList[j].querySelector("small").textContent=q.word;
        picksList[j].lastChild.textContent=q.cost ? "−"+q.cost : "";
        picksList[j].classList.toggle("dt-bargain",q.word.includes("连"));
      }
    }
    function toss() {
      const elapsed=game.time-startRoll;
      const f=!motion.matches && game.move && elapsed<200 ? Math.floor(elapsed/48) : -1;
      if(f===rollFrame)return;
      rollFrame=f;
      cubes.classList.toggle("dt-rolling",f>=0);
      cubes.innerHTML=game.dice.map((v,i)=>die(f>=0 ? (v+f+i)%6+1 : v)).join("");
    }
    function clockFace() {
      const seconds=Math.ceil((LIMIT-game.time)/1000);
      if(shown===seconds)return;
      shown=seconds;
      clock.firstChild.textContent=Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");
      clock.lastChild.textContent=seconds<=30?"双倍租金":"剩余时间";
      timeline.firstChild.style.transform="scaleX("+seconds/120+")";
      board.classList.toggle("dt-hot",seconds<=30);
      if (seconds===30 || (seconds<=5 && seconds>0)) ping(510);
      if (seconds===30 || aiming) repaint();
    }
    function repaint(){
      drawBoard();
      const p=game.people[0], ranking=ranks(game);
      const position=ranking.findIndex(v=>v.id===0);
      total.lastChild.textContent=fmt(ranking[position].total);
      cash.lastChild.textContent=fmt(p.cash);
      owns.lastChild.textContent=game.lots.filter(l=>l.owner===0).length+" 块";
      rankTitle.lastChild.textContent="第 "+game.turn+" 轮";
      ranking.forEach((q,k)=>{
        const row=rows[q.id];
        row.style.order=k;
        row.style.setProperty("--progress",q.total/ranking[0].total*100+"%");
        row.lastChild.textContent=fmt(q.total);
      });
      single.lastChild.textContent="1 ~ 6 步";
      pair.lastChild.textContent="余 "+p.pair+" 次";
      aim.lastChild.textContent="余 "+p.aim+" 次";
      single.disabled=!!game.move || game.end;
      pair.disabled=single.disabled || !p.pair;
      aim.disabled=single.disabled || !p.aim;
      pause.disabled=!game.turn || game.end;
      buttons.hidden=aiming;
      picks.hidden=cancel.hidden=!aiming;
      const inMotion=game.move?.[0].count;
      const meter=game.time-p.last<=2200 && p.combo>1;
      const sum=game.dice.reduce((a,b)=>a+b,0);
      info.textContent=aiming ? "选 1 ~ 6 步" : !game.turn ? "掷骰买地，路过收租" :
        inMotion ? "前进 "+sum+" 步" : game.result;
      score.textContent=aiming?"亮格可直接点":!game.turn?"点下方骰子开始":
        (game.gain?"收租 +"+game.gain+(meter?" · "+p.combo+" 连收":""):"")+
        (game.paid?"  付租 −"+game.paid:"") || (game.move?"对手移动中":"第 "+game.turn+" 轮");
      score.classList.toggle("dt-rich",game.gain>0 && !aiming);
      hint.textContent=aiming?"下方是地价，抢连可收购并连街":"";
      if(!aiming) hint.textContent=news && game.time<toastEnd ? news :
        !game.turn?"你是黄色，顺时针走。试试用指定骰连买相邻两格。":
        game.time>=90000?"最后 30 秒，过路租金翻倍！":
        game.turn===1?"你走完后，三个对手一起走。路过你的地就交租。":
        ["指定骰能收购对手的地，记得预留沿途租金。","普通骰掷出 6，双骰同点，也能收购对手的地。","停在自家地上升楼，满级后再停领 80。","每次经过起点，领 200、双骰和指定各一次。","2.2 秒内再次收租，连收奖励最高翻倍。"][Math.floor(game.turn/2)%5];
      guide.textContent=aiming?"抢连 = 收购并连街。钱不足仍会走到该格。":"空地标价，彩色地产标租金。现金和地产合计决定排名。";
    }

    function float(i,text,burst=false){
      if(motion.matches)return;
      const [x,y]=coord(i);
      const fx=make("div","float",board,text);
      fx.style.left=(x*100+60)/6.2+"%";
      fx.style.top=(y*100+46)/6.2+"%";
      if(burst){
        for(let j=0;j<7;j++){
          const el=make("i","spark",fx,art(60,coin));
          el.style.setProperty("--ray",j*51+"deg");
        }
      }
      fx.addEventListener("animationend",ev=>{if(ev.target===fx)fx.remove();});
    }
    function event(e){
      switch(e.kind){
        case "step":
          if(!e.id) ping(275,.045,160);
          break;
        case "build":
          if(!e.id){
            ping(340,.17,e.links?1340:810);
            float(e.i,e.links?"连街!":e.old>=0?"收购":"开店",true);
          } else if(e.old===0){
            news=NAMES[e.id]+"收购了你的地，已收到 "+value(game.lots[e.i])+"。";
            toastEnd=game.time+1800;
          }
          break;
        case "lap":
          if(!e.id) {news="回港 +200，双骰、指定各补一次！";toastEnd=game.time+1900;float(0,"+200",true);}
          break;
        case "rent":
          if(!e.owner){
            float(e.i,"+"+e.income,e.combo>1);
            ping(690+e.combo*107,.11,1550);
          } else if(!e.id) float(e.i,"−"+e.base);
          break;
        case "end":
          ping(430,.45,1050);
          break;
      }
    }
    function tick(now){
      if (!running || !game.turn || game.paused || game.end) return;
      let redraw=false;
      const oldTime=game.time;
      advance(game,Math.max(0,now-last),e=>{redraw=true;event(e);});
      last=Math.max(now,last);
      if(redraw || (oldTime<toastEnd && game.time>=toastEnd) ||
        oldTime<=game.people[0].last+2200 && game.time>game.people[0].last+2200) repaint();
      clockFace();
      toss();
      if(game.end)overlay("end");
    }
    function loop(t){
      frame=0;
      if(!running || game.paused || game.end || !game.turn)return;
      tick(t);
      if(!game.end)frame=requestAnimationFrame(loop);
    }
    function launch(mode,n){
      if(!running||game.paused||game.move||game.end)return;
      const now=performance.now();
      if(game.turn) tick(now);
      if(!play(game,mode,n))return;
      wake();
      ping(160,.15,480);
      aiming=false;
      startRoll=game.time;
      rollFrame=-2;
      last=now;
      toss();repaint();
      if(!frame)frame=requestAnimationFrame(loop);
    }
    function resume(){
      if(game.end)return;
      modal.close();
      game.paused=false;
      last=performance.now();
      if(game.turn && !frame)frame=requestAnimationFrame(loop);
    }
    function reset(){
      if(modal.open)modal.close();
      game=fresh();
      board.querySelectorAll(".dt-float").forEach(f=>f.remove());
      aiming=false;toastEnd=0;news="";rollFrame=-2;shown=-1;
      toss();clockFace();repaint();
    }
    function overlay(type){
      if(!running || modal.open) return;
      if(type!=="end" && game.turn){
        tick(performance.now());
        if(game.end)return;
      }
      cancelAnimationFrame(frame);frame=0;
      game.paused=!game.end;
      modal.replaceChildren();
      const title=make("h2","title",modal);
      title.id="dt-title";
      title.tabIndex=-1;
      if(type==="help"){
        title.textContent="两分钟，谁的资产最多？";
        for(const line of [
          "<b>点一次走一轮。</b>你是戴皇冠的黄色棋子。普通骰走 1～6 格，双骰相加。你走完，三位对手一起走。第一掷才开始计时。",
          "<b>停在空地自动买下。</b>现金不足就跳过。相邻同色连成街，每对加 50 资产，两边租金都涨。停在自家店升一层，三层封顶，再停领 80。",
          "<b>用指定骰抢地。</b>点步数或亮格，先付沿途租金，钱够就按楼价收购对手的店。普通骰出 6 或双骰同点也能收购。经过起点领 200，两种道具各补一次。",
          "<b>路过就交租。</b>在 2.2 秒内连收，奖金每次多 25%，最高翻倍。最后 30 秒全场双倍租金。时间到按当时的现金加地产价值排名。"
        ])make("p","line",modal,line);
      } else if(type==="end"){
        const ranking=ranks(game), me=ranking.find(v=>!v.id), pos=ranking.findIndex(q=>q.total===me.total)+1;
        title.textContent=pos===1?"海湾首富！":"本局第 "+pos+" 名";
        const record=me.total>best;
        if(record){best=me.total;save("best",best);}
        make("p","summary",modal,(record?"新纪录":"总资产")+" "+fmt(me.total)+" · 最高 "+fmt(best));
        for(const q of ranking)make("div","final",modal,face(q.id)+"<b>"+q.name+"</b><strong>"+fmt(q.total)+"</strong>");
        make("p","line",modal,"走了 "+game.turn+" 轮，累计收租 "+fmt(me.income)+"，最高 "+me.best+" 连收。");
      } else {
        title.textContent="已暂停";
        make("p","line",modal,"剩余 "+clock.firstChild.textContent+"，最高总资产 "+fmt(best)+"。");
      }
      btn(modal,"confirm",game.end?"再来一局":game.turn?"继续游戏":"回到棋盘",game.end?reset:resume);
      if(type==="pause")btn(modal,"restart","重新开始",reset);
      if(game.end)make("a","restart",modal,"回到掷骰与地图经营").href=groupUrl();
      modal.showModal();
      if(type==="help"){
        title.focus({preventScroll:true});
        modal.scrollTop=0;
      }
    }
    function away(){
      if(game.turn && !game.end && !game.paused)overlay("pause");
    }
    function visibility(){if(document.hidden)away();}
    function escape(ev){
      if(ev.key!=="Escape" || modal.open || game.end)return;
      if(aiming){aiming=false;repaint();}
      else if(game.turn){ev.preventDefault();away();}
    }
    window.addEventListener("pagehide",away);
    document.addEventListener("visibilitychange",visibility);
    document.addEventListener("keydown",escape);
    dispose=()=>{
      running=false;
      cancelAnimationFrame(frame);
      if(modal.open)modal.close();
      window.removeEventListener("pagehide",away);
      document.removeEventListener("visibilitychange",visibility);
      document.removeEventListener("keydown",escape);
      ac?.close().catch(()=>{});
    };
    reset();
    return root;
  };
})();
