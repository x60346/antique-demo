import {items,boardConfig,fixtures,getRecipe} from './data.js';
import {memoryProfile} from './memory-data.js';

export function makeInstance(itemId,instanceId,overrides={}) {
  if(!items[itemId]) throw new Error('Unknown item');
  return {instanceId,itemId,...memoryProfile(itemId,instanceId,overrides),source:null,sourceHistory:[],restrictions:[],stolen:false,locked:false,lineage:[],...overrides};
}
export function createState(fixture='standard') {
  let nextId=1;
  const boards=Object.fromEntries(Object.entries(boardConfig).map(([id,cfg])=>[id,{...cfg,slots:Array.from({length:cfg.cols*cfg.rows},(_,i)=>{
    const itemId=fixtures[fixture]?.[id]?.[i];
    return itemId ? makeInstance(itemId,'i'+nextId++):null;
  })}]));
  return {boards,nextId,fixture};
}
export function valid(state,ref) {
  return !!ref&&Object.hasOwn(state.boards,ref.boardId)&&Number.isInteger(ref.index)&&ref.index>=0&&ref.index<state.boards[ref.boardId].slots.length;
}
export const at=(state,ref)=>valid(state,ref)?state.boards[ref.boardId].slots[ref.index]:null;
export const same=(a,b)=>!!a&&!!b&&a.boardId===b.boardId&&a.index===b.index;

export function inspectDrop(state,from,to) {
  const a=at(state,from),b=at(state,to);
  if(!a||!valid(state,to)||same(from,to)) return {kind:'invalid',message:'無效落點，物品留在原處。'};
  if(a.locked||b?.locked) return {kind:'invalid',message:'此物品已鎖定，不可操作。'};
  if(!b) return {kind:'move',message:'移動物品'};
  const r=getRecipe(a.itemId,b.itemId);
  if(r&&!items[a.itemId].junk&&!items[b.itemId].junk) return {kind:'merge',recipe:r,message:'合成：'+items[r.output].name};
  if(a.itemId===b.itemId) return {kind:'invalid',message:items[a.itemId].junk?'小垃圾不參與合成。':items[a.itemId].tool?'沒有適用的工具合成配方。':'沒有適用配方，已達普通合成終點。'};
  return {kind:'swap',message:'不符合配方，交換位置'};
}
function withSlots(state,from,to,first,second,nextId=state.nextId) {
  const boards={...state.boards};
  for(const id of new Set([from.boardId,to.boardId])) boards[id]={...boards[id],slots:[...boards[id].slots]};
  boards[from.boardId].slots[from.index]=first;
  boards[to.boardId].slots[to.index]=second;
  return {...state,boards,nextId};
}
export function drop(state,from,to) {
  const result=inspectDrop(state,from,to);
  if(result.kind==='invalid') return {...result,state};
  const a=at(state,from),b=at(state,to);
  if(result.kind==='merge'){
    // Newly assembled object gets a fixed generic assembly memory; old fragments are not inherited. Restrictions remain.
    const output=makeInstance(result.recipe.output,'i'+state.nextId,{
      stolen:a.stolen||b.stolen,
      restrictions:[...new Set([...a.restrictions,...b.restrictions])],
      authenticity:a.authenticity==='fake'||b.authenticity==='fake'?'fake':'unknown',
      sourceHistory:[...new Set([a.source,b.source,...a.sourceHistory,...b.sourceHistory].filter(Boolean))],
      lineage:[a.instanceId,b.instanceId,...a.lineage,...b.lineage],
    });
    return {...result,state:withSlots(state,from,to,null,output,state.nextId+1),output};
  }
  return {...result,state:withSlots(state,from,to,b,a)};
}
export function discard(state,from) {
  const a=at(state,from);
  if(!a||a.locked) return {kind:'invalid',message:'無法丟棄此物品。',state};
  const board=state.boards[from.boardId],slots=[...board.slots];
  slots[from.index]=null;
  return {kind:'discard',message:'已丟棄 '+items[a.itemId].name+'，未獲得報酬。',state:{...state,boards:{...state.boards,[from.boardId]:{...board,slots}}}};
}
export const used=board=>board.slots.filter(Boolean).length;
