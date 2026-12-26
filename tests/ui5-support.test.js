import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../src/game.js';
import {openShop,closeShop} from '../src/shop.js';
import {makeInstance} from '../src/engine.js';
import {editions,editionArticles,articleKey,unreadEditions,initialEdition,issueNeighbor,commissionMatches} from '../src/support-view.js';
test('newspaper exposes only actually published issues, including archive navigation',()=>{
 let state=newGame({legacy:true});const seen=new Set();
 assert.deepEqual(editions(state),[1]);assert.equal(initialEdition(state,seen),1);
 state={...state,pendingNews:[{id:'coin-circulation',day:2}]};
 assert.equal(editionArticles(state,2).length,0);
 assert.equal(issueNeighbor(state,1,1),null);
 for(const n of editionArticles(state,1))seen.add(articleKey(n));
 assert.deepEqual(unreadEditions(state,seen),[]);
 state=openShop(closeShop(state).state).state;
 assert.deepEqual(editions(state),[1,2]);
 assert.equal(issueNeighbor(state,1,1),2);
 assert.equal(issueNeighbor(state,2,-1),1);
 assert.ok(editionArticles(state,2).some(n=>n.id==='coin-circulation'));
 assert.equal(initialEdition(state,seen),2);
 assert.deepEqual(unreadEditions(state,seen),[2]);
 for(const n of editionArticles(state,2))seen.add(articleKey(n));
 assert.deepEqual(unreadEditions(state,seen),[]);
});
test('older unread edition stays unread when latest is read',()=>{
 let s=newGame({legacy:true});s=openShop(closeShop(s).state).state;
 const seen=new Set(editionArticles(s,2).map(articleKey));
 assert.deepEqual(unreadEditions(s,seen),[1]);assert.equal(initialEdition(s,seen),1);
 // a later day with no issue must not invent a paper
 s={...s,day:12};
 assert.equal(issueNeighbor(s,2,1),null);
});
test('commission note uses exact source, level, safety and lock constraints',()=>{
 const s=newGame({legacy:true});
 s.boards.bag.slots[0]=makeInstance('B1','bay',{source:'bay'});
 s.boards.bag.slots[1]=makeInstance('B1','hut',{source:'hut',locked:true});
 s.boards.bag.slots[2]=makeInstance('B1','stolen',{source:'bay',stolen:true});
 s.boards.bag.slots[3]=makeInstance('B1','wrong',{source:'warehouse'});
 s.boards.bag.slots[4]=makeInstance('B1','hut2',{source:'hut'});
 assert.deepEqual(commissionMatches(s).map(i=>i.instanceId),['bay','hut2']);
 assert.equal(s.boards.bag.slots[0].instanceId,'bay');
});

import {activeVisitor,visitOffers,acceptCommission,quoteCommission,confirmCommission,quoteOffer,confirmOffer} from '../src/shop.js';
import {dayVisitors} from '../src/world.js';
import {commissions,commissionStatus} from '../src/shop-data.js';
import {askCargo,askIdentity,knownInquiry,identityRecord} from '../src/inquiry.js';
import {encodeSave,decodeSave} from '../src/save.js';
const go=(s,id)=>({...s,visitorIndex:dayVisitors(s).indexOf(id)});
test('multiple commissions accept independently, save and complete in any order',()=>{
 let s=go(newGame({legacy:true}),'commissioner');const [a,b]=commissions;
 s=acceptCommission(s,a.id).state;s=acceptCommission(s,b.id).state;
 assert.equal(commissionStatus(s,a.id),'accepted');assert.equal(commissionStatus(s,b.id),'accepted');
 s=decodeSave(encodeSave(s)).state;
 s.boards.bag.slots[0]=makeInstance('figureMold','mold',{source:'warehouse'});
 s.boards.bag.slots[1]=makeInstance('B1','boat',{source:'bay'});
 assert.equal(commissionMatches(s,b).length,1);
 const ref={boardId:'bag',index:0},q=quoteCommission(s,ref,b.id);
 assert.equal(q.kind,'commission-quote');s=confirmCommission(s,q).state;
 assert.equal(commissionStatus(s,a.id),'accepted');assert.equal(commissionStatus(s,b.id),'completed');
 assert.equal(confirmCommission(s,q).state,s);
 s=confirmCommission(s,quoteCommission(s,{boardId:'bag',index:1},a.id)).state;
 assert.equal(commissionStatus(s,a.id),'completed');assert.equal(commissionStatus(s,b.id),'completed');
});
test('cargo testimony differs for equal-price plates, expires on purchase and does not read memory',()=>{
 let s=go(newGame({legacy:true}),'secondhand');const [a,b]=visitOffers(s);
 assert.equal(a.price,b.price);
 const one=askCargo(s,a.offerId);const two=askCargo(one.state,b.offerId);
 assert.notEqual(one.reply,two.reply);assert.equal(one.fresh,true);assert.equal(askCargo(two.state,a.offerId).fresh,false);
 s=confirmOffer(two.state,quoteOffer(two.state,a.offerId,'bag')).state;
 const inst=s.boards.bag.slots[0];assert.equal(inst.memoryRead,false);assert.equal(knownInquiry(s,inst.instanceId),null);
 assert.equal(knownInquiry(decodeSave(encodeSave(s)).state,inst.instanceId),null);
});
test('identity questioning gives indirect different testimony, never changes inspection state',()=>{
 let s=go(openShop(closeShop(newGame({legacy:true})).state).state,'inspector');assert.equal(activeVisitor(s).id,'inspector');
 let a=askIdentity(s,'records');assert.equal(a.fresh,true);assert.equal(a.state.inspectionDone,s.inspectionDone);
 assert.match(a.reply,/登錄號碼/);assert.equal(identityRecord(a.state).records,a.reply);
 let b=askIdentity(go(a.state,'proxy'),'records');assert.notEqual(b.reply,a.reply);assert.equal(b.fresh,true);
});
test('previous save with no added fields loads and still supports a second request',()=>{
 let s=go(newGame({legacy:true}),'commissioner');delete s.commissionStatuses;delete s.inquiries;
 s=decodeSave(encodeSave(s)).state;s=acceptCommission(s,commissions[1].id).state;
 assert.equal(commissionStatus(s,commissions[1].id),'accepted');
});

