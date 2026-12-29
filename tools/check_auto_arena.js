"use strict";

const assert = require("node:assert/strict");
const {fresh, prep, fight, period, maxTime, goal, foes, stars, fighter, teams,
  buy, refresh, place, volley, tally, ready, advance} = require("../dist/auto-arena.js");

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
}

const [GUARD, FOX, CROW, SPARK, MEDIC, DRUM] = [0,1,2,3,4,5];
const row = (...ids) => [0,1,2].map(k => fighter(ids[k] ?? -1,1));
const fail = () => assert.fail("Unexpected event or shop draw");

function locked(s) {
  const before = structuredClone(s);
  assert.equal(buy(s,0,fail),false);
  assert.equal(refresh(s,fail),false);
  assert.equal(place(s,s.line[0],1),false);
  assert.equal(ready(s,fail),false);
  assert.deepEqual(s,before);
}

function pause(s) {
  s.paused = true;
  const before = structuredClone(s);
  locked(s);
  advance(s,maxTime,fail,fail);
  assert.deepEqual(s,before);
  s.paused = false;
}

// The clock waits for the first action. Test both natural and early starts.
assert.deepEqual([foes.length,prep,fight,period,maxTime],[8,10000,5000,15000,120000]);
assert.ok(goal > 0 && goal <= foes.length);
{
  const s = fresh();
  advance(s,maxTime,fail,fail);
  for (const k of [-1,3,1.5,NaN]) {
    assert.equal(buy(s,k,fail),false);
    assert.equal(place(s,GUARD,k),false);
  }
  assert.equal(place(s,MEDIC,1),false);
  assert.deepEqual(s,fresh());
  const cash = s.gold;
  assert.ok(refresh(s,random(73)));
  assert.equal(s.gold,cash-1);
  assert.ok(s.started);
  for (const dt of [NaN,Infinity,-1,0]) advance(s,dt,fail,fail);
  assert.equal(s.time,0);
  advance(s,prep-1);
  assert.equal(s.phase,"prep");
  pause(s);
  const automatic = structuredClone(s);
  advance(automatic,1);
  assert.ok(ready(s));
  assert.deepEqual(s,automatic);
  assert.equal(s.phase,"fight");
  assert.deepEqual(s.board,teams(s));
  locked(s);
  pause(s);
  advance(s,fight-1);
  assert.equal(s.phase,"result");
  assert.equal(s.log.length,1);
  assert.equal(s.result,tally(s.board));
  locked(s);
  pause(s);
  advance(s,1,e=>assert.equal(e.kind,"round"),random(2));
  assert.equal(s.round,1);
  assert.equal(s.board,null);
  assert.equal(s.phase,"prep");
  assert.ok(ready(s));
  assert.equal(s.time,period+prep);
}

// Duplicates build stars, new recruits fill vacancies, reserves can replace or swap.
assert.deepEqual([1,2,3,4,5,6,7,8,9].map(stars),[1,1,2,2,2,2,2,2,3]);
{
  const s = fresh(), rng = random(89);
  s.shop = [GUARD,DRUM,GUARD];
  s.gold = 4;
  assert.ok(buy(s,0,rng));
  assert.equal(s.gold,3);
  assert.equal(s.shop[0],-1);
  assert.equal(buy(s,0,fail),false);
  assert.equal(s.owned[GUARD],2);
  assert.equal(stars(2),1);
  assert.deepEqual(s.line,[GUARD,-1,FOX]);
  assert.ok(buy(s,1,rng));
  assert.ok(buy(s,2,rng));
  assert.equal(s.gold,1);
  assert.deepEqual(s.line,[GUARD,DRUM,FOX]);
  assert.equal(teams(s)[0][0].star,2);
  assert.ok(s.shop.every(id=>id>=0),"A sold-out shop refills for free");
  s.shop[0] = CROW;
  assert.ok(buy(s,0,rng));
  assert.deepEqual(s.line,[GUARD,DRUM,FOX]);
  assert.equal(buy(s,1,fail),false);
  assert.equal(refresh(s,fail),false);
  assert.equal(s.gold,0);
  const reserves = s.owned.slice();
  assert.ok(place(s,CROW,0));
  assert.deepEqual(s.line,[CROW,DRUM,FOX]);
  assert.ok(place(s,FOX,0));
  assert.deepEqual(s.line,[FOX,DRUM,CROW]);
  assert.equal(place(s,FOX,0),false);
  assert.ok(place(s,GUARD,1));
  assert.deepEqual(s.line,[FOX,GUARD,CROW]);
  assert.deepEqual(s.owned,reserves);
}

