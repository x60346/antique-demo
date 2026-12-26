import test from 'node:test';
import assert from 'node:assert/strict';
import {at,used,makeInstance} from '../src/engine.js';
import {newGame,visibleBoards,enterBay,setPacking,returnShip,gameDrop,gameDiscard,quoteBuy,confirmBuy,quoteSale,confirmSale,sceneCell,cashPrice} from '../src/game.js';
const ref=(boardId,index)=>({boardId,index}), b=i=>ref('bag',i), c=i=>ref('cabin',i), e=i=>ref('explore',i);
const buy=(s,id='bag')=>confirmBuy(s,quoteBuy(s,id)).state;
const sale=(s,r)=>confirmSale(s,quoteSale(s,r)).state;
const explore=s=>enterBay(s).state;
const cut=s=>gameDrop(s,b(0),e(10)).state;
const pack=s=>setPacking(s,true).state;
const back=s=>returnShip(pack(s)).state;

test('initial state has cabin goods and empty bag; no map or free tool',()=>{
  const s=newGame({legacy:true});assert.equal(s.cash,10);assert.equal(used(s.boards.cabin),3);assert.equal(used(s.boards.bag),0);
  assert.deepEqual(visibleBoards(s),['cabin','bag']);assert.equal(s.boards.explore,undefined);
  assert.equal(enterBay(s).state,s);assert.equal(cashPrice(s),6);
});
test('buy quote alone changes neither cash nor slots; confirm atomically purchases exactly one knife',()=>{
  const s=newGame({legacy:true}),quote=quoteBuy(s,'bag');assert.equal(s.cash,10);assert.equal(at(s,b(0)),null);assert.equal(quote.price,6);
  const next=confirmBuy(s,quote).state;assert.equal(next.cash,4);assert.equal(at(next,b(0)).itemId,'knife');
  assert.equal(confirmBuy(next,quote).state,next);
  assert.equal(quoteBuy(next,'bag').kind,'invalid');
});
test('purchase destination may be cabin; must equip backpack before departure',()=>{
  let s=buy(newGame({legacy:true}),'cabin');assert.equal(at(s,c(3)).itemId,'knife');assert.equal(enterBay(s).state,s);
  s=gameDrop(s,c(3),b(0)).state;assert.equal(enterBay(s).kind,'enter');
});
test('full purchase destination fails without charging; other board still available',()=>{
  let s=newGame({legacy:true});s.boards.bag.slots=s.boards.bag.slots.map((_,i)=>makeInstance('A1','full'+i));
  assert.equal(quoteBuy(s,'bag').kind,'invalid');assert.equal(s.cash,10);assert.equal(quoteBuy(s,'cabin').kind,'buy-quote');
});
test('ship hidden, bag shared, scene terrain and net are not inventory',()=>{
  const s=buy(newGame({legacy:true})),n=explore(s);assert.deepEqual(visibleBoards(n),['explore','bag']);
  assert.equal(n.boards.cabin,s.boards.cabin);assert.equal(n.boards.bag,s.boards.bag);
  assert.equal(sceneCell(n,e(0)).kind,'terrain');assert.equal(sceneCell(n,e(10)).kind,'object');assert.equal(at(n,e(10)),null);
  assert.equal(gameDrop(n,c(0),b(1)).state,n);assert.equal(gameDiscard(n,c(0)).state,n);
  assert.equal(gameDrop(n,b(0),e(0)).state,n);assert.equal(gameDrop(n,e(10),b(1)).state,n);
  assert.equal(quoteBuy(n,'bag').kind,'invalid');assert.equal(quoteSale(n,b(0)).kind,'invalid');
});
test('wrong tool and repeat tool use do not consume anything or produce repeated drops',()=>{
  let s=buy(newGame({legacy:true}));s=gameDrop(s,c(0),b(1)).state;s=explore(s);
  assert.equal(gameDrop(s,b(1),e(10)).state,s);assert.equal(used(s.boards.explore),9);
  const knife=at(s,b(0)),n=cut(s);assert.equal(at(n,b(0)),knife);
  assert.deepEqual([at(n,e(11)).itemId,at(n,e(17)).itemId,at(n,e(18)).itemId],['R1','R1','netScrap']);
  assert.equal(used(n.boards.bag),2);assert.equal(sceneCell(n,e(10)).spent,true);
  assert.equal(gameDrop(n,b(0),e(10)).state,n);
});
test('scene capacity blocks cutting atomically, no missing or partial drops',()=>{
  let s=explore(buy(newGame({legacy:true})));let next=200;
  for(let i=0;i<s.boards.explore.slots.length;i++)if(!sceneCell(s,e(i)))s.boards.explore.slots[i]=makeInstance('A1','fill'+next++);
  assert.equal(gameDrop(s,b(0),e(10)).state,s);assert.equal(sceneCell(s,e(10)).spent,false);
});
test('packing allows merge and pickup but not tool interactions; return discards map only',()=>{
  const initial=buy(newGame({legacy:true}));let s=explore(initial);
  assert.equal(returnShip(s).state,s);
  s=pack(s);assert.equal(gameDrop(s,b(0),e(10)).state,s);
  s=setPacking(s,false).state;s=cut(s);s=pack(s);
  s=gameDrop(s,e(11),e(17)).state;
  s=gameDrop(s,e(17),b(1)).state;
  assert.equal(at(s,b(1)).itemId,'R2');assert.equal(used(s.boards.explore),11);
  const bag=s.boards.bag,oldMap=s.boards.explore;const n=returnShip(s).state;
  assert.equal(n.boards.explore,undefined);assert.equal(n.boards.cabin,initial.boards.cabin);assert.equal(n.boards.bag,bag);
  assert.equal(n.mapObjects,null);assert.equal(used(oldMap),11);
  const again=explore(n);assert.equal(used(again.boards.explore),9);assert.equal(sceneCell(again,e(10)).spent,false);
});
test('sale quote is non-mutating; confirms only matching individual and removes once',()=>{
  let s=buy(newGame({legacy:true}));s=cut(explore(s));s=gameDrop(s,e(11),b(1)).state;s=back(s);
  const obj=at(s,b(1)),quote=quoteSale(s,b(1));assert.equal(quote.price,4);assert.equal(s.cash,4);assert.equal(at(s,b(1)),obj);
  let moved=gameDrop(s,b(1),c(3)).state;
  assert.equal(confirmSale(moved,quote).state,moved);
  moved=sale(moved,c(3));assert.equal(moved.cash,8);assert.equal(at(moved,c(3)),null);
  assert.equal(confirmSale(moved,quote).state,moved);assert.equal(quoteSale(moved,c(0)).kind,'invalid');
});
test('repeat complete core cycle three times without reset; bag tool retained and no duplicate IDs',()=>{
  let s=buy(newGame({legacy:true}));const originalCabin=s.boards.cabin;
  for(let i=0;i<3;i++){
    s=explore(s);s=cut(s);
    s=gameDrop(s,e(11),b(1)).state;s=gameDrop(s,e(17),b(1)).state;
    assert.equal(at(s,b(1)).itemId,'R2');
    s=back(s);s=sale(s,b(1));
    assert.equal(s.cash,4+10*(i+1));assert.equal(at(s,b(0)).itemId,'knife');
    assert.equal(s.boards.cabin,originalCabin);assert.equal(s.visits,i+1);
    const ids=Object.values(s.boards).flatMap(x=>x.slots.filter(Boolean).map(y=>y.instanceId));assert.equal(ids.length,new Set(ids).size);
  }
});
test('tool can be recovered when all funds and knives are lost without manual reset',()=>{
  let s=buy(newGame({legacy:true}));s=gameDiscard(s,b(0)).state;assert.equal(s.cash,4);assert.equal(cashPrice(s),0);
  s=buy(s);assert.equal(s.cash,4);assert.equal(at(s,b(0)).itemId,'knife');assert.equal(cashPrice(s),6);
  s=cut(explore(s));assert.equal(used(s.boards.explore),13);
});
