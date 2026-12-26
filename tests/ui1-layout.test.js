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

test('shared square size respects both available axes during arbitrary window resizing',()=>{
  for(const width of [680,720,800,900,1048,1049,1050,1051,1100,1366,1536,1920,2560]){
    for(const height of [235,260,298,329,375,475,550,780]){
      const boards=[
        {cols:6,rows:4,width:Math.floor(width*.6)-90,height:height-68},
        {cols:4,rows:3,width:Math.floor(width*.4)-34,height:height-68}
      ];
      const cell=sharedCellSize(boards);
      for(const board of boards){
        assert.ok(board.cols*cell+(board.cols-1)*5<=board.width);
        assert.ok(board.rows*cell+(board.rows-1)*5<=board.height);
      }
    }
  }
});

test('reducing a single available axis shrinks both boards without a breakpoint',()=>{
  const cells=(width,height)=>sharedCellSize([
    {cols:8,rows:5,width,height},
    {cols:4,rows:3,width:width/2,height:height-55}
  ]);
  assert.ok(cells(1049,640)<=cells(1050,640));
  assert.ok(cells(1050,639)<=cells(1050,640));
  assert.ok(cells(800,300)<cells(800,600));
});
