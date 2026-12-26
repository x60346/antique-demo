import test from 'node:test';
import assert from 'node:assert/strict';
import {at,used} from '../src/engine.js';
import {newGame,gameDrop,enterBay,enterLocation,advanceMap,quoteBuy,confirmBuy,setPacking,returnShip,quoteSale,confirmSale} from '../src/game.js';
import {activeVisitor,visitOffers,nextVisitor,closeShop,openShop,quoteOffer,confirmOffer,quoteUnpack,confirmUnpack} from '../src/shop.js';
import {readInventory,readOffer,readScene,readVisibleMemories,memoryText} from '../src/memory.js';
const r=(boardId,index)=>({boardId,index}),c=i=>r('cabin',i),b=i=>r('bag',i),e=i=>r('explore',i);
const buyer=s=>{while(activeVisitor(s)?.id!=='antique-buyer'&&activeVisitor(s))s=nextVisitor(s).state;return s;};
const dealer=s=>nextVisitor(s).state;
const offer=(s,id)=>visitOffers(s).find(x=>x.id===id);
const read=(s,ref)=>readInventory(s,ref).state;
const buy=(s,id)=>confirmBuy(s,quoteBuy(s,'bag',id)).state;

test('same item initial individuals have fixed success and failure, independent and unread by default',()=>{
  let s=newGame({legacy:true});const a=at(s,c(0)),z=at(s,c(1));
  assert.equal(a.itemId,z.itemId);assert.notEqual(a.instanceId,z.instanceId);
  assert.equal(memoryText(a),null);assert.equal(memoryText(z),null);
  const ra=readInventory(s,c(0));assert.equal(ra.instance.memoryStatus,'success');assert.match(memoryText(ra.instance),/工匠/);
  assert.equal(at(ra.state,c(1)).memoryRead,false);assert.equal(at(s,c(0)).memoryRead,false);
  s=read(ra.state,c(1));assert.equal(at(s,c(1)).memoryStatus,'failed');assert.match(memoryText(at(s,c(1))),/看不見/);
  for(let i=0;i<4;i++){assert.equal(readInventory(s,c(1)).state,s);assert.equal(readInventory(s,c(0)).state,s);}
});
test('memory moves with the exact instance across boards, swaps, exploration and return',()=>{
  let s=read(newGame({legacy:true}),c(1));const before=at(s,c(1));s=gameDrop(s,c(1),b(0)).state;
  assert.equal(at(s,b(0)),before);s=enterLocation(s,'warehouse').state;
  assert.equal(readInventory(s,c(0)).instance,null);
  s=returnShip(setPacking(s,true).state).state;assert.equal(at(s,b(0)),before);assert.equal(readInventory(s,b(0)).state,s);
});
test('unowned offers can be read independently but do not enter inventory or change cash',()=>{
  let s=dealer(newGame({legacy:true}));const a=offer(s,'plate'),z=offer(s,'plate-old');assert.equal(a.itemId,z.itemId);
  assert.equal(a.price,z.price);assert.notEqual(a.instance.instanceId,z.instance.instanceId);
  const first=readOffer(s,a.offerId);assert.match(memoryText(first.instance),/砂紙/);
  assert.equal(first.state.cash,s.cash);assert.equal(first.state.boards,s.boards);
  assert.equal(offer(first.state,'plate-old').instance.memoryRead,false);
  s=readOffer(first.state,z.offerId).state;assert.match(memoryText(offer(s,'plate-old').instance),/餐桌/);
  assert.equal(readOffer(s,a.offerId).state,s);assert.equal(readOffer(s,'missing').state,s);
  assert.equal(used(s.boards.bag),0);assert.equal(gameDrop(s,{boardId:'offers',index:0},b(0)).state,s);
});
test('offer memory persists through quote cancellation, tools, exploration and then purchase of same individual',()=>{
  let s=dealer({...newGame({legacy:true}),cash:30});const o=offer(s,'plate-old');s=readOffer(s,o.offerId).state;
  const before=offer(s,'plate-old').instance;const quote=quoteOffer(s,o.offerId,'bag');assert.equal(quote.kind,'offer-quote');assert.equal(s.cash,30);
  s=buy(s,'knife');s=returnShip(setPacking(enterBay(s).state,true).state).state;
  assert.deepEqual(offer(s,'plate-old').instance,before);
  s=confirmOffer(s,quoteOffer(s,o.offerId,'bag')).state;
  assert.deepEqual(at(s,b(1)),before);assert.equal(readInventory(s,b(1)).state,s);assert.equal(readOffer(s,o.offerId).instance,null);
});
test('equally priced plates have fixed different true resale values, independent of reading',()=>{
  let s=dealer({...newGame({legacy:true}),cash:20});const fake=offer(s,'plate'),genuine=offer(s,'plate-old');
  assert.equal(fake.instance.authenticity,'fake');assert.equal(genuine.instance.authenticity,'genuine');assert.notEqual(fake.instance.provenance,genuine.instance.provenance);
  s=confirmOffer(s,quoteOffer(s,fake.offerId,'bag')).state;s=confirmOffer(s,quoteOffer(s,genuine.offerId,'bag')).state;s=buyer(s);
  assert.equal(quoteSale(s,b(0)).price,2);assert.equal(quoteSale(s,b(1)).price,10);
  s=read(read(s,b(0)),b(1));assert.equal(quoteSale(s,b(0)).price,2);assert.equal(quoteSale(s,b(1)).price,10);
  s=confirmSale(s,quoteSale(s,b(1))).state;assert.equal(s.cash,18);assert.equal(at(s,b(1)),null);
});
test('sealed parcel reveals partial fragment without specifying item names; retains reading on purchase, new items on unpack',()=>{
  let s=dealer(newGame({legacy:true}));const o=offer(s,'parcel');s=readOffer(s,o.offerId).state;
  const inst=offer(s,'parcel').instance;assert.equal(inst.memoryStatus,'partial');
  assert.ok(!/小人偶|彩釉小盤|港口明信片/.test(memoryText(inst)));
  s=confirmOffer(s,quoteOffer(s,o.offerId,'bag')).state;assert.equal(at(s,b(0)).memoryRead,true);
  s=confirmUnpack(s,quoteUnpack(s,b(0))).state;
  assert.equal(at(s,b(0)).itemId,'A1');assert.equal(at(s,b(0)).memoryRead,false);
});
test('scene and dropped object memory persist locally, terrain and hidden objects cannot disclose memories',()=>{
  let s=buy(newGame({legacy:true}),'knife');s=enterBay(s).state;
  const hook=readInventory(s,e(13));assert.match(memoryText(hook.instance),/長麻繩/);
  s=hook.state;assert.equal(readScene(s,e(0)).instance,null);
  const net=readScene(s,e(10));assert.match(memoryText(net.instance),/小刀/);
  s=gameDrop(net.state,b(0),e(10)).state;assert.equal(s.mapObjects['abandoned-net'].memoryRead,true);
  assert.equal(readScene(s,e(10)).state,s);
  s=returnShip(setPacking(s,true).state).state;s=enterLocation(s,'warehouse').state;
  assert.equal(readScene(s,e(30)).instance,null);
});
test('failure does not block normal sale or merge; no inherited read flag, no hidden old memory',()=>{
  let s=read(read(newGame({legacy:true}),c(0)),c(1));const n=gameDrop(s,c(0),c(1)).state;
  assert.equal(at(n,c(1)).itemId,'A2');assert.equal(at(n,c(1)).memoryRead,false);
  s=buyer(s);assert.equal(quoteSale(s,c(1)).price,4);s=confirmSale(s,quoteSale(s,c(1))).state;assert.equal(s.cash,14);
});
test('new visit produces different offer identities; prior read state remains only with purchased individual',()=>{
  let s=dealer(newGame({legacy:true}));const o=offer(s,'plate');s=readOffer(s,o.offerId).state;
  s=confirmOffer(s,quoteOffer(s,o.offerId,'bag')).state;const inst=at(s,b(0));
  s=openShop(closeShop(s).state).state;s=openShop(closeShop(s).state).state;s=dealer(s);
  assert.notEqual(offer(s,'plate').instance.instanceId,inst.instanceId);assert.equal(offer(s,'plate').instance.memoryRead,false);assert.equal(at(s,b(0)),inst);
});

