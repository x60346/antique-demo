import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,quoteBuy,confirmBuy,enterBay,enterLocation,gameDrop,gameDiscard,setPacking,returnShip,advanceMap,sceneCell} from '../src/game.js';
import {activeVisitor,visitOffers,nextVisitor,quoteOffer,confirmOffer,quoteSale,confirmSale,openShop,closeShop,quoteUnpack,confirmUnpack} from '../src/shop.js';
import {at,makeInstance,used} from '../src/engine.js';
import {readVisibleMemories} from '../src/memory.js';
import {flowLabel,journal,quoteGift,confirmGift,packingGiftLocation} from '../src/world.js';
import {encodeSave,decodeSave,storeSave,loadSave,clearSave,SAVE_KEY} from '../src/save.js';
import {guideFor} from '../src/guide.js';

const c=index=>({boardId:'cabin',index}),b=index=>({boardId:'bag',index}),e=index=>({boardId:'explore',index});
const drop=(s,a,z)=>gameDrop(s,a,z).state;
const buy=(s,id)=>confirmBuy(s,quoteBuy(s,'bag',id)).state;
const sell=(s,r)=>confirmSale(s,quoteSale(s,r)).state;
const nextDay=s=>openShop(closeShop(s).state).state;
const back=s=>returnShip(setPacking(s,true).state).state;
const visit=(s,id)=>{while(activeVisitor(s)&&activeVisitor(s).id!==id)s=nextVisitor(s).state;assert.equal(activeVisitor(s)?.id,id);return s;};
const roundtrip=(s,ui={})=>{const restored=decodeSave(encodeSave(s,ui,new Date('2026-12-25T09:00:00Z')));assert.deepEqual(restored.state,JSON.parse(JSON.stringify(s)));return restored;};
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};};

