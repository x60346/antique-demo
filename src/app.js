import {items,recipes,categories,ordinaryTerminal} from './data.js';
import {at,same,used} from './engine.js';
import {toolShop,maps} from './game-data.js';
import {newGame,visibleBoards,sceneCell,gameDrop,inspectGameDrop,gameDiscard,enterBay,enterLocation,currentMap,nextMapId,canAdvance,advanceMap,setPacking,returnShip,cashPrice,quoteBuy,confirmBuy,quoteSale,confirmSale,bagHasKnife} from './game.js';

import {shopConfig,commission} from './shop-data.js';
import {activeVisitor,visitOffers,sourceName,nextVisitor,closeShop,openShop,quoteOffer,confirmOffer,acceptCommission,quoteCommission,confirmCommission,quoteUnpack,confirmUnpack} from './shop.js';

const $=id=>document.getElementById(id);
let state=newGame(), selected=null, hover=null, pointer=null, targetRef=null, confirmation=null, toolsOpen=false, chatKey=null;
const coords=el=>el?.closest('.slot')?{boardId:el.closest('.slot').dataset.boardId,index:Number(el.closest('.slot').dataset.index)}:null;
const slotEl=ref=>ref?document.querySelector(`.slot[data-board-id="${ref.boardId}"][data-index="${ref.index}"]`):null;
const label=ref=>state.boards[ref.boardId].name+' '+(ref.index+1)+' 格';
function notify(message,kind='info'){
  $('feedback').className='feedback '+kind;
  $('message').textContent=message;
  $('feedback').firstElementChild.textContent=kind==='success'?'✓':kind==='error'?'!':'●';
}
function renderShopProduct(){
  const product=$('product').value,price=cashPrice(state,product);
  $('buy-description').textContent=price===0?'缺少小刀且貨款不足，可免費領取一把替代工具。':items[product].name+' · '+price+' 貨款（工具不耗損）';
  $('buy').textContent=price===0?'領取替代小刀':'購入';
}
function renderShop(){
  const v=activeVisitor(state);
  $('day-status').textContent='營業第 '+state.day+' 日';
  $('visitor-status').textContent=v?'來客 '+(state.visitorIndex+1)+' / '+shopConfig.order.length:'已打烊';
  $('next-visitor').hidden=!v;
  $('next-visitor').textContent=state.visitorIndex===shopConfig.order.length-1?'送走最後一位來客':'下一位來客';
  $('shop-day').textContent=state.open?'結束營業':'再次營業';
  $('tool-toggle').setAttribute('aria-expanded',String(toolsOpen));
  $('tool-toggle').textContent=toolsOpen?'返回交易櫃檯':'拜訪常設工具店';
  $('tools-panel').hidden=!toolsOpen;
  $('visitor-panel').hidden=!v||toolsOpen;
  $('closed-shop').hidden=!!v||toolsOpen;
  if(v){
    $('visitor-icon').textContent=v.icon;
    $('buyer-name').textContent=v.name;
    $('buyer-role').textContent=v.role;
    $('buyer-dialogue').textContent=v.dialogue;
    $('buyer-demand').textContent=v.demand;
    $('offers').innerHTML=visitOffers(state).map(o=>{
      const item=items[o.itemId];
      return '<article class="offer"><span class="offer-icon" aria-hidden="true">'+item.icon+'</span><div><strong>'+item.name+'</strong><span class="offer-meta">'+(o.contents?'整包販售 · 內容未公開':item.level?'Lv.'+item.level:item.tool?'工具':'古物')+' · '+o.price+' 貨款</span><span class="offer-info">'+item.description+'</span></div><button class="secondary" data-offer="'+o.offerId+'" '+(o.sold?'disabled':'')+'>'+ (o.sold?'已成交':'詢價購入')+'</button></article>';
    }).join('')||'<p class="muted small">這位客人只收購貨物。</p>';
    const key=state.day+':'+state.visitorIndex;
    if(chatKey!==key){
      chatKey=key;
      $('chat-topic').innerHTML=Object.keys(v.chats).map(t=>'<option>'+t+'</option>').join('');
      $('chat-reply').textContent='';
    }
  }
  const status=state.commissionStatus,collector=!!v&&v.id===commission.customerId;
  $('commission-panel').hidden=toolsOpen||(!collector&&status==='available');
  $('commission-description').textContent=commission.description;
  $('commission-state').textContent=status==='completed'?'已完成':status==='accepted'?(collector?'已接受｜選取符合條件物品後交付。':'已接受｜等收藏家再次來訪即可交付。'):'可接受｜無試作期限。';
  $('accept-commission').hidden=!collector||status!=='available';
  $('deliver-commission').hidden=!collector||status!=='accepted';
}
function renderContext(){
  const shop=state.scene==='shop',map=currentMap(state),next=nextMapId(state);
  $('cash').textContent=state.cash;
  $('trade').hidden=!shop;
  $('explore-note').hidden=shop;
  $('scene-title').textContent=shop?(state.open?'開店｜船上交易':'打烊｜船上整理'):(state.packing?'打包｜':'探索｜')+map.name;
  $('scene-hint').textContent=shop
    ?'迎接來客，或整理貨物、補充工具後前往探索。'
    :(state.packing?'整理並決定要帶回的物品；回船後地圖不保留。':'拖曳或點選工具，再選擇場景物件；散落物可自行拾取。');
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
  $('progress').textContent='探索造訪 '+state.visits+' 次 · 已完成 '+state.sales+' 筆販售';
}
function renderBoards(){
  renderContext();
  $('boards').classList.toggle('exploring',state.scene==='explore');
  $('boards').innerHTML=visibleBoards(state).map(id=>state.boards[id]).map(board=>`
    <section class="board" data-board="${board.id}" data-theme="${board.id==='explore'?currentMap(state)?.theme:''}" aria-label="${board.name}棋盤">
      <div class="board-head"><h3>${board.name}${board.id==='explore'?'地圖':'棋盤'}</h3><span class="count">${board.id==='explore'?used(board)+' 件散落物':used(board)+' / '+board.slots.length+' 格'}</span></div>
      <div class="grid" style="--cols:${board.cols}">${board.slots.map((inst,i)=>{
        const ref={boardId:board.id,index:i},p=inst&&items[inst.itemId],chosen=same(selected,ref);
        const cell=sceneCell(state,ref);
        if(cell){
          const kind=cell.kind==='terrain'?cell.type:cell.kind==='entrance'?'entrance':'object';
          const sub=cell.kind==='entrance'?'入口':cell.kind==='object'?(cell.spent?'已處理':items[cell.tool].name):'地形';
          return `<button class="slot scenery ${kind} ${cell.spent?'spent':''}" data-board-id="${board.id}" data-index="${i}" title="${cell.description??cell.name}" aria-label="${cell.name}，${sub}"><span class="level">${sub}</span><span class="icon" aria-hidden="true">${cell.icon}</span><span class="name">${cell.name}</span></button>`;
        }
        if(!p)return `<button class="slot empty" data-board-id="${board.id}" data-index="${i}" aria-label="${label(ref)}，空格"><span class="number">${i+1}</span></button>`;
        const lvl=p.level?'Lv.'+p.level:p.tool?'工具':p.junk?'垃圾':p.id==='parcel'?'整包':'指定';
        return `<button class="slot occupied ${p.junk?'junk':''} ${p.tool?'tool':''} ${chosen?'selected':''}" data-board-id="${board.id}" data-index="${i}" data-item-id="${p.id}" data-instance-id="${inst.instanceId}" title="${p.name} · ${lvl}｜${p.description}" aria-label="${label(ref)}，${p.name}，${lvl}" aria-pressed="${chosen}"><span class="level">${lvl}</span>${ordinaryTerminal(p.id)?'<span class="terminal" aria-label="普通合成終點">◆</span>':''}<span class="icon" aria-hidden="true">${p.icon}</span><span class="name">${p.name}</span></button>`;
      }).join('')}</div>
    </section>`).join('');
  renderDetail();
}
function renderDetail(){
  const ref=hover&&(at(state,hover)||sceneCell(state,hover))?hover:selected;
  const inst=at(state,ref);
  $('discard').disabled=!at(state,selected)||!!at(state,selected)?.locked;
  $('discard').textContent=at(state,selected)?'丟棄：'+items[at(state,selected).itemId].name:'丟棄選取物品';
  $('clear').disabled=!selected;
  const cell=sceneCell(state,ref);
  const sale=selected?quoteSale(state,selected):null;
  $('sell').disabled=!selected||!activeVisitor(state);
  const sel=at(state,selected);
  $('unpack').hidden=state.scene!=='shop'||sel?.itemId!=='parcel';
  $('deliver-commission').disabled=!selected;
  $('sale-preview').textContent=sale?.kind==='sale-quote'?items[sale.itemId].name+' · '+sale.price+' 貨款':selected&&activeVisitor(state)?sale?.message??'目前不收購此物品':'先點選欲售物品';
  $('detail-id').textContent=inst||cell?label(ref):'';
  $('detail').className='details'+(inst?'':' empty');
  if(cell){
    $('detail').className='details';
    $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${cell.icon}</span><div><h4>${cell.name}</h4><div class="tags"><span class="tag">${cell.kind==='terrain'?'地形 · 不可拾取':cell.kind==='entrance'?'入口 · 單向接續':'場景物件 · 不可拾取'}</span></div><p>${cell.kind==='terrain'?(cell.description??'此處不能放置物品。'):cell.kind==='entrance'?cell.description:cell.spent?(cell.spentDescription??'本趟已完成互動，重新造訪才會恢復。'):cell.description}</p></div></div>`;return;
  }
  if(!inst){$('detail').textContent='將滑鼠移到物品上，或點選物品查看說明。';return;}
  const p=items[inst.itemId],tags=[p.level?'Lv.'+p.level:'無階級',...categories(p.id),ordinaryTerminal(p.id)?'普通合成終點':'',p.junk?'不可普通合成':''].filter(Boolean);
  $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${p.icon}</span><div><h4>${p.name}</h4><div class="tags">${tags.map(t=>'<span class="tag">'+t+'</span>').join('')}</div><p>${p.description}</p><p>取得來源：${sourceName(inst.source)}</p></div></div>`;
}
function select(ref){
  if(!at(state,ref)){
    const cell=sceneCell(state,ref);if(cell){hover=ref;renderDetail();if(cell.kind==='entrance'){requestAdvance();return;}notify(cell.kind==='terrain'?(cell.description??'此處是地形，不可移動。'):cell.spent?(cell.spentDescription??'本趟已完成互動。'):'請將'+items[cell.tool].name+'拖到'+cell.name+'，或先點選工具再點場景。');return;}
    notify('此格沒有物品，請先選取一件物品。','error');return;}
  selected=ref;hover=null;renderBoards();slotEl(ref)?.focus({preventScroll:true});
  notify('已選取 '+items[at(state,ref).itemId].name+'；請點選目的格，或按下取消選取。');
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
  if(selected&&same(selected,ref)){selected=null;hover=ref;renderBoards();notify('已取消選取。');slotEl(ref)?.focus({preventScroll:true});return;}
  if(selected){perform(selected,ref);return;}
  select(ref);
}
const boardRoot=$('boards');
boardRoot.addEventListener('pointerover',e=>{
  if(pointer?.dragging||e.pointerType==='touch')return;
  const r=coords(e.target); if(!same(r,hover)){hover=r;renderDetail();}
});
boardRoot.addEventListener('pointerleave',()=>{if(!pointer?.dragging){hover=null;renderDetail();}});
boardRoot.addEventListener('focusin',e=>{if(!pointer?.dragging){hover=coords(e.target);renderDetail();}});
boardRoot.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||pointer)return;
  ignoreClickUntil=0;
  const ref=coords(e.target);if(!ref||!at(state,ref))return;
  pointer={id:e.pointerId,from:ref,x:e.clientX,y:e.clientY,dragging:false};
});
function clearTarget(){
  if(targetRef){const el=slotEl(targetRef);el?.classList.remove('target-move','target-swap','target-merge','target-invalid','target-interact');}
  targetRef=null;
}
function updateTarget(x,y){
  const to=coords(document.elementFromPoint(x,y));
  clearTarget(); targetRef=to;
  if(to){const result=inspectGameDrop(state,pointer.from,to);slotEl(to)?.classList.add('target-'+result.kind);notify(result.message,result.kind==='invalid'?'error':'info');}
  else notify('移至有效格位以操作；放在外側不會丟棄。');
}
window.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  if(!pointer.dragging&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7){
    pointer.dragging=true;selected=null;hover=null;
    // Maintain DOM while the pointer is engaged, so touch drag remains stable.
    document.querySelectorAll('.selected').forEach(el=>el.classList.remove('selected'));
    slotEl(pointer.from)?.classList.add('drag-source');
    const p=items[at(state,pointer.from).itemId];
    const ghost=document.createElement('div');ghost.id='ghost';ghost.className='ghost';ghost.innerHTML='<span>'+p.icon+'</span>'+p.name;document.body.append(ghost);
    renderDetail();
  }
  if(pointer.dragging){e.preventDefault();const ghost=$('ghost');ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';updateTarget(e.clientX,e.clientY);}
},{passive:false});
let ignoreClickUntil=0;
function endPointer(e,cancel=false){
  if(!pointer||e.pointerId!==pointer.id)return;
  const p=pointer;
  if(p.dragging){
    const to=cancel?null:coords(document.elementFromPoint(e.clientX,e.clientY));
    clearTarget();$('ghost')?.remove();slotEl(p.from)?.classList.remove('drag-source');
    pointer=null;ignoreClickUntil=performance.now()+350;
    if(cancel){selected=null;hover=null;renderBoards();notify('拖曳已取消，物品留在原處。','error');}
    else perform(p.from,to);
  }else pointer=null;
}
window.addEventListener('pointerup',e=>endPointer(e));
window.addEventListener('pointercancel',e=>endPointer(e,true));
boardRoot.addEventListener('click',e=>{if(performance.now()<ignoreClickUntil&&e.detail!==0)return;activate(coords(e.target));});
$('clear').addEventListener('click',()=>{selected=null;hover=null;renderBoards();notify('已取消選取。');});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('confirm').open){if(pointer?.dragging)endPointer({pointerId:pointer.id},true);selected=null;hover=null;renderBoards();notify('已取消選取。');}});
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
  state=result.state;selected=null;hover=null;renderBoards();notify(result.message,'success');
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
  confirmAction('販售 '+items[quote.itemId].name+'？',activeVisitor(state).name+'出價 '+quote.price+' 貨款。確認後才會移除商品並收款。',()=>applyResult(confirmSale(state,quote)));
});
$('scene-primary').addEventListener('click',()=>{
  if(state.scene==='shop'){toolsOpen=false;applyResult(enterBay(state));return;}
  if(!state.packing){applyResult(setPacking(state,true));return;}
  const left=used(state.boards.explore);
  confirmAction('確認返回船上？',left?'地圖仍有 '+left+' 件物品，離開後不保留。只有背包物品會帶回船上。':'將背包物品帶回船上；本張探索地圖不保留。',()=>applyResult(returnShip(state)));
});
$('scene-secondary').addEventListener('click',()=>{toolsOpen=false;applyResult(state.scene==='shop'?enterLocation(state,'warehouse'):setPacking(state,false));});
$('tool-toggle').addEventListener('click',()=>{toolsOpen=!toolsOpen;renderShop();});
$('tool-close').addEventListener('click',()=>{toolsOpen=false;renderShop();});
$('next-visitor').addEventListener('click',()=>{
  confirmAction('送走目前來客？','未成交商品將由客人帶走，已購貨物及委託保留。',()=>{toolsOpen=false;applyResult(nextVisitor(state));});
});
$('shop-day').addEventListener('click',()=>{
  if(!state.open){toolsOpen=false;applyResult(openShop(state));return;}
  confirmAction('結束今日營業？','今日尚未接待的客人不再來訪。已購貨物、背包與委託保留。',()=>{toolsOpen=false;applyResult(closeShop(state));});
});
$('offers').addEventListener('click',e=>{
  const button=e.target.closest('[data-offer]');if(!button)return;
  const quote=quoteOffer(state,button.dataset.offer,$('offer-destination').value);
  if(quote.kind!=='offer-quote'){notify(quote.message,'error');return;}
  const p=items[quote.itemId];
  confirmAction('購入'+p.name+'？','支付 '+quote.price+' 貨款，放入 '+state.boards[quote.boardId].name+' '+(quote.index+1)+' 格。'+(quote.itemId==='parcel'?'整包購買，拆包後才知道內容。':''),()=>applyResult(confirmOffer(state,quote)));
});
$('chat-ask').addEventListener('click',()=>{const v=activeVisitor(state);if(v)$('chat-reply').textContent=v.chats[$('chat-topic').value]??'';});
$('accept-commission').addEventListener('click',()=>applyResult(acceptCommission(state)));
$('deliver-commission').addEventListener('click',()=>{
  const quote=quoteCommission(state,selected);
  if(quote.kind!=='commission-quote'){notify(quote.message,'error');return;}
  confirmAction('交付指定船模？','交付後移除該件船模，獲得 '+quote.price+' 貨款。',()=>applyResult(confirmCommission(state,quote)));
});
$('unpack').addEventListener('click',()=>{
  const quote=quoteUnpack(state,selected);
  if(quote.kind!=='unpack-quote'){notify(quote.message,'error');return;}
  confirmAction('拆開已購入的貨包？','拆包會以原格及另外 '+(quote.count-1)+' 個空格存放 '+quote.count+' 件貨物，確認後才揭露內容。',()=>applyResult(confirmUnpack(state,quote)));
});
function requestAdvance(){
  if(!canAdvance(state)){notify('入口尚未開放，或目前正處於打包階段。','error');return;}
  const left=used(state.boards.explore),name=maps[nextMapId(state)].name;
  confirmAction('前往'+name+'？','無法回到前一張地圖。'+(left?'地圖仍有 '+left+' 件物品，未帶走的物品不會保留。':'未帶走的物品不會保留。')+'只有背包內容會帶入下一張地圖。',()=>applyResult(advanceMap(state)));
}
$('next-map').addEventListener('click',requestAdvance);
$('product').innerHTML=Object.entries(toolShop.prices).map(([id,price])=>'<option value="'+id+'">'+items[id].name+' · '+price+'</option>').join('');
$('product').addEventListener('change',renderShopProduct);
$('recipes').innerHTML=recipes.map(r=>`<div class="recipe"><span>${r.inputs.map(id=>items[id].name).join(' ＋ ')}</span><b>→</b><span class="result ${r.type==='cross'?'cross':''}">${items[r.output].name}${r.type==='cross'?'（跨系列）':''}</span></div>`).join('');
renderBoards();
