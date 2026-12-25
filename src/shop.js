import {items} from './data.js';
import {at,discard,makeInstance} from './engine.js';
import {maps} from './game-data.js';
import {shopConfig,visitors,commission} from './shop-data.js';

const invalid=(state,message)=>({kind:'invalid',state,message});
const result=(state,kind,message)=>({state,kind,message});
const onShip=state=>state.scene==='shop';
const ownedBoard=id=>id==='cabin'||id==='bag';
const visitKey=state=>state.day+':'+state.visitorIndex;
export const activeVisitor=state=>{
  const v=onShip(state)&&state.open?visitors[shopConfig.order[state.visitorIndex]]:null;
  return v?{...v,...v.visitVariants?.[(state.day-1)%shopConfig.daysPerStockCycle]}:null;
};
export const visitOffers=state=>{
  const v=activeVisitor(state);
  if(!v)return [];
  return v.stock[(state.day-1)%shopConfig.daysPerStockCycle].map(o=>{
    const offerId=visitKey(state)+':'+o.id;
    const instance=makeInstance(o.itemId,'offer:'+offerId,{source:v.id,profile:o.profile,...(o.contents?{parcelContents:[...o.contents]}:{}),memoryRead:!!state.offerReads?.[offerId]});
    return {...o,offerId,instance,sold:state.soldOffers.includes(offerId)};
  });
};
export const sourceName=source=>maps[source]?.name??visitors[source]?.name??(source==='tool-shop'?'常設工具店':source?'其他來源':'未記錄');
export function nextVisitor(state){
  if(!activeVisitor(state))return invalid(state,'目前沒有來客。');
  if(state.visitorIndex+1===shopConfig.order.length)return result({...state,open:false,visitorIndex:shopConfig.order.length},'close','今日來客已結束。可整理貨物、補充工具或前往探索。');
  const visitorIndex=state.visitorIndex+1;
  return result({...state,visitorIndex},'visitor',visitors[shopConfig.order[visitorIndex]].name+'來到交易櫃檯。');
}
export function closeShop(state){
  if(!onShip(state)||!state.open)return invalid(state,'目前未營業。');
  return result({...state,open:false,visitorIndex:shopConfig.order.length},'close','已結束今日營業；未成交商品已由客人帶走。');
}
export function openShop(state){
  if(!onShip(state)||state.open)return invalid(state,'目前無法再次營業。');
  return result({...state,day:state.day+1,open:true,visitorIndex:0,soldOffers:[],offerReads:{}},'open','開始新一天的營業，退休漁民來訪。');
}
export function quoteOffer(state,offerId,boardId){
  if(!activeVisitor(state)||!ownedBoard(boardId))return invalid(state,'目前沒有可交易的來客或庫存棋盤。');
  const offer=visitOffers(state).find(o=>o.offerId===offerId);
  if(!offer||offer.sold)return invalid(state,'這件商品已售出或客人已離開。');
  if(state.cash<offer.price)return invalid(state,'貨款不足，需要 '+offer.price+' 貨款。');
  const index=state.boards[boardId].slots.indexOf(null);
  if(index<0)return invalid(state,'指定棋盤已滿，請先整理或改選另一個棋盤。');
  return {kind:'offer-quote',offerId,boardId,index,itemId:offer.itemId,price:offer.price,expectedCash:state.cash};
}
export function confirmOffer(state,quote){
  if(quote?.kind!=='offer-quote')return invalid(state,'沒有待確認的來客商品報價。');
  const fresh=quoteOffer(state,quote.offerId,quote.boardId);
  if(fresh.kind!=='offer-quote'||fresh.index!==quote.index||fresh.price!==quote.price||state.cash!==quote.expectedCash)return invalid(state,'商品、貨款或庫存已改變，請重新報價。');
  const o=visitOffers(state).find(o=>o.offerId===fresh.offerId),v=activeVisitor(state);
  const board=state.boards[fresh.boardId],slots=[...board.slots];
  slots[fresh.index]=o.instance;
  return result({...state,cash:state.cash-fresh.price,nextId:state.nextId+1,soldOffers:[...state.soldOffers,o.offerId],boards:{...state.boards,[board.id]:{...board,slots}}},'buy','成交：購入'+items[o.itemId].name+'，支付 '+o.price+' 貨款。');
}
export function quoteSale(state,ref){
  const v=activeVisitor(state);
  if(!v||!ownedBoard(ref?.boardId))return invalid(state,'營業期間才能向來客出售船艙或背包物品。');
  const inst=at(state,ref);
  if(!inst)return invalid(state,'請先選取要販售的物品。');
  if(inst.locked)return invalid(state,'此物品不可出售。');
  const base=v.prices[inst.itemId];
  if(!Number.isFinite(base))return invalid(state,v.name+'目前不收購這件商品，請參考收購需求。');
  const price=Number.isFinite(inst.valueOverride)?inst.valueOverride:base;
  return {kind:'sale-quote',visitKey:visitKey(state),price,ref:{...ref},itemId:inst.itemId,instanceId:inst.instanceId};
}
export function confirmSale(state,quote){
  if(quote?.kind!=='sale-quote')return invalid(state,'沒有待確認的販售報價。');
  const fresh=quoteSale(state,quote.ref);
  if(fresh.kind!=='sale-quote'||fresh.visitKey!==quote.visitKey||fresh.instanceId!==quote.instanceId||fresh.price!==quote.price)return invalid(state,'來客、物品或報價已改變，請重新報價。');
  const removed=discard(state,quote.ref);
  return result({...removed.state,cash:state.cash+fresh.price,sales:state.sales+1},'sale','成交：販售 '+items[fresh.itemId].name+'，取得 '+fresh.price+' 貨款。');
}
export function acceptCommission(state){
  if(activeVisitor(state)?.id!==commission.customerId||state.commissionStatus!=='available')return invalid(state,'目前沒有可接受的委託。');
  return result({...state,commissionStatus:'accepted'},'commission','已接受「'+commission.name+'」。可於收藏家來訪時交付，尚無期限。');
}
export function quoteCommission(state,ref){
  if(activeVisitor(state)?.id!==commission.customerId||state.commissionStatus!=='accepted')return invalid(state,'請先接受委託，並在收藏家來訪時交付。');
  const inst=ownedBoard(ref?.boardId)?at(state,ref):null;
  if(!inst||inst.locked||inst.itemId!==commission.itemId||items[inst.itemId].level!==commission.level)return invalid(state,'需求不符：需要可出售的 Lv.1 小漁船模型。');
  if(!commission.sources.includes(inst.source))return invalid(state,'來源不符：需要從沿岸漁灣或漁具小屋取得的船模。');
  return {kind:'commission-quote',visitKey:visitKey(state),ref:{...ref},instanceId:inst.instanceId,price:commission.price};
}
export function confirmCommission(state,quote){
  if(quote?.kind!=='commission-quote')return invalid(state,'沒有待確認的委託交付。');
  const fresh=quoteCommission(state,quote.ref);
  if(fresh.kind!=='commission-quote'||fresh.visitKey!==quote.visitKey||fresh.instanceId!==quote.instanceId||fresh.price!==quote.price)return invalid(state,'交付條件已改變，請重新確認。');
  const removed=discard(state,quote.ref);
  return result({...removed.state,cash:state.cash+fresh.price,sales:state.sales+1,commissionStatus:'completed'},'commission','完成「'+commission.name+'」，取得 '+fresh.price+' 貨款。');
}
export function quoteUnpack(state,ref){
  if(!onShip(state)||!ownedBoard(ref?.boardId))return invalid(state,'請在船上整理貨物時拆包。');
  const inst=at(state,ref);
  if(!inst||inst.locked||inst.itemId!=='parcel'||!inst.parcelContents?.length)return invalid(state,'請選取已購入的未拆貨包。');
  const board=state.boards[ref.boardId],empty=board.slots.flatMap((v,i)=>v===null?[i]:[]);
  const count=inst.parcelContents.length;
  if(empty.length<count-1)return invalid(state,'空間不足：此貨包需原格及另外 '+(count-1)+' 個空格；請整理後再拆包。');
  return {kind:'unpack-quote',ref:{...ref},instanceId:inst.instanceId,positions:[ref.index,...empty.slice(0,count-1)],count};
}
export function confirmUnpack(state,quote){
  if(quote?.kind!=='unpack-quote')return invalid(state,'沒有待確認的拆包操作。');
  const fresh=quoteUnpack(state,quote.ref);
  if(fresh.kind!=='unpack-quote'||fresh.instanceId!==quote.instanceId||fresh.positions.join(',')!==quote.positions.join(','))return invalid(state,'包裹或空格已改變，請重新確認。');
  const inst=at(state,quote.ref),board=state.boards[quote.ref.boardId],slots=[...board.slots];
  let nextId=state.nextId;
  inst.parcelContents.forEach((itemId,i)=>{slots[fresh.positions[i]]=makeInstance(itemId,'i'+nextId++,{source:inst.source,restrictions:[...inst.restrictions],stolen:inst.stolen,lineage:[inst.instanceId]});});
  return result({...state,nextId,boards:{...state.boards,[board.id]:{...board,slots}}},'unpack','拆包完成：'+inst.parcelContents.map(id=>items[id].name).join('、')+'。');
}
