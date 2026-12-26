import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,enterBay,enterLocation,gameDrop,setPacking,returnShip,quoteBuy,confirmBuy,quoteSale,confirmSale} from '../src/game.js';
import {at,makeInstance,used} from '../src/engine.js';
import {activeVisitor,nextVisitor,closeShop,openShop,visitOffers,quoteOffer,confirmOffer,acceptCommission,quoteCommission,confirmCommission} from '../src/shop.js';
import {journal,flowStatus,flowLabel,dayVisitors,quoteGift,confirmGift,currentHint,eligibleGift,packingGiftLocation,availableGifts,pendingNewsCount} from '../src/world.js';
const b=index=>({boardId:'bag',index}),c=index=>({boardId:'cabin',index}),e=index=>({boardId:'explore',index});
const day=s=>openShop(closeShop(s).state).state;
const visitor=(s,id)=>{while(activeVisitor(s)&&activeVisitor(s).id!==id)s=nextVisitor(s).state;assert.equal(activeVisitor(s)?.id,id);return s;};
const knife=s=>confirmBuy(s,quoteBuy(s,'bag','knife')).state;
const back=s=>returnShip(setPacking(s,true).state).state;
test('news only publishes across explicitly opened days, archive persists and events expire',()=>{
  let s=newGame({legacy:true});assert.deepEqual(journal(s).map(n=>n.id),['circulation']);
  s=closeShop(s).state;assert.equal(s.day,1);assert.equal(journal(s).length,1);
  s=openShop(s).state;assert.equal(s.day,2);assert.equal(s.port.economy,65);assert.equal(s.port.modernization,50);
  assert.deepEqual(journal(s).map(n=>n.id),['circulation','wind','exhibit','trade']);
  s=day(day(s));assert.equal(s.day,4);assert.equal(journal(s).length,7);assert.equal(s.port.economy,65);
});
test('storm news changes bay placements only on effective days and active map remains stable',()=>{
  let s=knife(newGame({legacy:true}));let n=enterBay(s).state;assert.equal(at(n,e(23)),null);assert.equal(at(n,e(29)),null);
  assert.equal(openShop(n).state,n);
  n=enterBay(day(back(n))).state;assert.equal(at(n,e(23)).itemId,'C1');assert.equal(flowStatus(at(n,e(23))),'受限');assert.equal(at(n,e(29)).itemId,'capBadge');
  n=enterBay(day(day(back(n)))).state;assert.equal(at(n,e(23)),null);assert.equal(at(n,e(29)),null);
});
test('market news increases actual collector quote only during event',()=>{
  let s=newGame({legacy:true});s.boards.bag.slots[0]=makeInstance('B2','model');
  assert.equal(quoteSale(visitor(s,'collector'),b(0)).price,12);
  s=visitor(day(s),'collector');assert.equal(quoteSale(s,b(0)).price,15);
  s=visitor(day(day(s)),'collector');assert.equal(quoteSale(s,b(0)).price,12);
});
test('second-day dealer sells a restricted but not stolen coin, collector refuses, proxy buys',()=>{
  let s=visitor(day(newGame({legacy:true})),'secondhand'),o=visitOffers(s).find(o=>o.id==='coin');
  assert.equal(flowStatus(o.instance),'受限');assert.equal(o.instance.stolen,false);
  s=confirmOffer(s,quoteOffer(s,o.offerId,'bag')).state;assert.equal(flowStatus(at(s,b(0))),'受限');
  s=visitor(s,'collector');assert.equal(quoteSale(s,b(0)).kind,'invalid');
  s=visitor(s,'proxy');const q=quoteSale(s,b(0));assert.equal(q.risky,true);assert.equal(q.price,15);
  const n=confirmSale(s,q).state;assert.equal(n.cash,s.cash+15);assert.equal(at(n,b(0)),null);assert.equal(n.port.security,s.port.security);
});
test('inspection: ordinary transaction works, risky quote does not punish, confirmation forfeits one item only',()=>{
  let s=visitor(day(newGame({legacy:true})),'inspector');
  assert.equal(dayVisitors(s).length,12);assert.notEqual(activeVisitor(s).name,'便衣稽查員');
  s.boards.bag.slots[0]=makeInstance('F1','restricted',{restrictions:['marseille']});
  s.boards.bag.slots[1]=makeInstance('C1','ordinary');
  const normal=confirmSale(s,quoteSale(s,b(1))).state;assert.equal(normal.cash,s.cash+9);assert.equal(normal.inspectionCount,0);
  const q=quoteSale(normal,b(0));assert.equal(q.risky,true);assert.equal(normal.inspectionCount,0);assert.equal(at(normal,b(0)).instanceId,'restricted');
  const outcome=confirmSale(normal,q);assert.equal(outcome.kind,'inspection');assert.deepEqual(outcome.confiscated,{itemId:'F1',ref:b(0),flow:'受限'});const n=outcome.state;
  assert.equal(n.cash,normal.cash);assert.equal(n.boards.cabin,normal.boards.cabin);assert.equal(at(n,b(0)),null);assert.equal(n.inspectionCount,1);
  assert.equal(confirmSale(n,q).state,n);
  n.boards.bag.slots[2]=makeInstance('F1','another',{stolen:true});assert.equal(quoteSale(n,b(2)).kind,'invalid');
});
test('stolen item appears in second-day warehouse, improves no cash until confirmed; crime news next day',()=>{
  let s=enterLocation(day(newGame({legacy:true})),'warehouse').state;assert.equal(flowStatus(at(s,e(34))),'贓物');
  s=gameDrop(s,e(34),b(0)).state;s=visitor(back(s),'proxy');
  const q=quoteSale(s,b(0));assert.equal(q.risky,true);assert.equal(s.port.security,60);
  s=confirmSale(s,q).state;assert.equal(s.port.security,48);assert.equal(journal(s).some(n=>n.id==='crime'),false);
  s=day(s);assert.equal(s.day,3);assert.equal(journal(s).find(n=>n.id==='crime').published,3);assert.ok(dayVisitors(s).includes('inspector'));
});
test('merge retains both independent risk states and regular buyer refuses; no cleaning through unpack',()=>{
  let s=newGame({legacy:true});s.boards.bag.slots[0]=makeInstance('C1','restricted',{restrictions:['marseille']});s.boards.bag.slots[1]=makeInstance('C1','stolen',{stolen:true});
  s=gameDrop(s,b(0),b(1)).state;assert.equal(at(s,b(1)).itemId,'C2');assert.equal(flowLabel(at(s,b(1))),'贓物・受限');assert.equal(quoteSale(visitor(s,'secondhand'),b(1)).kind,'invalid');
});
test('packing asks only if special gift exists; no extra grid or removal, left behind does not become gift',()=>{
  let s=enterBay(knife(newGame({legacy:true}))).state;const item=at(s,e(6));assert.equal(item.itemId,'blueGlass');
  const packed=setPacking(s,true).state;assert.equal(packed.boards,s.boards);assert.equal(packed.giftRequest.instanceId,item.instanceId);assert.equal(quoteGift(packed,e(6)).kind,'invalid');
  s=returnShip(packed).state;assert.equal(s.gifts.length,0);assert.equal(s.giftRequest,null);assert.equal(used(s.boards.bag),1);
  s=enterBay(s).state;assert.equal(at(s,e(6)).itemId,'glass');assert.equal(setPacking(s,true).state.giftRequest,null);
});
test('after bringing gift back player can keep, cancel or gift once; gift consumes item and yields effect after confirm',()=>{
  let s=enterBay(knife(newGame({legacy:true}))).state;s=gameDrop(s,e(6),b(1)).state;s=back(s);
  assert.ok(eligibleGift(s,b(1)));const q=quoteGift(s,b(1));assert.equal(q.kind,'gift-quote');assert.equal(q.affection,undefined);assert.equal(s.affection,0);
  const n=confirmGift(s,q).state;assert.equal(n.cash,s.cash);assert.equal(at(n,b(1)),null);assert.equal(n.affection,1);assert.deepEqual(n.gifts,['blueGlass']);assert.equal(confirmGift(n,q).state,n);
  n.boards.bag.slots[1]=makeInstance('blueGlass','new');assert.equal(quoteGift(n,b(1)).kind,'invalid');assert.equal(quoteSale(n,b(1)).kind,'sale-quote');
});
test('collection and outfit are separate from inventory and gifting risky items refused',()=>{
  let s=newGame({legacy:true});s.boards.bag.slots[0]=makeInstance('X1','mini');s.boards.bag.slots[1]=makeInstance('capBadge','badge');s.boards.bag.slots[2]=makeInstance('X1','risky',{stolen:true});
  assert.equal(quoteGift(s,b(2)).kind,'invalid');
  s=confirmGift(s,quoteGift(s,b(0))).state;assert.equal(s.roomCollection[0].itemId,'X1');assert.equal(at(s,b(0)),null);
  s=confirmGift(s,quoteGift(s,b(1))).state;assert.equal(s.outfit,'水手帽');assert.equal(at(s,b(1)),null);assert.equal(Object.keys(s.boards).length,2);
});
test('commission creates separate travel souvenir and increments economic trial value',()=>{
  let s=visitor(newGame({legacy:true}),'commissioner');s=acceptCommission(s).state;s.boards.bag.slots[0]=makeInstance('B1','boat',{source:'bay'});
  s=confirmCommission(s,quoteCommission(s,b(0))).state;assert.equal(s.shipCollection.length,1);assert.equal(s.port.economy,63);assert.equal(at(s,b(0)),null);
});
test('cross recipe hint is relevant and discovered recipe remains known',()=>{
  let s=enterBay(knife(newGame({legacy:true}))).state;assert.match(currentHint(s),/鐵鉤/);
  s=gameDrop(s,b(0),e(10)).state;s=gameDrop(s,e(11),e(17)).state;s=gameDrop(s,e(17),e(13)).state;
  assert.ok(s.knownRecipes.includes('X3'));assert.ok(s.knownInteractions.includes('abandoned-net'));assert.doesNotMatch(currentHint(s)??'',/鐵鉤/);
});
test('after fixed inspection has confiscated once, crime news does not add second inspection visit',()=>{
  let s=visitor(day(newGame({legacy:true})),'inspector');s.boards.bag.slots[0]=makeInstance('F1','restricted',{restrictions:['marseille']});
  s=confirmSale(s,quoteSale(s,b(0))).state;s={...s,port:{...s.port,security:48}};
  s=day(s);assert.ok(journal(s).some(n=>n.id==='crime'));assert.ok(!dayVisitors(s).includes('inspector'));
});

