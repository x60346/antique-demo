import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sharedCellSize} from '../src/ui1-layout.js';
for(const [w,h] of [[1920,1080],[1280,720]]){
 test('square shared cells and expanded capacity at '+w+'x'+h,()=>{
  const height=Math.floor(h*.40)-36, width=Math.floor(w*.84)-60;
  for (const [a,b] of [[{cols:6,rows:4},{cols:4,rows:3}],[{cols:8,rows:5},{cols:6,rows:4}]]){
   const boards=[{...a,width:width*8/14,height},{...b,width:width*6/14,height}];
   const size=sharedCellSize(boards);
   assert.ok(size>=35);
   for(const z of boards){assert.ok(z.cols*size+(z.cols-1)*5<=z.width);assert.ok(z.rows*size+(z.rows-1)*5<=z.height)}
  }
 });
}
test('exploration holds same cell dimensions as backpack and keeps 8x5 map',()=>{
 const boards=[{cols:8,rows:5,width:600,height:420},{cols:4,rows:3,width:310,height:420}];
 const size=sharedCellSize(boards);assert.equal(size,70);
});
