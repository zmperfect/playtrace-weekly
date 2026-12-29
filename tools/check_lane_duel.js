"use strict";

const assert = require("node:assert/strict");
const {cards, turns, choices, deal, play, plan, resolve, tally} = require("../dist/lane-duel.js");

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
}
const noDraw = () => assert.fail("Unexpected draw or new CPU plan");
const move = (id,lane) => ({id,lane});
const lanes = [0,1,2], ids = cards.map(c=>c.id);
const [TIGER,FOX,RABBIT,SHARK,MIRROR,FALCON,BEAR,CAT,BEE] = ids;
const empty = [0,0,0];
assert.equal(turns,6);
assert.deepEqual(ids,[0,1,2,3,4,5,6,7,8]);
assert.deepEqual(cards.map(c=>c.power),[5,3,3,2,2,4,2,3,2]);
assert.deepEqual(choices([FOX,CAT]),[FOX,CAT].flatMap(id=>lanes.map(lane=>move(id,lane))));

// Two simultaneous plays. Expected rows include both the placement and the skill.
function check(a,b,own,enemy,left,right) {
  const before = [own,enemy], snapshot = structuredClone(before);
  const r = resolve(before,a,b);
  assert.deepEqual(r.after,[left,right],cards[a.id].name+" vs "+cards[b.id].name);
  assert.deepEqual(before,snapshot);
  assert.deepEqual(r.before,snapshot);
}
check(move(TIGER,2),move(FOX,2),empty,empty,[0,0,5],[0,0,8]);
check(move(FOX,0),move(RABBIT,1),empty,empty,[3,0,0],[0,6,0]);
check(move(RABBIT,1),move(FOX,1),empty,empty,[0,3,0],[0,8,0]);
check(move(SHARK,0),move(TIGER,0),empty,empty,[2,0,0],[5,0,0]);
check(move(SHARK,0),move(SHARK,1),[0,2,1],[9,1,0],[2,0,1],[6,3,0]);
check(move(MIRROR,2),move(FOX,2),empty,empty,[0,0,5],[0,0,8]);
check(move(MIRROR,0),move(MIRROR,1),empty,empty,[4,0,0],[0,4,0]);
check(move(FALCON,1),move(TIGER,0),[4,7,4],empty,[1,14,4],[5,0,0]);
check(move(FALCON,0),move(TIGER,0),[6,1,2],empty,[12,1,0],[5,0,0]);
// Shark and falcon both target the same old points. Never let a lane go negative.
check(move(FALCON,1),move(SHARK,0),[2,0,0],empty,[0,6,0],[2,0,0]);
check(move(BEAR,1),move(BEAR,2),empty,empty,[2,2,2],[0,2,2]);
check(move(BEAR,0),move(CAT,1),empty,empty,[2,2,0],[0,3,0]);
check(move(CAT,0),move(CAT,0),[2,0,0],[3,0,0],[9,0,0],[6,0,0]);
check(move(BEE,2),move(SHARK,2),[0,0,9],empty,[0,0,13],[0,0,2]);
check(move(BEE,0),move(BEE,1),[3,0,0],empty,[8,0,0],[0,2,0]);

// Exhaust both card and lane choices on empty, tied and uneven boards.
const actions = choices(ids);
for (const board of [[empty,empty],[[1,1,1],[1,1,1]],[[0,9,3],[5,1,2]]]) {
  for (const a of actions) for (const b of actions) {
    const r = resolve(board,a,b);
    const swapped = resolve([board[1],board[0]],b,a);
    assert.deepEqual(r.after,[swapped.after[1],swapped.after[0]]);
    assert.deepEqual(r.effects,[swapped.effects[1],swapped.effects[0]]);
    for (const row of r.after) assert.ok(row.every(n=>Number.isInteger(n) && n>=0));
    assert.equal(tally(r.after).result+tally(swapped.after).result,0);
  }
}
assert.deepEqual(tally([[1,1,0],[0,0,9]]),{lead:[1,1,-1],us:2,them:1,sums:[2,9],result:1});
assert.equal(tally([[2,1,0],[0,1,1]]).result,1); // Equal lanes, higher total.
assert.equal(tally([[1,1,0],[0,1,2]]).result,-1);
assert.equal(tally([[3,1,0],[0,1,3]]).result,0);

