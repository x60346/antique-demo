import test from 'node:test';
import assert from 'node:assert/strict';
import {at,used,makeInstance} from '../src/engine.js';
import {newGame,enterBay,enterLocation,setPacking,returnShip,gameDrop,quoteBuy,confirmBuy,quoteSale,confirmSale} from '../src/game.js';
import {activeVisitor,visitOffers,nextVisitor,closeShop,openShop,quoteOffer,confirmOffer,acceptCommission,quoteCommission,confirmCommission,quoteUnpack,confirmUnpack} from '../src/shop.js';
const r=(boardId,index)=>({boardId,index}),b=i=>r('bag',i),c=i=>r('cabin',i),e=i=>r('explore',i);
const visit=(s,id)=>{while(activeVisitor(s)&&activeVisitor(s).id!==id)s=nextVisitor(s).state;assert.equal(activeVisitor(s)?.id,id);return s;};
const dealer=s=>nextVisitor(s).state,collector=s=>nextVisitor(dealer(s)).state;
const offer=(s,id)=>visitOffers(s).find(o=>o.id===id);
const purchase=(s,id,board='bag')=>confirmOffer(s,quoteOffer(s,offer(s,id).offerId,board)).state;
const sell=(s,ref)=>confirmSale(s,quoteSale(s,ref)).state;
const advance=s=>openShop(closeShop(s).state).state;

