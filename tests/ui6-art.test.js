import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {items} from '../src/data.js';
import {itemArt,extraItemAtlas,atlasSprite} from '../src/explore-art.js';
import {visitors,importantPeople,visitorArt} from '../src/shop-data.js';
test('every inventory item maps to an independent illustration and an atlas cell',()=>{
 assert.deepEqual(Object.keys(itemArt).sort(),Object.keys(items).sort());
 for(const [id,name] of Object.entries(itemArt)){
  assert.ok(existsSync(new URL('../src/art/explore/items/'+name+'.webp',import.meta.url)),id);
  const sprite=atlasSprite('items',name);
  assert.ok(sprite&&existsSync(new URL(sprite.url)),id);
 }
 const sprites=extraItemAtlas.map(name=>atlasSprite('items',name));
 assert.equal(new Set(sprites.map(s=>s.x+','+s.y)).size,25);
 assert.ok(sprites.every(s=>s.size===500));
});
test('all visitors have art; undercover identity is not exposed through silhouette',()=>{
 for(const v of Object.values(visitors))assert.ok(existsSync(new URL('../src/art/'+visitorArt(v),import.meta.url)),v.id);
 assert.equal(visitorArt(visitors.inspector),visitorArt(visitors['antique-buyer']));
 for(const [id,p] of Object.entries(importantPeople))assert.equal(visitorArt(visitors[id]),p.portrait);
});
