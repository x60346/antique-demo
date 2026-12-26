import {items,recipes} from './data.js';

// Build the book from the same recipes as the merge engine. Ordinary routes
// are public; unrevealed cross recipes expose only a generic empty entry.
const titles={A:'人偶',B:'船模',R:'麻繩',C:'彩陶',D:'港市印刷品',F:'古錢幣'};
export function recipeBook(knownRecipes=[]){
 const ordinary=recipes.filter(r=>r.type==='ordinary');
 const series=[...new Set(ordinary.map(r=>items[r.output].series))];
 const chains=series.map(id=>{
  const steps=ordinary.filter(r=>items[r.output].series===id).sort((a,b)=>items[a.output].level-items[b.output].level);
  return {id,title:titles[id]??items[steps[0].inputs[0]].name,nodes:[steps[0].inputs[0],...steps.map(r=>r.output)]};
 });
 const cross=recipes.filter(r=>r.type==='cross');
 return {chains,cross:cross.filter(r=>knownRecipes.includes(r.output)),unknown:cross.filter(r=>!knownRecipes.includes(r.output)).length};
}