test('packing location follows the exact requested item from map to bag, across swaps and removal',()=>{
  let s=setPacking(enterBay(knife(newGame({legacy:true}))).state,true).state;
  assert.deepEqual(packingGiftLocation(s),e(6));const id=s.giftRequest.instanceId;
  s=gameDrop(s,e(6),b(1)).state;assert.deepEqual(packingGiftLocation(s),b(1));
  s=gameDrop(s,b(1),b(3)).state;assert.deepEqual(packingGiftLocation(s),b(3));assert.equal(at(s,b(3)).instanceId,id);
  s=gameDrop(s,b(3),e(7)).state;assert.deepEqual(packingGiftLocation(s),e(7));
  s=returnShip(s).state;assert.equal(packingGiftLocation(s),null);
});
test('packing already-held badge identifies bag location; ship gift chooser includes eligible individual only',()=>{
  let s=day(knife(newGame({legacy:true})));s=enterBay(s).state;s=gameDrop(s,e(29),b(1)).state;
  s=setPacking(s,true).state;assert.equal(s.giftRequest.itemId,'capBadge');assert.deepEqual(packingGiftLocation(s),b(1));
  assert.deepEqual(availableGifts(s),[]);
  s=returnShip(s).state;s.boards.cabin.slots[3]=makeInstance('X1','room');s.boards.cabin.slots[4]=makeInstance('capBadge','risk',{stolen:true});
  assert.deepEqual(availableGifts(s).map(x=>[x.boardId,x.index,x.itemId]),[['bag',1,'capBadge'],['cabin',2,'B1'],['cabin',3,'X1']]);
  const q=quoteGift(s,b(1));assert.equal(q.outfit,undefined);assert.equal(availableGifts(s).length,3);
  s=confirmGift(s,q).state;assert.deepEqual(availableGifts(s).map(x=>x.itemId),['B1','X1']);
});
test('restricted coin confirmed sale queues one report with no false stolen penalty, published only next day',()=>{
  let s=visitor(day(newGame({legacy:true})),'secondhand'),o=visitOffers(s).find(o=>o.id==='coin');
  s=confirmOffer(s,quoteOffer(s,o.offerId,'bag')).state;s=visitor(s,'proxy');
  const q=quoteSale(s,b(0));assert.equal(pendingNewsCount(s),0);assert.equal(journal(s).some(n=>n.id==='coin-circulation'),false);
  const result=confirmSale(s,q);s=result.state;assert.match(result.message,/再次營業/);assert.equal(s.port.security,60);
  assert.equal(pendingNewsCount(s),1);assert.equal(journal(s).some(n=>n.id==='coin-circulation'),false);
  assert.equal(confirmSale(s,q).state,s);
  s.boards.bag.slots[1]=makeInstance('F1','second',{restrictions:['marseille']});s=confirmSale(s,quoteSale(s,b(1))).state;
  assert.equal(pendingNewsCount(s),1);s=closeShop(s).state;assert.equal(pendingNewsCount(s),1);
  s=openShop(s).state;assert.equal(pendingNewsCount(s),0);assert.equal(journal(s).find(n=>n.id==='coin-circulation').published,3);
  s=day(s);assert.equal(journal(s).filter(n=>n.id==='coin-circulation').length,1);
});
test('stolen coin queues both transaction and threshold news; confiscated or ordinary coin does not schedule',()=>{
  let s=visitor(day(newGame({legacy:true})),'proxy');s.boards.bag.slots[0]=makeInstance('F1','stolen',{stolen:true});
  s=confirmSale(s,quoteSale(s,b(0))).state;assert.equal(s.port.security,48);assert.equal(pendingNewsCount(s),2);
  s=day(s);assert.equal(journal(s).find(n=>n.id==='coin-circulation').published,3);assert.equal(journal(s).find(n=>n.id==='crime').published,3);
  let n=visitor(day(newGame({legacy:true})),'inspector');n.boards.bag.slots[0]=makeInstance('F1','confiscate',{restrictions:['marseille']});
  n=confirmSale(n,quoteSale(n,b(0))).state;assert.equal(pendingNewsCount(n),0);
  n.boards.bag.slots[0]=makeInstance('F1','normal');n=confirmSale(n,quoteSale(n,b(0))).state;assert.equal(pendingNewsCount(n),0);
});
