// Presentation helpers only: no changes to publication, commission, or collection state.
import {journal,isRisky} from './world.js';
import {commission} from './shop-data.js';
import {items} from './data.js';

export function editions(state){
  return [...new Set(journal(state).filter(n=>n.published<=state.day).map(n=>n.published))].sort((a,b)=>a-b);
}
export function editionArticles(state,issue){
  return journal(state).filter(n=>n.published===issue&&n.published<=state.day);
}
export const articleKey=n=>n.published+':'+n.id;
export function unreadEditions(state,seen){
  return editions(state).filter(issue=>editionArticles(state,issue).some(n=>!seen.has(articleKey(n))));
}
export function initialEdition(state,seen){
  return unreadEditions(state,seen).at(-1)??editions(state).at(-1)??state.day;
}
export function issueNeighbor(state,issue,offset){
  const all=editions(state),index=all.indexOf(issue);
  return index<0?null:all[index+offset]??null;
}
export function commissionMatches(state,request=commission){
  return ['cabin','bag'].flatMap(boardId=>state.boards[boardId].slots.flatMap((i,index)=>
    i?.itemId===request.itemId&&(items[i.itemId].level??null)===request.level&&request.sources.includes(i.source)&&!i.locked&&!isRisky(i)
    ?[{boardId,index,instanceId:i.instanceId}]:[]));
}
