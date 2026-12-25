import test from 'node:test';
import assert from 'node:assert/strict';
import {createState,drop,discard,at,used} from '../src/engine.js';
import {items,categories,ordinaryTerminal} from '../src/data.js';
const r=(boardId,index)=>({boardId,index}), c=i=>r('cabin',i), b=i=>r('bag',i);
const total=s=>Object.values(s.boards).reduce((n,x)=>n+used(x),0);
const ids=s=>Object.values(s.boards).flatMap(x=>x.slots.filter(Boolean).map(i=>i.instanceId));
function merge(s,a,z,out){const n=total(s),result=drop(s,a,z);assert.equal(result.kind,'merge');assert.equal(at(result.state,z).itemId,out);assert.equal(at(result.state,a),null);assert.equal(total(result.state),n-1);assert.equal(new Set(ids(result.state)).size,n-1);return result.state;}
test('A1 × 2 → A2, A2 × 2 → A3; source consumed and destination stable',()=>{let s=createState();s=merge(s,c(0),c(1),'A2');s=merge(s,c(1),c(2),'A3');assert.equal(at(s,c(3)).itemId,'A2');});
test('cross recipe order independent, cross-board destination fixed',()=>{let s=createState();s=merge(s,c(2),b(2),'X1');s=merge(s,c(6),b(1),'X1');assert.equal(at(s,c(3)).itemId,'A2');});
test('same and cross board motion preserves individual identity',()=>{let s=createState(),inst=at(s,c(0));s=drop(s,c(0),c(5)).state;assert.equal(at(s,c(5)),inst);s=drop(s,c(5),b(4)).state;assert.equal(at(s,b(4)),inst);assert.equal(at(s,c(5)),null);});
test('different unmatched items exchange without changing total or attributes',()=>{let s=createState(),a=at(s,c(0)),z=at(s,b(2));const result=drop(s,c(0),b(2));assert.equal(result.kind,'swap');assert.equal(at(result.state,c(0)),z);assert.equal(at(result.state,b(2)),a);assert.equal(total(result.state),total(s));});
test('same junk, end items, knife and illegal positions do not mutate state',()=>{let s=createState();for(const [a,z] of [[c(14),c(15)],[c(8),c(9)],[c(12),c(13)],[c(0),c(0)],[c(0),null],[c(0),c(24)],[c(5),b(0)],[c(0),r('other',0)]]){const result=drop(s,a,z);assert.equal(result.kind,'invalid');assert.equal(result.state,s);}});
test('ordinary rope recipe supports overlapping generic and tool categories',()=>{let s=createState();assert.deepEqual(categories('R1'),['泛用性','工具性']);s=merge(s,c(10),c(11),'R2');assert.equal(items[at(s,c(11)).itemId].tool,true);assert.equal(ordinaryTerminal('R2'),true);});
test('ordinary boat model recipe',()=>{let s=createState();s=merge(s,c(6),c(7),'B2');assert.equal(items.B3.level,3);});
test('full boards allow merge or swap; discard frees a cell, no new items',()=>{let s=createState('full');assert.equal(total(s),36);s=drop(s,c(0),b(2)).state;assert.equal(total(s),36);s=merge(s,c(12),b(2),'A2');assert.equal(total(s),35);const result=discard(s,b(4));assert.equal(result.kind,'discard');assert.equal(total(result.state),34);assert.equal(at(result.state,b(4)),null);});
test('repeated and invalid drops never duplicate items, no state change when cancelled',()=>{let s=createState();const initial=total(s);for(let i=0;i<100;i++){const from=i%2?b(4):c(0),to=i%2?c(0):b(4);s=drop(s,from,to).state;assert.equal(new Set(ids(s)).size,total(s));}assert.equal(total(s),initial);});
test('restrictions and stolen flags cannot be cleared in merge',()=>{let s=createState();Object.assign(at(s,c(0)),{restrictions:['港口A'],stolen:true,authenticity:'fake'});Object.assign(at(s,c(1)),{restrictions:['港口B']});s=merge(s,c(0),c(1),'A2');assert.deepEqual(at(s,c(1)).restrictions,['港口A','港口B']);assert.equal(at(s,c(1)).stolen,true);assert.equal(at(s,c(1)).authenticity,'fake');});
test('locked items cannot be discarded or moved; reset fixtures are independent',()=>{let s=createState();at(s,c(0)).locked=true;assert.equal(drop(s,c(0),c(5)).state,s);assert.equal(discard(s,c(0)).state,s);assert.equal(at(createState(),c(0)).locked,false);});
