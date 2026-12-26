import {items} from './data.js';
import {createState,makeInstance,valid,at,same,inspectDrop,drop,discard,used} from './engine.js';
import {economy,toolShop,maps,destinations} from './game-data.js';

import {initialWorld,mapAdditions,packingRequest,randomSeed,drawVisitors,rememberVisitor} from './world.js';

export {quoteSale,confirmSale} from './shop.js';

const invalid=(state,message)=>({kind:'invalid',state,message});
const result=(state,kind,message)=>({state,kind,message});
const isShop=state=>state.scene==='shop';
export const visibleBoards=state=>isShop(state)?['cabin','bag']:['explore','bag'];
export const isVisible=(state,ref)=>valid(state,ref)&&visibleBoards(state).includes(ref.boardId);
export const hasKnife=state=>['cabin','bag'].some(id=>state.boards[id].slots.some(x=>x?.itemId==='knife'));
export const bagHasKnife=state=>state.boards.bag.slots.some(x=>x?.itemId==='knife');
export const cashPrice=(state,itemId='knife')=>itemId==='knife'&&!hasKnife(state)&&state.cash<economy.knifePrice?0:toolShop.prices[itemId];
export const currentMap=state=>maps[state.mapId]??null;
export const mapUsed=(state,id)=>!!state.mapObjects?.[id]?.used;
export const nextMapId=state=>currentMap(state)?.next??null;
export const canAdvance=state=>!isShop(state)&&!state.packing&&!!currentMap(state)?.objects.some(obj=>obj.entrance&&mapUsed(state,obj.id));

