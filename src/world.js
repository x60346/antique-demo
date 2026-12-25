import {portBase,newsData,giftData,hintData} from './world-data.js';
import {items,itemName} from './data.js';
import {at,discard} from './engine.js';
const result=(state,kind,message)=>({state,kind,message});
const invalid=(state,message)=>result(state,'invalid',message);
const clamp=n=>Math.min(100,Math.max(0,n));
export const flowStatus=inst=>inst?.stolen?'贓物':inst?.restrictions?.includes('marseille')?'受限':'普通';
export const isRisky=inst=>flowStatus(inst)!=='普通';
export const flowLabel=inst=>inst?.stolen&&inst.restrictions?.includes('marseille')?'贓物・受限':flowStatus(inst);
export function initialWorld(){
  return {port:{...portBase},news:newsData.filter(n=>n.start===1).map(n=>({id:n.id,day:1})),inspectionDone:false,inspectionCount:0,crimeReported:false,pendingNews:[],gifts:[],affection:0,outfit:null,roomCollection:[],shipCollection:[],knownRecipes:[],knownInteractions:[],giftRequest:null};
}
export function adjustPort(state,delta){
  return {...state,port:Object.fromEntries(Object.entries(state.port).map(([k,v])=>[k,clamp(v+(delta[k]??0))]))};
}
export function updateWorldDay(state){
  const arrivals=newsData.filter(n=>n.start===state.day);
  const due=state.pendingNews.filter(n=>n.day<=state.day);
  let next={...state,pendingNews:state.pendingNews.filter(n=>n.day>state.day),news:[...state.news,...arrivals.map(n=>({id:n.id,day:state.day})),...due.map(n=>({...n,day:state.day}))]};
  for(const n of arrivals)if(n.portDelta)next=adjustPort(next,n.portDelta);
  if(next.port.security<50&&!next.crimeReported){
    next={...next,crimeReported:true,crimeDay:next.day,inspectionRepeatDay:next.inspectionDone?null:next.day,news:[...next.news,{id:'crime',day:next.day}]};
  }
  return next;
}
// Only a confirmed sale of a risky coin schedules this one-off fictional report.
export function queueSaleNews(state,inst){
  if(inst.itemId!=='F1'||!isRisky(inst)||[...state.news,...state.pendingNews].some(n=>n.id==='coin-circulation'))return state;
  return {...state,pendingNews:[...state.pendingNews,{id:'coin-circulation',day:state.day+1}]};
}
export function pendingNewsCount(state){
  return state.pendingNews.length+(state.port.security<50&&!state.crimeReported?1:0);
}
export const journal=state=>state.news.map(r=>({...newsData.find(n=>n.id===r.id),published:r.day})).filter(n=>n.id);
export const activeNews=state=>journal(state).filter(n=>n.end==null||n.end>=state.day);
export function mapAdditions(state,mapId){
  return Object.assign({},...activeNews(state).filter(n=>n.map===mapId).map(n=>n.additions));
}
export const demandBonus=(state,buyerId,itemId)=>activeNews(state).filter(n=>(n.buyer===buyerId||n.buyers?.includes(buyerId))&&n.items.includes(itemId)).reduce((sum,n)=>sum+n.bonus,0);
export const newsStock=(state,buyerId)=>activeNews(state).filter(n=>n.stockBuyer===buyerId).flatMap(n=>n.stockAdditions);
export const dayVisitors=state=>['retired-fisher','secondhand','collector',...(state.day>=2?['proxy']:[]),...(state.day===2||state.inspectionRepeatDay===state.day?['inspector']:[]),'artisan','broker','fishing-supplier','antique-buyer','figure-seller','port-buyer','commissioner'];
export const giftKey=i=>i?.giftVariant==='roundFigure'?'roundFigure':i?.itemId;
export function packingRequest(state){
  // Only a matching special item, once per trip. It stays in its current grid.
  if(state.giftRequest)return state.giftRequest;
  const candidates=[...state.boards.bag.slots,...(state.boards.explore?.slots??[])].filter(i=>i&&giftData[giftKey(i)]&&!state.gifts.includes(giftKey(i))&&!isRisky(i)&&(i.itemId!=='B1'||i.source==='hut'));
  return candidates.length?{itemId:candidates[0].itemId,instanceId:candidates[0].instanceId,name:itemName(candidates[0])}:null;
}
// Re-resolve the exact item after every move, never assume its previous slot.
export function packingGiftLocation(state){
  if(!state.packing||!state.giftRequest)return null;
  for(const boardId of ['bag','explore']){
    const index=state.boards[boardId]?.slots.findIndex(i=>i?.instanceId===state.giftRequest.instanceId)??-1;
    if(index>=0)return {boardId,index};
  }
  return null;
}
export function availableGifts(state){
  if(state.scene!=='shop')return [];
  return ['bag','cabin'].flatMap(boardId=>state.boards[boardId].slots.flatMap((i,index)=>eligibleGift(state,{boardId,index})?[{boardId,index,instanceId:i.instanceId,itemId:i.itemId,name:itemName(i)}]:[]));
}
export function eligibleGift(state,ref){
  const i=['bag','cabin'].includes(ref?.boardId)?at(state,ref):null;
  return state.scene==='shop'&&i&&!i.locked&&!isRisky(i)&&giftData[giftKey(i)]&&!state.gifts.includes(giftKey(i))?i:null;
}
export function quoteGift(state,ref){
  const i=eligibleGift(state,ref);
  return i?{kind:'gift-quote',ref:{...ref},instanceId:i.instanceId,itemId:i.itemId,giftKey:giftKey(i),name:itemName(i)}:invalid(state,'這件物品目前無法贈送。');
}
export function confirmGift(state,quote){
  if(quote?.kind!=='gift-quote')return invalid(state,'沒有待確認的贈禮。');
  const fresh=quoteGift(state,quote.ref);
  if(fresh.kind!=='gift-quote'||fresh.instanceId!==quote.instanceId)return invalid(state,'物品已變更，請重新確認。');
  const g=giftData[fresh.giftKey],removed=discard(state,fresh.ref).state;
  return result({...removed,gifts:[...state.gifts,fresh.giftKey],affection:state.affection+g.affection,
    outfit:g.outfit??state.outfit,roomCollection:g.collection?[...state.roomCollection,{itemId:fresh.itemId,name:g.collection}]:state.roomCollection},
    'gift',g.response);
}
export function currentHint(state){
  const boards=state.scene==='shop'?['cabin','bag']:['explore','bag'];
  const visible=new Set(boards.flatMap(b=>state.boards[b].slots.filter(Boolean).map(i=>i.itemId)));
  for(const [output,h] of Object.entries(hintData).sort((a,b)=>Number(b[1].inputs.every(i=>visible.has(i)))-Number(a[1].inputs.every(i=>visible.has(i))))){
    if(!state.knownRecipes.includes(output)&&h.inputs.some(i=>visible.has(i)))return h.text;
  }
  return null;
}

// Companion dialogue is authored in-world. Each element is a complete, single
// line of speech; the UI decides when to display a line, not the character.
export function companionLines(state,map=null){
 const lines=[];
 const recipe=currentHint(state);
 if(recipe)lines.push(recipe);
 if(state.scene==='explore'&&map){
   for(const obj of map.objects){
     if(obj.hint&&!state.knownInteractions.includes(obj.id)&&!state.mapObjects?.[obj.id]?.used&&(!obj.requires||state.mapObjects?.[obj.requires]?.used))lines.push(obj.hint);
   }
 }
 return lines.length?[...new Set(lines)]:['先把手上的東西整理整理吧。'];
}
