import test from 'node:test';
import assert from 'node:assert/strict';
import {recipeBook} from '../src/recipe-view.js';
import {recipes,getRecipe} from '../src/data.js';
test('recipe book shows every ordinary chain in merge order',()=>{
 const {chains}=recipeBook();
 const seen=[];
 for(const c of chains)for(let i=0;i<c.nodes.length-1;i++){
  const r=getRecipe(c.nodes[i],c.nodes[i]);
  assert.equal(r.output,c.nodes[i+1]);seen.push(r.output);
 }
 assert.deepEqual(seen.sort(),recipes.filter(r=>r.type==='ordinary').map(r=>r.output).sort());
});
test('undiscovered cross recipes disclose neither ingredients nor results',()=>{
 const first=recipeBook();assert.deepEqual(first.cross,[]);assert.equal(first.unknown,3);
 const next=recipeBook(['A2','X3']);assert.deepEqual(next.cross.map(r=>r.output),['X3']);assert.equal(next.unknown,2);
 assert.equal(recipeBook(['X1','X2','X3']).unknown,0);
});
