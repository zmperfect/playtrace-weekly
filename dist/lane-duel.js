(()=>{

  "use strict";
  const lanes=["左路","中路","右路"];
  const cards=[
    ["雷虎",5,"稳拿 5 分","直接在选定路线加 5 分。"],
    ["赤狐",3,"同路再加 5","双方出在同一路，额外加 5 分。"],
    ["雪兔",3,"错开再加 3","双方出在不同路线，额外加 3 分。"],
    ["潮鲨",2,"本路对手 −3","从对手这一路的旧分数里扣掉至多 3 分。"],
    ["镜狸",2,"复制敌方牌力","额外加上对手这张牌的左上角数字，不复制技能。"],
    ["风隼",4,"搬来 3 分","从己方其余两路中分数较高的一路搬来至多 3 分。同分先搬左边。"],
    ["鼓熊",2,"相邻各加 2","额外给每条相邻路线加 2 分。放在中路就能支援两边。"],
    ["夜猫",3,"落后再加 4","如果揭牌前自己在这一路落后，额外加 4 分。"],
    ["金蜂",2,"叠加已有分","额外加上己方本路的旧分数，最多额外加 5 分。"]
  ].map(([name,power,short,rule],id)=>({id,name,power,short,rule}));
  const turns=6,limit=12000;
  function shuffle(list,rng){
    const deck=list.slice();
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    return deck;
  }
  function tally([self,other]){
    const lead=self.map((v,i)=>Math.sign(v-other[i]));
    const us=lead.filter(v=>v>0).length,them=lead.filter(v=>v<0).length;
    const sums=[self,other].map(row=>row.reduce((sum,n)=>sum+n,0));
    return {lead,us,them,sums,result:Math.sign(us-them||sums[0]-sums[1])};
  }

  // Both skill effects read the same public snapshot, regardless of reveal order.
  function change([own,opposing],{id,lane},rival){
    const plus=[0,0,0],minus=[0,0,0];
    plus[lane]=cards[id].power;
    let note="";
    switch(id){
      case 1: if(rival.lane===lane){plus[lane]+=5;note="同路 +5";}break;
      case 2: if(rival.lane!==lane){plus[lane]+=3;note="错开 +3";}break;
      case 3:{
        const n=Math.min(3,opposing[lane]);
        if(n){minus[lane]=n;note="削弱 "+n;}
        break;
      }
      case 4:{
        const n=cards[rival.id].power;
        plus[lane]+=n;
        note="复制 +"+n;
        break;
      }
      case 5:{
        const from=lanes.map((_,i)=>i).filter(i=>i!==lane).sort((a,b)=>own[b]-own[a])[0];
        const n=Math.min(3,own[from]);
        if(n){plus[from]-=n;plus[lane]+=n;note=lanes[from]+"移入 "+n;}
        break;
      }
      case 6:
        if(lane>0)plus[lane-1]=2;
        if(lane<2)plus[lane+1]=2;
        note="邻路 +2";
        break;
      case 7: if(own[lane]<opposing[lane]){plus[lane]+=4;note="追击 +4";}break;
      case 8:{
        const n=Math.min(own[lane],5);
        if(n){plus[lane]+=n;note="叠加 +"+n;}
        break;
      }
    }
    return {plus,minus,note};
  }
  function resolve(before,a,b){
    const effects=[change(before,a,b),change([before[1],before[0]],b,a)];
    const after=before.map((row,p)=>row.map((v,i)=>Math.max(0,v+effects[p].plus[i]-effects[1-p].minus[i])));
    return {before,after,moves:[a,b],effects};
  }
  function choices(hand){
    return hand.flatMap(id=>lanes.map((_,lane)=>({id,lane})));
  }
  // Sample the three possible lanes. No access to the human hand or selection.
  function plan(scores,hand,turn,rng){
    const projected=choices(hand).map(m=>{
      const chances=lanes.map((_,lane)=>{
        const e=change([scores[1],scores[0]],m,{lane,id:7});
        const diffs=scores[1].map((v,i)=>v+e.plus[i]-scores[0][i]+e.minus[i]);
        return diffs.reduce((sum,v)=>sum+Math.tanh(v/(turn===turns?2:5))+.022*v,0);
      });
      return {m,weight:chances.reduce((x,y)=>x+y)/3+rng()*(turn===turns ? .52 : 1.06)};
    });
    return projected.sort((a,b)=>b.weight-a.weight)[0].m;
  }
  function prepare(s,rng){
    s.cpu=plan(s.scores,s.hands[1],s.turn,rng);
    const safe=[0,1,2].filter(l=>l!==s.cpu.lane)[Math.floor(rng()*2)];
    s.hint=[0,1,2].filter(l=>l!==safe);
  }
  function deal(rng=Math.random,intro=false){
    const ids=cards.map(c=>c.id);
    const decks=[intro?[1,6,2,...shuffle([0,3,4,5,7,8],rng)]:shuffle(ids,rng),shuffle(ids,rng)];
    const s={turn:1,scores:[[0,0,0],[0,0,0]],hands:decks.map(d=>d.splice(0,3)),decks,rounds:[],done:false};
    prepare(s,rng);
    return s;
  }
  function play(s,id,lane,rng=Math.random){
    if(s.done||!s.hands[0].includes(id)||![0,1,2].includes(lane))return null;
    const r=resolve(s.scores,{id,lane},s.cpu);
    s.scores=r.after;
    s.rounds.push(r);
    s.done=s.turn===turns;
    if(!s.done){
      s.turn++;
      r.moves.forEach((m,p)=>{s.hands[p][s.hands[p].indexOf(m.id)]=s.decks[p].shift();});
      prepare(s,rng);
    }
    return r;
  }
  if(typeof module==="object"&&module.exports){
    module.exports={deal,play,plan,choices,tally,resolve,cards,turns};
    return;
  }

  window.laneDuelFeature=()=>{
    const link=element("a","mj-feature ld-feature");
    link.href="#lane-duel";
    link.innerHTML=`<span class="ld-sample">${laneArt.portrait(1)}${laneArt.portrait(2)}</span><span><b>三路对决</b><small>六轮暗出 · 抢下两路</small></span><strong>试玩 ↗</strong>`;
    return link;
  };
  const signed=n=>n>0?"+"+n:String(n);
  const rec=r=>r.moves.map(({id,lane},p)=>{
    const ef=r.effects[p];
    return `${lanes[lane]}${cards[id].name} ${signed(ef.plus[lane])}`+(ef.note?`（${ef.note}）`:"");
  });
  let dispose;
  window.stopLaneDuel=()=>{dispose?.();dispose=null;};
  window.laneDuel=()=>{
    window.stopLaneDuel();
    const root=element("section","ld-game");
    root.id="lane-duel";
    root.innerHTML=`
      <div class="ld-menu"><a href="${libraryUrl({genre:cardTag})}">← 卡牌对战</a>
        <button data-action="sound"></button><button data-action="help">玩法</button><button data-action="pause">暂停</button></div>
      <div class="ld-panel">
        <section class="ld-stage">
          <div class="ld-top"><h1>三路<i>对决</i></h1><div class="ld-turn"></div><b class="ld-clock"></b></div>
          <div class="ld-meter"><div></div></div>
          <div class="ld-stand"><strong></strong><span>六轮争两路</span><strong></strong></div>
          <div class="ld-roads"></div>
          <div class="ld-intel" aria-live="polite"></div>
        </section>
        <section class="ld-pad">
          <div class="ld-guide"><b></b><button data-action="log">回看出牌 ↗</button></div>
          <div class="ld-hand"></div>
          <div class="ld-action" aria-live="polite"></div>
          <div class="ld-last"></div>
        </section>
      </div>
      <dialog aria-labelledby="ld-caption"></dialog>`;
    const q=sel=>root.querySelector(sel),menu=key=>q(`[data-action="${key}"]`);
    const dlg=q("dialog"),meter=q(".ld-meter div"),clock=q(".ld-clock"),guide=q(".ld-guide b");
    const roads=q(".ld-roads"),hand=q(".ld-hand"),banner=q(".ld-intel"),action=q(".ld-action");
    const [red,blue]=root.querySelectorAll(".ld-stand strong");
    let state=deal(Math.random,true),phase="ready",ms=limit,chosen=null,reveal,paused=false,frame=0,last=0;
    let ctx,audio=true;
    try{audio=localStorage.getItem("playtrace.duel.sfx")!=="0";}catch{}
    function soundLabel(){
      menu("sound").textContent=audio?"音效开":"音效关";
      menu("sound").setAttribute("aria-pressed",String(audio));
    }
    function sound(a,b,d=.13,type="triangle"){
      if(!audio)return;
      try{
        ctx??=new (window.AudioContext||window.webkitAudioContext)();
        if(ctx.state==="suspended")ctx.resume().catch(()=>{});
        const t=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=type;
        osc.frequency.setValueAtTime(a,t);
        osc.frequency.exponentialRampToValueAtTime(b,t+d);
        gain.gain.setValueAtTime(.001,t);
        gain.gain.linearRampToValueAtTime(.09,t+.009);
        gain.gain.exponentialRampToValueAtTime(.001,t+d);
        osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+d);
      }catch{}
    }
    function reset(){
      if(dlg.open)dlg.close();
      paused=false;
      state=deal();chosen=null;ms=limit;phase="ready";reveal=null;
      draw();
    }
    function drawTime(){
      const playing=phase==="choose"||phase==="ready";
      const remain=Math.max(0,Math.ceil(ms/1000));
      clock.textContent=playing?remain+" 秒":phase==="done"?"终局":"揭牌";
      root.classList.toggle("ld-hurry",playing&&remain<=3);
      meter.style.transform=`scaleX(${playing?Math.max(0,ms/limit):1})`;
    }
    const cardImage=id=>`<span class="ld-img">${laneArt.portrait(id)}<strong>${cards[id].power}</strong></span>`;
    function card(id){
      const c=cards[id],ctrl=element("button","ld-card");
      ctrl.dataset.card=id;
      ctrl.setAttribute("aria-label",`选择${c.name}，基础 ${c.power} 分。${c.rule}`);
      ctrl.style.setProperty("--accent",laneArt.colors(id)[2]);
      ctrl.innerHTML=cardImage(id)+`<b>${c.name}</b><small>${c.short}</small>`;
      return ctrl;
    }
    const buttons=lanes.map((name,lane)=>{
      const btn=element("button","ld-road");
      btn.dataset.lane=lane;
      btn.innerHTML=`${laneArt.scene(lane)}
        <span class="ld-num ld-enemy"></span><span class="ld-sign">${name}</span>
        <span class="ld-num ld-me"></span><span class="ld-drop"></span>`;
      roads.append(btn);
      return btn;
    });
    function drawRoads(){
      const moving=phase==="reveal",active=phase==="choose"&&chosen!==null;
      const {lead,us,them}=tally(state.scores);
      red.textContent=`对手  ${them} 路`;
      blue.textContent=`我方  ${us} 路`;
      buttons.forEach((btn,i)=>{
        const mine=state.scores[0][i],theirs=state.scores[1][i],dir=lead[i];
        btn.disabled=!active;
        btn.dataset.lead=dir;
        btn.setAttribute("aria-label",`${active?"打出"+cards[chosen].name+"到":""}${lanes[i]}，我方 ${mine}，对手 ${theirs}`);
        const label=btn.querySelector(".ld-drop");
        label.textContent=active?"点此出牌":dir>0?"我方领先":dir<0?"对手领先":"平分";
        for(const p of [0,1]){
          const n=btn.querySelector(p?".ld-enemy":".ld-me");
          const delta=moving?state.scores[p][i]-reveal.before[p][i]:0;
          n.innerHTML=`<small>${p?"敌":"我"}</small>${state.scores[p][i]}${delta?`<i>${signed(delta)}</i>`:""}`;
          n.classList.toggle("ld-hit",!!delta);
        }
        for(const tile of btn.querySelectorAll(".ld-tile"))tile.remove();
        if(moving)reveal.moves.forEach(({id,lane},p)=>{
          if(lane!==i)return;
          const tile=element("span","ld-tile "+(p?"ld-away":"ld-home"));
          tile.innerHTML=laneArt.portrait(id)+`<b>${cards[id].name}</b>`;
          btn.append(tile);
        });
      });
    }
    function guideHand(){
      for(const ctrl of hand.querySelectorAll(".ld-card")){
        ctrl.setAttribute("aria-pressed",String(+ctrl.dataset.card===chosen));
        ctrl.disabled=phase==="reveal"||phase==="done";
      }
      if(phase==="reveal"||phase==="done")return;
      banner.innerHTML=`<em>侦察</em> 对手已暗出，可能在 <b>${state.hint.map(i=>lanes[i]).join(" 或 ")}</b>`;
      if(chosen===null){
        guide.textContent="①  选一张手牌";
        action.innerHTML=`<b>点一张手牌，再点一路</b><span>${phase==="ready"?"首次选牌开始计时，每轮 12 秒。":"左上角是基础分，牌下方是额外效果。"}</span>`;
      }else{
        guide.textContent="②  点一路出牌";
        const c=cards[chosen];
        action.innerHTML=`<b>${c.name} · 基础 ${c.power} 分</b><span>${c.rule}</span>`;
      }
    }
    const outcome=r=>r>0?"胜利":r<0?"惜败":"平局";
    function draw(){
      const moving=phase==="reveal",done=phase==="done";
      const turn=moving?state.rounds.length:state.turn;
      root.dataset.phase=phase;
      q(".ld-turn").textContent=`第 ${turn} / ${turns} 轮`;
      menu("pause").disabled=done;
      menu("log").disabled=!state.rounds.length;
      drawTime();drawRoads();
      const r=state.rounds.at(-1);
      q(".ld-last").innerHTML=r?`<span>第 ${state.rounds.length} 轮${r.auto?" · 超时自动出牌":""}</span><b>我方 · ${rec(r)[0]}</b><b>对手 · ${rec(r)[1]}</b>`:
        "<span>开局提示</span><b>猜同路用赤狐，避开对手用雪兔。</b><b>鼓熊打在中路，三条路都能加分。</b>";
      if(done){
        const {result,us,them,sums}=tally(state.scores);
        banner.innerHTML=`<b>${us===them?"占路数相同，比总分":"占路数决定胜负"}</b> 我方 ${sums[0]} 分 · 对手 ${sums[1]} 分`;
        guide.textContent="六轮结束";
        const previous=tally(r.before).result;
        const wonLate=previous<0&&result>0;
        hand.innerHTML=`<div class="ld-final"><strong>${wonLate?"逆转胜利":outcome(result)}</strong><span>我方 ${us} 路 · 对手 ${them} 路</span>
          <button data-action="reset">再来一局</button></div>`;
        action.innerHTML=`<b>最后一手</b><span>${review(r)}</span>`;
        sound(result>0?320:260,result>0?1260:82,.35);
        return;
      }
      if(moving){
        const [a,b]=reveal.moves;
        const together=a.lane===b.lane;
        banner.innerHTML=`<em>揭牌</em> 我方${lanes[a.lane]} · 对手${lanes[b.lane]} <b>${together?"同路！":"错开！"}</b>`;
        guide.textContent=reveal.auto?"超时 · 自动出牌":"双方同时揭牌";
        action.innerHTML=`<b>${cards[a.id].name}  vs  ${cards[b.id].name}</b><span>${review(reveal)}</span>`;
      }else{
        hand.replaceChildren(...state.hands[0].map(card));
        if(phase!=="ready")q(".ld-last span").textContent+=" · 上一手";
        else if(![1,2,6].every(id=>state.hands[0].includes(id))){
          q(".ld-last").innerHTML="<span>对局提示</span><b>对手从侦察提示的两路中选了一路。</b><b>大比分赢一路，可能不如险胜两路。</b>";
        }
      }
      guideHand();
    }
    function review(r){
      const a=tally(r.before),b=tally(r.after);
      const flips=lanes.flatMap((name,i)=>{
        if(a.lead[i]===b.lead[i])return [];
        return [name+(b.lead[i]>0?"我方领先":b.lead[i]<0?"对手领先":"扳平")];
      });
      return flips.length?flips.join("，")+"。":"三路归属没变。"+r.moves.map(({id},i)=>cards[id].name+"加 "+r.effects[i].plus[r.moves[i].lane]+" 分").join("，")+"。";
    }
    function lock(i,auto=false){
      if(phase!=="choose"||(!auto&&chosen===null))return;
      chosen??=state.hands[0][0];
      reveal=play(state,chosen,i);
      reveal.auto=auto;
      phase="reveal";ms=2300;last=performance.now();
      sound(190,42,.24,"sawtooth");
      draw();
    }
    function step(now){
      frame=0;
      if(paused||!["reveal","choose"].includes(phase))return;
      ms-=Math.max(0,now-last);last=now;
      if(ms<=0){
        if(phase==="choose"){
          const [own,other]=state.scores;
          const priority=i=>Math.abs(own[i]-other[i])+(own[i]>other[i]?4:0);
          lock([0,1,2].sort((a,b)=>priority(a)-priority(b))[0],true);
        }else{
          phase=state.done?"done":"choose";
          chosen=null;ms=limit;draw();
        }
      }else if(phase==="choose")drawTime();
      if(phase!=="done")frame=requestAnimationFrame(step);
    }
    function resume(){
      if(dlg.open)dlg.close();
      paused=false;
      if(!frame&&(phase==="reveal"||phase==="choose")){
        last=performance.now();frame=requestAnimationFrame(step);
      }
    }
    function popup(kind){
      if(dlg.open)return;
      cancelAnimationFrame(frame);frame=0;paused=true;
      let title="已暂停",body="计时已停。继续后，点手牌再点想争夺的路线。";
      if(kind==="help"){
        title="三路对决 · 玩法";
        body=`<p>选一张牌，再点一路立即打出。双方同时翻牌。图上的橙色是对手，薄荷绿是你。左上角的数字加到本路，技能再改分。</p>
          <p>每轮对手先暗中选好牌和路线。侦察能排除一路，你可以迎击，也可以绕开。双方各有 9 张不同的牌，每轮各打 1 张，之后补回 3 张手牌。</p>
          <p>六轮后，领先路线多的一方获胜。相同则看总分，再相同算平局。技能都按出牌前的分数计算，最低为 0。</p>
          <p>每轮 12 秒。超时会用已选牌或最左的牌自动出战。打开玩法或回看会暂停。</p>`+
          cards.map(c=>`<div class="ld-help">${laneArt.portrait(c.id)}<span><b>${c.name} +${c.power}</b>　${c.rule}</span></div>`).join("");
      }else if(kind==="log"){
        title="逐轮回看";
        body=state.rounds.map((r,i)=>{
          const [a,b]=rec(r);
          return `<section class="ld-row"><b>第 ${i+1} 轮${r.auto?" · 自动":""}　${a} / 对手${b}</b><p>${lanes.map((name,l)=>`${name} ${r.after[0][l]}∶${r.after[1][l]}`).join("　")}</p>${review(r)}</section>`;
        }).join("");
        body="<p>每一路的分数按我方、对手的次序排列。</p>"+body;
      }else if(phase==="reveal")body="双方已经揭牌。继续后将完成本轮结算。";
      dlg.innerHTML=`<h2 id="ld-caption">${title}</h2><div>${body}</div><footer>${kind==="pause"?'<button data-action="reset">重新开始</button>':""}<button data-action="continue">${phase==="ready"||phase==="done"?"返回对局":"继续对决"}</button></footer>`;
      dlg.showModal();dlg.scrollTop=0;
    }
    root.onclick=e=>{
      const ctrl=e.target.closest("button");
      if(!ctrl||ctrl.disabled)return;
      const a=ctrl.dataset.action;
      if(a==="continue")resume();
      else if(a==="reset")reset();
      else if(a==="sound"){
        audio=!audio;soundLabel();
        try{localStorage.setItem("playtrace.duel.sfx",Number(audio));}catch{}
        if(audio)sound(410,730);
      }else if(a)popup(a);
      else if(!paused&&ctrl.dataset.card!==undefined&&(phase==="ready"||phase==="choose")){
        if(phase==="ready"){phase="choose";resume();}
        chosen=+ctrl.dataset.card;
        sound(310,640,.07);drawRoads();guideHand();
      }else if(!paused&&ctrl.dataset.lane!==undefined)lock(+ctrl.dataset.lane);
    };
    dlg.oncancel=e=>{e.preventDefault();resume();};
    const leave=()=>{if(phase==="choose"||phase==="reveal")popup("pause");};
    const hide=()=>{if(document.hidden)leave();};
    const key=e=>{if(e.key==="Escape"&&!dlg.open)leave();};
    document.addEventListener("visibilitychange",hide);
    document.addEventListener("keydown",key);
    window.addEventListener("pagehide",leave);
    dispose=()=>{
      cancelAnimationFrame(frame);
      if(dlg.open)dlg.close();
      document.removeEventListener("visibilitychange",hide);
      document.removeEventListener("keydown",key);
      window.removeEventListener("pagehide",leave);
      ctx?.close().catch(()=>{});
    };
    soundLabel();draw();
    return root;
  };

})();
