"use strict";

const assert = require("node:assert/strict");
const game = require("../dist/mahjong-rush.js");

function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
}
function rack(s) {
  assert.equal(s.hand.length, 12);
  for (const tile of s.hand) {
    assert.ok(Number.isInteger(tile) && tile >= 0 && tile < 27);
    assert.ok(s.hand.filter(t => t === tile).length <= 4, "Fifth copy of " + tile);
  }
  assert.ok(s.options.length > 0, "Rack has no moves");
  for (const move of s.options) {
    assert.equal(new Set(move.slots).size, 3);
    assert.equal(game.value(...move.slots.map(i => s.hand[i])), move.base);
  }
}

function commit(s, slots, randomizeOrder = false) {
  const original = s.hand.slice();
  const [a,b,c] = slots;
  assert.equal(game.select(s, randomizeOrder ? b : a), "pick");
  assert.equal(game.select(s, randomizeOrder ? a : b), "pick");
  const result = game.select(s,c);
  assert.ok(["burst","meld"].includes(result));
  const award = {...s.pending};
  const score = s.score;
  assert.equal(game.select(s,a), undefined);
  assert.equal(s.score, score);
  game.tick(s, 180);
  original.forEach((tile,i) => { if (!slots.includes(i)) assert.equal(tile, s.hand[i]); });
  return award;
}

// All 27³ input orders, including the boundary between two suits.
for (let a=0; a<27; a++) for (let b=0; b<27; b++) for (let c=0; c<27; c++) {
  const [x,y,z] = [a,b,c].sort((p,q) => p-q);
  const score = x === z ? 180 : x+1 === y && y+1 === z && Math.floor(x/9) === Math.floor(z/9) ? 100 : 0;
  assert.equal(game.value(a,b,c),score);
}

{
  const s = game.initial(true,random(1));
  game.tick(s, game.duration);
  assert.equal(s.elapsed, 0);
  assert.deepEqual(s.hint,[0,1,2]);
  assert.equal(game.select(s,12),undefined);
  assert.equal(s.live,false);
  assert.equal(game.select(s,0),"pick");
  assert.equal(game.select(s,0),"drop");
  assert.deepEqual(s.selected,[]);
  assert.equal(game.select(s,3),"pick");
  assert.equal(game.select(s,6),"pick");
  game.suggest(s);
  assert.deepEqual(s.selected,[]);
  assert.equal(game.value(...s.hint.map(j=>s.hand[j])),180);
  game.select(s,1);
  game.select(s,4);
  const oldHand = s.hand.slice();
  assert.equal(game.select(s,10),"miss");
  game.tick(s,249);
  assert.ok(s.pending);
  game.tick(s,1);
  assert.equal(s.score,0);
  assert.equal(s.pending,null);
  assert.deepEqual(s.selected,[]);
  assert.deepEqual(s.hand,oldHand);
  assert.equal(commit(s,[0,1,2],true).award,100);
  game.tick(s,game.chainWindow-181);
  assert.equal(commit(s,[3,4,5]).award,360);
  assert.equal(s.streak,1);
  assert.equal(s.bestChain,2);
  game.tick(s,game.chainWindow-180);
  assert.equal(s.chain,0);
  assert.equal(commit(s,[6,7,8]).award,100);
  assert.equal(s.score,560);
  assert.equal(s.groups,3);
}

{
  const s = game.initial(true,random(112));
  // Three independent triplets of one suit, then a new run.
  s.hand = [0,0,0,1,1,1,2,2,2,3,4,5];
  s.options = game.moves(s.hand);
  assert.equal(commit(s,[0,1,2]).award,180);
  assert.equal(commit(s,[3,4,5]).award,360);
  const third = commit(s,[6,7,8]);
  assert.equal(third.bonus,true);
  assert.equal(third.award,180*3*3);
  assert.equal(s.blasts,1);
  assert.equal(s.streak,0);
  assert.equal(commit(s,[9,10,11]).award,400);
  assert.equal(s.streak,1);
  for (let i=5; i<=12; i++) {
    game.suggest(s);
    assert.equal(commit(s,s.hint).multiplier,Math.min(8,i));
  }
  assert.equal(s.bestChain,12);
  game.tick(s,game.duration+1);
  assert.equal(s.elapsed,90000);
  assert.equal(s.live,false);
  const final = JSON.stringify(s);
  game.select(s,3);
  game.suggest(s);
  game.tick(s,1500);
  assert.equal(JSON.stringify(s),final);
}

{
  const s = game.initial();
  game.select(s,0);
  game.select(s,1);
  game.tick(s,game.duration - 1);
  assert.equal(game.select(s,2),"meld");
  game.tick(s,1);
  assert.equal(s.score,100);
  assert.equal(s.live,false);
}

let draws = 0;
for (const rng of [() => 0, () => 0.99999, ...Array.from({length:40},(_,i) => random(555+i))]) {
  const s = game.initial(false,rng);
  do {
    rack(s);
    const oldScore = s.score;
    if (rng() < .5) {
      game.suggest(s);
      commit(s,s.hint);
    } else {
      commit(s,s.options[Math.floor(rng() * s.options.length)].slots,true);
    }
    assert.ok(s.score > oldScore);
    game.tick(s,600);
    draws++;
  } while (s.live);
  assert.equal(s.elapsed,90000);
}
console.log("Mahjong Rush passed. All 19,683 triples checked,",draws,"successful moves over 42 full games.");
