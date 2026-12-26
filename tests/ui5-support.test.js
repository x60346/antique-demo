import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../src/game.js';
import {openShop,closeShop} from '../src/shop.js';
import {makeInstance} from '../src/engine.js';
import {editions,editionArticles,articleKey,unreadEditions,initialEdition,issueNeighbor,commissionMatches} from '../src/support-view.js';
test('newspaper exposes only actually published issues, including archive navigation',()=>{
 let state=newGame();const seen=new Set();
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
 let s=newGame();s=openShop(closeShop(s).state).state;
 const seen=new Set(editionArticles(s,2).map(articleKey));
 assert.deepEqual(unreadEditions(s,seen),[1]);assert.equal(initialEdition(s,seen),1);
 // a later day with no issue must not invent a paper
 s={...s,day:12};
 assert.equal(issueNeighbor(s,2,1),null);
});
test('commission note uses exact source, level, safety and lock constraints',()=>{
 const s=newGame();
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
 let s=go(newGame(),'commissioner');const [a,b]=commissions;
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
test('cargo testimony differs for equal-price plates, is remembered after purchase and does not read memory',()=>{
 let s=go(newGame(),'secondhand');const [a,b]=visitOffers(s);
 assert.equal(a.price,b.price);
 const one=askCargo(s,a.offerId);const two=askCargo(one.state,b.offerId);
 assert.notEqual(one.reply,two.reply);assert.equal(one.fresh,true);assert.equal(askCargo(two.state,a.offerId).fresh,false);
 s=confirmOffer(two.state,quoteOffer(two.state,a.offerId,'bag')).state;
 const inst=s.boards.bag.slots[0];assert.equal(inst.memoryRead,false);assert.equal(knownInquiry(s,inst.instanceId),one.reply);
 assert.equal(knownInquiry(decodeSave(encodeSave(s)).state,inst.instanceId),one.reply);
});
test('identity questioning gives indirect different testimony, never changes inspection state',()=>{
 let s=go(openShop(closeShop(newGame()).state).state,'inspector');assert.equal(activeVisitor(s).id,'inspector');
 let a=askIdentity(s,'records');assert.equal(a.fresh,true);assert.equal(a.state.inspectionDone,s.inspectionDone);
 assert.match(a.reply,/登錄號碼/);assert.equal(identityRecord(a.state).records,a.reply);
 let b=askIdentity(go(a.state,'proxy'),'records');assert.notEqual(b.reply,a.reply);assert.equal(b.fresh,true);
});
test('previous save with no added fields loads and still supports a second request',()=>{
 let s=go(newGame(),'commissioner');delete s.commissionStatuses;delete s.inquiries;
 s=decodeSave(encodeSave(s)).state;s=acceptCommission(s,commissions[1].id).state;
 assert.equal(commissionStatus(s,commissions[1].id),'accepted');
});

import {inquiryJournal} from '../src/inquiry.js';
test('inquiry notebook keeps the item and visitor labels after the visit and save',()=>{
 let s=go(newGame(),'secondhand'),o=visitOffers(s)[0];
 s=askCargo(s,o.offerId).state;s=askIdentity(s,'occupation').state;
 s=go(s,'collector');s=decodeSave(encodeSave(s)).state;
 const log=inquiryJournal(s);
 assert.equal(log.cargo[0].name,'彩釉小盤');
 assert.equal(log.cargo[0].visitor,'二手古物商');
 assert.equal(log.people[0].name,'二手古物商');
 assert.equal(log.people[0].answers[0].question,'平時做什麼？');
});
test('older inquiry maps still display saved testimony without context',()=>{
 let s=go(newGame(),'secondhand');const offer=visitOffers(s)[0];
 s=askCargo(s,offer.offerId).state;s=askIdentity(s,'records').state;
 delete s.inquiries.itemContext;delete s.inquiries.visitContext;
 s=decodeSave(encodeSave(s)).state;
 const log=inquiryJournal(s);
 assert.equal(log.cargo[0].name,'彩釉小盤');assert.equal(log.people[0].name,'二手古物商');
});
