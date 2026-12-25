import {bagHasKnife,hasKnife,canAdvance} from './game.js';
import {activeVisitor} from './shop.js';
import {used} from './engine.js';
// Advice follows the actual situation rather than requiring a rigid tutorial path.
export function guideFor(s){
  const bag=s.boards.bag.slots;
  if(s.scene==='explore'){
    if(s.packing)return {title:'準備回船',text:'想帶回的物品留在背包。地圖上的其他物品會留在原地；整理好再返回船上。',target:'scene-primary'};
    if(s.mapId==='bay'&&!s.mapObjects['abandoned-net']?.used&&bagHasKnife(s))return {title:'用工具探索',text:'將背包的小刀拖到廢棄漁網。工具不會消耗，處理後可拾取掉落物。',target:'net'};
    if(!used(s.boards.bag)&&used(s.boards.explore))return {title:'拾取貨物',text:'將地圖上的物品拖入背包的空格。',target:'bag'};
    if(canAdvance(s))return {title:'入口已開放',text:'先把需要的物品放進背包，再進入下一張地圖；前一張地圖不會保留。也可以直接打包回船。',target:'scene-entrance'};
    if(used(s.boards.bag)===s.boards.bag.slots.length)return {title:'背包已滿',text:'可在地圖上合成、交換或取捨物品。保留工具與想帶回的貨物，再開始打包。',target:'scene-primary'};
    return {title:'挑選想帶回的貨物',text:'地圖上可拾取的物品有金色邊框，場景障礙需要指定工具。有收穫時就能開始打包。',target:'scene-primary'};
  }
  const inventory=[...s.boards.cabin.slots,...bag].filter(Boolean);
  if(s.visits===0&&!s.knownRecipes.includes('A2')&&inventory.filter(i=>i.itemId==='A1').length>=2)return {title:'第一步：整理古物',text:'把兩件小人偶合成地方人物組。將其中一件拖曳到另一件上。',target:'merge'};
  if(!hasKnife(s)&&!s.visits)return {title:'準備探索工具',text:'到常設工具店買小刀，放入背包。金錢不足可領取替代小刀，也能直接探索私人貨倉。',target:'tool-toggle'};
  if(!bagHasKnife(s)&&hasKnife(s)&&!s.visits)return {title:'把小刀放進背包',text:'船艙的貨物不會跟著你前往探索。將小刀移至背包再出發。',target:'bag'};
  if(!s.visits)return {title:'前往漁灣',text:'帶小刀前往沿岸漁灣，尋找可販售的舊貨。私人貨倉也不需工具即可進入。',target:'scene-primary'};
  if(!s.sales&&activeVisitor(s)?.role==='賣家')return {title:'目前是賣家',text:'可查看對方帶來的商品；若要販售自己的貨物，按下一位來客尋找買家。',target:'next-visitor'};
  if(!s.sales&&activeVisitor(s))return {title:'向客人販售貨物',text:'點選背包或船艙的物品，查看交易櫃檯的報價。若這位客人不收，便換下一位來客。',target:'sell'};
  if(!s.open)return {title:'開始下一日',text:'整理貨物或補充工具後，再次營業會迎來新客人與地方消息。',target:'shop-day'};
  if(inventory.some(i=>!i.memoryRead))return {title:'看看物品的記憶',text:'開啟讀取模式即記下當前場景的記憶。移到物品可查看線索，退出後再決定如何交易。',target:'read-toggle'};
  if(s.day===1)return {title:'自由經營',text:'探索、合成與交易都能增加收益。結束營業再開店，晚星日報會刊登新消息。',target:'shop-day'};
  return {title:'自由經營',text:'看看晚星日報與客人需求，挑選下一趟探索的目標。罐罐也可能對特別的收藏感興趣。',target:'newspaper'};
}
