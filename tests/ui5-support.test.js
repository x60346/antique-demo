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
