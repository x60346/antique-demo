import {itemName,items,recipes} from './data.js';
import {at,same,used} from './engine.js';
import {toolShop,maps} from './game-data.js';
import {newGame,visibleBoards,sceneCell,gameDrop,inspectGameDrop,gameDiscard,enterBay,enterLocation,currentMap,nextMapId,canAdvance,advanceMap,setPacking,returnShip,cashPrice,quoteBuy,confirmBuy,quoteSale,confirmSale,bagHasKnife,toolOfferInstance} from './game.js';

import {commission} from './shop-data.js';
import {activeVisitor,visitOffers,sourceName,nextVisitor,closeShop,openShop,quoteOffer,confirmOffer,acceptCommission,quoteCommission,confirmCommission,quoteUnpack,confirmUnpack} from './shop.js';

import {readInventory,readOffer,readToolOffer,readScene,readVisibleMemories,memoryText} from './memory.js';
import {journal,flowLabel,isRisky,dayVisitors,currentHint,eligibleGift,quoteGift,confirmGift,packingGiftLocation,availableGifts,pendingNewsCount} from './world.js';
import {sceneMemories} from './memory-data.js';
import {storeSave,loadSave,clearSave} from './save.js';
import {guideFor} from './guide.js';

const $=id=>document.getElementById(id);
let state=newGame(), selected=null, hover=null, pointer=null, targetRef=null, confirmation=null, toolsOpen=false, chatKey=null, reading=false, lastRead=null, guideHidden=false;
let newsSeenDay=0;
let startupMessage='';
try{const saved=loadSave(localStorage);state=saved.state;toolsOpen=saved.ui.toolsOpen;guideHidden=saved.ui.guideHidden;startupMessage='已載入上次手動儲存的進度。';}catch(e){if(e.message!=='尚無本機存檔。')startupMessage='無法自動載入存檔：'+e.message;}
const coords=el=>el?.closest('.slot')?{boardId:el.closest('.slot').dataset.boardId,index:Number(el.closest('.slot').dataset.index)}:null;
const slotEl=ref=>ref?document.querySelector(`.slot[data-board-id="${ref.boardId}"][data-index="${ref.index}"]`):null;
const label=ref=>state.boards[ref.boardId].name+' '+(ref.index+1)+' 格';
function notify(message,kind='info'){
  $('feedback').className='feedback '+kind;
  $('message').textContent=message;
  $('feedback').firstElementChild.textContent=kind==='success'?'✓':kind==='error'?'!':'●';
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function flowTag(inst){
  return '<span class="flow-tag '+(isRisky(inst)?'risk':'')+'">'+flowLabel(inst)+'</span>';
}
function memoryDetails(inst){
  const fragment=memoryText(inst);
  return (inst.observation?'<p class="observation"><b>實物觀察：</b>'+esc(inst.observation)+'</p>':'')+
    (fragment?'<div class="memory-record"><strong>已讀取的記憶</strong><p>'+esc(fragment)+'</p><p class="assessment"><b>比對線索：</b>'+esc(inst.assessment??'仍需其他證據。')+'</p></div>':'');
}
function memoryDisplay(name,inst){
  $('read-title').textContent=name;
  $('read-text').textContent=inst?memoryText(inst):'沒有可讀取的物件記憶。';
  $('read-note').textContent=inst?.memoryStatus==='failed'?'讀取失敗｜此個體的結果固定，退出後仍可查看。':inst?.memoryStatus==='partial'?'交錯片段｜未拆貨包的內容仍未知。':'記憶是片段，不是鑑定結論。退出後可查看並比對線索。';
}
function inspectBoard(ref){
  if(!reading||!ref)return;
  const inst=at(state,ref),cell=sceneCell(state,ref);
  if(!inst&&!cell)return;
  const result=inst?readInventory(state,ref):readScene(state,ref);
  state=result.state;lastRead={kind:'board',ref};
  memoryDisplay(inst?itemName(inst):cell.name,result.instance);
  if(result.instance)slotEl(ref)?.classList.add('memory-seen');
}
function inspectOffer(id){
  if(!reading||toolsOpen)return;
  const o=visitOffers(state).find(o=>o.offerId===id&&!o.sold);if(!o)return;
  const result=readOffer(state,id);state=result.state;lastRead={kind:'offer',id};
  memoryDisplay(items[o.itemId].name+'（尚未購入）',result.instance);
  document.querySelectorAll('[data-offer-card]').forEach(el=>{if(el.dataset.offerCard===id)el.classList.add('memory-seen')});
}
function inspectTool(){
  if(!reading||!toolsOpen)return;
  const id=$('product').value,result=readToolOffer(state,id);
  if(!result.instance)return;
  state=result.state;lastRead={kind:'tool',id};
  memoryDisplay(items[id].name+'（尚未購入）',result.instance);
}
function lockReadingControls(){
  // Retain the original disabled state of every control, while still allowing
  // focus/hover/taps on the boards and non-inventory offer cards.
  const selector='.scene-props button, .scene-actions button:not(#read-toggle), #trade button, #trade select:not(#product), .detail-actions button, #hint, #collection, #gift-open, #gift-locate, #menu-open';
  for(const el of document.querySelectorAll(selector)){
    if(reading){if(!el.disabled){el.dataset.readPaused='1';el.disabled=true;}}
    else if(el.dataset.readPaused){el.disabled=false;delete el.dataset.readPaused;}
  }
}
function setReading(value){
  if(reading===value||$('confirm').open||pointer?.dragging)return;
  // Clear old pause flags before regenerating controls so normal disabled states
  // (sold stock, missing selection, etc.) are recomputed, not accidentally revived.
  if(!value){reading=false;lockReadingControls();}
  else {reading=true;lastRead=null;state=readVisibleMemories(state,{toolsOpen});}
  selected=null;hover=null;
  document.body.classList.toggle('reading',reading);
  $('read-panel').hidden=!reading;$('read-toggle').setAttribute('aria-pressed',String(reading));
  $('read-toggle').textContent=reading?'退出讀取模式':'讀取模式';
  if(reading){
    $('read-title').textContent='目前場景已讀取';
    $('read-text').textContent='已記錄目前場景所有可讀取物品的結果。移到物品上，或點選物品，即可查看記憶。';
    $('read-note').textContent='讀取期間暫停整理、交易與探索操作。記憶只是片段，退出後可比對線索。';
  }else if(lastRead?.kind==='board')hover=lastRead.ref;
  renderBoards();lockReadingControls();
  notify(reading?'記憶視界已開啟，當前場景的記憶已記錄。':'返回普通模式，已讀取的片段保留在物品說明。');
}
function renderShopProduct(){
  const product=$('product').value,price=cashPrice(state,product);
  $('buy-description').textContent=price===0?'缺少小刀且貨款不足，可免費領取一把替代工具。':items[product].name+' · '+price+' 貨款（工具不耗損）';
  $('buy').textContent=price===0?'領取替代小刀':'購入';
  const inst=toolOfferInstance(state,product);
  $('tool-item').innerHTML=inst?'<strong>'+items[product].icon+' '+items[product].name+'</strong><p>'+items[product].description+'</p>'+(!reading?memoryDetails(inst):'<p>移到此處或點選查看這件工具的記憶。</p>'):'';

}
function renderShop(){
  const v=activeVisitor(state);
  $('day-status').textContent='馬賽港 · 第 '+state.day+' 日';
  $('visitor-status').textContent=v?'來客 '+(state.visitorIndex+1)+' / '+dayVisitors(state).length:'已打烊';
  $('next-visitor').hidden=!v;
  $('next-visitor').textContent=state.visitorIndex===dayVisitors(state).length-1?'送走最後一位來客':'下一位來客';
  $('shop-day').textContent=state.open?'結束營業':'再次營業';
  $('tool-toggle').setAttribute('aria-expanded',String(toolsOpen));
  $('tool-toggle').textContent=toolsOpen?'返回交易櫃檯':'🔧 常設工具店';
  $('tools-panel').hidden=!toolsOpen;
  $('visitor-panel').hidden=!v||toolsOpen;
  $('trade').classList.toggle('tool-visit',toolsOpen);
  $('trade').classList.toggle('shop-closed',!v&&!toolsOpen);
  $('scene-tools').setAttribute('aria-expanded',String(toolsOpen));
  $('scene-tools').innerHTML=toolsOpen?'↩ 返回櫃檯':'<span aria-hidden="true">⚒</span> 工具店';
  $('scene-tools').setAttribute('aria-label',toolsOpen?'返回交易櫃檯':'前往常設工具店');
  $('shop-day').dataset.open=String(state.open);
  $('closed-shop').hidden=!!v||toolsOpen;
  if(v){
    document.querySelector('.sale-section').hidden=v.role!=='買家';
    document.querySelector('.offer-section').hidden=v.role!=='賣家';
    $('visitor-icon').textContent=v.icon;
    const portraits={'secondhand':'secondhand-v1.webp','retired-fisher':'retired-fisher-v1.webp'};
    const portrait=portraits[v.id];
    const portraitRoot=$('visitor-portrait');
    portraitRoot.innerHTML=portrait?'<img alt="" src="'+new URL('./art/'+portrait,import.meta.url).href+'">':'<span class="placeholder-portrait">'+v.icon+'</span>';
    portraitRoot.classList.toggle('has-art',!!portrait);
    $('buyer-name').textContent=v.name;
    $('buyer-role').textContent=v.role;
    $('buyer-dialogue').textContent=v.inspection&&state.inspectionDone?'查緝身分已揭露。普通合法貨品仍可正常交易。':v.dialogue;
    $('buyer-demand').textContent=v.demand;
    $('offers').innerHTML=visitOffers(state).map(o=>{
      const item=items[o.itemId];
      return '<article class="offer '+(o.instance.memoryRead?'memory-seen':'')+'" data-offer-card="'+o.offerId+'" tabindex="0" aria-label="查看 '+item.name+(item.level?' 等級 '+item.level:'')+' '+o.price+' 貨款"><span class="offer-icon" aria-hidden="true">'+item.icon+(item.level?'<span class="offer-level">'+item.level+'</span>':'')+'</span><div><strong>'+item.name+'</strong>'+flowTag(o.instance)+'<span class="offer-meta">'+(o.contents?'整包 · ':'')+o.price+' 貨款</span><span class="offer-info">'+item.description+'</span>'+(!o.sold&&!reading?'<details class="offer-more"><summary>查看線索</summary><p>'+esc(item.description)+'</p>'+memoryDetails(o.instance)+'</details>':'')+'</div><button class="secondary" data-offer="'+o.offerId+'" '+(o.sold?'disabled':'')+'>'+ (o.sold?'已成交':'詢價購入')+'</button></article>';
    }).join('')||'<p class="muted small">這位客人只收購貨物。</p>';
    const key=state.day+':'+state.visitorIndex;
    if(chatKey!==key){
      chatKey=key;
      $('chat-topic').innerHTML=Object.keys(v.chats).map(t=>'<option>'+t+'</option>').join('');
      $('chat-reply').textContent='';
    }
  }
  const status=state.commissionStatus,collector=!!v&&v.id===commission.customerId;
  const commissionPanel=$('commission-panel');
  if(v&&commissionPanel.parentElement!==document.querySelector('.visitor-grid'))document.querySelector('.visitor-grid').append(commissionPanel);
  else if(!v&&commissionPanel.parentElement!==$('trade'))$('trade').append(commissionPanel);
  $('commission-panel').hidden=toolsOpen||(!collector&&status==='available');
  $('commission-description').textContent=commission.description;
  $('commission-state').textContent=status==='completed'?'已完成':status==='accepted'?(collector?'已接受｜選取符合條件物品後交付。':'已接受｜等收藏家再次來訪即可交付。'):'可接受｜無試作期限。';
  $('accept-commission').hidden=!collector||status!=='available';
  $('deliver-commission').hidden=!collector||status!=='accepted';
}
function renderContext(){
  const shop=state.scene==='shop',map=currentMap(state),next=nextMapId(state);
  $('game-layout').classList.toggle('exploration-layout',!shop);
  document.body.classList.toggle('exploring',!shop);
  document.body.classList.toggle('shop-scene',shop);
  const companion=document.querySelector('.companion');
  if(shop&&companion.parentElement!==$('scene-companion'))$('scene-companion').append(companion);
  else if(!shop&&companion.parentElement!==document.querySelector('.game-bottom'))document.querySelector('.game-bottom').insertBefore(companion,$('feedback'));
  $('menu-collection').hidden=!shop;
  $('cash').textContent=state.cash;
  $('trade').hidden=!shop;
  $('tool-toggle').hidden=!shop;
  $('explore-note').hidden=shop;
  $('scene-title').textContent=shop?(state.open?'開店｜船上交易':'打烊｜船上整理'):(state.packing?'打包｜':'探索｜')+map.name;
  $('scene-hint').textContent=shop
    ?'迎接來客，或整理貨物、補充工具後前往探索。'
    :(state.packing?'整理並決定要帶回的物品；回船後地圖不保留。':'將工具拖到場景物件；拖曳散落物至背包。');
  $('scene-primary').textContent=shop?'前往沿岸漁灣':state.packing?'確認返回船上':'開始打包';
  $('scene-secondary').hidden=!shop&&!state.packing;
  $('scene-secondary').textContent=shop?'前往私人貨倉':'繼續探索';
  $('next-map').hidden=shop||!next;
  $('next-map').disabled=!canAdvance(state);
  $('next-map').textContent=next?'前往'+maps[next].name:'';
  renderShopProduct();
  if(shop)renderShop();
  const remaining=state.boards.explore?used(state.boards.explore):0,free=state.boards.bag.slots.length-used(state.boards.bag);
  $('explore-note').textContent=state.packing?'打包中｜背包剩 '+free+' 格，地圖有 '+remaining+' 件物品。回船前可整理、合成或取捨。':next?(canAdvance(state)?'入口已開放｜可先整理貨物，再前往'+maps[next].name+'；不可回到前一張圖。':'入口尚未開放｜用小斧頭清除木料或木板障礙。'):'內部探索｜完成後可開始打包並回船。';
  renderWorld();renderGuide();
  $('progress').textContent='探索造訪 '+state.visits+' 次 · 已完成 '+state.sales+' 筆販售';
}
function renderWorld(){
  $('port-values').textContent='治安 '+state.port.security+'｜經濟 '+state.port.economy+'｜現代化 '+state.port.modernization;
  $('port-news-values').textContent=$('port-values').textContent;
  const pending=pendingNewsCount(state);
  $('port-update').textContent='第 '+state.day+' 日｜'+journal(state).filter(n=>n.published===state.day).length+' 則新報導'+(pending?'｜'+pending+' 則待隔日刊登':'');
  $('scene-news').querySelector('.paper-dot').hidden=newsSeenDay===state.day||!journal(state).some(n=>n.published===state.day);
  $('newspaper').textContent=pending?'📰 晚星日報（有待刊消息）':'📰 晚星日報';
  $('collection').hidden=state.scene!=='shop';
  const request=state.packing&&state.giftRequest;
  const loc=packingGiftLocation(state),gifts=availableGifts(state),onShip=state.scene==='shop';
  $('gift-open').hidden=!onShip;
  $('gift-open').textContent='送給罐罐'+(gifts.length?'（'+gifts.length+' 件可送）':'');
  $('gift-locate').hidden=!loc;
  $('gift-locate').textContent=loc?.boardId==='bag'?'查看背包物品':'查看地圖物品';
  const requestedName=request?(request.name??items[request.itemId].name):'';
  $('companion-message').textContent=request
    ?loc?.boardId==='bag'?'「'+requestedName+'已經在背包啦！回船再決定要不要送我。」（已打包）'
    :loc?.boardId==='explore'?'「欸，那個'+requestedName+'！可以帶回船上給我嗎？」（金色高亮處，尚未打包）'
    :'「那件'+requestedName+'已不在這裡了，這次就算了。」'
    :onShip&&gifts.length?'「有東西要送我嗎？」點選「送給罐罐」就能挑選。':onShip?'有東西要送我嗎？':'有什麼要我看看嗎？';
  $('hint').hidden=!!request;
  $('recipes').innerHTML=recipes.map(r=>{
    const known=r.type!=='cross'||state.knownRecipes.includes(r.output);
    return known?`<div class="recipe"><span>${r.inputs.map(id=>items[id].name).join(' ＋ ')}</span><b>→</b><span class="result ${r.type==='cross'?'cross':''}">${items[r.output].name}${r.type==='cross'?'（跨系列）':''}</span></div>`:'<div class="recipe"><span>未發現的跨系列配方</span><b>→</b><span>？</span></div>';
  }).join('');
}
function renderNews(){
  const issue=Number($('news-issue').value);
  const list=journal(state).filter(n=>n.published===issue);
  const pending=pendingNewsCount(state);
  $('news-pending').hidden=issue!==state.day||!pending;
  $('news-pending').textContent='本日有 '+pending+' 則交易後續消息等待刊登。結束營業後再次營業，即可閱讀第 '+(state.day+1)+' 日的新報導。';
  $('news-articles').innerHTML=list.map(n=>`<article class="news-article"><small>${esc(n.category)} · ${n.category==='交易後續'?'後續消息':n.end==null?'持續':'至第 '+n.end+' 日'} · ${n.category==='交易後續'?'已刊登':n.end!=null&&n.end<state.day?'已結束':'有效'}</small><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p><p class="news-effect">${esc(n.effect)}</p></article>`).join('')||'<p>本日沒有新報導；可回查以往期數。</p>';
}
$('newspaper').addEventListener('click',()=>{
  newsSeenDay=state.day;$('scene-news').querySelector('.paper-dot').hidden=true;
  $('news-issue').innerHTML=Array.from({length:state.day},(_,i)=>'<option value="'+(i+1)+'">第 '+(i+1)+' 日'+(i+1===state.day?'（本日）':'')+'</option>').reverse().join('');
  renderNews();$('news-dialog').showModal();
});
$('news-issue').addEventListener('change',renderNews);
function openGiftChooser(){
  if(reading||state.scene!=='shop')return;
  const list=availableGifts(state);
  $('gift-options').innerHTML=list.map(r=>'<button class="gift-option" data-gift-board="'+r.boardId+'" data-gift-index="'+r.index+'"><span class="gift-option-icon">'+items[r.itemId].icon+'</span><span><strong>'+esc(r.name??items[r.itemId].name)+'</strong><small>'+esc(label(r))+'</small></span><span class="gift-option-action">選擇</span></button>').join('')||'<p>目前船艙及背包沒有罐罐可收的贈禮。探索時留意罐罐感興趣的物品；同品項已送過的話，就可以留存或販售。</p>';
  $('gift-dialog').showModal();
}
$('gift-open').addEventListener('click',openGiftChooser);
$('collection-gift').addEventListener('click',()=>{$('collection-dialog').close();openGiftChooser();});
$('gift-options').addEventListener('click',e=>{
  const el=e.target.closest('[data-gift-board]');if(!el)return;
  const ref={boardId:el.dataset.giftBoard,index:Number(el.dataset.giftIndex)};
  $('gift-dialog').close();requestGift(ref);
});
$('gift-locate').addEventListener('click',()=>{
  const loc=packingGiftLocation(state),el=slotEl(loc);if(!el)return;
  el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true});
});
$('collection').addEventListener('click',()=>{
  const room=state.roomCollection.map(c=>'<article class="display-object"><span>'+items[c.itemId].icon+'</span><strong>'+esc(c.name)+'</strong></article>').join('');
  const ship=state.shipCollection.map(c=>'<details class="display-object"><summary>'+esc(c.icon)+' '+esc(c.name)+'</summary><p>'+esc(c.note)+'</p></details>').join('');
  $('collection-content').innerHTML='<section><h3>罐罐的空間</h3><div class="jar-display">'+(state.outfit?'🧢':'')+'🏺</div><p>好感度：'+state.affection+' · 裝扮：'+esc(state.outfit??'原本的樣子')+'</p><div class="display-grid">'+(room||'<p>目前沒有收藏。</p>')+'</div></section><section><h3>船艙旅程紀念</h3><div class="display-grid">'+(ship||'<p>目前沒有紀念物。</p>')+'</div></section><p class="small muted">展示品不占庫存格，也不可販售或合成。</p>';
  $('collection-dialog').showModal();
});
$('hint').addEventListener('click',()=>{
  let hint=currentHint(state);
  if(state.scene==='explore'){
    const candidates=currentMap(state).objects.filter(o=>!state.knownInteractions.includes(o.id)&&!state.mapObjects[o.id]?.used&&(!o.requires||state.mapObjects[o.requires]?.used));
    const obj=candidates[0];
    if(obj)hint=(hint?hint+' ／ ':'')+'罐罐：「'+obj.name+'看起來還能處理。'+(obj.tool==='match'?'先想辦法照亮這裡。':obj.tool==='crowbar'?'留意木板之間的縫隙。':obj.tool==='knife'?'那些繩結可以想想辦法。':'看看手上的工具。')+'」';
  }
  $('companion-message').textContent=hint??'罐罐：「先把手上的東西整理整理吧。」';
});
function renderBoards(){
  renderContext();
  $('boards').classList.toggle('exploring',state.scene==='explore');
  const requested=packingGiftLocation(state);
  $('boards').innerHTML=visibleBoards(state).map(id=>state.boards[id]).map(board=>`
    <section class="board" data-board="${board.id}" data-theme="${board.id==='explore'?currentMap(state)?.theme:''}" aria-label="${board.name}棋盤">
      <div class="board-head"><h3>${board.name}${board.id==='explore'?'地圖':'棋盤'}</h3><span class="count">${board.id==='explore'?used(board)+' 件散落物':used(board)+' / '+board.slots.length+' 格'}</span></div>
      <div class="grid" style="--cols:${board.cols};--rows:${board.rows}">${board.slots.map((inst,i)=>{
        const ref={boardId:board.id,index:i},p=inst&&items[inst.itemId],chosen=same(selected,ref);
        const cell=sceneCell(state,ref);
        if(cell){
          const kind=cell.kind==='terrain'?cell.type:cell.kind==='entrance'?'entrance':'object';
          const sub=cell.kind==='entrance'?'入口':cell.kind==='object'?(cell.spent?'已處理':items[cell.tool].name):'地形';
          if(cell.kind==='terrain')return `<div class="slot terrain ${kind}" data-board-id="${board.id}" data-index="${i}" aria-label="${cell.name}（不可放置）" role="img" title="${cell.name}"><span class="icon" aria-hidden="true">${cell.icon}</span></div>`;
          return `<button class="slot scenery ${chosen?'selected':''} ${kind} ${cell.spent?'spent':''} ${cell.id&&state.mapObjects?.[cell.id]?.memoryRead?'memory-seen':''}" data-board-id="${board.id}" data-index="${i}" title="${cell.description??cell.name}" aria-label="${cell.name}，${sub}"><span class="icon" aria-hidden="true">${cell.icon}</span></button>`;
        }
        if(!p)return `<button class="slot empty" data-board-id="${board.id}" data-index="${i}" aria-label="${label(ref)}，空格"></button>`;
        const wanted=same(requested,ref),giftState=wanted?(board.id==='bag'?'已打包':'罐罐想要'):'';
        const displayName=itemName(inst);
        const lvl=p.level?'等級 '+p.level:'';
        return `<button class="slot occupied ${chosen?'selected':''} ${inst.memoryRead?'memory-seen':''} ${isRisky(inst)?'risk-slot':''} ${wanted?(board.id==='bag'?'gift-packed':'gift-wanted'):''}" data-board-id="${board.id}" data-index="${i}" data-item-id="${p.id}" data-instance-id="${inst.instanceId}" title="${esc(displayName)}${lvl?' · '+lvl:''}" aria-label="${label(ref)}，${esc(displayName)}${lvl?'，'+lvl:''}${isRisky(inst)?'，'+flowLabel(inst):''}${wanted?'，'+giftState:''}" aria-pressed="${chosen}">${p.level?'<span class="level" aria-hidden="true">'+p.level+'</span>':''}${isRisky(inst)?'<span class="risk-dot" title="'+flowLabel(inst)+'">!</span>':''}<span class="icon" aria-hidden="true">${p.icon}</span>${wanted?'<span class="gift-marker" aria-hidden="true">'+(board.id==='bag'?'✓':'♥')+'</span>':''}</button>`;
      }).join('')}</div>
    </section>`).join('');
  renderDetail();
  showLegalTargets(pointer?.dragging?pointer.from:null);
  lockReadingControls();
}
function renderDetail(){
  if(reading)return;
  renderDropPreview(pointer?.dragging?pointer.from:null,targetRef);
  const ref=selected??(hover&&(at(state,hover)||sceneCell(state,hover)?.kind!=='terrain'&&sceneCell(state,hover))?hover:null);
  const inst=at(state,ref);
  $('discard').disabled=!at(state,selected)||!!at(state,selected)?.locked;
  $('discard').textContent=at(state,selected)?'丟棄：'+itemName(at(state,selected)):'丟棄選取物品';
  $('clear').disabled=!selected;
  const cell=sceneCell(state,ref);
  const sale=selected?quoteSale(state,selected):null;
  $('sell').disabled=sale?.kind!=='sale-quote';
  const sel=at(state,selected);
  $('gift').hidden=!eligibleGift(state,selected);
  $('unpack').hidden=state.scene!=='shop'||sel?.itemId!=='parcel';
  $('deliver-commission').disabled=!selected;
  $('sale-item-icon').textContent=sel?items[sel.itemId].icon:'＋';
  $('sale-drop').classList.toggle('has-item',!!sel);
  $('sale-preview').textContent=sale?.kind==='sale-quote'?items[sale.itemId].name+' · '+sale.price+' 貨款'+(sale.risky?' · '+sale.flow+'，有查緝風險':''):selected&&activeVisitor(state)?sale?.message??'目前不收購此物品':'拖入或點選欲售物品';
  $('detail-id').textContent=inst||cell?label(ref):'';
  $('detail').className='details'+(inst?'':' empty');
  if(cell){
    $('detail').className='details';
    $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${cell.icon}</span><div><h4>${cell.name}</h4><div class="tags"><span class="tag">${cell.kind==='terrain'?'地形 · 不可拾取':cell.kind==='entrance'?'入口 · 單向接續':'場景物件 · 不可拾取'}</span></div><p>${cell.kind==='terrain'?(cell.description??'此處不能放置物品。'):cell.kind==='entrance'?cell.description:cell.spent?(cell.spentDescription??'本趟已完成互動，重新造訪才會恢復。'):cell.description}</p>${cell.id&&state.mapObjects?.[cell.id]?.memoryRead?'<div class="memory-record"><strong>已讀取的記憶</strong><p>'+esc(sceneMemories[cell.id])+'</p></div>':''}</div></div>`;return;
  }
  if(!inst){$('detail').textContent='將滑鼠移到物品上，或點選物品查看說明。';return;}
  const p=items[inst.itemId];
  $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${p.icon}</span><div><h4 class="detail-item-title">${esc(itemName(inst))}${p.level?'<span class="detail-level" aria-label="等級 '+p.level+'">'+p.level+'</span>':''}</h4><p>${p.description.replace(/，不參與普通合成。/g,'。')}</p><p>取得來源：${sourceName(inst.source)}</p>${inst.sourceHistory?.length?'<p>組件取得來源：'+inst.sourceHistory.map(sourceName).join('、')+'</p>':''}<p>流通狀態：${flowTag(inst)}</p>${memoryDetails(inst)}</div></div>`;
}
function select(ref){
  const cell=sceneCell(state,ref),inst=at(state,ref);
  selected=inst||cell&&cell.kind!=='terrain'?ref:null;
  hover=selected;renderBoards();slotEl(ref)?.focus({preventScroll:true});
  if(inst)notify('已選取 '+itemName(inst)+'；拖曳才會移動、交換或合成。');
  else if(cell&&cell.kind!=='terrain')notify(cell.description??cell.name);
  else notify('已取消選取。');
}
function perform(from,to){
  const result=gameDrop(state,from,to);
  const origin=at(state,from),dest=at(state,to);
  state=result.state;selected=null;hover=null;renderBoards();
  if(result.kind==='merge')notify('合成成功：'+items[origin.itemId].name+' ＋ '+items[dest.itemId].name+' → '+items[result.output.itemId].name+'，產物位於 '+label(to)+'。','success');
  else if(result.kind==='move')notify('已移動 '+items[origin.itemId].name+' 至 '+label(to)+'。','success');
  else if(result.kind==='swap')notify('無適用配方，已交換 '+items[origin.itemId].name+' 與 '+items[dest.itemId].name+' 的位置。','success');
  else if(result.kind==='interact')notify(result.message,'success');
  else notify(result.message,'error');
  slotEl(to)?.focus({preventScroll:true});
}
function activate(ref){
  if(!ref)return;
  if(sceneCell(state,ref)?.kind==='terrain')return;
  if(reading){inspectBoard(ref);return;}
  select(ref);
}
const boardRoot=$('boards');
boardRoot.addEventListener('pointerover',e=>{
  if(pointer?.dragging||e.pointerType==='touch')return;
  const r=coords(e.target); if(reading){if(!same(r,hover)){hover=r;inspectBoard(r);}return;} if(!same(r,hover)){hover=r;renderDetail();}
});
boardRoot.addEventListener('pointerleave',()=>{if(!pointer?.dragging){hover=null;if(!reading)renderDetail();}});
boardRoot.addEventListener('focusin',e=>{if(!pointer?.dragging){hover=coords(e.target);if(reading)inspectBoard(hover);else renderDetail();}});
boardRoot.addEventListener('pointerdown',e=>{
  if(reading||!e.isPrimary||e.button!==0||pointer)return;
  ignoreClickUntil=0;
  const ref=coords(e.target);if(!ref||!at(state,ref))return;
  pointer={id:e.pointerId,from:ref,x:e.clientX,y:e.clientY,dragging:false,touch:e.pointerType==='touch',lastX:e.clientX,lastY:e.clientY};
});
function showLegalTargets(from){
  for(const el of boardRoot.querySelectorAll('.slot')){
    el.classList.remove('legal-merge','legal-move','legal-swap','legal-interact');
    if(!from||reading)continue;
    const r=inspectGameDrop(state,from,coords(el));
    if(r.kind!=='invalid')el.classList.add('legal-'+r.kind);
  }
}
function renderDropPreview(from,to){
  const preview=$('drop-preview');
  if(!from||!to||same(from,to)||reading){preview.hidden=true;return;}
  const result=inspectGameDrop(state,from,to);
  if(result.kind==='merge'){
    const p=items[result.recipe.output];
    preview.innerHTML='<span class="preview-icon">'+p.icon+'</span><div><strong>合成預覽：'+esc(p.name)+'</strong><small>兩件物品將整理成一件，存放在目標格。</small></div>';
  }else{
    preview.textContent=result.message;
  }
  preview.className='drop-preview '+result.kind;
  preview.hidden=false;
}
function saleDropAt(x,y){
  return state.scene==='shop'&&!toolsOpen&&!reading&&activeVisitor(state)?.role==='買家'&&!!document.elementFromPoint(x,y)?.closest('#sale-drop');
}
function clearTarget(){
  $('sale-drop').classList.remove('sale-target','sale-rejected');
  if(targetRef){const el=slotEl(targetRef);el?.classList.remove('target-move','target-swap','target-merge','target-invalid','target-interact');}
  targetRef=null;
}
function updateTarget(x,y){
  const to=coords(document.elementFromPoint(x,y));
  clearTarget(); targetRef=to;
  if(to){const result=inspectGameDrop(state,pointer.from,to);slotEl(to)?.classList.add('target-'+result.kind);renderDropPreview(pointer.from,to);notify(result.message,result.kind==='invalid'?'error':'info');}
  else if(saleDropAt(x,y)){
    const quote=quoteSale(state,pointer.from);
    $('sale-drop').classList.add(quote.kind==='sale-quote'?'sale-target':'sale-rejected');
    $('drop-preview').hidden=true;
    notify(quote.kind==='sale-quote'?'放開商品以估價，確認販售後才會移除。':quote.message,quote.kind==='sale-quote'?'info':'error');
  }
  else {$('drop-preview').hidden=true;notify('移至有效格位或估價區；放在外側不會丟棄。');}
}
let scrollFrame=0;
function edgeScroll(){
  if(!pointer?.dragging||!pointer.touch){scrollFrame=0;return;}
  const y=pointer.lastY,edge=65,h=window.innerHeight;
  const dy=y<edge?-Math.min(16,(edge-y)/4):y>h-edge?Math.min(16,(y-h+edge)/4):0;
  if(dy){const before=window.scrollY;window.scrollBy(0,dy);if(window.scrollY!==before)updateTarget(pointer.lastX,y);}
  scrollFrame=requestAnimationFrame(edgeScroll);
}
window.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  if(!pointer.dragging&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7){
    pointer.dragging=true;selected=null;hover=null;
    // Maintain DOM while the pointer is engaged, so touch drag remains stable.
    document.querySelectorAll('.selected').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    slotEl(pointer.from)?.classList.add('drag-source');
    const p=items[at(state,pointer.from).itemId];
    const ghost=document.createElement('div');ghost.id='ghost';ghost.className='ghost';ghost.innerHTML='<span class="icon">'+p.icon+'</span>'+(p.level?'<span class="level">'+p.level+'</span>':'');document.body.append(ghost);
    renderDetail();showLegalTargets(pointer.from);
  }
  if(pointer.dragging){e.preventDefault();pointer.lastX=e.clientX;pointer.lastY=e.clientY;if(pointer.touch&&!scrollFrame)scrollFrame=requestAnimationFrame(edgeScroll);const ghost=$('ghost');ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';updateTarget(e.clientX,e.clientY);}
},{passive:false});
let ignoreClickUntil=0;
function endPointer(e,cancel=false){
  if(!pointer||e.pointerId!==pointer.id)return;
  const p=pointer;
  if(scrollFrame){cancelAnimationFrame(scrollFrame);scrollFrame=0;}
  if(p.dragging){
    const saleDrop=!cancel&&saleDropAt(e.clientX,e.clientY);
    const to=cancel?null:coords(document.elementFromPoint(e.clientX,e.clientY));
    clearTarget();$('ghost')?.remove();slotEl(p.from)?.classList.remove('drag-source');
    pointer=null;ignoreClickUntil=performance.now()+350;
    if(cancel){selected=null;hover=null;renderBoards();notify('拖曳已取消，物品留在原處。','error');}
    else if(saleDrop){
      selected=p.from;hover=null;renderBoards();
      const quote=quoteSale(state,selected);
      notify(quote.kind==='sale-quote'?'已放入估價區，確認販售前物品仍在原格。':quote.message,quote.kind==='sale-quote'?'info':'error');
    } else perform(p.from,to);
  }else pointer=null;
}
window.addEventListener('pointerup',e=>endPointer(e));
window.addEventListener('pointercancel',e=>endPointer(e,true));
boardRoot.addEventListener('click',e=>{if(performance.now()<ignoreClickUntil&&e.detail!==0)return;activate(coords(e.target));});
$('clear').addEventListener('click',()=>{selected=null;hover=null;renderBoards();notify('已取消選取。');});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(reading){setReading(false);return;}if(pointer?.dragging)endPointer({pointerId:pointer.id},true);selected=null;hover=null;renderBoards();notify('已取消選取。');}});
function confirmAction(title,body,action){confirmation=action;$('confirm-title').textContent=title;$('confirm-text').textContent=body;$('confirm').showModal();}
$('confirm').addEventListener('close',()=>{const fn=confirmation;confirmation=null;if($('confirm').returnValue==='ok')fn?.();else notify('已取消，貨款與物品皆未變更。');$('confirm').returnValue='';});
$('discard').addEventListener('click',()=>{
  const ref=selected,inst=at(state,ref);if(!inst)return;
  confirmAction('丟棄 '+items[inst.itemId].name+'？','確認後物品會從棋盤移除，不會獲得貨款。',()=>{
    if(at(state,ref)?.instanceId!==inst.instanceId)return;
    const result=gameDiscard(state,ref);state=result.state;selected=null;hover=null;renderBoards();notify(result.message,result.kind==='discard'?'success':'error');
  });
});
function applyResult(result){
  if(result.kind==='invalid'){notify(result.message,'error');return;}
  state=result.state;selected=null;hover=null;renderBoards();if(result.kind==='gift')$('companion-message').textContent=result.message;notify(result.message,result.kind==='inspection'?'error':'success');
}
$('buy').addEventListener('click',()=>{
  const quote=quoteBuy(state,$('destination').value,$('product').value);
  if(quote.kind!=='buy-quote'){notify(quote.message,'error');return;}
  confirmAction(quote.price?'購入'+items[quote.itemId].name+'？':'領取替代小刀？',
    '將'+items[quote.itemId].name+'放入 '+state.boards[quote.boardId].name+' '+(quote.index+1)+' 格。'+(quote.price?'支付 '+quote.price+' 貨款。':'免費補給，無需支付貨款。'),
    ()=>applyResult(confirmBuy(state,quote)));
});
$('sell').addEventListener('click',()=>{
  const quote=quoteSale(state,selected);
  if(quote.kind!=='sale-quote'){notify(quote.message,'error');return;}
  confirmAction('販售 '+items[quote.itemId].name+'？',activeVisitor(state).name+'出價 '+quote.price+' 貨款。確認後才會移除商品並收款。'+(quote.risky?' 注意：此物品為'+quote.flow+'，若遭查緝，當筆商品可能被沒收且不會收到貨款。':''),()=>applyResult(confirmSale(state,quote)));
});
$('scene-primary').addEventListener('click',()=>{
  if(state.scene==='shop'){toolsOpen=false;applyResult(enterBay(state));return;}
  if(!state.packing){applyResult(setPacking(state,true));return;}
  const left=used(state.boards.explore);
  if(!left){applyResult(returnShip(state));return;}
  confirmAction('確認返回船上？',left?'地圖仍有 '+left+' 件物品，離開後不保留。只有背包物品會帶回船上。':'將背包物品帶回船上；本張探索地圖不保留。',()=>applyResult(returnShip(state)));
});
$('scene-secondary').addEventListener('click',()=>{toolsOpen=false;applyResult(state.scene==='shop'?enterLocation(state,'warehouse'):setPacking(state,false));});
$('tool-toggle').addEventListener('click',()=>{toolsOpen=!toolsOpen;renderShop();renderDetail();});
for(const [proxy,target] of [['scene-tools','tool-toggle'],['scene-bay','scene-primary'],['scene-warehouse','scene-secondary'],['scene-news','newspaper']]){
  $(proxy).addEventListener('click',()=>$(target).click());
}
for(const [proxy,target] of [['menu-recipes','recipes-open'],['menu-collection','collection']]){
  $(proxy).addEventListener('click',()=>{$('menu-dialog').close();$(target).click();});
}
$('tool-close').addEventListener('click',()=>{toolsOpen=false;renderShop();});
$('next-visitor').addEventListener('click',()=>{
  toolsOpen=false;applyResult(nextVisitor(state));
});
$('shop-day').addEventListener('click',()=>{
  if(!state.open){toolsOpen=false;applyResult(openShop(state));return;}
  confirmAction('結束今日營業？','今日尚未接待的客人不再來訪。已購貨物、背包與委託保留。',()=>{toolsOpen=false;applyResult(closeShop(state));});
});
const offerRoot=$('offers');
offerRoot.addEventListener('pointerover',e=>{if(reading&&e.pointerType!=='touch'){const card=e.target.closest('[data-offer-card]');if(card)inspectOffer(card.dataset.offerCard);}});
offerRoot.addEventListener('focusin',e=>{if(reading){const card=e.target.closest('[data-offer-card]');if(card)inspectOffer(card.dataset.offerCard);}});
offerRoot.addEventListener('keydown',e=>{if(reading&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const card=e.target.closest('[data-offer-card]');if(card)inspectOffer(card.dataset.offerCard);}});
$('read-toggle').addEventListener('click',()=>setReading(!reading));
$('read-exit').addEventListener('click',()=>setReading(false));
$('offers').addEventListener('click',e=>{
  if(reading){const card=e.target.closest('[data-offer-card]');if(card)inspectOffer(card.dataset.offerCard);return;}
  const button=e.target.closest('[data-offer]');if(!button)return;
  const quote=quoteOffer(state,button.dataset.offer,$('offer-destination').value);
  if(quote.kind!=='offer-quote'){notify(quote.message,'error');return;}
  const p=items[quote.itemId];
  confirmAction('購入'+p.name+'？','支付 '+quote.price+' 貨款，放入 '+state.boards[quote.boardId].name+' '+(quote.index+1)+' 格。'+(isRisky(visitOffers(state).find(o=>o.offerId===quote.offerId)?.instance)?' 此物品有流通限制，請先查看報紙。':'')+(quote.itemId==='parcel'?'整包購買，拆包後才知道內容。':''),()=>applyResult(confirmOffer(state,quote)));
});
$('chat-ask').addEventListener('click',()=>{const v=activeVisitor(state);if(v)$('chat-reply').textContent=v.chats[$('chat-topic').value]??'';});
$('accept-commission').addEventListener('click',()=>applyResult(acceptCommission(state)));
$('deliver-commission').addEventListener('click',()=>{
  const quote=quoteCommission(state,selected);
  if(quote.kind!=='commission-quote'){notify(quote.message,'error');return;}
  confirmAction('交付指定船模？','交付後移除該件船模，獲得 '+quote.price+' 貨款。',()=>applyResult(confirmCommission(state,quote)));
});
function requestGift(ref){
  const quote=quoteGift(state,ref);
  if(quote.kind!=='gift-quote'){notify(quote.message,'error');return;}
  confirmAction('送給罐罐 '+quote.name+'？','送出後會移除該件物品，不再是可交易庫存。',()=>applyResult(confirmGift(state,quote)));
}
$('gift').addEventListener('click',()=>requestGift(selected));
$('unpack').addEventListener('click',()=>{
  const quote=quoteUnpack(state,selected);
  if(quote.kind!=='unpack-quote'){notify(quote.message,'error');return;}
  confirmAction('拆開已購入的貨包？','拆包會以原格及另外 '+(quote.count-1)+' 個空格存放 '+quote.count+' 件貨物，確認後才揭露內容。',()=>applyResult(confirmUnpack(state,quote)));
});
function requestAdvance(){
  if(!canAdvance(state)){notify('入口尚未開放，或目前正處於打包階段。','error');return;}
  const left=used(state.boards.explore),name=maps[nextMapId(state)].name;
  if(!left){applyResult(advanceMap(state));return;}
  confirmAction('前往'+name+'？','無法回到前一張地圖。'+(left?'地圖仍有 '+left+' 件物品，未帶走的物品不會保留。':'未帶走的物品不會保留。')+'只有背包內容會帶入下一張地圖。',()=>applyResult(advanceMap(state)));
}
$('next-map').addEventListener('click',requestAdvance);
$('product').innerHTML=Object.entries(toolShop.prices).map(([id,price])=>'<option value="'+id+'">'+items[id].name+' · '+price+'</option>').join('');
$('product').addEventListener('change',()=>{renderShopProduct();if(reading&&toolsOpen)inspectTool();});
$('tool-item').addEventListener('pointerover',e=>{if(e.pointerType!=='touch')inspectTool();});
$('tool-item').addEventListener('focusin',inspectTool);
$('tool-item').addEventListener('click',inspectTool);
$('tool-item').addEventListener('keydown',e=>{if(reading&&(e.key==='Enter'||e.key===' ')){e.preventDefault();inspectTool();}});
function renderGuide(){
  const guide=guideFor(state);
  $('guide').hidden=guideHidden;
  $('guide-title').textContent=guide.title;$('guide-text').textContent=guide.text;
  $('guide-toggle').textContent=guideHidden?'顯示遊玩引導':'隱藏遊玩引導';
}
$('guide-hide').addEventListener('click',()=>{guideHidden=true;renderGuide();});
$('guide-toggle').addEventListener('click',()=>{guideHidden=!guideHidden;renderGuide();$('menu-dialog').close();});
$('recipes-open').addEventListener('click',()=>$('recipes-dialog').showModal());
function refreshMenu(){
  $('save-error').textContent='';
  try{const saved=loadSave(localStorage);$('save-summary').textContent='上次存檔：第 '+saved.state.day+' 日 · '+saved.state.cash+' 貨款 · '+(saved.state.mapId?maps[saved.state.mapId].name:'船上')+' · '+new Date(saved.savedAt).toLocaleString('zh-TW');$('load-game').disabled=false;}
  catch(e){$('save-summary').textContent=e.message;$('load-game').disabled=true;}
}
$('menu-open').addEventListener('click',()=>{if(reading||pointer?.dragging)return;refreshMenu();$('menu-dialog').showModal();});
$('save-game').addEventListener('click',()=>{
  try{storeSave(localStorage,state,{guideHidden,toolsOpen});refreshMenu();$('save-error').textContent='已儲存目前進度。';notify('已儲存本機進度。','success');}
  catch(e){$('save-error').textContent='儲存失敗：'+e.message;}
});
function restoreGame(newState,ui={}){
  if(reading)setReading(false);
  state=newState;guideHidden=!!ui.guideHidden;toolsOpen=!!ui.toolsOpen&&state.scene==='shop';
  selected=null;hover=null;pointer=null;targetRef=null;chatKey=null;lastRead=null;
  $('ghost')?.remove();$('drop-preview').hidden=true;
  renderBoards();
}
$('load-game').addEventListener('click',()=>{
  let save;try{save=loadSave(localStorage);}catch(e){$('save-error').textContent=e.message;return;}
  $('menu-dialog').close();
  confirmAction('讀取上次存檔？','目前未儲存的進度將被取代。',()=>{restoreGame(save.state,save.ui);notify('已載入上次儲存的進度。','success');});
});
$('restart-game').addEventListener('click',()=>{
  $('menu-dialog').close();
  confirmAction('重新開始 Demo？','確認後會刪除本機存檔與目前進度，從第 1 日重新開始。',()=>{
    try{clearSave(localStorage);}catch(e){notify('無法清除本機存檔：'+e.message,'error');return;}
    restoreGame(newGame());notify('已重新開始。','success');
  });
});
renderBoards();
if(startupMessage)notify(startupMessage);