import {peopleHandbook} from '../src/inquiry.js';
import {nextVisitor} from '../src/shop.js';
test('transient cargo and identity responses clear when customer leaves; handbook is separate',()=>{
 let s=go(newGame({legacy:true}),'secondhand'),o=visitOffers(s)[0];
 s=askCargo(s,o.offerId).state;s=askIdentity(s,'occupation').state;
 assert.equal(knownInquiry(s,o.instance.instanceId)!=null,true);
 assert.equal(identityRecord(s).occupation!=null,true);
 s=nextVisitor(s).state;s=decodeSave(encodeSave(s)).state;
 assert.equal(knownInquiry(s,o.instance.instanceId),null);
 assert.deepEqual(identityRecord(s),{});
 assert.equal(peopleHandbook(s).some(v=>v.id==='secondhand'),false);
 assert.equal(peopleHandbook(s).some(v=>v.id==='retired-fisher'),true);
});
test('daily draw is seeded, changes by day and save, includes buying and selling',()=>{
 let s=newGame({seed:1201});const initial=dayVisitors(s);
 assert.ok(initial.length>=6&&initial.length<=8);
 assert.equal(new Set(initial).size,initial.length);
 assert.deepEqual(dayVisitors(decodeSave(encodeSave(s)).state),initial);
 assert.notDeepEqual(dayVisitors(newGame({seed:442})),initial);
 s=go(s,'commissioner');s=acceptCommission(s).state;
 s=openShop(closeShop(s).state).state;
 assert.ok(!dayVisitors(s).includes('commissioner'));
 assert.ok(dayVisitors(s).includes('inspector'));
 assert.notDeepEqual(dayVisitors(s),initial);
});
test('commission ships while closed, from chosen exact item, without the requester',()=>{
 let s=go(newGame({seed:6}),'commissioner');s=acceptCommission(s).state;
 s=closeShop(s).state;
 s.boards.cabin.slots[3]=makeInstance('B1','good1',{source:'bay'});
 s.boards.bag.slots[0]=makeInstance('B1','good2',{source:'hut'});
 const cash=s.cash,q=quoteCommission(s,{boardId:'bag',index:0});
 assert.equal(q.kind,'commission-quote');
 const out=confirmCommission(s,q).state;
 assert.equal(out.cash,cash+15);assert.equal(out.boards.bag.slots[0],null);
 assert.equal(out.boards.cabin.slots[3].instanceId,'good1');
 assert.equal(confirmCommission(out,q).kind,'invalid');
});
test('in-person delivery accepts a new request and consumes only the selected eligible backpack item',()=>{
 let s=go(newGame({legacy:true}),'commissioner');
 s.boards.bag.slots[0]=makeInstance('B1','first',{source:'bay'});
 s.boards.bag.slots[1]=makeInstance('B1','second',{source:'hut'});
 s.boards.cabin.slots[4]=makeInstance('B1','cabin',{source:'bay'});
 assert.equal(quoteCommission(s,{boardId:'cabin',index:4},commissions[0].id,'handover').kind,'invalid');
 assert.equal(quoteCommission(s,{boardId:'bag',index:1},commissions[0].id).kind,'invalid');
 const q=quoteCommission(s,{boardId:'bag',index:1},commissions[0].id,'handover');
 assert.equal(q.kind,'commission-quote');
 assert.equal(confirmCommission(closeShop(s).state,q).kind,'invalid');
 assert.equal(s.commissionStatus,'available');
 const r=confirmCommission(s,q);
 assert.match(r.message,/交貨完成/);assert.equal(r.state.commissionStatus,'completed');
 assert.equal(r.state.commissionerSeen,true);assert.equal(r.state.cash,s.cash+15);
 assert.equal(r.state.boards.bag.slots[0].instanceId,'first');
 assert.equal(r.state.boards.bag.slots[1],null);
 assert.equal(r.state.boards.cabin.slots[4].instanceId,'cabin');
 assert.equal(confirmCommission(r.state,q).kind,'invalid');
});
test('accepted commission supports both methods until requester leaves, then only post',()=>{
 let s=go(newGame({legacy:true}),'commissioner');s=acceptCommission(s).state;
 s.boards.bag.slots[2]=makeInstance('B1','good',{source:'hut'});
 const ref={boardId:'bag',index:2},id=commissions[0].id;
 const h=quoteCommission(s,ref,id,'handover'),p=quoteCommission(s,ref,id,'ship');
 assert.equal(h.kind,'commission-quote');assert.equal(p.kind,'commission-quote');
 s=closeShop(s).state;
 assert.equal(confirmCommission(s,h).kind,'invalid');
 assert.equal(confirmCommission(s,p).state.commissionStatus,'completed');
});
