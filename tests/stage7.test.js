import test from 'node:test';
import assert from 'node:assert/strict';
import {items,recipes,itemName} from '../src/data.js';
import {maps,toolShop} from '../src/game-data.js';
import {visitors} from '../src/shop-data.js';
import {makeInstance,at} from '../src/engine.js';
import {newGame,enterLocation,advanceMap,gameDrop,setPacking,returnShip,quoteBuy,confirmBuy} from '../src/game.js';
import {nextVisitor,activeVisitor,visitOffers,quoteSale,confirmSale,quoteOffer,confirmOffer,closeShop,openShop} from '../src/shop.js';
import {journal,quoteGift,confirmGift,packingGiftLocation,flowLabel,currentHint} from '../src/world.js';
const b=index=>({boardId:'bag',index}),e=index=>({boardId:'explore',index});
const day=s=>openShop(closeShop(s).state).state;
const visit=(s,id)=>{while(activeVisitor(s)&&activeVisitor(s).id!==id)s=nextVisitor(s).state;assert.equal(activeVisitor(s)?.id,id);return s;};
const buy=(s,id)=>confirmBuy(s,quoteBuy(s,'bag',id)).state;
test('all 15 series items, 3 cross recipes, 8 basic junk and 6 independent goods have acquisition and sale paths',()=>{
  const series=Object.values(items).filter(i=>['A','B','C','D','F','R'].includes(i.series));
  assert.equal(series.length,15);assert.equal(recipes.filter(r=>r.type==='cross').length,3);assert.equal(Object.keys(visitors).length+1,13);
  const reachable=new Set(Object.keys(toolShop.prices));
  for(const m of Object.values(maps)){Object.values(m.initial).forEach(i=>reachable.add(typeof i==='string'?i:i.itemId));m.objects.forEach(o=>o.drops.forEach(i=>reachable.add(i)));}
  Object.values(visitors).forEach(v=>v.stock.flat().forEach(o=>{reachable.add(o.itemId);o.contents?.forEach(i=>reachable.add(i));}));
  for(let i=0;i<recipes.length;i++)for(const r of recipes)if(r.inputs.every(x=>reachable.has(x)))reachable.add(r.output);
  const required=[...series.map(i=>i.id),'X1','X2','X3','hook','netScrap','float','scrap','nail','glass','shell','label','damagedFigure','bell','compass','memorialPainting','figureMold','companyMedal','shuttle'];
  for(const id of required){assert.ok(reachable.has(id),id+' unavailable');assert.ok(Object.values(visitors).some(v=>Number.isFinite(v.prices[id])),id+' not sellable');}
});
test('broker legal coin and booklet create ordinary X2; restricted and stolen inputs retain both statuses and sources',()=>{
  let s=visit({...newGame({legacy:true}),cash:40},'broker');const offer=visitOffers(s).find(o=>o.id==='legal-coin');
  s=confirmOffer(s,quoteOffer(s,offer.offerId,'bag')).state;
  assert.equal(flowLabel(at(s,b(0))),'普通');
  s.boards.bag.slots[1]=makeInstance('D2','book',{source:'warehouse'});assert.match(currentHint(s),/錢幣/);
  s=gameDrop(s,b(0),b(1)).state;assert.equal(at(s,b(1)).itemId,'X2');assert.equal(flowLabel(at(s,b(1))),'普通');assert.deepEqual(at(s,b(1)).sourceHistory,['broker','warehouse']);
  s=visit(s,'port-buyer');const q=quoteSale(s,b(1));assert.equal(q.price,29);s=confirmSale(s,q).state;
  s.boards.bag.slots[0]=makeInstance('F1','limited',{restrictions:['marseille'],source:'broker'});
  s.boards.bag.slots[1]=makeInstance('F1','stolen',{stolen:true,source:'warehouse'});
  s=gameDrop(s,b(0),b(1)).state;assert.equal(at(s,b(1)).itemId,'F2');assert.equal(flowLabel(at(s,b(1))),'贓物・受限');assert.equal(quoteSale(s,b(1)).kind,'invalid');
  s.boards.bag.slots[0]=makeInstance('F1','another',{restrictions:['marseille'],stolen:true,source:'warehouse'});
  s.boards.bag.slots[2]=makeInstance('D2','book2',{source:'broker'});s=gameDrop(s,b(0),b(2)).state;assert.equal(flowLabel(at(s,b(2))),'贓物・受限');
});
test('new local events affect stock, human preferences and warehouse only on days 3–4',()=>{
  let s=visit(newGame({legacy:true}),'figure-seller');const offers=visitOffers(s);assert.equal(offers.length,2);
  s.boards.bag.slots[0]=offers[0].instance;s.boards.bag.slots[1]=offers[1].instance;s=visit(day(s),'artisan');
  assert.equal(quoteSale(s,b(0)).price,7);assert.equal(quoteSale(s,b(1)).price,5);
  s=day(s);assert.ok(journal(s).some(n=>n.id==='craft-fair'));
  let dealer=visit(s,'secondhand');assert.ok(visitOffers(dealer).some(o=>o.id==='estate-coin-set'));
  s=visit(s,'artisan');assert.equal(quoteSale(s,b(0)).price,10);
  let map=enterLocation(s,'warehouse').state;assert.equal(at(map,e(38)).itemId,'D2');assert.equal(at(map,e(39)).itemId,'figureMold');
  s=day(day(s));assert.equal(quoteSale(visit(s,'artisan'),b(0)).price,7);assert.ok(!visitOffers(visit(s,'secondhand')).some(o=>o.id==='estate-coin-set'));
  map=enterLocation(s,'warehouse').state;assert.equal(at(map,e(38)),null);
});
test('round figure variant is acquired in warehouse and gift effects remain hidden until ship confirmation',()=>{
  let s=enterLocation(newGame({legacy:true}),'warehouse').state;assert.equal(itemName(at(s,e(17))),'特別圓的小人偶');s=setPacking(s,true).state;
  assert.deepEqual(packingGiftLocation(s),e(17));s=gameDrop(s,e(17),b(0)).state;assert.deepEqual(packingGiftLocation(s),b(0));assert.equal(quoteGift(s,b(0)).kind,'invalid');
  s=returnShip(s).state;const q=quoteGift(s,b(0));assert.equal(q.name,'特別圓的小人偶');assert.equal(q.collection,undefined);
  s=confirmGift(s,q).state;assert.equal(s.roomCollection[0].name,'特別圓的小人偶');assert.equal(at(s,b(0)),null);
  s=confirmGift(s,quoteGift(s,{boardId:'cabin',index:2})).state;assert.equal(s.roomCollection[1].name,'小漁船模型');
  assert.equal(quoteGift(s,{boardId:'cabin',index:0}).kind,'invalid');
});
test('inner warehouse offers direct higher tier and legal coin; repeated exploration returns fresh items',()=>{
  let s=buy(newGame({legacy:true}),'axe');s=buy(s,'crowbar');s=enterLocation(s,'warehouse').state;s=gameDrop(s,b(0),e(35)).state;s=advanceMap(s).state;
  assert.equal(at(s,e(36)).itemId,'F2');const coin=at(s,e(15));assert.equal(flowLabel(coin),'普通');s=gameDrop(s,b(1),e(18)).state;assert.equal(at(s,e(22)).itemId,'F1');
  s=returnShip(setPacking(s,true).state).state;s=enterLocation(s,'warehouse').state;s=gameDrop(s,b(0),e(35)).state;s=advanceMap(s).state;assert.notEqual(at(s,e(15)).instanceId,coin.instanceId);
});
