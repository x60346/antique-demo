import {sceneArt,itemArt,artUrl,mapUrl,atlasSprite} from './explore-art.js';
import {itemName,items} from './data.js';
import {recipeBook} from './recipe-view.js';
import {at,same,used} from './engine.js';
import {toolShop,maps} from './game-data.js';
import {newGame,visibleBoards,sceneCell,gameDrop,inspectGameDrop,quickTransfer,defaultPurchaseBoard,enterBay,enterLocation,currentMap,nextMapId,canAdvance,advanceMap,setPacking,returnShip,cashPrice,quoteBuy,confirmBuy,quoteSale,confirmSale,bagHasKnife,toolOfferInstance} from './game.js';

import {commissions,commissionStatus,visitors,importantPeople,visitorArt} from './shop-data.js';
import {identityQuestions,knownInquiry,identityRecord,askCargo,askIdentity,peopleHandbook} from './inquiry.js';
import {activeVisitor,visitOffers,nextVisitor,closeShop,openShop,quoteOffer,confirmOffer,acceptCommission,quoteCommission,confirmCommission,quoteUnpack,confirmUnpack} from './shop.js';

import {readInventory,readOffer,readToolOffer,readScene,readVisibleMemories,memoryText} from './memory.js';
import {flowLabel,isRisky,dayVisitors,companionLines} from './world.js';
import {sceneMemories} from './memory-data.js';
import {storeSave,loadSave,clearSave} from './save.js';
import {changedSlots,dropPresentation} from './interaction-view.js';
import {editionArticles,articleKey,unreadEditions,initialEdition,issueNeighbor,commissionMatches} from './support-view.js';


