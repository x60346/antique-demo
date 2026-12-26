import {items} from './data.js';
import {at,discard,makeInstance} from './engine.js';
import {dayVisitors,legacyDayVisitors,drawVisitors,randomSeed,rememberVisitor,updateWorldDay,isRisky,flowLabel,demandBonus,adjustPort,queueSaleNews,pendingNewsCount,newsStock} from './world.js';
import {maps} from './game-data.js';
import {shopConfig,visitors,commission,commissions,commissionStatus} from './shop-data.js';

const invalid=(state,message)=>({kind:'invalid',state,message});
const result=(state,kind,message)=>({state,kind,message});
const onShip=state=>state.scene==='shop';
const ownedBoard=id=>id==='cabin'||id==='bag';
const visitKey=state=>state.day+':'+state.visitorIndex;
export const activeVisitor=state=>{
  const v=onShip(state)&&state.open?visitors[dayVisitors(state)[state.visitorIndex]]:null;
  return v?{...v,...v.visitVariants?.[(state.day-1)%shopConfig.daysPerStockCycle]}:null;
};
export const visitOffers=state=>{
  const v=activeVisitor(state);
  if(!v||v.role!=='賣家')return [];
  return [...v.stock[(state.day-1)%shopConfig.daysPerStockCycle],...newsStock(state,v.id)].map(o=>{
    // Keep legacy offer keys for split merchants so existing local saves cannot repurchase sold stock.
    const legacyId={'fishing-supplier':'retired-fisher','figure-seller':'artisan'}[v.id]??v.id;
    const offerId=state.day+':'+legacyDayVisitors(state).indexOf(legacyId)+':'+o.id;
    const instance=makeInstance(o.itemId,'offer:'+offerId,{source:v.id,profile:o.profile,restrictions:o.restrictions??[],stolen:!!o.stolen,...(o.contents?{parcelContents:[...o.contents]}:{}),memoryRead:!!state.offerReads?.[offerId]});
    return {...o,offerId,instance,sold:state.soldOffers.includes(offerId)};
  });
};
export const sourceName=source=>maps[source]?.name??visitors[source]?.name??(source==='tool-shop'?'常設工具店':source?'其他來源':'未記錄');
const depart=state=>({...state,commissionerSeen:state.commissionerSeen||activeVisitor(state)?.id==='commissioner',inquiries:{items:{},visits:{}}});
export function nextVisitor(state){
  if(!activeVisitor(state))return invalid(state,'目前沒有來客。');
  if(state.visitorIndex+1===dayVisitors(state).length)return result({...depart(state),open:false,visitorIndex:dayVisitors(state).length},'close','今日來客已結束。可整理貨物、補充工具或前往探索。');
  const visitorIndex=state.visitorIndex+1;
  return result(rememberVisitor({...depart(state),visitorIndex}),'visitor',visitors[dayVisitors(state)[visitorIndex]].name+'來到交易櫃檯。');
}
export function closeShop(state){
  if(!onShip(state)||!state.open)return invalid(state,'目前未營業。');
  return result({...depart(state),open:false,visitorIndex:dayVisitors(state).length},'close','已結束今日營業；未成交商品已由客人帶走。');
}
export function openShop(state){
  if(!onShip(state)||state.open)return invalid(state,'目前無法再次營業。');
  let next=updateWorldDay({...state,day:state.day+1,open:true,visitorIndex:0,soldOffers:[],offerReads:{},inquiries:{items:{},visits:{}}});
  if(next.scheduleSeed!==null){next={...next,scheduleSeed:next.scheduleSeed??randomSeed()};next={...next,visitorQueueDay:next.day,visitorQueue:drawVisitors(next)};}
  next=rememberVisitor(next);
  return result(next,'open','開始新一天的營業。');
}
export function quoteOffer(state,offerId,boardId,targetIndex=null){
  if(!activeVisitor(state)||!ownedBoard(boardId))return invalid(state,'目前沒有可交易的來客或庫存棋盤。');
  const offer=visitOffers(state).find(o=>o.offerId===offerId);
  if(!offer||offer.sold)return invalid(state,'這件商品已售出或客人已離開。');
  if(state.cash<offer.price)return invalid(state,'金錢不足，需要 '+offer.price+' 金錢。');
  const slots=state.boards[boardId].slots,index=targetIndex??slots.indexOf(null);
  if(targetIndex!==null&&(!Number.isInteger(index)||index<0||index>=slots.length||slots[index]!==null))return invalid(state,'請放入空格。');
  if(index<0)return invalid(state,'指定棋盤已滿，請先整理或改選另一個棋盤。');
  return {kind:'offer-quote',offerId,boardId,index,itemId:offer.itemId,price:offer.price,expectedCash:state.cash};
}
export function confirmOffer(state,quote){
  if(quote?.kind!=='offer-quote')return invalid(state,'沒有待確認的來客商品報價。');
  const fresh=quoteOffer(state,quote.offerId,quote.boardId,quote.index);
  if(fresh.kind!=='offer-quote'||fresh.index!==quote.index||fresh.price!==quote.price||state.cash!==quote.expectedCash)return invalid(state,'商品、金錢或庫存已改變，請重新報價。');
  const o=visitOffers(state).find(o=>o.offerId===fresh.offerId),v=activeVisitor(state);
  const board=state.boards[fresh.boardId],slots=[...board.slots];
  slots[fresh.index]=o.instance;
  const inquiryItems={...state.inquiries?.items};delete inquiryItems[o.instance.instanceId];
  return result({...state,inquiries:{...state.inquiries,items:inquiryItems,visits:state.inquiries?.visits??{}},cash:state.cash-fresh.price,nextId:state.nextId+1,soldOffers:[...state.soldOffers,o.offerId],boards:{...state.boards,[board.id]:{...board,slots}}},'buy','成交：購入'+items[o.itemId].name+'，支付 '+o.price+' 金錢。');
}
export function quoteSale(state,ref){
  const v=activeVisitor(state);
  if(!v||!ownedBoard(ref?.boardId))return invalid(state,'營業期間才能向來客出售船艙或背包物品。');
  if(v.role!=='買家')return invalid(state,'這位客人不收購商品。');
  const inst=at(state,ref);
  if(!inst)return invalid(state,'請先選取要販售的物品。');
  if(inst.locked)return invalid(state,'此物品不可出售。');
  const risky=isRisky(inst);
  if(risky&&v.inspection&&state.inspectionDone)return invalid(state,'此買家已表明稽查身分，不再收購受限物品。');
  if(risky&&!v.acceptRisk)return invalid(state,'此物品為'+flowLabel(inst)+'，這位客人不接受；請參考流通公告。');
  const base=v.prices[inst.itemId]??(risky&&v.acceptRisk?12:undefined);
  if(!Number.isFinite(base))return invalid(state,v.name+'目前不收購這件商品，請參考收購需求。');
  const price=(risky?base:Number.isFinite(inst.valueOverride)?inst.valueOverride:base)+demandBonus(state,v.id,inst.itemId)+(!risky&&v.preference?.items.includes(inst.itemId)&&inst.provenance===v.preference.provenance?v.preference.bonus:0);
  return {kind:'sale-quote',visitKey:visitKey(state),price,risky,flow:flowLabel(inst),ref:{...ref},itemId:inst.itemId,instanceId:inst.instanceId};
}
export function confirmSale(state,quote){
  if(quote?.kind!=='sale-quote')return invalid(state,'沒有待確認的販售報價。');
  const fresh=quoteSale(state,quote.ref);
  if(fresh.kind!=='sale-quote'||fresh.visitKey!==quote.visitKey||fresh.instanceId!==quote.instanceId||fresh.price!==quote.price||fresh.flow!==quote.flow)return invalid(state,'來客、物品或報價已改變，請重新報價。');
  const removed=discard(state,quote.ref);
  if(fresh.risky&&activeVisitor(state).inspection&&!state.inspectionDone){
    return {...result({...removed.state,inspectionDone:true,inspectionCount:state.inspectionCount+1},'inspection','便衣稽查：對方出示證件，確認該物品的流通狀態有問題。僅沒收當筆商品，未收款，其他貨物與金錢保留。'),confiscated:{itemId:fresh.itemId,ref:fresh.ref,flow:fresh.flow}};
  }
  if(fresh.risky&&activeVisitor(state).inspection)return invalid(state,'稽查已揭露，對方不再收購受限物品。');
  const inst=at(state,quote.ref);
  let next={...removed.state,cash:state.cash+fresh.price,sales:state.sales+1};
  if(inst.stolen)next=adjustPort(next,{security:-12});
  next=queueSaleNews(next,inst);
  const newsNotice=pendingNewsCount(next)>pendingNewsCount(state)?' 有交易後續消息將在再次營業（第 '+(state.day+1)+' 日）刊登。':'';
  return result(next,'sale','成交：販售 '+items[fresh.itemId].name+'，取得 '+fresh.price+' 金錢。'+(inst.stolen?' 港區治安下降。':'')+newsNotice);

}
const setCommissionStatus=(s,c,status)=>c.id===commission.id?{...s,commissionStatus:status}:{...s,commissionStatuses:{...s.commissionStatuses,[c.id]:status}};
export function acceptCommission(state,id=commission.id){
  const c=commissions.find(c=>c.id===id);
  if(!c||activeVisitor(state)?.id!==c.customerId||commissionStatus(state,id)!=='available')return invalid(state,'目前沒有可接受的委託。');
  return result(setCommissionStatus({...state,commissionerSeen:true},c,'accepted'),'commission','已接受「'+c.name+'」。');
}
export function quoteCommission(state,ref,id=commission.id,mode='ship'){
  const c=commissions.find(c=>c.id===id);
  if(!c||!onShip(state)||!['ship','handover'].includes(mode))return invalid(state,'請在船上交付委託。');
  const status=commissionStatus(state,id),inPerson=mode==='handover';
  if(inPerson){
    if(activeVisitor(state)?.id!==c.customerId||!['available','accepted'].includes(status)||ref?.boardId!=='bag')return invalid(state,'現場交貨需由委託人在場，並從背包選取物品。');
  }else if(status!=='accepted')return invalid(state,'請先接受委託，並回船寄件。');
  const inst=ownedBoard(ref?.boardId)?at(state,ref):null;
  if(!inst||inst.locked||isRisky(inst)||inst.itemId!==c.itemId||(items[inst.itemId].level??null)!==c.level)return invalid(state,'需求不符：需要'+items[c.itemId].name+'。');
  if(!c.sources.includes(inst.source))return invalid(state,'來源不符：需要從'+c.description+'取得。');
  return {kind:'commission-quote',commissionId:id,mode,visitKey:inPerson?visitKey(state):null,ref:{...ref},instanceId:inst.instanceId,price:c.price};
}
export function confirmCommission(state,quote){
  if(quote?.kind!=='commission-quote')return invalid(state,'沒有待確認的委託交付。');
  const c=commissions.find(c=>c.id===(quote.commissionId??commission.id));
  if(!c)return invalid(state,'委託不存在。');
  const fresh=quoteCommission(state,quote.ref,c.id,quote.mode??'ship');
  if(fresh.kind!=='commission-quote'||fresh.instanceId!==quote.instanceId||fresh.price!==quote.price||(fresh.mode==='handover'&&fresh.visitKey!==quote.visitKey))return invalid(state,'交付條件已改變，請重新確認。');
  const removed=discard(state,quote.ref);
  const souvenir=c.id===commission.id?{name:'收藏家的感謝明信片',icon:'✉️',note:'收藏家為尋回指定船模致謝。這是紀念物，不是販售庫存。'}:null;
  return result(adjustPort(setCommissionStatus({...removed.state,cash:state.cash+fresh.price,sales:state.sales+1,commissionerSeen:true,shipCollection:souvenir?[...state.shipCollection,souvenir]:state.shipCollection},c,'completed'),{economy:3}),'commission',(fresh.mode==='handover'?'交貨完成：「':'寄件完成：「')+c.name+'」，取得 '+fresh.price+' 金錢。');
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
