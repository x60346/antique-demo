import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,inspectGameDrop,gameDrop,enterBay} from '../src/game.js';
import {makeInstance} from '../src/engine.js';
import {changedSlots,dropPresentation} from '../src/interaction-view.js';
import {readVisibleMemories,memoryText} from '../src/memory.js';
const ref=(boardId,index)=>({boardId,index});
test('merge preview is pure and matches executed result',()=>{
 const state=newGame(),from=ref('cabin',0),to=ref('cabin',1);
 state.boards.cabin.slots[0]=makeInstance('R1','a');state.boards.cabin.slots[1]=makeInstance('R1','b');
 const snapshot=JSON.stringify(state),check=inspectGameDrop(state,from,to),view=dropPresentation(state,from,to,check);
 assert.equal(view.kind,'merge');assert.equal(view.output,'R2');assert.equal(JSON.stringify(state),snapshot);
 const result=gameDrop(state,from,to);assert.equal(result.output.itemId,view.output);
 assert.deepEqual(changedSlots(state,result.state),[to]);
});
test('move, swap and rejection produce only changed occupied destination refs',()=>{
 const s=newGame(),from=ref('cabin',0),to=ref('bag',0);
 s.boards.bag.slots[0]=null;
 const moved=gameDrop(s,from,to);assert.deepEqual(changedSlots(s,moved.state),[to]);
 s.boards.bag.slots[0]=makeInstance('knife','b');
 const swapped=gameDrop(s,from,to);assert.equal(swapped.kind,'swap');assert.equal(changedSlots(s,swapped.state).length,2);
 assert.deepEqual(changedSlots(s,gameDrop(s,from,from).state),[]);
});
test('read mode records fixed success and failure, without altering cash or slots',()=>{
 const s=newGame(),read=readVisibleMemories(s);
 assert.equal(read.cash,s.cash);assert.equal(read.nextId,s.nextId);
 assert.equal(read.boards.cabin.slots[0].memoryRead,true);
 assert.equal(read.boards.cabin.slots[1].memoryStatus,'failed');
 assert.match(memoryText(read.boards.cabin.slots[1]),/看不見/);
 assert.deepEqual(readVisibleMemories(read),read);
});
test('scene preview shows a required tool without interacting',()=>{
 let s=newGame();s.boards.bag.slots[1]=makeInstance('knife','knife');s=enterBay(s).state;const from=ref('bag',0);
 s.boards.bag.slots[0]=makeInstance('R1','rope');
 let to;for(let index=0;index<s.boards.explore.slots.length;index++){
  const t=ref('explore',index),result=inspectGameDrop(s,from,t);
  if(result.message.startsWith('需要')){to=t;break;}
 }
 assert.ok(to);const check=inspectGameDrop(s,from,to),view=dropPresentation(s,from,to,check);
 assert.equal(view.kind,'invalid');assert.ok(view.required);assert.equal(gameDrop(s,from,to).state,s);
});