{
  const s = fresh();
  s.owned.fill(9);
  s.owned[GUARD] = 8;
  s.shop = [GUARD,-1,-1];
  const old = teams(s)[0][0];
  assert.equal(old.star,2);
  assert.ok(refresh(s,random(3)));
  assert.deepEqual(s.shop,[GUARD,-1,-1]);
  assert.ok(buy(s,0));
  const top = teams(s)[0][0];
  assert.equal(s.owned[GUARD],9);
  assert.equal(top.star,3);
  assert.ok(top.max > old.max && top.power > old.power);
  assert.deepEqual(s.shop,[-1,-1,-1]);
  assert.equal(refresh(s,fail),false);
  s.shop[0] = GUARD;
  assert.equal(buy(s,0,fail),false);
}

// Use the same attacker against each target, independent of base stat tuning.
function shot(attacker, defenders, beat=1) {
  return volley([attacker,defenders],beat).filter(e=>e.side===1 && e.delta<0);
}
{
  const normal = shot(row(FOX),row(FOX))[0];
  const reduced = shot(row(FOX),row(GUARD))[0];
  assert.ok(reduced.delta<0 && reduced.delta>normal.delta);
  for (const beat of [1,2,3,4,5,6]) {
    const hit = shot(row(FOX),row(FOX),beat)[0];
    assert.equal(hit.kind,beat%3 ? "hit" : "crit");
    assert.equal(hit.delta,normal.delta*(beat%3 ? 1 : 2));
  }
  const targets = row(GUARD,DRUM,FOX);
  targets[1].hp = 2;
  targets[2].hp = 1;
  assert.equal(shot(row(FOX),structuredClone(targets))[0].k,0);
  const hunt = shot(row(CROW),targets)[0];
  assert.equal(hunt.kind,"hunt");
  assert.equal(hunt.k,2);
  assert.equal(shot(row(CROW),targets)[0].k,1,"Ignore the fallen");

  const arcs = (lane,beat) => shot(row(...[0,1,2].map(i=>i===lane?SPARK:-1)),
    row(FOX,CROW,DRUM),beat).filter(e=>e.kind==="arc").map(e=>e.k);
  assert.deepEqual(arcs(1,1),[]);
  assert.deepEqual(arcs(1,2),[0,2]);
  assert.deepEqual(arcs(0,2),[1]);
  assert.deepEqual(arcs(2,2),[1]);

  const near = row(FOX,DRUM);
  assert.ok(shot(near,row(FOX))[0].delta < normal.delta);
  assert.equal(shot(row(FOX,-1,DRUM),row(FOX))[0].delta,normal.delta);
  near[1].hp = 0;
  assert.equal(shot(near,row(FOX))[0].delta,normal.delta);
}

{
  const friends = row(GUARD,MEDIC,FOX);
  friends[0].hp -= 2;
  friends[2].hp--;
  const board = [friends,row()];
  assert.equal(volley(board,2).length,0);
  const heals = volley(board,3);
  assert.deepEqual(heals.map(e=>[e.kind,e.side,e.k,e.delta]),[["heal",0,0,2]]);
  assert.equal(friends[0].hp,friends[0].max);
  friends[2].hp = 0;
  assert.equal(volley(board,5).length,0,"No resurrection or overhealing");

  const duel = [row(FOX,MEDIC),row(CROW)];
  duel[0][0].hp = duel[1][0].power = 1;
  const events = volley(duel,1);
  assert.equal(events[0].kind,"heal");
  assert.ok(duel[0][0].hp>0,"Healing happens before damage");
}

// Survivors outrank total HP. Both attacks land on a mutual knockout.
{
  const board = [row(FOX,CROW),row(GUARD)];
  board[0][0].hp = board[0][1].hp = 1;
  assert.equal(tally(board),1);
  board[0][1].hp = 0;
  assert.equal(tally(board),-1);
  const s = fresh();
  ready(s);
  s.board = [row(FOX),row(FOX)];
  s.board[0][0].hp = s.board[1][0].hp = 1;
  const events = [];
  advance(s,fight-1,e=>events.push(e));
  assert.deepEqual(events.map(e=>e.kind),["attack","result"]);
  assert.equal(events[0].changes.length,2);
  assert.deepEqual(s.board.map(side=>side[0].hp),[0,0]);
  assert.equal(s.result,0);
  assert.equal(s.wins,0);
}

// Check each income bonus independently, including the three-coin interest boundary.
function nextIncome(gold,lose) {
  const s = fresh();
  s.gold = gold;
  ready(s);
  s.board = [row(FOX),row(FOX)];
  s.board[lose?0:1][0].hp = 1;
  let income;
  advance(s,fight,e=>{ if (e.kind==="round") income=e.income; },random(99));
  assert.equal(s.gold,gold+income);
  assert.deepEqual(s.log,[lose?-1:1]);
  return income;
}
const base = nextIncome(2,false);
assert.ok(base>0);
assert.ok(nextIncome(3,false)>base && nextIncome(2,true)>base);
assert.equal(nextIncome(3,true),nextIncome(2,true)+nextIncome(3,false)-base);