{
  const s = deal(random(29),true);
  assert.deepEqual(s.hands[0],[FOX,BEAR,RABBIT]);
  const before = structuredClone(s);
  for (const lane of [-1,3,1.5,NaN,"0",null]) assert.equal(play(s,FOX,lane,noDraw),null);
  for (const id of [-1,9,TIGER,NaN,"1",null]) assert.equal(play(s,id,0,noDraw),null);
  assert.deepEqual(s,before);
  // All legal choices must reveal the same already-locked computer move.
  for (const {id,lane} of choices(s.hands[0])) {
    const next = structuredClone(s);
    const r = play(next,id,lane,random(100+lane));
    assert.deepEqual(r.moves,[{id,lane},before.cpu]);
    assert.equal(play(next,id,lane,noDraw),null);
  }
}

// Matched shuffles make identical plays possible for six rounds, including the last.
{
  const s = deal(()=>.5);
  for (let i=1;i<=turns;i++) {
    assert.equal(s.done,false);
    const r = play(s,s.cpu.id,s.cpu.lane,i===turns?noDraw:()=>.5);
    assert.deepEqual(r.after[0],r.after[1]);
  }
  assert.ok(s.done);
  assert.equal(tally(s.scores).result,0);
  const final = structuredClone(s);
  assert.equal(play(s,s.hands[0][0],0,noDraw),null);
  assert.deepEqual(s,final);
}

// Each side owns a separate nine-card deck. Only the spent slot is replaced.
for (let seed=1;seed<=60;seed++) {
  const rng = random(seed), s = deal(rng,seed%2===0);
  for (let turn=1;turn<=turns;turn++) {
    assert.equal(s.turn,turn);
    assert.equal(s.done,false);
    assert.ok(s.hands[1].includes(s.cpu.id));
    assert.equal(s.hint.length,2);
    assert.equal(new Set(s.hint).size,2);
    assert.ok(s.hint.every(l=>lanes.includes(l)) && s.hint.includes(s.cpu.lane));
    const {hands,decks,cpu,scores} = structuredClone(s);
    for (const side of [0,1]) {
      const spent = s.rounds.map(r=>r.moves[side].id);
      assert.equal(hands[side].length,3);
      assert.deepEqual([...spent,...hands[side],...decks[side]].sort(),ids);
    }
    const id = hands[0][turn%3], lane = (turn+seed)%3;
    const r = play(s,id,lane,turn===turns?noDraw:rng);
    assert.deepEqual(r,resolve(scores,move(id,lane),cpu));
    assert.deepEqual(s.scores,r.after);
    assert.equal(s.rounds.length,turn);
    assert.equal(s.done,turn===turns);
    if (!s.done) {
      for (const side of [0,1]) {
        const slot = hands[side].indexOf(r.moves[side].id);
        hands[side][slot] = decks[side].shift();
      }
      assert.deepEqual(s.hands,hands);
    }
    assert.deepEqual(s.decks,decks);
  }
}

// Simulated players see public scores, their hand, turn number and the two-lane hint only.
// The heuristic assumes a five-point rival play, then values close lanes more than blowouts.
function positional(scores,hand,targets) {
  let best, value = -Infinity;
  for (const m of choices(hand)) {
    let score = 0;
    for (const lane of targets) {
      const [own,rival] = resolve(scores,m,move(TIGER,lane)).after;
      for (const i of lanes) score += Math.tanh((own[i]-rival[i])/3);
    }
    if (score>value) { best=m; value=score; }
  }
  return best;
}
const policies = {
  random: (scores,hand,turn,hint,pick)=>choices(hand)[Math.floor(pick()*hand.length*3)],
  mirror: (scores,hand,turn,hint,pick)=>plan([scores[1],scores[0]],hand,turn,pick),
  positional: (scores,hand)=>positional(scores,hand,lanes),
  withHint: (scores,hand,turn,hint)=>positional(scores,hand,hint)
};
const games = 1000;
for (const [name,policy] of Object.entries(policies)) {
  const counts = [0,0,0];
  for (let i=0;i<games;i++) {
    const rng = random(9013+i*104729), pick = random(17+i*7919);
    const s = deal(rng);
    for (let t=1;t<=turns;t++) {
      const m = policy(s.scores,s.hands[0],s.turn,s.hint,pick);
      assert.ok(play(s,m.id,m.lane,rng));
    }
    assert.ok(s.done);
    counts[tally(s.scores).result+1]++;
  }
  const [losses,draws,wins] = counts;
  assert.equal(losses+draws+wins,games);
  console.log(name,{wins,draws,losses,winPct:100*wins/games});
}
console.log("Lane Duel passed.",games*Object.keys(policies).length,"full games.");
