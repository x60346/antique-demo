import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,enterBay,sceneCell,gameDrop,canAdvance,advanceMap,currentMap} from '../src/game.js';
import {makeInstance} from '../src/engine.js';
import {maps} from '../src/game-data.js';
import {items} from '../src/data.js';
import {companionLines} from '../src/world.js';

const ref=(boardId,index)=>({boardId,index});
test('scene tool metadata is distinct from diegetic descriptions before and after use',()=>{
 const s=newGame();s.boards.bag.slots[0]=makeInstance('knife','qa-knife');s.boards.bag.slots[1]=makeInstance('axe','qa-axe');
 let state=enterBay(s).state;
 const net=sceneCell(state,ref('explore',10));assert.equal(net.tool,'knife');assert.match(net.description,/漁網/);assert.doesNotMatch(net.description,/小刀|本趟|合成|互動/);
 state=gameDrop(state,ref('bag',0),ref('explore',10)).state;
 const cut=sceneCell(state,ref('explore',10));assert.equal(cut.spent,true);assert.match(cut.description,/網眼/);assert.doesNotMatch(cut.description,/本趟|互動|重新造訪/);
 assert.equal(canAdvance(state),false);
 state=gameDrop(state,ref('bag',1),ref('explore',27)).state;
 const door=sceneCell(state,ref('explore',27));assert.equal(door.kind,'entrance');assert.match(door.description,/門/);assert.equal(canAdvance(state),true);
 assert.equal(advanceMap(state).state.mapId,'hut');
});
test('all scene objects have in-world descriptions, spent descriptions and separate game metadata',()=>{
 for(const map of Object.values(maps))for(const obj of map.objects){
   assert.ok(items[obj.tool],obj.id);assert.ok(obj.description&&obj.spentDescription&&obj.result&&obj.hint,obj.id);
   assert.doesNotMatch(obj.description+' '+obj.spentDescription,/本趟|本階段|重新造訪|合成|無法返回|點選入口/);
 }
 for(const item of Object.values(items))assert.doesNotMatch(item.description,/本階段|本趟|不參與普通合成|購入後可/);
});
test('companion has individual unprefixed lines, and resolved objects are omitted',()=>{
 const s=newGame();s.boards.bag.slots[0]=makeInstance('knife','qa-knife');let state=enterBay(s).state;
 const before=companionLines(state,currentMap(state));assert.ok(before.length>1);
 for(const line of before){assert.doesNotMatch(line,/罐罐：|／|「|」/);assert.equal((line.match(/[。！？]/g)||[]).length,1);}
 const netHint=maps.bay.objects.find(o=>o.id==='abandoned-net').hint;assert.ok(before.includes(netHint));
 state=gameDrop(state,ref('bag',0),ref('explore',10)).state;
 assert.ok(!companionLines(state,currentMap(state)).includes(netHint));
});
