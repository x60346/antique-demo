import {at} from './engine.js';
import {isVisible,sceneCell,toolOfferInstance} from './game.js';
import {visitOffers} from './shop.js';
import {failedMessage,sceneMemories} from './memory-data.js';

export function readInventory(state,ref){
  if(!isVisible(state,ref))return {state,instance:null};
  const inst=at(state,ref);
  if(!inst)return {state,instance:null};
  if(inst.memoryRead)return {state,instance:inst};
  const instance={...inst,memoryRead:true};
  const board=state.boards[ref.boardId],slots=[...board.slots];slots[ref.index]=instance;
  return {state:{...state,boards:{...state.boards,[board.id]:{...board,slots}}},instance};
}
export function readOffer(state,offerId){
  const o=visitOffers(state).find(o=>o.offerId===offerId&&!o.sold);
  if(!o)return {state,instance:null};
  if(o.instance.memoryRead)return {state,instance:o.instance};
  return {state:{...state,offerReads:{...state.offerReads,[offerId]:true}},instance:{...o.instance,memoryRead:true}};
}
export function readToolOffer(state,itemId){
  const inst=toolOfferInstance(state,itemId);
  if(!inst)return {state,instance:null};
  if(inst.memoryRead)return {state,instance:inst};
  return {state:{...state,toolReads:{...state.toolReads,[inst.instanceId]:true}},instance:{...inst,memoryRead:true}};
}
export function readScene(state,ref){
  if(!isVisible(state,ref))return {state,instance:null};
  const cell=sceneCell(state,ref);
  if(!cell||!cell.id||!sceneMemories[cell.id])return {state,instance:null};
  const record=state.mapObjects[cell.id];
  const instance={memoryRead:true,memoryStatus:'success',memoryText:sceneMemories[cell.id]};
  if(record.memoryRead)return {state,instance};
  return {state:{...state,mapObjects:{...state.mapObjects,[cell.id]:{...record,memoryRead:true}}},instance};
}
export function memoryText(instance){
  if(!instance?.memoryRead)return null;
  if(instance.memoryStatus==='failed'||!instance.memoryText)return failedMessage;
  return instance.memoryText;
}