test('finite ordered visitors, end day, reopen without losing owned goods or cash; stock changes',()=>{
  let s=newGame({legacy:true}),boards=s.boards,stock=visitOffers(visit(s,'fishing-supplier')).map(x=>x.itemId);
  assert.equal(activeVisitor(s).id,'retired-fisher');assert.equal(s.day,1);
  s=dealer(s);assert.equal(activeVisitor(s).id,'secondhand');
  s=nextVisitor(s).state;assert.equal(activeVisitor(s).id,'collector');assert.deepEqual(visitOffers(s),[]);
  s=nextVisitor(s).state;assert.equal(activeVisitor(s).id,'artisan');s=nextVisitor(s).state;assert.equal(activeVisitor(s).id,'broker');s=visit(s,'commissioner');s=nextVisitor(s).state;assert.equal(s.open,false);assert.equal(activeVisitor(s),null);assert.equal(nextVisitor(s).state,s);
  s=openShop(s).state;assert.equal(s.day,2);assert.equal(activeVisitor(s).id,'retired-fisher');
  assert.notDeepEqual(visitOffers(visit(s,'fishing-supplier')).map(x=>x.itemId),stock);assert.equal(s.boards,boards);assert.equal(s.cash,10);
});
test('quotes, cancels and unavailable offers keep seller goods separate; confirmation purchases once',()=>{
  let s=visit(newGame({legacy:true}),'fishing-supplier');const o=offer(s,'hook'),q=quoteOffer(s,o.offerId,'cabin');
  assert.equal(q.kind,'offer-quote');assert.equal(s.cash,10);assert.equal(used(s.boards.cabin),3);
  assert.equal(at(s,c(3)),null);assert.equal(gameDrop(s,c(3),b(0)).state,s);
  const n=confirmOffer(s,q).state;assert.equal(n.cash,7);assert.equal(at(n,c(3)).itemId,'hook');assert.equal(at(n,c(3)).source,'fishing-supplier');
  assert.equal(offer(n,'hook').sold,true);assert.equal(confirmOffer(n,q).state,n);
  assert.equal(confirmOffer(nextVisitor(s).state,q).kind,'invalid');
  assert.equal(confirmOffer(advance(s),q).kind,'invalid');
});
test('offers reject insufficient cash and full destination; no mutation or consumption',()=>{
  let s=dealer(newGame({legacy:true}));let o=offer(s,'parcel');
  const poor={...s,cash:7};assert.equal(quoteOffer(poor,o.offerId,'bag').state,poor);
  s.boards.bag.slots=s.boards.bag.slots.map((_,i)=>makeInstance('A1','full'+i));
  assert.equal(quoteOffer(s,o.offerId,'bag').state,s);assert.equal(quoteOffer(s,o.offerId,'cabin').kind,'offer-quote');assert.equal(offer(s,'parcel').sold,false);
});
test('different buyers accept low and high tier inventory from either board, reject mismatch',()=>{
  let s=visit(newGame({legacy:true}),'antique-buyer');assert.equal(quoteSale(s,c(0)).price,4);s=sell(s,c(0));assert.equal(s.cash,14);assert.equal(at(s,c(0)),null);
  s.boards.bag.slots[0]=makeInstance('C1','test-plate');s=sell(s,b(0));assert.equal(s.cash,19);
  s=collector(advance(s));s.boards.bag.slots[1]=makeInstance('nail','mismatch');assert.equal(quoteSale(s,b(1)).state,s);
  s.boards.bag.slots[0]=makeInstance('A3','test-high');assert.equal(quoteSale(s,b(0)).price,23);s=sell(s,b(0));assert.equal(s.cash,42);
});
test('stale sale quote cannot be reused at a different visitor even if price matches',()=>{
  let s=newGame({legacy:true}),q=quoteSale(s,c(2));s=visit(s,'antique-buyer');assert.equal(quoteSale(s,c(2)).price,q.price);
  assert.equal(confirmSale(s,q).state,s);assert.equal(at(s,c(2)).itemId,'B1');
});
test('commission requires correct item, level, and map source; accepted across days and exploration',()=>{
  let s=visit(newGame({legacy:true}),'commissioner');s=acceptCommission(s).state;assert.equal(s.commissionStatus,'accepted');
  assert.match(quoteCommission(s,c(2)).message,/來源不符/);assert.match(quoteCommission(s,c(0)).message,/需求不符/);
  s=confirmBuy(s,quoteBuy(s,'bag','knife')).state;s=enterLocation(s,'warehouse').state;
  s=gameDrop(s,e(33),b(1)).state;s=returnShip(setPacking(s,true).state).state;
  assert.match(quoteCommission(s,b(1)).message,/來源不符/);
  s=enterBay(s).state;s=gameDrop(s,b(0),e(10)).state;s=gameDrop(s,e(11),e(17)).state;s=gameDrop(s,e(17),e(13)).state;s=gameDrop(s,e(13),e(9)).state;s=gameDrop(s,e(12),b(2)).state;
  s=returnShip(setPacking(s,true).state).state;s=advance(s);
  const q=quoteCommission(s,b(2));assert.equal(q.price,15);assert.equal(s.commissionStatus,'accepted');let cash=s.cash;
  s=confirmCommission(s,q).state;assert.equal(s.commissionStatus,'completed');assert.equal(at(s,b(2)),null);assert.equal(s.cash,cash+15);
  assert.equal(confirmCommission(s,q).state,s);assert.equal(acceptCommission(s).state,s);
});
test('sealed package is one item; not mergeable, unaffiliated with offers after purchase; unpack only on ship',()=>{
  let s=dealer(newGame({legacy:true}));s=purchase(s,'parcel');assert.equal(s.cash,2);assert.equal(used(s.boards.bag),1);assert.equal(at(s,b(0)).itemId,'parcel');
  assert.equal(quoteUnpack(s,b(0)).count,3);
  const q=quoteUnpack(s,b(0));s=confirmUnpack(s,q).state;assert.deepEqual(s.boards.bag.slots.slice(0,3).map(x=>x.itemId),['A1','C1','D1']);
  assert.equal(s.cash,2);assert.equal(offer(s,'parcel').sold,true);assert.equal(confirmUnpack(s,q).state,s);
  assert.equal(new Set(s.boards.bag.slots.filter(Boolean).map(x=>x.instanceId)).size,3);
  assert.ok(s.boards.bag.slots.slice(0,3).every(x=>x.source==='secondhand'));
});
test('unpack rejects insufficient space atomically; moving package to cabin allows safe unpack',()=>{
  let s=purchase(dealer(newGame({legacy:true})),'parcel');const inst=at(s,b(0));
  for(let i=1;i<11;i++)s.boards.bag.slots[i]=makeInstance('A1','fill'+i);
  assert.equal(quoteUnpack(s,b(0)).state,s);assert.equal(at(s,b(0)),inst);assert.equal(s.nextId,5);
  s=gameDrop(s,b(0),c(3)).state;const q=quoteUnpack(s,c(3));assert.equal(q.kind,'unpack-quote');s=confirmUnpack(s,q).state;
  assert.equal(at(s,c(3)).itemId,'A1');assert.equal(at(s,c(4)).itemId,'C1');assert.equal(at(s,c(5)).itemId,'D1');
});
test('shop closes without blocking basic tool store or exploration; reopening preserves pending commission',()=>{
  let s=acceptCommission(visit(newGame({legacy:true}),'commissioner')).state;s=closeShop(s).state;
  assert.equal(quoteSale(s,c(2)).state,s);assert.equal(quoteOffer(s,'1:0:hook','bag').state,s);
  s=confirmBuy(s,quoteBuy(s,'bag','knife')).state;assert.equal(s.cash,4);assert.equal(at(s,b(0)).itemId,'knife');
  s=returnShip(setPacking(enterBay(s).state,true).state).state;assert.equal(s.open,false);s=openShop(s).state;
  assert.equal(s.commissionStatus,'accepted');assert.equal(s.day,2);
});
test('sold offers stay sold during exploration, active visitor and cash survive return',()=>{
  let s=purchase(visit(newGame({legacy:true}),'fishing-supplier'),'hook');s=confirmBuy(s,quoteBuy(s,'bag','knife')).state;s=returnShip(setPacking(enterBay(s).state,true).state).state;
  assert.equal(activeVisitor(s).id,'fishing-supplier');assert.equal(offer(s,'hook').sold,true);assert.equal(s.cash,1);
});
test('each visitor has exactly one permanent role, seller cannot buy and buyer cannot sell across days',()=>{
  let s=newGame({legacy:true});
  for(let day=0;day<5;day++){
    while(activeVisitor(s)){
      const v=activeVisitor(s);
      if(v.role==='買家'){assert.equal(acceptCommission(s).kind,'invalid');assert.equal(visitOffers(s).length,0);assert.equal(quoteOffer(s,'fake','bag').kind,'invalid');}
      else if(v.role==='委託人'){assert.equal(visitOffers(s).length,0);assert.equal(quoteSale(s,c(0)).kind,'invalid');assert.equal(quoteOffer(s,'fake','bag').kind,'invalid');}
      else {assert.equal(v.role,'賣家');assert.ok(visitOffers(s).length);assert.equal(quoteSale(s,c(0)).kind,'invalid');}
      s=nextVisitor(s).state;
    }
    s=openShop(s).state;
  }
});
test('legacy merchant offer keys stay stable for sold stock and recorded memories',()=>{
  let s=visit({...newGame({legacy:true}),soldOffers:['1:0:hook'],offerReads:{'1:0:rope':true}},'fishing-supplier');
  assert.equal(offer(s,'hook').sold,true);assert.equal(offer(s,'rope').instance.memoryRead,true);
  s=visit(s,'figure-seller');assert.equal(offer(s,'figure').offerId,'1:3:figure');
});

