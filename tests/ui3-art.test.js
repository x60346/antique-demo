import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maps} from '../src/game-data.js';
import {sceneArt,mapArt,itemArt} from '../src/explore-art.js';
import {items} from '../src/data.js';
import {existsSync} from 'node:fs';
test('all four map backgrounds and object before/after artwork resolve independently',()=>{
 for(const map of Object.values(maps)){
   assert.ok(existsSync(new URL('../src/art/explore/'+mapArt[map.id]+'.webp',import.meta.url)));
   for(const o of map.objects){
     const before=sceneArt({...o,kind:'object',spent:false}),after=sceneArt({...o,kind:o.entrance?'entrance':'object',spent:true});
     assert.ok(before&&after,o.id);assert.notEqual(before,after,o.id);
     for(const key of [before,after])assert.ok(existsSync(new URL('../src/art/explore/'+(key==='clean-plate'?'items':'props')+'/'+key+'.webp',import.meta.url)),key);
   }
 }
});
test('new inventory art maps to existing items only',()=>{
 for(const [id,name] of Object.entries(itemArt)){assert.ok(items[id],id);assert.ok(existsSync(new URL('../src/art/explore/items/'+name+'.webp',import.meta.url)),name);}
});
