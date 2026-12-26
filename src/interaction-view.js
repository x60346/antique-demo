// Presentation-only helpers: never execute a drop or edit game state.
import {at} from './engine.js';
import {sceneCell} from './game.js';
import {items} from './data.js';

export function changedSlots(before,after){
  const refs=[];
  for(const [boardId,board] of Object.entries(after.boards)){
    for(let index=0;index<board.slots.length;index++){
      const current=board.slots[index];
      if(current&&current.instanceId!==before.boards[boardId]?.slots[index]?.instanceId)
        refs.push({boardId,index});
    }
  }
  return refs;
}
export function dropPresentation(state,from,to,result){
  const actor=at(state,from)?.itemId,target=at(state,to)?.itemId;
  if(result.kind==='merge')return {kind:'merge',actor,target,output:result.recipe.output,label:'合成 '+items[result.recipe.output].name};
  if(result.kind==='interact')return {kind:'interact',actor,label:'使用'+items[actor].name};
  if(result.kind==='move'||result.kind==='swap')return {kind:result.kind,label:result.kind==='move'?'移動':'交換'};
  const cell=sceneCell(state,to);
  const required=cell?.tool&&!cell.spent&&actor!==cell.tool&&result.message.startsWith('需要')?cell.tool:null;
  return {kind:'invalid',required,label:required?'需要'+items[required].name:result.message.replace(/，物品留在原處。$|。$/,'')};
}
