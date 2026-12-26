import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,quickTransfer,defaultPurchaseBoard,enterBay,sceneCell,setPacking,returnShip} from '../src/game.js';
import {at,makeInstance} from '../src/engine.js';
import {visitors} from '../src/shop-data.js';
import {readInventory,memoryText} from '../src/memory.js';
const ref=(boardId,index)=>({boardId,index});
test('quick transfer finds the first free opposite slot, not an occupied match',()=>{
 let s=newGame();const a=at(s,ref('cabin',0));
 s.boards.bag.slots[0]=makeInstance(a.itemId,'same');
 const moved=quickTransfer(s,ref('cabin',0));
 assert.equal(moved.kind,'move');assert.equal(at(moved.state,ref('bag',1)),a);
 assert.equal(at(moved.state,ref('bag',0)).instanceId,'same');
 assert.equal(at(moved.state,ref('cabin',0)),null);
 const back=quickTransfer(moved.state,ref('bag',1));assert.equal(at(back.state,ref('cabin',0)),a);
});
test('full and locked items are not affected by quick transfer',()=>{
 let s=newGame();s.boards.bag.slots.fill(makeInstance('R1','full'));
 assert.equal(quickTransfer(s,ref('cabin',0)).state,s);
 s.boards.bag.slots[0]=null;s.boards.cabin.slots[0].locked=true;
 assert.equal(quickTransfer(s,ref('cabin',0)).state,s);
});
test('exploration quick transfer avoids scenery and packing returns directly to ship',()=>{
 let s=newGame();s.boards.bag.slots[1]=makeInstance('knife','knife');s=enterBay(s).state;
 s.boards.bag.slots[0]=makeInstance('R1','rope');
 const moved=quickTransfer(s,ref('bag',0));
 assert.equal(moved.kind,'move');
 const index=moved.state.boards.explore.slots.findIndex(i=>i?.instanceId==='rope');
 assert.ok(index>=0);assert.equal(sceneCell(s,ref('explore',index)),null);
 const back=quickTransfer(moved.state,ref('explore',index));assert.equal(at(back.state,ref('bag',0)).instanceId,'rope');
 assert.equal(returnShip(setPacking(back.state,true).state).state.scene,'shop');
});
test('same named variants share asking prices across sellers',()=>{
 const byId=new Map();
 for(const v of Object.values(visitors))for(const o of v.stock.flat()){
  if(byId.has(o.itemId))assert.equal(o.price,byId.get(o.itemId),o.itemId);
  byId.set(o.itemId,o.price);
 }
});
test('short memory is a fragment and old saved text is shortened too',()=>{
 const s=readInventory(newGame(),ref('cabin',0));
 assert.ok(memoryText(s.instance).length<=28);
 assert.equal(memoryText({...s.instance,memoryText:'工匠將小人偶翻過來，在底座刻上自己的姓名，又補了一筆赤色顏料。'}),'工匠在小人偶底座刻下姓名。');
});
test('default quick purchase prioritizes cabin for goods, bag for tools, then uses the other board',()=>{
 const s=newGame();
 assert.equal(defaultPurchaseBoard(s,'offer'),'cabin');
 assert.equal(defaultPurchaseBoard(s,'tool'),'bag');
 s.boards.cabin.slots.fill(makeInstance('R1','test'));
 assert.equal(defaultPurchaseBoard(s,'offer'),'bag');
 s.boards.bag.slots.fill(makeInstance('R1','test'));
 assert.equal(defaultPurchaseBoard(s,'offer'),null);
 assert.equal(defaultPurchaseBoard(s,'tool'),null);
 s.boards.cabin.slots[0]=null;
 assert.equal(defaultPurchaseBoard(s,'tool'),'cabin');
});
