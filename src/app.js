import {items,recipes,categories,ordinaryTerminal} from './data.js';
import {createState,at,same,inspectDrop,drop,discard,used} from './engine.js';

const $=id=>document.getElementById(id);
let state=createState(), selected=null, hover=null, pointer=null, targetRef=null, confirmation=null;
const coords=el=>el?.closest('.slot')?{boardId:el.closest('.slot').dataset.boardId,index:Number(el.closest('.slot').dataset.index)}:null;
const slotEl=ref=>ref?document.querySelector(`.slot[data-board-id="${ref.boardId}"][data-index="${ref.index}"]`):null;
const label=ref=>state.boards[ref.boardId].name+' '+(ref.index+1)+' 格';
function notify(message,kind='info'){
  $('feedback').className='feedback '+kind;
  $('message').textContent=message;
  $('feedback').firstElementChild.textContent=kind==='success'?'✓':kind==='error'?'!':'●';
}
function renderBoards(){
  $('boards').innerHTML=Object.values(state.boards).map(board=>`
    <section class="board" data-board="${board.id}" aria-label="${board.name}棋盤">
      <div class="board-head"><h3>${board.name}棋盤</h3><span class="count">${used(board)} / ${board.slots.length} 格</span></div>
      <div class="grid" style="--cols:${board.cols}">${board.slots.map((inst,i)=>{
        const ref={boardId:board.id,index:i},p=inst&&items[inst.itemId],chosen=same(selected,ref);
        if(!p)return `<button class="slot empty" data-board-id="${board.id}" data-index="${i}" aria-label="${label(ref)}，空格"><span class="number">${i+1}</span></button>`;
        const lvl=p.level?'Lv.'+p.level:p.tool?'工具':p.junk?'垃圾':'指定';
        return `<button class="slot occupied ${p.junk?'junk':''} ${p.tool?'tool':''} ${chosen?'selected':''}" data-board-id="${board.id}" data-index="${i}" data-item-id="${p.id}" data-instance-id="${inst.instanceId}" aria-label="${label(ref)}，${p.name}，${lvl}" aria-pressed="${chosen}"><span class="level">${lvl}</span>${ordinaryTerminal(p.id)?'<span class="terminal" aria-label="普通合成終點">◆</span>':''}<span class="icon" aria-hidden="true">${p.icon}</span><span class="name">${p.name}</span></button>`;
      }).join('')}</div>
    </section>`).join('');
  renderDetail();
}
function renderDetail(){
  const ref=hover&&at(state,hover)?hover:selected;
  const inst=at(state,ref);
  $('discard').disabled=!at(state,selected)||!!at(state,selected)?.locked;
  $('discard').textContent=at(state,selected)?'丟棄：'+items[at(state,selected).itemId].name:'丟棄選取物品';
  $('clear').disabled=!selected;
  $('detail-id').textContent=inst?label(ref):'';
  $('detail').className='details'+(inst?'':' empty');
  if(!inst){$('detail').textContent='將滑鼠移到物品上，或點選物品查看說明。';return;}
  const p=items[inst.itemId],tags=[p.level?'Lv.'+p.level:'無階級',...categories(p.id),ordinaryTerminal(p.id)?'普通合成終點':'',p.junk?'不可普通合成':''].filter(Boolean);
  $('detail').innerHTML=`<div class="item-detail"><span class="detail-icon" aria-hidden="true">${p.icon}</span><div><h4>${p.name}</h4><div class="tags">${tags.map(t=>'<span class="tag">'+t+'</span>').join('')}</div><p>${p.description}</p></div></div>`;
}
function select(ref){
  if(!at(state,ref)){notify('此格沒有物品，請先選取一件物品。','error');return;}
  selected=ref;hover=null;renderBoards();slotEl(ref)?.focus({preventScroll:true});
  notify('已選取 '+items[at(state,ref).itemId].name+'；請點選目的格，或按下取消選取。');
}
function perform(from,to){
  const result=drop(state,from,to);
  const origin=at(state,from),dest=at(state,to);
  state=result.state;selected=null;hover=null;renderBoards();
  if(result.kind==='merge')notify('合成成功：'+items[origin.itemId].name+' ＋ '+items[dest.itemId].name+' → '+items[result.output.itemId].name+'，產物位於 '+label(to)+'。','success');
  else if(result.kind==='move')notify('已移動 '+items[origin.itemId].name+' 至 '+label(to)+'。','success');
  else if(result.kind==='swap')notify('無適用配方，已交換 '+items[origin.itemId].name+' 與 '+items[dest.itemId].name+' 的位置。','success');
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
  if(targetRef){const el=slotEl(targetRef);el?.classList.remove('target-move','target-swap','target-merge','target-invalid');}
  targetRef=null;
}
function updateTarget(x,y){
  const to=coords(document.elementFromPoint(x,y));
  clearTarget(); targetRef=to;
  if(to){const result=inspectDrop(state,pointer.from,to);slotEl(to)?.classList.add('target-'+result.kind);notify(result.message,result.kind==='invalid'?'error':'info');}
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
$('confirm').addEventListener('close',()=>{const fn=confirmation;confirmation=null;if($('confirm').returnValue==='ok')fn?.();$('confirm').returnValue='';});
$('discard').addEventListener('click',()=>{
  const ref=selected,inst=at(state,ref);if(!inst)return;
  confirmAction('丟棄 '+items[inst.itemId].name+'？','確認後物品會從棋盤移除，不會獲得貨款。',()=>{
    if(at(state,ref)?.instanceId!==inst.instanceId)return;
    const result=discard(state,ref);state=result.state;selected=null;hover=null;renderBoards();notify(result.message,result.kind==='discard'?'success':'error');
  });
});
function reset(fixture){state=createState(fixture);selected=null;hover=null;renderBoards();notify(fixture==='full'?'已載入滿格測試：兩側沒有空格，仍可交換、合成及丟棄。':'已恢復初始測試配置。','success');}
$('reset').addEventListener('click',()=>confirmAction('重置測試？','目前棋盤操作會清除，恢復初始物品。',()=>reset('standard')));
$('full').addEventListener('click',()=>confirmAction('載入滿格測試？','目前棋盤操作會清除，兩側棋盤都會填滿。',()=>reset('full')));
$('recipes').innerHTML=recipes.map(r=>`<div class="recipe"><span>${r.inputs.map(id=>items[id].name).join(' ＋ ')}</span><b>→</b><span class="result ${r.type==='cross'?'cross':''}">${items[r.output].name}${r.type==='cross'?'（跨系列）':''}</span></div>`).join('');
renderBoards();