// A dragged purchase must land in the intended empty slot, never overwrite a held item.
test('direct purchase into chosen cell is atomic and rejects occupied cells',()=>{
  let s=dealer(newGame({legacy:true})),o=offer(s,'plate');
  const q=quoteOffer(s,o.offerId,'bag',8);assert.equal(q.index,8);
  const bought=confirmOffer(s,q).state;assert.equal(at(bought,b(8)).itemId,'C1');assert.equal(at(bought,b(0)),null);assert.equal(bought.cash,4);
  assert.equal(quoteOffer(s,o.offerId,'cabin',0).kind,'invalid');
  assert.equal(quoteOffer(s,o.offerId,'bag',99).kind,'invalid');
  const tool=quoteBuy(s,'bag','knife',9);assert.equal(tool.index,9);
  const equipped=confirmBuy(s,tool).state;assert.equal(at(equipped,b(9)).itemId,'knife');assert.equal(at(equipped,b(0)),null);
  assert.equal(quoteBuy(s,'cabin','knife',0).kind,'invalid');
  const occupied={...s,boards:{...s.boards,bag:{...s.boards.bag,slots:s.boards.bag.slots.map((v,i)=>i===9?makeInstance('A1','blocked'):v)}}};
  assert.equal(confirmBuy(occupied,tool).kind,'invalid');
});