test('brand new playthrough earns enough for two additional tools without a special fixture, next day and revisit',()=>{
 let s=newGame({legacy:true});assert.match(guideFor(s).title,/整理/);
 s=drop(s,c(0),c(1));assert.equal(at(s,c(1)).itemId,'A2');assert.match(guideFor(s).title,/工具/);
 s=buy(s,'knife');assert.equal(s.cash,4);s=enterBay(s).state;assert.match(guideFor(s).title,/探索/);
 s=drop(s,b(0),e(10));s=drop(s,e(11),b(1));s=drop(s,e(17),b(1));assert.equal(at(s,b(1)).itemId,'R2');
 s=back(s);s=sell(s,b(1));assert.equal(s.cash,14);s=buy(s,'axe');s=buy(s,'crowbar');assert.equal(s.cash,4);
 s=nextDay(s);assert.ok(journal(s).some(n=>n.id==='wind'));s=enterBay(s).state;s=drop(s,b(1),e(27));s=advanceMap(s).state;
 assert.equal(s.mapId,'hut');s=drop(s,b(2),e(18));s=drop(s,e(10),b(3));s=back(s);s=sell(s,b(3));assert.equal(s.cash,9);
 assert.equal(s.visits,2);assert.equal(s.sales,2);assert.equal(roundtrip(s).state.cash,9);
});
test('save restores exploration, processed objects, memories, exact gift request and occupied bag',()=>{
 let s=buy(newGame({legacy:true}),'knife');s=enterBay(s).state;s=readVisibleMemories(s);s=drop(s,b(0),e(10));s=drop(s,e(6),b(1));s=setPacking(s,true).state;
 const before=packingGiftLocation(s);assert.deepEqual(before,b(1));
 const restored=roundtrip(s,{guideHidden:true,toolsOpen:true});assert.equal(restored.ui.guideHidden,true);assert.equal(restored.ui.toolsOpen,false);
 s=restored.state;assert.equal(sceneCell(s,e(10)).spent,true);assert.deepEqual(packingGiftLocation(s),before);assert.equal(at(s,b(1)).memoryRead,true);
 s=returnShip(s).state;const q=quoteGift(s,b(1));assert.equal(q.kind,'gift-quote');s=confirmGift(s,q).state;assert.equal(s.affection,1);assert.equal(roundtrip(s).state.gifts[0],'blueGlass');
});
test('save preserves active visitor, offer reads, sold goods, unpacked inventory, and fixed price quote',()=>{
 let s=visit({...newGame({legacy:true}),cash:30},'secondhand');s=readVisibleMemories(s);
 const offer=visitOffers(s).find(o=>o.id==='parcel');
 s=confirmOffer(s,quoteOffer(s,offer.offerId,'bag')).state;assert.equal(at(s,b(0)).memoryRead,true);
 s=roundtrip(s,{toolsOpen:true}).state;assert.equal(activeVisitor(s).id,'secondhand');assert.equal(visitOffers(s).find(o=>o.id==='parcel').sold,true);
 s=confirmUnpack(s,quoteUnpack(s,b(0))).state;assert.equal(at(s,b(0)).memoryRead,false);
 assert.equal(used(s.boards.bag),3);assert.deepEqual(roundtrip(s).state.boards,s.boards);
});
test('save preserves received/pending reports, restrictions, lineage and known recipe',()=>{
 let s=visit(nextDay(newGame({legacy:true})),'proxy');s.boards.bag.slots[0]=makeInstance('F1','risk',{restrictions:['marseille'],stolen:true,source:'warehouse'});s.boards.bag.slots[1]=makeInstance('D2','book',{source:'storage'});
 s=drop(s,b(0),b(1));assert.equal(flowLabel(at(s,b(1))),'贓物・受限');assert.ok(s.knownRecipes.includes('X2'));s=roundtrip(s).state;
 assert.deepEqual(at(s,b(1)).sourceHistory,['warehouse','storage']);assert.equal(flowLabel(at(s,b(1))),'贓物・受限');
 s.boards.bag.slots[0]=makeInstance('F1','risk2',{stolen:true});s=sell(s,b(0));assert.equal(s.pendingNews.length,1);
 s=nextDay(roundtrip(s).state);assert.ok(journal(s).some(n=>n.id==='coin-circulation'));assert.ok(journal(s).some(n=>n.id==='crime'));
});
test('manual save is isolated from later changes; reset removes old slot and missing/corrupt save fails safely',()=>{
 const disk=storage();let s=newGame({legacy:true});assert.throws(()=>loadSave(disk),/尚無/);
 storeSave(disk,s,{guideHidden:true});s=drop(s,c(0),c(1));assert.equal(at(loadSave(disk).state,c(0)).itemId,'A1');
 storeSave(disk,s);assert.equal(at(loadSave(disk).state,c(0)),null);clearSave(disk);assert.throws(()=>loadSave(disk),/尚無/);
 disk.setItem(SAVE_KEY,'bad json');assert.throws(()=>loadSave(disk),/解析/);
 disk.setItem(SAVE_KEY,JSON.stringify({schema:9,savedAt:'2026-12-25',state:s}));assert.throws(()=>loadSave(disk),/版本/);
 const bad=JSON.parse(encodeSave(s));bad.state.boards.bag.slots[0]={itemId:'no-such-id'};assert.throws(()=>decodeSave(JSON.stringify(bad)),/物品/);
 assert.throws(()=>storeSave({setItem(){throw Error('quota');}},s),/quota/);
 assert.equal(newGame({legacy:true}).cash,10);assert.equal(newGame({legacy:true}).knownRecipes.length,0);
});
test('full or empty inventory does not block recovery, warehouse entrance is free and allows leaving',()=>{
 let s=newGame({legacy:true});s={...s,cash:0};for(const r of [c(0),c(1),c(2)])s=gameDiscard(s,r).state;
 s=enterLocation(s,'warehouse').state;s=drop(s,e(9),b(0));s=back(s);assert.equal(at(s,b(0)).itemId,'D1');
 s=visit(s,'antique-buyer');s=sell(s,b(0));assert.equal(s.cash,3);s=buy(s,'knife');assert.equal(s.cash,3);assert.equal(at(s,b(0)).itemId,'knife');
 assert.equal(roundtrip(s).state.cash,3);
});