const $=id=>document.getElementById(id);
let state=newGame(), selected=null, hover=null, pointer=null, targetRef=null, confirmation=null, toolsOpen=false, chatKey=null, reading=false, lastRead=null, guideHidden=false;
let mousePoint=null;
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mousePoint={x:e.clientX,y:e.clientY};},{passive:true});
let newsIssue=1, detailPinned=null, feedbackTimer=0, chatReply='', chatTopic='', chatCargo=null;
const seenNews=new Set();
let hoverTimer=0, hoverAnchor=null, purchasePointer=null, offerPinned=false;
let companionCursor=0,companionKey='';
let startupMessage='';
try{const saved=loadSave(localStorage);state=saved.state;toolsOpen=saved.ui.toolsOpen;guideHidden=saved.ui.guideHidden;for(const key of saved.ui.seenNews??[])seenNews.add(key);startupMessage='已載入上次手動儲存的進度。';}catch(e){if(e.message!=='尚無本機存檔。')startupMessage='無法自動載入存檔：'+e.message;}
const coords=el=>el?.closest('.slot')?{boardId:el.closest('.slot').dataset.boardId,index:Number(el.closest('.slot').dataset.index)}:null;
const artImg=(category,name,cls='')=>{
 const sprite=atlasSprite(category,name);
 if(!sprite)return '<img class="game-art '+cls+'" src="'+artUrl(category,name)+'" alt="" draggable="false">';
 return '<span class="game-art atlas-sprite '+cls+'" aria-hidden="true" style="background-image:url('+sprite.url+');background-position:'+sprite.x+'% '+sprite.y+'%;background-size:'+(sprite.size??400)+'% '+(sprite.size??400)+'%"></span>';
};
const itemVisual=p=>p&&itemArt[p.id]?artImg('items',itemArt[p.id]):p?.icon??'';
const sceneVisual=cell=>{const key=sceneArt(cell);return key?artImg(key==='clean-plate'?'items':'props',key,'scenery-art'):cell.kind==='terrain'?'':cell.icon;};
const navVisual=(icon,caption)=>'<span class="nav-art" aria-hidden="true">'+icon+'</span><span>'+esc(caption)+'</span>';
const slotEl=ref=>ref?document.querySelector(`.slot[data-board-id="${ref.boardId}"][data-index="${ref.index}"]`):null;
const label=ref=>state.boards[ref.boardId].name+' '+(ref.index+1)+' 格';
function notify(message,kind='info'){
  $('feedback').className='feedback '+kind;
  $('message').textContent=message;
  $('feedback').firstElementChild.textContent=kind==='success'?'✓':kind==='error'?'!':'●';
  clearTimeout(feedbackTimer);$('feedback').hidden=false;
  feedbackTimer=setTimeout(()=>$('feedback').hidden=true,kind==='error'?4500:3000);
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function flowTag(inst){
  return '<span class="flow-tag '+(isRisky(inst)?'risk':'')+'">'+flowLabel(inst)+'</span>';
}
function testimony(inst){const clue=knownInquiry(state,inst.instanceId);return clue?'<div class="testimony"><strong>✦ 詢問所得</strong><p>'+esc(clue)+'</p></div>':'';}
function memoryDetails(inst){
  const fragment=memoryText(inst);
  return fragment?'<div class="memory-record '+(inst.memoryStatus==='failed'?'memory-failed':'')+'"><strong>記憶</strong><p>'+esc(fragment)+'</p></div>':'';
}
function memoryDisplay(name,inst,anchor){
  const popup=$('read-panel');
  const fragment=memoryText(inst);
  if(!fragment||!anchor){popup.hidden=true;return;}
  popup.classList.toggle('memory-failed',inst.memoryStatus==='failed');
  popup.classList.toggle('memory-partial',inst.memoryStatus==='partial');
  $('read-text').textContent=fragment;
  popup.hidden=false;
  const r=anchor.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
  let x=r.right+8,y=r.top+(r.height-h)/2;
  if(x+w>innerWidth-8)x=r.left-w-8;
  if(x<8){x=Math.max(8,Math.min(innerWidth-w-8,r.left));y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;}
  popup.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';
  popup.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px';
}
function inspectBoard(ref){
  if(!reading||!ref)return;
  const inst=at(state,ref),cell=sceneCell(state,ref);
  if(!inst&&!cell){$('read-panel').hidden=true;return;}
  const result=inst?readInventory(state,ref):readScene(state,ref);
  state=result.state;lastRead={kind:'board',ref};
  memoryDisplay(inst?itemName(inst):cell.name,result.instance,slotEl(ref));
  if(result.instance)slotEl(ref)?.classList.add('memory-seen');
}
function inspectOffer(id){
  if(!reading||toolsOpen)return;
  const o=visitOffers(state).find(o=>o.offerId===id&&!o.sold);if(!o){$('read-panel').hidden=true;return;}
  const result=readOffer(state,id);state=result.state;lastRead={kind:'offer',id};
  memoryDisplay(items[o.itemId].name,result.instance,[...document.querySelectorAll('[data-offer-card]')].find(el=>el.dataset.offerCard===id));
  document.querySelectorAll('[data-offer-card]').forEach(el=>{if(el.dataset.offerCard===id)el.classList.add('memory-seen')});
}
function inspectTool(id){
  if(!reading||!toolsOpen)return;
  const result=readToolOffer(state,id);
  if(!result.instance){$('read-panel').hidden=true;return;}
  state=result.state;lastRead={kind:'tool',id};
  memoryDisplay(items[id].name,result.instance,[...document.querySelectorAll('[data-tool-card]')].find(el=>el.dataset.toolCard===id));
  document.querySelectorAll('[data-tool-card]').forEach(el=>{if(el.dataset.toolCard===id)el.classList.add('memory-seen')});
}
function lockReadingControls(){
  // Retain the original disabled state of every control, while still allowing
  // focus/hover/taps on the boards and non-inventory offer cards.
  const selector='.scene-props button, .scene-actions button:not(#read-toggle), #explore-controls button, #trade button, #trade select, .detail-actions button, #hint, #collection, #menu-open, #commission-open, #handbook-open, #recipes-open';
  for(const el of document.querySelectorAll(selector)){
    if(reading){if(!el.disabled){el.dataset.readPaused='1';el.disabled=true;}}
    else if(el.dataset.readPaused){el.disabled=false;delete el.dataset.readPaused;}
  }
}
function setReading(value){
  if(reading===value||document.querySelector('dialog[open]')||pointer||purchasePointer)return;
  // Clear old pause flags before regenerating controls so normal disabled states
  // (sold stock, missing selection, etc.) are recomputed, not accidentally revived.
  if(!value){reading=false;lockReadingControls();}
  else {reading=true;lastRead=null;hover=null;state=readVisibleMemories(state,{toolsOpen});}
  selected=null;closeDetail();
  document.body.classList.toggle('reading',reading);
  document.body.classList.remove('vision-shift');
  void document.body.offsetWidth;document.body.classList.add('vision-shift');
  $('read-panel').hidden=true;$('read-toggle').setAttribute('aria-pressed',String(reading));
  $('read-toggle').setAttribute('aria-label',reading?'退出讀取模式':'讀取模式');$('read-toggle').title=reading?'退出記憶視界 (R / Esc)':'開啟記憶視界 (R)';
  if(!reading&&lastRead?.kind==='board')hover=lastRead.ref;
  renderBoards();lockReadingControls();
  // Re-resolve the element under the stationary cursor after rendering the new vision.
  if(mousePoint){
    const el=document.elementFromPoint(mousePoint.x,mousePoint.y),ref=coords(el);
    const offer=el?.closest('[data-offer-card]'),tool=el?.closest('[data-tool-card]');
    if(reading){if(ref){hover=ref;inspectBoard(ref);}else if(offer)inspectOffer(offer.dataset.offerCard);else if(tool)inspectTool(tool.dataset.toolCard);}
    else if(ref&&(at(state,ref)||sceneCell(state,ref)?.kind==='object')){hover=ref;renderDetail();}
    else if(offer)showOfferInspection(offer.dataset.offerCard,'offer',offer,false);
    else if(tool)showOfferInspection(tool.dataset.toolCard,'tool',tool,false);
  }
}
function priceButton(name,price,sold=false){
  const amount=price===0?'免費':'<span class="coin-icon" aria-hidden="true"></span>'+price;
  return sold?'<span class="offer-meta">'+amount+'</span>':'<button type="button" class="offer-meta offer-buy" aria-label="購買 '+esc(name)+'，'+(price?'價格 '+price:'免費')+'" title="購買 '+esc(name)+'">'+amount+'</button>';
}
function renderToolOffers(){
  $('tool-offers').innerHTML=Object.keys(toolShop.prices).map(id=>{
    const p=items[id],price=cashPrice(state,id),inst=toolOfferInstance(state,id);
    return '<article class="offer tool-offer '+(inst?.memoryRead?'memory-seen':'')+'" data-tool-card="'+id+'" tabindex="0" role="group" aria-label="查看 '+esc(p.name)+'，'+(price?'價格 '+price:'免費補給')+'"><span class="offer-icon" aria-hidden="true">'+itemVisual(p)+(p.level?'<span class="offer-level">'+p.level+'</span>':'')+'</span><strong class="offer-name">'+esc(p.name)+'</strong>'+priceButton(p.name,price)+'</article>';
  }).join('');
}
function renderShop(){
  const v=activeVisitor(state);
  $('next-visitor').hidden=!v||toolsOpen;
  $('next-visitor-label').textContent=state.visitorIndex===dayVisitors(state).length-1?'送客':'下一位';
  $('next-visitor').setAttribute('aria-label',state.visitorIndex===dayVisitors(state).length-1?'送走最後一位來客':'下一位來客');
  $('shop-day').textContent=state.open?'結束營業':'再次營業';
  $('tool-toggle').setAttribute('aria-expanded',String(toolsOpen));
  $('tool-toggle').textContent=toolsOpen?'返回交易櫃檯':'🔧 常設工具店';
  $('tools-panel').hidden=!toolsOpen;
  if(toolsOpen)renderToolOffers();
  $('visitor-panel').hidden=!v||toolsOpen;
  $('trade').classList.toggle('tool-visit',toolsOpen);
  $('trade').classList.toggle('shop-closed',!v&&!toolsOpen);
  $('scene-tools').setAttribute('aria-expanded',String(toolsOpen));
  $('scene-tools').innerHTML=toolsOpen?'<span aria-hidden="true">↩</span>':'<span class="tool-sign-art" aria-hidden="true">'+itemVisual(items.axe)+'</span>';
  $('scene-tools').setAttribute('aria-label',toolsOpen?'返回交易櫃檯':'前往常設工具店');
  $('shop-day').dataset.open=String(state.open);
  $('closed-shop').hidden=!!v||toolsOpen;
  if(v){
    document.querySelector('.sale-section').hidden=v.role!=='買家';
    document.querySelector('.offer-section').hidden=v.role!=='賣家';
    $('visitor-icon').textContent=v.icon;
    const portrait=visitorArt(v);
    const portraitRoot=$('visitor-portrait');
    const transient=!importantPeople[v.id];
    portraitRoot.innerHTML='<img class="'+(transient?'passing-portrait':'')+'" alt="" src="'+new URL('./art/'+portrait,import.meta.url).href+'">';
    portraitRoot.classList.toggle('has-art',!!portrait||transient);
    portraitRoot.classList.toggle('passing',transient);
    const revealed=v.inspection&&state.inspectionDone;
    $('buyer-name').textContent=revealed?'便衣警察':v.name;
    $('buyer-role').textContent=revealed?'查緝':v.role;
    $('visitor-panel').classList.toggle('inspection-revealed',!!revealed);

    $('offers').innerHTML=visitOffers(state).map(o=>{
      const item=items[o.itemId];
      return '<article class="offer '+(o.instance.memoryRead?'memory-seen ':'')+(o.sold?'sold':'')+(knownInquiry(state,o.instance.instanceId)?' has-testimony':'')+'" data-offer-card="'+o.offerId+'" tabindex="'+(o.sold?'-1':'0')+'" role="group" aria-disabled="'+o.sold+'" aria-label="'+(o.sold?'已成交 ':'查看 ')+esc(item.name)+'，價格 '+o.price+'"><span class="offer-icon" aria-hidden="true">'+itemVisual(item)+(item.level?'<span class="offer-level">'+item.level+'</span>':'')+'</span><strong class="offer-name">'+esc(item.name)+'</strong>'+priceButton(item.name,o.price,o.sold)+(!o.sold?'<button class="cargo-ask '+(knownInquiry(state,o.instance.instanceId)?'asked':'')+'" data-ask-cargo="'+esc(o.offerId)+'" aria-label="詢問 '+esc(item.name)+' 的來歷" title="詢問來歷">'+(knownInquiry(state,o.instance.instanceId)?'✓':'?')+'</button>':'')+(o.sold?'<span class="sold-stamp">已成交</span>':'')+'</article>';
    }).join('')||'<p class="muted small">這位客人只收購貨物。</p>';
    const key=state.day+':'+state.visitorIndex;
    if(chatKey!==key){
      chatKey=key;
      $('chat-topics').innerHTML=identityQuestions(v).map(q=>'<button class="secondary" data-chat-topic="'+q.id+'" aria-pressed="false">'+esc(q.question)+'</button>').join('');
      chatReply='';chatTopic='';chatCargo=null;$('chat-controls').hidden=true;$('chat-toggle').setAttribute('aria-expanded','false');
    }
    $('chat-reply').textContent=chatReply;$('chat-reply').hidden=!chatReply;
    for(const b of $('chat-topics').children){b.classList.toggle('asked',!!identityRecord(state)[b.dataset.chatTopic]);b.setAttribute('aria-pressed',String(b.dataset.chatTopic===chatTopic));}
    $('visitor-panel').classList.toggle('chatting',!$('chat-controls').hidden);
    for(const card of $('offers').children)card.classList.toggle('inquiry-focus',card.dataset.offerCard===chatCargo);
    $('buyer-dialogue').textContent=(v.inspection&&state.inspectionDone?'查緝身分已揭露。普通合法貨品仍可正常交易。':v.dialogue);
  }
  const requests=commissions.filter(c=>v?.id===c.customerId);
  const commissionPanel=$('commission-panel');
  if(v&&commissionPanel.parentElement!==document.querySelector('.visitor-grid'))document.querySelector('.visitor-grid').append(commissionPanel);
  else if(!v&&commissionPanel.parentElement!==$('trade'))$('trade').append(commissionPanel);
  commissionPanel.hidden=toolsOpen||!requests.length;
  $('commission-requests').innerHTML=requests.map(c=>commissionSlip(c,true)).join('');
  updateCommissionDelivery();

}
function acceptedRequests(){return commissions.filter(c=>commissionStatus(state,c.id)==='accepted');}
function commissionSlip(c,interactive=false){
  const status=commissionStatus(state,c.id),matches=commissionMatches(state,c),found=matches.length,bagFound=matches.some(m=>m.boardId==='bag');
  const atCounter=activeVisitor(state)?.id===c.customerId,canHand=atCounter&&bagFound&&status!=='completed';
  const stamp=status==='completed'?'已完成':status==='accepted'?(found?'待交付':'已受理'):'徵求';
  const action=interactive?(status==='available'?'<button data-accept="'+c.id+'" class="secondary">接受委託</button>':status==='accepted'&&!canHand?'<b>已受理</b>':'')+(canHand?'<button class="primary" data-handover="'+c.id+'">現場交貨</button>':''):(canHand?'<button class="secondary" data-handover="'+c.id+'">現場交貨</button>':'')+(found&&state.scene==='shop'?'<button class="primary ship-choice" data-ship-choice="'+c.id+'">✉ 寄件</button>':'<b>'+(found?'回船寄件':'尚未找到')+'</b>');
  return '<article class="request-sheet"><header><span>委託單</span><span class="request-stamp '+status+'">'+stamp+'</span></header><div class="request-body"><span class="commission-item" aria-hidden="true">'+itemVisual(items[c.itemId])+(c.level?'<b class="offer-level">'+c.level+'</b>':'')+'</span><div class="request-fields"><strong>'+esc(items[c.itemId].name)+'</strong><div class="request-rule"><span>來源</span> '+esc(c.description)+'</div><div class="request-rule"><span>報酬</span> <span class="coin-icon" aria-hidden="true"></span> '+c.price+'</div></div></div><footer><span>'+esc(visitors[c.customerId].name)+'<small>無期限</small></span><span class="commission-actions">'+action+'</span></footer></article>';
}
function updateCommissionDelivery(){}
function renderContext(){
  const shop=state.scene==='shop',map=currentMap(state);
  $('game-layout').classList.toggle('exploration-layout',!shop);
  document.body.classList.toggle('exploring',!shop);
  document.body.classList.toggle('shop-scene',shop);
  const companion=document.querySelector('.companion');
  if(shop&&companion.parentElement!==$('scene-companion'))$('scene-companion').append(companion);
  else if(!shop&&companion.parentElement!==$('explore-companion'))$('explore-companion').append(companion);
  $('companion-message').hidden=true;$('hint').setAttribute('aria-expanded','false');
  $('cash').textContent=state.cash;
  $('commission-open').hidden=!acceptedRequests().length; $('commission-count').textContent=acceptedRequests().length;
  $('trade').hidden=!shop;
  $('tool-toggle').hidden=!shop;
  $('explore-note').hidden=true;
  $('explore-controls').hidden=shop;
  document.body.classList.toggle('packing-scene',!shop&&state.packing);
  document.body.dataset.map=map?.id??'';
  if(shop)renderShop();
  else{
    const actions=$('explore-actions');
    if($('scene-primary').parentElement!==actions)actions.append($('scene-secondary'),$('scene-primary'));
    $('scene-primary').innerHTML=navVisual(artImg('props',state.packing?'boat':'open-bundle'),state.packing?'返回船上':'開始打包');
    $('scene-secondary').hidden=!state.packing;
    $('scene-secondary').innerHTML=navVisual(artImg('props','net'),'繼續探索');
    $('packing-message').hidden=!state.packing;
  }
  renderWorld();
}
function renderWorld(){
  $('port-values').textContent='治安 '+state.port.security+'｜經濟 '+state.port.economy+'｜現代化 '+state.port.modernization;

  $('port-update').textContent='第 '+state.day+' 日｜'+editionArticles(state,state.day).length+' 則新報導';
  updateNewsBadge();
  $('collection').hidden=state.scene!=='shop';

}
function updateNewsBadge(){
  const unread=unreadEditions(state,seenNews).length>0;
  $('scene-news').querySelector('.paper-dot').hidden=!unread;
  $('scene-news').setAttribute('aria-label',unread?'晚星日報，有未讀報紙':'晚星日報');
}
function newsGraphic(n){
  if(n.id==='coin-circulation')return '<span class="news-illustration" aria-hidden="true">'+itemVisual(items.F1)+'</span>';
  const art={circulation:['items','clean-plate'],wind:['props','boat'],exhibit:['items','boat-model'],trade:['props','crate'],'craft-fair':['props','workbench'],'private-sale':['props','shelf'],'warehouse-tidy':['props','crate'],crime:['props','lantern']}[n.id];
  // Reuse the already loaded art atlas as an editorial illustration, not as a claim about the item.
  return art?'<span class="news-illustration" aria-hidden="true">'+artImg(...art)+'</span>':'';
}
function renderNews(){
  const list=editionArticles(state,newsIssue);
  for(const n of list)seenNews.add(articleKey(n));
  updateNewsBadge();
  $('news-issue').textContent='第 '+newsIssue+' 期';
  $('news-prev').disabled=issueNeighbor(state,newsIssue,-1)==null;
  $('news-next').disabled=issueNeighbor(state,newsIssue,1)==null;
  $('news-articles').innerHTML=list.map(n=>{
    const expired=n.end!=null&&n.end<state.day;
    const period=n.end==null?'':(expired?'已結束':'至第 '+n.end+' 日');
    return '<article class="news-article"><div class="news-kicker"><span>'+esc(n.category)+'</span>'+(period?'<span class="news-period '+(expired?'expired':'')+'">'+esc(period)+'</span>':'')+'</div><h3>'+esc(n.title)+'</h3><div class="news-story">'+newsGraphic(n)+'<p>'+esc(n.body)+'</p></div><p class="news-effect"><span class="effect-mark" aria-hidden="true">✦</span>'+esc(n.effect.replace('（試作）',''))+'</p></article>';
  }).join('')||'<p class="empty-issue">尚無報導。</p>';
  $('port-news-values').innerHTML=[['security','治安'],['economy','經濟'],['modernization','現代化']].map(([k,label])=>'<div class="port-meter"><span>'+label+'</span><meter min="0" max="100" value="'+state.port[k]+'" aria-label="'+label+'"></meter><strong>'+state.port[k]+'</strong></div>').join('');
}
$('newspaper').addEventListener('click',()=>{
  if(reading||state.scene!=='shop')return;
  closeDetail();newsIssue=initialEdition(state,seenNews);renderNews();$('news-dialog').showModal();
});
for(const [id,dir] of [['news-prev',-1],['news-next',1]])$(id).addEventListener('click',()=>{
  const next=issueNeighbor(state,newsIssue,dir);if(next==null)return;newsIssue=next;renderNews();$('news-dialog').scrollTop=0;
});
$('collection').addEventListener('click',()=>{
  if(reading||state.scene!=='shop')return;
  closeDetail();
  const room=state.roomCollection.map(c=>'<article class="collection-keepsake"><span class="keepsake-art" aria-hidden="true">'+itemVisual(items[c.itemId])+'</span><strong>'+esc(c.name)+'</strong></article>').join('');
  const ship=state.shipCollection.map(c=>'<details class="collection-keepsake"><summary><span class="keepsake-art" aria-hidden="true">'+(c.icon==='✉️'?itemVisual(items.D1):esc(c.icon))+'</span><strong>'+esc(c.name)+'</strong></summary><p>'+esc(c.note.replace('這是紀念物，不是販售庫存。',''))+'</p></details>').join('');
  const jar='<img src="'+new URL('./art/anubis-jar-v1.webp',import.meta.url).href+'" alt="罐罐">';
  $('collection-content').innerHTML='<div class="collection-room"><section class="collection-nook"><h3>罐罐的空間</h3><div class="companion-display">'+jar+(state.outfit?'<span class="outfit-mark" aria-label="'+esc(state.outfit)+'">🧢</span>':'')+'</div><div class="collection-shelf">'+(room||'<p class="shelf-empty">尚無收藏</p>')+'</div>'+(state.outfit?'<p class="outfit-caption">'+esc(state.outfit)+'</p>':'')+'</section><section class="collection-nook"><h3>旅程紀念</h3><div class="collection-shelf voyage-shelf">'+(ship||'<p class="shelf-empty">尚無旅程紀念物</p>')+'</div></section></div>';
  $('collection-dialog').showModal();
});
$('hint').addEventListener('click',()=>{
  const lines=companionLines(state,currentMap(state)),key=(state.mapId??'shop')+'|'+lines.join('|');
  if(key!==companionKey){companionKey=key;companionCursor=0;}
  const bubble=$('companion-message');
  bubble.textContent=lines[companionCursor++%lines.length];
  bubble.hidden=false;$('hint').setAttribute('aria-expanded','true');
});
function itemTileContents(p,badges=''){
  return `${p.level?'<span class="level" aria-hidden="true">'+p.level+'</span>':''}${badges}<span class="icon" aria-hidden="true">${itemVisual(p)}</span>`;
}
function inventoryItemContents(inst){
  const p=items[inst.itemId];
  return itemTileContents(p,(isRisky(inst)?'<span class="risk-dot" title="'+flowLabel(inst)+'">!</span>':'')+(knownInquiry(state,inst.instanceId)?'<span class="clue-mark" aria-label="有詢問紀錄">✦</span>':''));
}
function renderBoards(){
  renderContext();
  $('boards').classList.toggle('exploring',state.scene==='explore');
  const readButton=$('read-toggle'), commissionButton=$('commission-open'), exploreCompanion=$('explore-companion'), books=$('play-books'), collection=$('collection');
  $('board-tools-home').append(readButton,commissionButton,exploreCompanion,books,collection);
  $('boards').innerHTML=visibleBoards(state).map(id=>state.boards[id]).map(board=>`
    <section class="board" data-board="${board.id}" data-theme="${board.id==='explore'?currentMap(state)?.theme:''}" data-map="${board.id==='explore'?state.mapId:''}" aria-label="${board.name}棋盤">
      ${board.id==='explore'?'<div class="board-head"><h3>'+board.name+'</h3></div>':''}
      <div class="grid" style="--cols:${board.cols};--rows:${board.rows}">${board.slots.map((inst,i)=>{
        const ref={boardId:board.id,index:i},p=inst&&items[inst.itemId],chosen=same(selected,ref);
        const cell=sceneCell(state,ref);
        if(cell){
          const kind=cell.kind==='terrain'?cell.type:cell.kind==='entrance'?'entrance':'object';
          const sub=cell.kind==='entrance'?'入口':cell.kind==='object'?(cell.spent?'已處理':items[cell.tool].name):'地形';
          if(cell.kind==='terrain')return `<div class="slot terrain ${kind}" data-board-id="${board.id}" data-index="${i}" aria-label="${cell.name}（不可放置）" role="img" data-terrain-art="${sceneArt(cell)??''}"><span class="scene-visual" aria-hidden="true">${sceneVisual(cell)}</span></div>`;
          return `<button ${cell.kind==='entrance'?'id="scene-entrance"':''} data-scene-object="${cell.id??''}" class="slot scenery ${chosen?'selected':''} ${kind} ${cell.spent?'spent':''} ${cell.id&&state.mapObjects?.[cell.id]?.memoryRead?'memory-seen':''}" data-board-id="${board.id}" data-index="${i}" aria-label="${cell.name}，${sub}"><span class="scene-visual" aria-hidden="true">${sceneVisual(cell)}</span></button>`;
        }
        if(!p)return `<button class="slot empty" data-board-id="${board.id}" data-index="${i}" aria-label="${label(ref)}，空格"></button>`;
        const displayName=itemName(inst);
        const lvl=p.level?'等級 '+p.level:'';
        return `<button class="slot occupied ${chosen?'selected':''} ${inst.memoryRead?'memory-seen':''} ${isRisky(inst)?'risk-slot':''} ${knownInquiry(state,inst.instanceId)?'has-testimony':''}" data-board-id="${board.id}" data-index="${i}" data-item-id="${p.id}" data-instance-id="${inst.instanceId}" aria-label="${label(ref)}，${esc(displayName)}${lvl?'，'+lvl:''}${isRisky(inst)?'，'+flowLabel(inst):''}" aria-pressed="${chosen}">${inventoryItemContents(inst)}</button>`;
      }).join('')}</div>
    </section>`).join('');
  $('boards').querySelector('.board:not([data-board="bag"])').append(readButton);
  $('boards').querySelector('.board[data-board="bag"]').append(commissionButton,books);
  if(state.scene==='shop')$('boards').querySelector('.board[data-board="cabin"]').append(collection);
  if(state.scene==='explore')$('boards').querySelector('.board[data-board="explore"]').append(exploreCompanion);
  renderDetail();
  showLegalTargets(pointer?.dragging?pointer.from:null);
  lockReadingControls();
}
function renderDetail(){
  if(reading)return;
  renderDropPreview(pointer?.dragging?pointer.from:null,targetRef);
  const ref=pointer||purchasePointer?null:detailPinned||hover;
  const inst=at(state,ref);
  const cell=sceneCell(state,ref);
  const sale=selected?quoteSale(state,selected):null;
  $('sell').disabled=sale?.kind!=='sale-quote';
  const sel=at(state,selected);
  $('unpack').hidden=state.scene!=='shop'||sel?.itemId!=='parcel'||!same(ref,selected);
  updateCommissionDelivery();
  $('sale-item-icon').innerHTML=sel?itemVisual(items[sel.itemId]):'＋';
  $('sale-drop').classList.toggle('has-item',!!sel);
  $('sale-preview').textContent=sale?.kind==='sale-quote'?items[sale.itemId].name+' · '+sale.price+' 🪙'+(sale.risky?' · '+sale.flow+'，有查緝風險':''):selected&&activeVisitor(state)?sale?.message??'不收購此物品':'拖入商品販售';
  const popup=$('item-popover');if(offerPinned||hoverAnchor?.offer)return;popup.hidden=!inst&&!cell;
  popup.classList.toggle('pinned',!!detailPinned&&same(ref,detailPinned));
  $('detail-id').textContent=inst||cell?label(ref):'';
  $('detail').className='details'+(inst?'':' empty');
  if(cell){
    $('detail').className='details';
    const requirement=cell.kind==='object'&&!cell.spent&&cell.tool?'<div class="scene-tool-requirement" aria-label="需要'+esc(items[cell.tool].name)+'"><span class="requirement-label">需要</span><span class="requirement-icon" aria-hidden="true">'+itemVisual(items[cell.tool])+'</span><strong>'+esc(items[cell.tool].name)+'</strong></div>':'';
    const entry=cell.kind==='entrance'&&canAdvance(state)?'<div class="scene-entry-action">點擊入口前往</div>':'';
    $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${sceneVisual(cell)}</span><div><h4>${esc(cell.name)}</h4>${requirement}<p>${esc(cell.description??cell.name)}</p>${entry}${cell.id&&state.mapObjects?.[cell.id]?.memoryRead?'<div class="memory-record"><strong>記憶</strong><p>'+esc(sceneMemories[cell.id])+'</p></div>':''}</div></div>`;positionDetail(ref);return;
  }
  if(!inst){$('detail').textContent='點選物品查看說明。';return;}
  $('detail').innerHTML=itemDetailMarkup(inst);
  positionDetail(ref);
}
function itemDefinitionMarkup(p,name=p.name,extras=''){
  return `<div class="item-detail"><span class="detail-icon" aria-hidden="true">${itemVisual(p)}</span><div><h4 class="detail-item-title">${esc(name)}${p.level?'<span class="detail-level" aria-label="等級 '+p.level+'">'+p.level+'</span>':''}</h4><p>${esc(p.description)}</p>${extras}</div></div>`;
}
function itemDetailMarkup(inst){
  return itemDefinitionMarkup(items[inst.itemId],itemName(inst),(isRisky(inst)?'<p>'+flowTag(inst)+'</p>':'')+memoryDetails(inst)+testimony(inst));
}
function positionDetail(ref){
  const el=slotEl(ref);if(el)positionInspection(el,false);
}
function positionInspection(el,offer=false){
  const popup=$('item-popover');if(!el||popup.hidden)return;
  const r=el.getBoundingClientRect();
  popup.style.maxHeight=Math.min(innerHeight-16,290)+'px';
  const w=popup.offsetWidth,h=popup.offsetHeight;
  let x=r.right+10,y=r.top;
  if(x+w>innerWidth-8)x=r.left-w-10;
  if(x<8){x=Math.max(8,Math.min(innerWidth-w-8,r.left));y=r.bottom+8;if(y+h>innerHeight-8)y=r.top-h-8;}
  if(offer){
    // Place detail beside the whole merchandise tray, not across its other cards.
    const tray=el.closest('.offers')?.getBoundingClientRect();
    if(tray){
      if(tray.right+w+10<=innerWidth-8){x=tray.right+10;y=tray.top;}
      else if(tray.left-w-10>=8){x=tray.left-w-10;y=tray.top;}
      else{x=Math.max(8,Math.min(innerWidth-w-8,r.left));y=tray.bottom+8;if(y+h>innerHeight-8)y=tray.top-h-8;}
    }
    y=Math.max(8,Math.min(innerHeight-h-8,y));
  }
  else{const board=el.closest('.board')?.getBoundingClientRect();if(board)y=Math.max(board.top+4,Math.min(y,board.bottom-h-4));}
  popup.style.left=Math.max(8,Math.min(innerWidth-w-8,x))+'px';
  popup.style.top=Math.max(8,Math.min(innerHeight-h-8,y))+'px';
}
const itemPopoverHome=$('item-popover').parentElement;
function closeDetail(){
  clearTimeout(hoverTimer);hoverTimer=0;hoverAnchor=null;detailPinned=null;hover=null;offerPinned=false;
  $('item-popover').hidden=true;$('item-popover').classList.remove('pinned');
  if($('item-popover').parentElement!==itemPopoverHome)itemPopoverHome.append($('item-popover'));
}
function queueInspection(el,ref=null,offer=null,modal=null){
  if(reading||pointer||purchasePointer||detailPinned||offerPinned||!el)return;
  clearTimeout(hoverTimer);hover=null;$('item-popover').hidden=true;
  const anchor={el,ref,offer,modal};hoverAnchor=anchor;
  hoverTimer=setTimeout(()=>{
    if(hoverAnchor!==anchor||pointer||purchasePointer||!el.isConnected||reading)return;
    if(modal)modal(el,ref);
    else if(offer)showOfferInspection(offer.id,offer.kind,el,false);
    else{hover=ref;renderDetail();}
  },400);
}
function clearTransient(){
  if(!detailPinned&&!offerPinned)closeDetail();
  else{clearTimeout(hoverTimer);hoverTimer=0;}
}
function select(ref){
  const cell=sceneCell(state,ref),inst=at(state,ref),wasOpen=same(detailPinned,ref);
  closeDetail();
  selected=inst||cell&&cell.kind!=='terrain'?ref:null;
  detailPinned=wasOpen?null:selected;
  for(const el of boardRoot.querySelectorAll('.slot')){const chosen=!!selected&&same(coords(el),selected);el.classList.toggle('selected',chosen);if(el.hasAttribute('aria-pressed'))el.setAttribute('aria-pressed',String(chosen));}
  renderDetail();slotEl(ref)?.focus({preventScroll:true});
}
function animateResult(before,result,to=null){
  if(result.kind==='invalid'){slotEl(to)?.classList.add('action-refused');return;}
  for(const ref of changedSlots(before,result.state)){
    slotEl(ref)?.classList.add(result.kind==='merge'?'action-merge':result.kind==='interact'?'action-interact':'action-arrive');
  }
  if(result.kind==='interact')slotEl(to)?.classList.add('action-interact');
}
function perform(from,to){
  const result=gameDrop(state,from,to);
  const before=state;
  state=result.state;selected=null;closeDetail();renderBoards();
  animateResult(before,result,to);
  if(result.kind==='invalid')notify(result.message,'error');
  else if(result.kind==='merge')notify(items[result.output.itemId].name+' 合成成功','success');
  else if(result.kind==='interact')notify(result.message,'success');
  else $('feedback').hidden=true;
  slotEl(to)?.focus({preventScroll:true});
}
function activate(ref){
  if(!ref)return;
  if(sceneCell(state,ref)?.kind==='terrain')return;
  if(reading){inspectBoard(ref);return;}
  if(sceneCell(state,ref)?.kind==='entrance'&&canAdvance(state)){requestAdvance();return;}
  select(ref);
}
const boardRoot=$('boards');
boardRoot.addEventListener('contextmenu',e=>{
  const ref=coords(e.target);
  if(!ref||!at(state,ref))return;
  e.preventDefault();
  if(!reading&&!pointer&&!purchasePointer)applyResult(quickTransfer(state,ref));
});
function openPeopleHandbook(){
 if(reading)return;
 closeDetail();const people=peopleHandbook(state);
 $('handbook-people').innerHTML=people.map(v=>'<article class="character-entry"><span class="character-art">'+(v.portrait?'<img alt="" src="'+new URL('./art/'+v.portrait,import.meta.url).href+'">':esc(visitors[v.id].icon))+'</span><div><strong>'+esc(v.name)+'</strong><p>'+esc(v.description)+'</p></div></article>').join('')||'<p class="clue-empty">尚未結識重要人物</p>';
 $('handbook-dialog').showModal();
}
$('handbook-open').addEventListener('click',openPeopleHandbook);
let shippingRequest=null,shippingRef=null,shippingMode='ship',shippingFromCounter=false;
function renderCommissionLog(){
 closeDetail();
 shippingRequest=null;shippingRef=null;shippingMode='ship';shippingFromCounter=false;
 $('commission-log').innerHTML=acceptedRequests().map(c=>commissionSlip(c)).join('');
}
$('commission-open').addEventListener('click',()=>{
 if(reading||!acceptedRequests().length)return;
 closeDetail();renderCommissionLog();$('commission-dialog').showModal();
});
function openDeliveryChoice(id,mode,fromCounter=false){
 shippingRequest=commissions.find(c=>c.id===id);shippingRef=null;shippingMode=mode;shippingFromCounter=fromCounter;
 if(!shippingRequest)return;
 closeDetail();
 const matches=commissionMatches(state,shippingRequest).filter(m=>mode==='ship'||m.boardId==='bag');
 const chosenLabel=mode==='ship'?'選擇放入包裹的物品':'選擇交付的背包物品';
 const candidate=m=>{const inst=at(state,m),p=items[inst.itemId];return '<button class="slot occupied reference-slot ship-item '+(inst.memoryRead?'memory-seen':'')+' '+(isRisky(inst)?'risk-slot':'')+'" data-ship-item="'+m.boardId+':'+m.index+'" aria-label="'+esc(label(m)+'，'+itemName(inst)+(p.level?'，等級 '+p.level:''))+'" aria-pressed="false">'+inventoryItemContents(inst)+'</button>'};
 const groups=['cabin','bag'].map(boardId=>{const group=matches.filter(m=>m.boardId===boardId);return group.length?'<section class="delivery-group" data-origin="'+boardId+'"><h4>'+esc(state.boards[boardId].name)+'</h4><div class="delivery-grid">'+group.map(candidate).join('')+'</div></section>':''}).join('');
 $('commission-log').innerHTML='<section class="ship-select"><button class="secondary" data-ship-back>返回委託單</button><div class="delivery-heading"><h3>'+chosenLabel+'</h3><span class="delivery-reward"><i class="coin-icon"></i> '+shippingRequest.price+'</span></div><div class="delivery-layout"><div class="ship-items">'+groups+'</div><div class="parcel-preview"><div class="parcel-slot" id="parcel-slot" aria-label="尚未選擇物品"><span aria-hidden="true">＋</span></div><strong id="parcel-name">'+(mode==='ship'?'待寄包裹':'待交貨物')+'</strong><small id="parcel-location"></small><button class="primary send-parcel" data-ship-send disabled>'+(mode==='ship'?'✉ 寄出':'交貨')+'</button></div></div></section>';
 if(!$('commission-dialog').open)$('commission-dialog').showModal();
}
function showModalInspection(dialog,el,markup){
 if(!dialog.open)return;
 const popup=$('item-popover');
 let area=dialog.querySelector('.modal-inspect');
 if(!area){area=document.createElement('div');area.className='inspect-area modal-inspect';dialog.append(area);}
 area.append(popup);$('detail-id').textContent='';
 $('detail').className='details';$('detail').innerHTML=markup;
 $('unpack').hidden=true;popup.hidden=false;positionInspection(el);
}
function showDeliveryInspection(el,ref){
 const inst=at(state,ref);if(inst)showModalInspection($('commission-dialog'),el,itemDetailMarkup(inst));
}
function queueDeliveryInspection(e){
 const el=e.target.closest('[data-ship-item]');
 if(!el||e.pointerType==='touch')return;
 if(hoverAnchor?.el===el)return;
 const [boardId,index]=el.dataset.shipItem.split(':');
 closeDetail();queueInspection(el,{boardId,index:Number(index)},null,showDeliveryInspection);
}
$('commission-log').addEventListener('pointerover',queueDeliveryInspection);
$('commission-log').addEventListener('pointerout',e=>{const el=e.target.closest('[data-ship-item]');if(el&&!el.contains(e.relatedTarget))closeDetail();});
$('commission-log').addEventListener('focusin',queueDeliveryInspection);
$('commission-log').addEventListener('focusout',e=>{if(e.target.closest('[data-ship-item]'))closeDetail();});
$('commission-log').addEventListener('scroll',closeDetail,true);
$('commission-dialog').addEventListener('close',closeDetail);
$('commission-log').addEventListener('click',e=>{
 const choice=e.target.closest('[data-ship-choice]'),handover=e.target.closest('[data-handover]'),item=e.target.closest('[data-ship-item]');
 if(choice||handover)openDeliveryChoice(choice?.dataset.shipChoice??handover.dataset.handover,choice?'ship':'handover');
 else if(item){
  const [boardId,index]=item.dataset.shipItem.split(':');shippingRef={boardId,index:Number(index)};
  const inst=at(state,shippingRef);if(!inst)return;
  for(const b of $('commission-log').querySelectorAll('[data-ship-item]')){b.setAttribute('aria-pressed',String(b===item));b.classList.toggle('selected',b===item);}
  $('parcel-slot').innerHTML=itemVisual(items[inst.itemId]);$('parcel-slot').setAttribute('aria-label',itemName(inst));$('parcel-name').textContent=itemName(inst);$('parcel-location').textContent=state.boards[boardId].name+' '+(Number(index)+1)+' 格';
  $('commission-log').querySelector('[data-ship-send]').disabled=false;
 }else if(e.target.closest('[data-ship-back]')){if(shippingFromCounter)$('commission-dialog').close();else renderCommissionLog();}
 else if(e.target.closest('[data-ship-send]')&&shippingRequest&&shippingRef){
  const q=quoteCommission(state,shippingRef,shippingRequest.id,shippingMode),result=confirmCommission(state,q);
  if(result.kind==='invalid'){notify(result.message,'error');return;}
  const sent=shippingMode==='ship';
  $('commission-dialog').close();applyResult(result);
  const fx=document.createElement('div');fx.className='postal-fx';fx.innerHTML='<span class="postal-envelope" aria-hidden="true">'+(sent?'✉':'✓')+'</span><strong>'+(sent?'寄件完成':'交貨完成')+'</strong><span class="postal-reward"><i class="coin-icon"></i> +'+q.price+'</span>';document.body.append(fx);setTimeout(()=>fx.remove(),1800);
 }
});
boardRoot.addEventListener('pointerover',e=>{
  if(pointer||purchasePointer||e.pointerType==='touch')return;
  const r=coords(e.target),el=slotEl(r);if(reading){if(!same(r,hover)){hover=r;if(r)inspectBoard(r);else $('read-panel').hidden=true;}return;}
  if(el&&el!==hoverAnchor?.el&&(at(state,r)||sceneCell(state,r)&&sceneCell(state,r).kind!=='terrain')){if(detailPinned&&!same(detailPinned,r))closeDetail();queueInspection(el,r);}else if(!el||!at(state,r)&&(!sceneCell(state,r)||sceneCell(state,r).kind==='terrain'))clearTransient();
});
boardRoot.addEventListener('pointerleave',()=>{if(reading){hover=null;$('read-panel').hidden=true;}else clearTransient();});
boardRoot.addEventListener('focusin',e=>{if(reading&&!pointer?.dragging){hover=coords(e.target);inspectBoard(hover);}});
boardRoot.addEventListener('pointerdown',e=>{
  if(reading||!e.isPrimary||e.button!==0||pointer)return;
  ignoreClickUntil=0;
  closeDetail();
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
  const result=inspectGameDrop(state,from,to),view=dropPresentation(state,from,to,result);
  const graphic=id=>'<span class="preview-icon" aria-hidden="true">'+itemVisual(items[id])+'</span>';
  const icon=(value,cls='')=>'<span aria-hidden="true" class="preview-symbol '+cls+'">'+value+'</span>';
  const target=slotEl(to);
  if(!target||view.kind==='move'){preview.hidden=true;return;}
  if(view.kind==='merge'){
    preview.innerHTML=graphic(view.actor)+icon('+')+graphic(view.target)+icon('→')+graphic(view.output);
  }else if(view.kind==='interact'){
    preview.innerHTML=graphic(view.actor)+icon('→')+'<span class="preview-icon" aria-hidden="true">'+sceneVisual(sceneCell(state,to))+'</span><strong>使用'+esc(items[view.actor].name)+'</strong>';
  }else if(view.kind==='swap'){
    preview.innerHTML=icon('⇄');
  }else if(view.required){
    preview.innerHTML=icon('×','refused')+graphic(view.required)+'<strong>需要'+esc(items[view.required].name)+'</strong>';
  }else{
    preview.innerHTML=icon('×','refused')+'<strong>'+esc(view.label)+'</strong>';
  }
  preview.className='drop-preview '+result.kind;
  preview.setAttribute('aria-label',view.label);
  preview.hidden=false;
  const r=target.getBoundingClientRect(),w=preview.offsetWidth,h=preview.offsetHeight;
  preview.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2))+'px';
  preview.style.top=(r.top>h+12?r.top-h-8:Math.min(innerHeight-h-8,r.bottom+8))+'px';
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
  if(to&&same(to,targetRef))return;
  clearTarget(); targetRef=to;
  if(to){const result=inspectGameDrop(state,pointer.from,to);slotEl(to)?.classList.add('target-'+result.kind);renderDropPreview(pointer.from,to);$('feedback').hidden=true;}
  else if(saleDropAt(x,y)){
    const quote=quoteSale(state,pointer.from);
    $('sale-drop').classList.add(quote.kind==='sale-quote'?'sale-target':'sale-rejected');
    $('drop-preview').hidden=true;
    $('sale-item-icon').innerHTML=itemVisual(items[at(state,pointer.from).itemId]);
    $('sale-preview').textContent=quote.kind==='sale-quote'?quote.price+' 🪙'+(quote.risky?' · 有查緝風險':'') : quote.message;
    $('sell').disabled=true;
  }
  else {$('drop-preview').hidden=true;$('feedback').hidden=true;}
  if(!saleDropAt(x,y)){$('sale-item-icon').textContent='＋';$('sale-preview').textContent='拖入商品販售';}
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
    pointer.dragging=true;selected=null;closeDetail();
    // Maintain DOM while the pointer is engaged, so touch drag remains stable.
    document.querySelectorAll('.selected').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    slotEl(pointer.from)?.classList.add('drag-source');
    const p=items[at(state,pointer.from).itemId];
    const ghost=document.createElement('div');ghost.id='ghost';ghost.className='ghost';ghost.innerHTML='<span class="icon">'+itemVisual(p)+'</span>'+(p.level?'<span class="level">'+p.level+'</span>':'');document.body.append(ghost);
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
      const quote=quoteSale(state,p.from);
      if(quote.kind==='sale-quote')applyResult(confirmSale(state,quote));else{renderBoards();notify(quote.message,'error');}
    } else perform(p.from,to);
  }else pointer=null;
}
window.addEventListener('pointerup',e=>endPointer(e));
window.addEventListener('pointercancel',e=>endPointer(e,true));
boardRoot.addEventListener('click',e=>{if(performance.now()<ignoreClickUntil&&e.detail!==0)return;if(e.target.closest('#read-toggle,#commission-open,#play-books,#collection'))return;const ref=coords(e.target);if(ref)activate(ref);else closeDetail();});
document.addEventListener('pointerdown',e=>{
  if(!reading&&!e.target.closest('#item-popover')&&!e.target.closest('.slot')&&!e.target.closest('[data-offer-card],[data-tool-card]'))closeDetail();
  if(reading&&!e.target.closest('.slot,[data-offer-card],[data-tool-card],#read-toggle'))$('read-panel').hidden=true;
  if(!e.target.closest('.companion')){$('companion-message').hidden=true;$('hint').setAttribute('aria-expanded','false');}
});
window.addEventListener('resize',()=>{if(!$('item-popover').hidden){if(hoverAnchor?.offer||hoverAnchor?.modal)positionInspection(hoverAnchor.el,!!hoverAnchor.offer);else positionDetail(detailPinned||hover);}});
window.addEventListener('scroll',()=>{if(!$('item-popover').hidden){if(hoverAnchor?.offer||hoverAnchor?.modal)positionInspection(hoverAnchor.el,!!hoverAnchor.offer);else positionDetail(detailPinned||hover);}},{passive:true});
$('detail-close').addEventListener('click',closeDetail);
window.addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.target.closest('input,textarea,select,[contenteditable=true]')&&!document.querySelector('dialog[open]')){e.preventDefault();setReading(!reading);return;}if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(reading){setReading(false);return;}if(pointer?.dragging)endPointer({pointerId:pointer.id},true);if(purchasePointer?.dragging)endPurchase({pointerId:purchasePointer.id},true);selected=null;closeDetail();renderBoards();}});
function confirmAction(title,body,action){confirmation=action;$('confirm-title').textContent=title;$('confirm-text').textContent=body;$('confirm').showModal();}
$('confirm').addEventListener('close',()=>{const fn=confirmation;confirmation=null;if($('confirm').returnValue==='ok')fn?.();else notify('已取消，金錢與物品皆未變更。');$('confirm').returnValue='';});
function showInspection(confiscated){
  const item=items[confiscated.itemId],dialog=$('inspection-dialog');
  clearTimeout(feedbackTimer);$('feedback').hidden=true;
  $('inspection-item-art').innerHTML=itemVisual(item);
  $('inspection-item-name').textContent=item.name;
  $('inspection-item-flow').textContent=confiscated.flow;
  slotEl(confiscated.ref)?.classList.add('inspection-empty');
  dialog.showModal();
}
$('inspection-dialog').addEventListener('close',()=>{
  document.querySelectorAll('.inspection-empty').forEach(el=>el.classList.remove('inspection-empty'));
});
function applyResult(result){
  if(result.kind==='invalid'){notify(result.message,'error');return;}
  const before=state;state=result.state;selected=null;closeDetail();renderBoards();
  if(['move','buy','offer','sale','unpack'].includes(result.kind))animateResult(before,result);
  if(result.kind==='inspection'){showInspection(result.confiscated);return;}
  if(result.kind==='move')$('feedback').hidden=true;else notify(result.message,'success');
}
$('sell').addEventListener('click',()=>{
  const quote=quoteSale(state,selected);
  if(quote.kind!=='sale-quote'){notify(quote.message,'error');return;}
  applyResult(confirmSale(state,quote));
});
$('scene-primary').addEventListener('click',()=>{
  if(state.scene==='shop'){toolsOpen=false;applyResult(enterBay(state));return;}
  if(!state.packing){applyResult(setPacking(state,true));return;}
  applyResult(returnShip(state));
});
$('scene-secondary').addEventListener('click',()=>{toolsOpen=false;applyResult(state.scene==='shop'?enterLocation(state,'warehouse'):setPacking(state,false));});
$('tool-toggle').addEventListener('click',()=>{toolsOpen=!toolsOpen;renderShop();renderDetail();});
for(const [proxy,target] of [['scene-tools','tool-toggle'],['scene-news','newspaper']]){
  $(proxy).addEventListener('click',()=>$(target).click());
}
$('scene-map').addEventListener('click',()=>{
  if(reading||state.scene!=='shop')return;
  const choices=[{id:'bay',icon:'⚓',text:'沿岸的漁撈與漂流雜物。',examples:['R1','hook','shell','glass','B1']},{id:'warehouse',icon:'📦',text:'貨倉裡的舊貨與古物。',examples:['A1','D1','C1','B1','figureMold']}];
  $('destination-cards').innerHTML=choices.map(c=>'<button class="destination-card" data-map="'+c.id+'"><span class="destination-art '+c.id+'" aria-hidden="true" style="background-image:url('+mapUrl(c.id)+')">'+artImg('props',c.id==='bay'?'boat':'crate')+'</span><span class="destination-copy"><strong>'+maps[c.id].name+'</strong><small>'+c.text+'</small><span class="destination-loot">'+c.examples.map(id=>'<span class="destination-loot-item">'+itemVisual(items[id])+esc(items[id].name)+'</span>').join('')+'</span></span><span class="go-label">前往</span></button>').join('');
  $('map-dialog').showModal();
});
$('destination-cards').addEventListener('click',e=>{
  const choice=e.target.closest('[data-map]');if(!choice)return;
  const result=enterLocation(state,choice.dataset.map);$('map-dialog').close();if(result.kind!=='invalid')toolsOpen=false;applyResult(result);
});
$('tool-close').addEventListener('click',()=>{toolsOpen=false;renderShop();});
$('next-visitor').addEventListener('click',()=>{
  toolsOpen=false;applyResult(nextVisitor(state));
});
$('shop-day').addEventListener('click',()=>{
  if(!state.open){toolsOpen=false;applyResult(openShop(state));return;}
  confirmAction('結束今日營業？','今日尚未接待的客人不再來訪。已購貨物、背包與委託保留。',()=>{toolsOpen=false;applyResult(closeShop(state));});
});
const offerRoot=$('offers');
function offerData(id,kind){
  if(kind==='tool'){const instance=toolOfferInstance(state,id);return toolsOpen&&instance?{p:items[id],instance,price:cashPrice(state,id)}:null;}
  const o=visitOffers(state).find(o=>o.offerId===id&&!o.sold);
  return !toolsOpen&&o?{p:items[o.itemId],instance:o.instance,price:o.price,parcel:!!o.contents}:null;
}
function showOfferInspection(id,kind,el,pinned){
  const data=offerData(id,kind);if(!data)return;
  const {p,instance,parcel}=data,popup=$('item-popover');
  hoverAnchor={el,offer:{id,kind}};offerPinned=pinned;
  $('detail-id').textContent='';$('detail').className='details';$('unpack').hidden=true;
  $('detail').innerHTML='<div class="item-detail"><span class="detail-icon" aria-hidden="true">'+itemVisual(p)+'</span><div><h4 class="detail-item-title">'+esc(p.name)+(p.level?'<span class="detail-level">'+p.level+'</span>':'')+'</h4><p>'+esc(p.description)+'</p>'+(isRisky(instance)?flowTag(instance):'')+memoryDetails(instance)+testimony(instance)+'</div></div>';
  popup.classList.toggle('pinned',pinned);popup.hidden=false;positionInspection(el,true);
}
function chooseOffer(id,kind,el){
  if(reading){kind==='tool'?inspectTool(id):inspectOffer(id);return;}
  const data=offerData(id,kind);if(!data)return;
  closeDetail();showOfferInspection(id,kind,el,true);
}
function buyOffer(id,kind,board,index){
  if(!board){board=defaultPurchaseBoard(state,kind);if(!board){notify('船艙與背包都已滿，請先整理物品。','error');return false;}}
  const quote=kind==='tool'?quoteBuy(state,board,id,index):quoteOffer(state,id,board,index);
  if(quote.kind!==(kind==='tool'?'buy-quote':'offer-quote')){notify(quote.message,'error');return false;}
  const result=kind==='tool'?confirmBuy(state,quote):confirmOffer(state,quote);
  if(result.kind!=='invalid'){
    result.message+=' 已放入'+state.boards[board].name+'。';
    // An inquiry about this particular offer belongs to its unfinished sale.
    if(kind==='offer'&&chatCargo===id){chatReply='';chatCargo=null;chatTopic='';}
  }
  applyResult(result);return result.kind!=='invalid';
}
function attachOfferInteractions(root,kind){
  const selector=kind==='tool'?'[data-tool-card]':'[data-offer-card]',idOf=card=>kind==='tool'?card.dataset.toolCard:card.dataset.offerCard;
  root.addEventListener('pointerover',e=>{const card=e.target.closest(selector);if(!card){if(reading)$('read-panel').hidden=true;return;}if(e.pointerType==='touch'||pointer||purchasePointer)return;const id=idOf(card);if(reading){kind==='tool'?inspectTool(id):inspectOffer(id);return;}if(card!==hoverAnchor?.el){if(offerPinned)closeDetail();queueInspection(card,null,{id,kind});}});
  root.addEventListener('pointerleave',()=>{if(reading)$('read-panel').hidden=true;else clearTransient();});
  root.addEventListener('focusin',e=>{const card=e.target.closest(selector);if(reading&&card){kind==='tool'?inspectTool(idOf(card)):inspectOffer(idOf(card));}});
  root.addEventListener('click',e=>{const card=e.target.closest(selector);if(!card)return;if(e.target.closest('[data-ask-cargo]')){if(!reading)showInquiry(askCargo(state,idOf(card)),null,idOf(card));return;}if(e.target.closest('.offer-buy')&&!reading){buyOffer(idOf(card),kind);return;}if(!(performance.now()>=ignoreClickUntil||e.detail===0))return;chooseOffer(idOf(card),kind,card);});
  root.addEventListener('keydown',e=>{const card=e.target.closest(selector);if(card&&!e.target.closest('button')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseOffer(idOf(card),kind,card);}});
  root.addEventListener('pointerdown',e=>{const card=e.target.closest(selector);if(reading||!e.isPrimary||e.button!==0||pointer||purchasePointer||!card||e.target.closest('button')||!offerData(idOf(card),kind))return;closeDetail();ignoreClickUntil=0;purchasePointer={id:e.pointerId,offerId:idOf(card),kind,card,x:e.clientX,y:e.clientY,dragging:false};});
}
attachOfferInteractions(offerRoot,'offer');attachOfferInteractions($('tool-offers'),'tool');
function clearPurchaseTargets(){for(const el of boardRoot.querySelectorAll('.buy-target,.buy-rejected'))el.classList.remove('buy-target','buy-rejected');}
function purchaseTarget(x,y,p){
  const ref=coords(document.elementFromPoint(x,y));
  if(!ref||!['bag','cabin'].includes(ref.boardId))return null;
  const quote=p.kind==='tool'?quoteBuy(state,ref.boardId,p.offerId,ref.index):quoteOffer(state,p.offerId,ref.boardId,ref.index);
  return {ref,quote,valid:quote.kind==='buy-quote'||quote.kind==='offer-quote'};
}
window.addEventListener('pointermove',e=>{
  const p=purchasePointer;if(!p||p.id!==e.pointerId)return;
  if(!p.dragging&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>7){
    p.dragging=true;closeDetail();p.card.classList.add('drag-source');
    const data=offerData(p.offerId,p.kind);if(!data)return;
    const ghost=document.createElement('div');ghost.id='ghost';ghost.className='ghost';ghost.innerHTML='<span class="icon">'+itemVisual(data.p)+'</span>';document.body.append(ghost);
  }
  if(!p.dragging)return;e.preventDefault();
  const ghost=$('ghost');ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  clearPurchaseTargets();const target=purchaseTarget(e.clientX,e.clientY,p);
  if(target)slotEl(target.ref)?.classList.add(target.valid?'buy-target':'buy-rejected');
},{passive:false});
function endPurchase(e,cancel=false){
  const p=purchasePointer;if(!p||p.id!==e.pointerId)return;
  purchasePointer=null;if(!p.dragging)return;
  ignoreClickUntil=performance.now()+350;p.card.classList.remove('drag-source');$('ghost')?.remove();clearPurchaseTargets();
  const target=!cancel&&purchaseTarget(e.clientX,e.clientY,p);
  if(target?.valid)buyOffer(p.offerId,p.kind,target.ref.boardId,target.ref.index);
  else if(target)notify(target.quote.message,'error');
}
window.addEventListener('pointerup',e=>endPurchase(e));window.addEventListener('pointercancel',e=>endPurchase(e,true));
$('read-toggle').addEventListener('click',()=>setReading(!reading));

function showInquiry(result,topic,cargo=null){
 if(!result.reply)return;
 closeDetail();state=result.state;chatReply=result.reply;chatTopic=topic??'';chatCargo=cargo;
 // Keep the current reply visible in the same dialogue panel.
 $('chat-controls').hidden=false;$('chat-toggle').setAttribute('aria-expanded','true');
 const tray=document.querySelector('.visitor-grid'),scroll=tray.scrollTop;renderShop();tray.scrollTop=scroll;
 if(result.fresh)notify('✦ 得到新的線索','success');
}
$('chat-toggle').addEventListener('click',()=>{
 const controls=$('chat-controls');controls.hidden=!controls.hidden;
 $('chat-toggle').setAttribute('aria-expanded',String(!controls.hidden));
 $('visitor-panel').classList.toggle('chatting',!controls.hidden);
 closeDetail();
});
$('chat-topics').addEventListener('click',e=>{const button=e.target.closest('[data-chat-topic]');if(!button||reading)return;showInquiry(askIdentity(state,button.dataset.chatTopic),button.dataset.chatTopic);});
$('commission-requests').addEventListener('click',e=>{
 const accept=e.target.closest('[data-accept]'),handover=e.target.closest('[data-handover]');
 if(reading)return;
 if(accept)applyResult(acceptCommission(state,accept.dataset.accept));
 if(handover)openDeliveryChoice(handover.dataset.handover,'handover',true);
});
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
let recipeTab='ordinary';
const recipeTile=id=>{const p=items[id];return '<button type="button" class="slot occupied reference-slot recipe-tile" data-recipe-item="'+id+'" aria-label="'+esc(p.name+(p.level?'，等級 '+p.level:''))+'">'+itemTileContents(p)+'</button>';};
const recipeArrow='<span class="recipe-arrow" aria-label="合成"><span aria-hidden="true">×2</span><b aria-hidden="true">→</b></span>';
function renderRecipeBook(){
 const data=recipeBook(state.knownRecipes);
 for(const b of $('recipes-dialog').querySelectorAll('[data-recipe-tab]'))b.setAttribute('aria-pressed',String(b.dataset.recipeTab===recipeTab));
 const row=chain=>'<section class="recipe-chain"><h3>'+esc(chain.title)+'</h3><div class="recipe-route">'+chain.nodes.map(recipeTile).join(recipeArrow)+'</div></section>';
 if(recipeTab==='ordinary'){
  const split=Math.ceil(data.chains.length/2);
  $('recipes').innerHTML='<div class="recipe-page">'+data.chains.slice(0,split).map(row).join('')+'</div><div class="recipe-page">'+data.chains.slice(split).map(row).join('')+'</div>';
 }else{
  const known=data.cross.map(r=>'<section class="cross-recipe"><div class="recipe-route">'+recipeTile(r.inputs[0])+'<span class="recipe-operator" aria-label="加上">＋</span>'+recipeTile(r.inputs[1])+'<span class="recipe-operator" aria-label="合成">→</span>'+recipeTile(r.output)+'</div></section>');
  const unknown=Array.from({length:data.unknown},()=>'<section class="cross-recipe undiscovered" aria-label="尚未發現的配方"><span class="recipe-unknown" aria-hidden="true">?</span><span>尚未發現</span></section>');
  const cards=[...known,...unknown];const split=Math.ceil(cards.length/2);
  $('recipes').innerHTML='<div class="recipe-page">'+cards.slice(0,split).join('')+'</div><div class="recipe-page">'+cards.slice(split).join('')+'</div>';
 }
}
function recipeInspect(el,id){if(items[id])showModalInspection($('recipes-dialog'),el,itemDefinitionMarkup(items[id]));}
function queueRecipeInspection(e){
 const el=e.target.closest('[data-recipe-item]');if(!el||e.pointerType==='touch'||hoverAnchor?.el===el)return;
 closeDetail();queueInspection(el,el.dataset.recipeItem,null,recipeInspect);
}
$('recipes-dialog').addEventListener('click',e=>{
 const t=e.target.closest('[data-recipe-tab]');if(t&&t.dataset.recipeTab!==recipeTab){closeDetail();recipeTab=t.dataset.recipeTab;renderRecipeBook();return;}
 const el=e.target.closest('[data-recipe-item]');if(el)queueRecipeInspection(e);
});
$('recipes').addEventListener('pointerover',queueRecipeInspection);
$('recipes').addEventListener('pointerout',e=>{const el=e.target.closest('[data-recipe-item]');if(el&&!el.contains(e.relatedTarget))closeDetail();});
$('recipes').addEventListener('focusin',queueRecipeInspection);
$('recipes').addEventListener('focusout',e=>{if(e.target.closest('[data-recipe-item]'))closeDetail();});
$('recipes-dialog').addEventListener('scroll',closeDetail,true);
$('recipes-dialog').addEventListener('close',closeDetail);
$('recipes-open').addEventListener('click',()=>{if(!reading){closeDetail();renderRecipeBook();$('recipes-dialog').showModal();}});
function refreshMenu(){
  $('save-error').textContent='';
  try{const saved=loadSave(localStorage);$('save-summary').textContent='上次存檔：第 '+saved.state.day+' 日 · '+saved.state.cash+' 金錢 · '+(saved.state.mapId?maps[saved.state.mapId].name:'船上')+' · '+new Date(saved.savedAt).toLocaleString('zh-TW');$('load-game').disabled=false;}
  catch(e){$('save-summary').textContent=e.message;$('load-game').disabled=true;}
}
$('menu-open').addEventListener('click',()=>{if(reading||pointer?.dragging)return;refreshMenu();$('menu-dialog').showModal();});
$('save-game').addEventListener('click',()=>{
  try{storeSave(localStorage,state,{guideHidden,toolsOpen,seenNews:[...seenNews]});refreshMenu();$('save-error').textContent='已儲存目前進度。';notify('已儲存本機進度。','success');}
  catch(e){$('save-error').textContent='儲存失敗：'+e.message;}
});
function restoreGame(newState,ui={}){
  if(reading)setReading(false);
  state=newState;seenNews.clear();for(const key of ui.seenNews??[])seenNews.add(key);guideHidden=!!ui.guideHidden;toolsOpen=!!ui.toolsOpen&&state.scene==='shop';
  selected=null;closeDetail();pointer=null;purchasePointer=null;targetRef=null;chatKey=null;lastRead=null;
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
if(startupMessage.startsWith('無法'))notify(startupMessage,'error');