export function newGame({seed=randomSeed(),legacy=false}={}){
  const state={scheduleSeed:legacy?null:seed,peopleHandbook:{},commissionerSeen:false,...createState('mvp'),...initialWorld(),scene:'shop',cash:economy.startingCash,visits:0,sales:0,packing:false,mapObjects:null,mapId:null,day:1,open:true,visitorIndex:0,soldOffers:[],offerReads:{},toolStock:{},toolReads:{},commissionStatus:'available',commissionStatuses:{},inquiries:{items:{},visits:{}}};
  return rememberVisitor(legacy?state:{...state,visitorQueueDay:1,visitorQueue:drawVisitors(state)});
}
export function sceneCell(state,ref){
  if(ref?.boardId!=='explore'||!state.boards.explore)return null;
  const map=currentMap(state),terrain=map?.terrain[ref.index];
  if(terrain&&(!terrain.revealBy||!mapUsed(state,terrain.revealBy)))return {...terrain,kind:'terrain'};
  const obj=map?.objects.find(x=>x.index===ref.index);
  if(!obj)return null;
  if(obj.requires&&!mapUsed(state,obj.requires))return {kind:'terrain',name:'昏暗區域',icon:'',type:'dark',description:'光線太暗，看不清裡頭的物件。',playerHint:'先使用火柴點亮煤油燈。'};
  const spent=mapUsed(state,obj.id);
  if(spent&&obj.entrance)return {...obj,kind:'entrance',spent:true,name:obj.usedName,icon:obj.usedIcon,description:obj.spentDescription};
  return {...obj,kind:'object',spent,name:spent?obj.usedName:obj.name,icon:spent?obj.usedIcon:obj.icon,description:spent?obj.spentDescription:obj.description};
}
function loadMap(state,mapId){
  const map=maps[mapId];let nextId=state.nextId;
  const slots=Array(map.cols*map.rows).fill(null);
  const initial={...map.initial,...mapAdditions(state,mapId)};
  // On the first and subsequent odd bay visits, a particular glass fragment replaces an ordinary one.
  if(mapId==='bay'&&state.visits%2===1)initial[6]='blueGlass';
  if(mapId==='warehouse'&&state.day>=2)initial[34]={itemId:'F1',stolen:true,observation:'幣袋附有一張已核對的失竊登記標籤。'};
  for(const [idx,entry] of Object.entries(initial)){
    const {itemId,...attrs}=typeof entry==='string'?{itemId:entry}:entry;
    slots[Number(idx)]=makeInstance(itemId,'i'+nextId++,{source:map.id,...attrs});
  }
  return {...state,nextId,scene:'explore',mapId,packing:false,giftRequest:null,
    boards:{...state.boards,explore:{id:'explore',name:map.name,cols:map.cols,rows:map.rows,scene:'explore',persistence:'temporary',slots}},
    mapObjects:Object.fromEntries(map.objects.map(obj=>[obj.id,{used:false}]))};
}
export function enterLocation(state,mapId){
  if(!isShop(state)||!destinations.includes(mapId))return invalid(state,'目前無法前往此地點。');
  if(mapId==='bay'&&!bagHasKnife(state))return invalid(state,'請先將小刀放入背包，再前往漁灣。');
  return result(loadMap({...state,visits:state.visits+1},mapId),'enter','抵達'+maps[mapId].name+'。可直接拾取散落物，或使用工具處理場景物件。');
}
export const enterBay=state=>enterLocation(state,'bay');
export function advanceMap(state){
  if(!canAdvance(state))return invalid(state,'入口尚未開放，或目前正處於打包階段。');
  const lost=used(state.boards.explore),mapId=nextMapId(state);
  return result(loadMap(state,mapId),'advance','已進入'+maps[mapId].name+'。'+(lost?'前一張地圖留下 '+lost+' 件物品，不再保留。':'前一張地圖不再保留。'));
}
export function setPacking(state,packing){
  if(isShop(state))return invalid(state,'請先前往探索地點。');
  return result({...state,packing,giftRequest:packing?packingRequest(state):state.giftRequest},'packing',packing?'打包中：整理棋盤，決定要帶回的物品。':'繼續探索。');
}
export function returnShip(state){
  if(isShop(state)||!state.packing)return invalid(state,'請先進入打包階段。');
  const lost=used(state.boards.explore);
  const {explore,...boards}=state.boards;
  return result({...state,scene:'shop',boards,mapObjects:null,mapId:null,packing:false,giftRequest:null},'return',lost?('已回船，留下 '+lost+' 件物品。背包內容與原船艙均已保留。'):'已回船。背包內容與原船艙均已保留。');
}
function dropSlots(state,obj){
  const board=state.boards.explore;
  const order=[...new Set([...obj.preferredSlots,...board.slots.keys()])];
  return order.filter(i=>i>=0&&i<board.slots.length&&!board.slots[i]&&!sceneCell(state,{boardId:'explore',index:i})).slice(0,obj.drops.length);
}
export function inspectGameDrop(state,from,to){
  if(!isVisible(state,from)||!isVisible(state,to)||same(from,to))return {kind:'invalid',message:'無效落點，物品留在原處。'};
  const actor=at(state,from),cell=sceneCell(state,to);
  if(!actor)return {kind:'invalid',message:'場景物件或空格不可移動。'};
  if(cell){
    if(actor.locked)return {kind:'invalid',message:'此物品已鎖定，不可操作。'};
    if(cell.kind==='terrain')return {kind:'invalid',message:cell.playerHint??'地形不可放置或拾取物品。'};
    if(cell.kind==='entrance')return {kind:'invalid',message:'入口不可放置物品；請點選入口前往。'};
    if(cell.spent)return {kind:'invalid',message:'此場景物件已處理，本趟不再產生物品。'};
    if(state.packing)return {kind:'invalid',message:'打包時只能整理物品；請先繼續探索。'};
    if(actor.itemId!==cell.tool)return {kind:'invalid',message:'需要'+items[cell.tool].name+'才能處理'+cell.name+'。'};
    if(dropSlots(state,cell).length<cell.drops.length)return {kind:'invalid',message:'地圖沒有足夠空格，請先整理地圖上的物品。'};
    return {kind:'interact',message:'使用'+items[cell.tool].name+'處理'+cell.name,object:cell};
  }
  return inspectDrop(state,from,to);
}
export function gameDrop(state,from,to){
  const check=inspectGameDrop(state,from,to);
  if(check.kind==='invalid')return {...check,state};
  if(check.kind!=='interact'){
    const outcome=drop(state,from,to);
    if(outcome.kind==='merge')outcome.state={...outcome.state,knownRecipes:[...new Set([...state.knownRecipes,outcome.output.itemId])]};
    return outcome;
  }
  const obj=check.object,board=state.boards.explore,slots=[...board.slots],positions=dropSlots(state,obj);
  let nextId=state.nextId;
  obj.drops.forEach((id,i)=>{slots[positions[i]]=makeInstance(id,'i'+nextId++,{source:state.mapId});});
  return result({...state,nextId,boards:{...state.boards,explore:{...board,slots}},
    knownInteractions:[...new Set([...state.knownInteractions,obj.id])],mapObjects:{...state.mapObjects,[obj.id]:{...state.mapObjects[obj.id],used:true}}},'interact',obj.result);
}
export function gameDiscard(state,ref){
  if(!isVisible(state,ref))return invalid(state,'目前無法取用此棋盤。');
  return discard(state,ref);
}
export function toolOfferInstance(state,itemId){
  if(!isShop(state)||!Object.hasOwn(toolShop.prices,itemId))return null;
  const instanceId='tool:'+itemId+':'+(state.toolStock?.[itemId]??0);
  return makeInstance(itemId,instanceId,{source:toolShop.id,memoryRead:!!state.toolReads?.[instanceId]});
}
export function quoteBuy(state,boardId,itemId='knife',targetIndex=null){
  if(!isShop(state)||!['cabin','bag'].includes(boardId))return invalid(state,'只能在開店時購買工具。');
  const price=cashPrice(state,itemId),slots=state.boards[boardId].slots,index=targetIndex??slots.indexOf(null);
  if(targetIndex!==null&&(!Number.isInteger(index)||index<0||index>=slots.length||slots[index]!==null))return invalid(state,'請放入空格。');
  if(!Number.isFinite(price))return invalid(state,'工具店沒有販售此物品。');
  if(state.cash<price)return invalid(state,'金錢不足。');
  if(index<0)return invalid(state,'指定棋盤已滿，請整理貨物或改選另一個棋盤。');
  return {kind:'buy-quote',price,boardId,index,itemId,instanceId:toolOfferInstance(state,itemId).instanceId,expectedCash:state.cash};
}
export function confirmBuy(state,quote){
  if(quote?.kind!=='buy-quote')return invalid(state,'沒有待確認的購入報價。');
  const fresh=quoteBuy(state,quote.boardId,quote.itemId,quote.index);
  if(fresh.kind!=='buy-quote'||fresh.index!==quote.index||fresh.price!==quote.price||fresh.instanceId!==quote.instanceId||state.cash!==quote.expectedCash)return invalid(state,'金錢或庫存已改變，請重新報價。');
  const board=state.boards[quote.boardId],slots=[...board.slots];
  slots[quote.index]=toolOfferInstance(state,fresh.itemId);
  return result({...state,cash:state.cash-quote.price,nextId:state.nextId+1,toolStock:{...state.toolStock,[fresh.itemId]:(state.toolStock?.[fresh.itemId]??0)+1},boards:{...state.boards,[quote.boardId]:{...board,slots}}},'buy',quote.price===0?'已領取基本工具補給。':'成交：購入'+items[quote.itemId].name+'，支付 '+quote.price+' 金錢。');
}

// Quick transfer only occupies a genuine free slot. Never merge, swap or interact.
export function quickTransfer(state,from){
  const item=at(state,from);
  if(!isVisible(state,from)||!item||item.locked)return invalid(state,'這件物品無法移動。');
  const boardId=visibleBoards(state).find(id=>id!==from.boardId);
  if(!boardId)return invalid(state,'沒有可移入的棋盤。');
  const index=state.boards[boardId].slots.findIndex((i,index)=>!i&&!sceneCell(state,{boardId,index}));
  if(index<0)return invalid(state,'另一個棋盤已滿。');
  const outcome=gameDrop(state,from,{boardId,index});
  return {...outcome,message:outcome.kind==='move'?'已移至'+state.boards[boardId].name+'。':outcome.message};
}


// One-click purchases choose a sensible default, never overwrite an item.
export function defaultPurchaseBoard(state,kind){
  if(!isShop(state))return null;
  const order=kind==='tool'?['bag','cabin']:['cabin','bag'];
  return order.find(id=>state.boards[id].slots.includes(null))??null;
}