test('basic tool display is a fixed individual, reading persists into purchase and next stock is distinct',async()=>{
  const {readToolOffer}=await import('../src/memory.js');
  let s=newGame({legacy:true}),first=readToolOffer(s,'knife');assert.match(memoryText(first.instance),/工具/);
  assert.equal(first.state.boards,s.boards);s=first.state;
  const before=first.instance;assert.deepEqual(readToolOffer(s,'knife').instance,before);
  s=buy(s,'knife');assert.deepEqual(at(s,b(0)),before);
  const next=readToolOffer(s,'knife');assert.notEqual(next.instance.instanceId,before.instanceId);assert.equal(next.state.cash,4);
});


test('entering memory mode instantly records all visible board individuals and current unsold offers',()=>{
  let s=dealer(newGame({legacy:true}));const before=s;
  s=readVisibleMemories(s);
  assert.equal(s.cash,before.cash);assert.equal(at(before,c(0)).memoryRead,false);
  for(const inst of s.boards.cabin.slots.filter(Boolean))assert.equal(inst.memoryRead,true);
  assert.match(memoryText(at(s,c(1))),/看不見/);
  assert.ok(visitOffers(s).every(o=>o.instance.memoryRead));
  assert.equal(offer(s,'parcel').instance.memoryStatus,'partial');
  assert.equal(readVisibleMemories(s),s);
  assert.deepEqual(s.toolReads,{});
  s=confirmOffer(s,quoteOffer(s,offer(s,'plate').offerId,'bag')).state;
  assert.equal(at(s,b(0)).memoryRead,true);
});
test('bulk reading in exploration covers visible objects but not hidden cabin, unseen map or dark display',()=>{
  let s=buy(newGame({legacy:true}),'match');s=enterLocation(s,'warehouse').state;
  s=readVisibleMemories(s);
  assert.ok(s.boards.explore.slots.filter(Boolean).every(i=>i.memoryRead));
  assert.equal(at(s,b(0)).memoryRead,true);assert.equal(at(s,c(0)).memoryRead,false);
  assert.equal(s.mapObjects.bundle.memoryRead,true);assert.equal(s.mapObjects.lamp.memoryRead,true);
  assert.equal(s.mapObjects['dusty-plate'].memoryRead,undefined);
  assert.deepEqual(s.offerReads,{});
  s=gameDrop(s,b(0),e(27)).state;
  s=readVisibleMemories(s);assert.equal(s.mapObjects['dusty-plate'].memoryRead,true);
  assert.equal(readVisibleMemories(s),s);
});
test('bulk reading at the tool shop reads available stock but not the hidden visitor offers',()=>{
  let s=readVisibleMemories(newGame({legacy:true}),{toolsOpen:true});
  assert.equal(Object.keys(s.toolReads).length,6);
  assert.deepEqual(s.offerReads,{});
  assert.ok(s.boards.cabin.slots.filter(Boolean).every(i=>i.memoryRead));
  s=buy(s,'knife');assert.equal(at(s,b(0)).memoryRead,true);
  s=readVisibleMemories(s,{toolsOpen:true});assert.equal(s.toolReads['tool:knife:1'],true);
});