function timeline(step) {
  const s = fresh(), rng = random(5), events = [];
  assert.ok(buy(s,0,rng));
  const emit = e => events.push({...e,time:s.time,round:s.round});
  for (let t=0;t<maxTime-1;t+=step) advance(s,Math.min(step,maxTime-1-t),emit,rng);
  assert.equal(s.end,false);
  advance(s,1000,emit,rng);
  assert.equal(s.time,maxTime);
  assert.ok(s.end);
  const ended = structuredClone(s);
  advance(s,maxTime,fail,fail);
  locked(s);
  assert.deepEqual(s,ended);
  return {s,events};
}
{
  const run = timeline(maxTime);
  assert.deepEqual(timeline(16),run);
  const {events} = run;
  const times = kind => events.filter(e=>e.kind===kind).map(e=>e.time);
  assert.deepEqual(times("start"),foes.map((_,i)=>period*i+prep));
  assert.deepEqual(times("round"),foes.slice(1).map((_,i)=>period*(i+1)));
  assert.deepEqual(times("end"),[maxTime]);
  for (const i of foes.keys()) {
    const steps = events.filter(e=>e.round===i && ["start","attack","result"].includes(e.kind));
    assert.deepEqual([steps[0].kind,steps.at(-1).kind],["start","result"]);
    assert.ok(steps.length>2 && steps.slice(1,-1).every(e=>e.kind==="attack"));
    assert.ok(steps.at(-1).time < (i+1)*period);
  }
}

// Feedback should account for counters that are already on the board.
{
  const s=fresh();
  s.line=[1,5,0];s.owned=[8,3,0,0,0,3];s.result=-1;s.log=[1,1,1,1,1,0,-1,-1];s.wins=5;
  const {review}=require("../dist/auto-arena.js");
  assert.match(review(s),/还差 1 枚/);
  s.owned[0]=9;
  assert.match(review(s),/满星/);
  s.line=[0,5,1];
  assert.match(review(s),/调到/);
}

// Report strategy results for tuning without fixing win rates or enemy stats.
// Policy randomness is separate from shop randomness.
const games = Number(process.argv[2] ?? 250);
assert.ok(Number.isSafeInteger(games) && games>0, "Expected a positive number of games per strategy");

function plan(s,policy,rng,pick) {
  const score = id => {
    if (s.line.includes(id)) return (s.owned[id]<3 ? 20 : 10) + s.owned[id];
    return s.line.includes(-1) ? 25 : 0;
  };
  while (s.gold) {
    const before = s.gold;
    const slots = s.shop.map((id,k)=>k).filter(k=>s.shop[k]>=0);
    if (!slots.length) return;
    if (policy==="random") {
      assert.ok(buy(s,slots[Math.floor(pick()*slots.length)],rng));
    } else {
      const k = slots.sort((a,b)=>score(s.shop[b])-score(s.shop[a]))[0];
      if (score(s.shop[k]) || policy==="buyAll") assert.ok(buy(s,k,rng));
      else if (policy==="save" && s.gold<=3) return;
      else assert.ok(refresh(s,rng));
    }
    assert.equal(s.gold,before-1);
    for (const [id,n] of s.owned.entries()) {
      assert.ok(n>=0 && n+s.shop.filter(x=>x===id).length<=9);
    }
  }
}

for (const policy of ["random","buyAll","reroll","save"]) {
  const perRound = foes.map(()=>0);
  let cleared=0, wins=0;
  for (let i=1;i<=games;i++) {
    const s = fresh(), rng = random(i*10933+123), pick = random(i*13+771);
    let total=0, streak=0, best=0;
    for (const round of foes.keys()) {
      assert.equal(s.round,round);
      plan(s,policy,rng,pick);
      assert.ok(ready(s));
      assert.equal(s.time,round*period+prep);
      assert.ok(s.board.every(side=>side.some(Boolean)));
      advance(s,fight,undefined,rng);
      assert.equal(s.log.length,round+1);
      const result = s.log[round];
      assert.ok([-1,0,1].includes(result));
      if (result>0) {
        perRound[round]++;
        total++;
        best=Math.max(best,++streak);
      } else streak=0;
      assert.equal(s.streak,streak);
      assert.equal(s.best,best);
      assert.equal(s.wins,total);
    }
    assert.ok(s.end && s.time===maxTime);
    cleared+=Number(s.wins>=goal);
    wins+=s.wins;
  }
  const pct = n=>Math.round(1000*n/games)/10;
  console.log(policy,{clearPct:pct(cleared),meanWins:+(wins/games).toFixed(2),roundWinPct:perRound.map(pct)});
}
console.log("Auto Arena passed.",games*4,"full games.");
