import test from 'node:test';
import assert from 'node:assert/strict';
import {at,used,makeInstance} from '../src/engine.js';
import {items} from '../src/data.js';
import {maps} from '../src/game-data.js';
import {newGame,enterLocation,enterBay,advanceMap,canAdvance,currentMap,sceneCell,gameDrop,gameDiscard,setPacking,returnShip,quoteBuy,confirmBuy,quoteSale,confirmSale} from '../src/game.js';
const r=(boardId,index)=>({boardId,index}), b=i=>r('bag',i), e=i=>r('explore',i);
const buy=(s,id)=>confirmBuy(s,quoteBuy(s,'bag',id)).state;
const drop=(s,a,z)=>gameDrop(s,a,z).state;
const equip=(s,ids)=>{let next=s.nextId;const slots=[...s.boards.bag.slots];ids.forEach((id,i)=>slots[i]=makeInstance(id,'i'+next++));return {...s,nextId:next,boards:{...s.boards,bag:{...s.boards.bag,slots}}};};
test('all map definitions have valid non-overlapping fixed scenery and initial inventory',()=>{
  for(const map of Object.values(maps)){
    let seen=new Set();
    for(const key of Object.keys(map.terrain)){assert.ok(+key<map.cols*map.rows);seen.add(+key);}
    for(const obj of map.objects){assert.ok(!seen.has(obj.index));seen.add(obj.index);assert.ok(obj.index<map.cols*map.rows);assert.ok(items[obj.tool]);assert.ok(obj.drops.every(id=>items[id]));}
    for(const [key,id] of Object.entries(map.initial)){assert.ok(!seen.has(+key));seen.add(+key);assert.ok(+key<map.cols*map.rows);assert.ok(items[typeof id==='string'?id:id.itemId]);}
  }
});
test('ordinary stage 2 loop is still sufficient to earn additional tools',()=>{
  let s=buy(newGame({legacy:true}),'knife');s=enterBay(s).state;s=drop(s,b(0),e(10));s=drop(s,e(11),b(1));s=drop(s,e(17),b(1));s=returnShip(setPacking(s,true).state).state;
  s=confirmSale(s,quoteSale(s,b(1))).state;assert.equal(s.cash,14);s=buy(s,'axe');s=buy(s,'crowbar');s=buy(s,'match');assert.equal(s.cash,2);assert.equal(at(s,b(1)).itemId,'axe');
});
test('bay starts with pickable items distinct from scenery; hook and rope merge and salvage',()=>{
  let s=enterBay(buy(newGame({legacy:true}),'knife')).state;const original=used(s.boards.explore);
  assert.equal(at(s,e(13)).itemId,'hook');assert.equal(at(s,e(10)),null);
  s=drop(s,b(0),e(10));s=drop(s,e(11),e(17));s=drop(s,e(13),e(17));assert.equal(at(s,e(17)).itemId,'X3');
  s=drop(s,e(17),e(9));assert.equal(sceneCell(s,e(9)).spent,true);assert.equal(at(s,e(17)).itemId,'X3');
  assert.equal(at(s,e(12)).itemId,'B1');assert.equal(gameDrop(s,e(17),e(9)).state,s);
  assert.equal(used(s.boards.explore),original+5);
});
test('bay obstruction gates entrance; advancing preserves only bag and cabin, one way',()=>{
  const s=enterBay(equip(newGame({legacy:true}),['knife','axe'])).state;assert.equal(advanceMap(s).state,s);
  const n=drop(s,b(1),e(27));assert.equal(sceneCell(n,e(27)).kind,'entrance');assert.equal(canAdvance(n),true);
  const p=drop(n,e(13),b(2));const map=advanceMap(p).state;
  assert.equal(map.mapId,'hut');assert.equal(map.visits,1);assert.equal(map.boards.bag,p.boards.bag);assert.equal(map.boards.cabin,p.boards.cabin);
  assert.equal(at(map,b(2)).itemId,'hook');assert.equal(at(map,e(13)),null);assert.equal(advanceMap(map).state,map);
  assert.equal(enterLocation(map,'bay').state,map);
  assert.equal(enterLocation(map,'hut').state,map);
});
test('warehouse has direct pickups and all required interactions including light and brush',()=>{
  let s=enterLocation(equip(newGame({legacy:true}),['knife','crowbar','axe','match','brush']),'warehouse').state;
  assert.equal(sceneCell(s,e(30)).type,'dark');assert.equal(gameDrop(s,b(4),e(30)).state,s);
  assert.equal(gameDrop(s,b(1),e(10)).state,s);
  s=drop(s,b(0),e(10));s=drop(s,b(1),e(13));
  assert.equal(sceneCell(s,e(10)).spent,true);assert.equal(sceneCell(s,e(13)).spent,true);
  assert.equal(at(s,e(12)).itemId,'A1');assert.equal(at(s,e(21)).itemId,'C1');
  s=drop(s,b(3),e(27));assert.equal(sceneCell(s,e(14)),null);assert.equal(sceneCell(s,e(30)).kind,'object');
  s=drop(s,b(4),e(30));assert.equal(sceneCell(s,e(30)).spent,true);assert.equal(gameDrop(s,b(4),e(30)).state,s);
  s=drop(s,b(2),e(35));assert.equal(canAdvance(s),true);
  s=advanceMap(s).state;assert.equal(currentMap(s).id,'storage');assert.equal(at(s,e(10)).itemId,'C2');
});
test('with a full map, insufficient space blocks drop generation atomically',()=>{
  let s=enterLocation(equip(newGame({legacy:true}),['crowbar']),'warehouse').state;let id=1000;
  for(let i=0;i<s.boards.explore.slots.length;i++)if(!sceneCell(s,e(i)))s.boards.explore.slots[i]=makeInstance('A1','fill'+id++);
  const before=s.nextId;assert.equal(gameDrop(s,b(0),e(13)).state,s);assert.equal(s.nextId,before);assert.equal(sceneCell(s,e(13)).spent,false);
  for(const i of [21,28,29])s=gameDiscard(s,e(i)).state;
  s=drop(s,b(0),e(13));assert.equal(sceneCell(s,e(13)).spent,true);assert.equal(at(s,e(21)).itemId,'C1');
});
test('backpack capacity is real; full bag swaps rather than discarding, packing retains chosen goods only',()=>{
  let s=enterLocation(equip(newGame({legacy:true}),['knife','axe',...Array(10).fill('A1')]),'bay').state;
  assert.equal(used(s.boards.bag),12);const originalBag=at(s,b(11)),originalMap=at(s,e(13));
  s=drop(s,e(13),b(11));assert.equal(used(s.boards.bag),12);assert.equal(at(s,b(11)),originalMap);assert.equal(at(s,e(13)),originalBag);
  s=setPacking(s,true).state;assert.equal(gameDrop(s,b(0),e(10)).state,s);assert.equal(advanceMap(s).state,s);
  const back=returnShip(s).state;assert.equal(back.boards.bag,s.boards.bag);assert.equal(back.boards.explore,undefined);
  const revisit=enterBay(back).state;assert.equal(at(revisit,e(13)).itemId,'hook');assert.notEqual(at(revisit,e(13)).instanceId,originalMap.instanceId);
});
test('a basic tool shop sells only its declared products and uses individual quotes',()=>{
  let s=newGame({legacy:true});assert.equal(quoteBuy(s,'bag','X3').kind,'invalid');assert.equal(quoteBuy(s,'bag','hook').kind,'invalid');
  const q=quoteBuy(s,'bag','brush');assert.equal(q.price,3);assert.equal(s.cash,10);
  s=confirmBuy(s,q).state;assert.equal(s.cash,7);assert.equal(at(s,b(0)).itemId,'brush');assert.equal(confirmBuy(s,q).state,s);
});
