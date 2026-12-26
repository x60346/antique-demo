// Presentation-only sizing. Neither board data nor save state is edited here.
export const CELL_GAP = 5;
export function sharedCellSize(boards, gap=CELL_GAP) {
  if (!boards.length) return 0;
  return Math.max(1, Math.floor(Math.min(...boards.flatMap(({cols,rows,width,height})=>[
    (width-(cols-1)*gap)/cols,
    Number.isFinite(height)?(height-(rows-1)*gap)/rows:Infinity
  ]))));
}
function measure(board, bounded) {
  const grid=board.querySelector('.grid');
  const css=getComputedStyle(grid), outer=getComputedStyle(board);
  const px=(x)=>Number.parseFloat(x)||0;
  const head=board.querySelector('.board-head');
  const width=board.clientWidth-px(outer.paddingLeft)-px(outer.paddingRight)-px(css.paddingLeft)-px(css.paddingRight)-2;
  const height=bounded?board.clientHeight-px(outer.paddingTop)-px(outer.paddingBottom)-(head?head.offsetHeight+px(getComputedStyle(head).marginBottom):0)-px(css.paddingTop)-px(css.paddingBottom)-2:Infinity;
  return {cols:px(css.getPropertyValue('--cols')),rows:px(css.getPropertyValue('--rows')),width,height};
}
function sizeBoards(container, bounded) {
  const boards=[...container.querySelectorAll('.board')];
  if(!boards.length || !container.getBoundingClientRect().width) return 0;
  const gap=Number.parseFloat(getComputedStyle(boards[0].querySelector(".grid")).columnGap)||CELL_GAP;
  const cell=sharedCellSize(boards.map(b=>measure(b,bounded)),gap);
  container.style.setProperty('--cell',cell+'px');
  return cell;
}
function init() {
  const layout=document.getElementById('game-layout');
  const boardRoot=document.getElementById('boards');
  const dialog=document.getElementById('layout-test-dialog');
  const test=document.getElementById('layout-test');
  const measureNow=()=>{
    const size=sizeBoards(layout,true);
    if(size) document.documentElement.style.setProperty("--cell",size+"px");
    if(dialog.open) {
      const cell=sizeBoards(test,true);
      document.getElementById('layout-test-result').textContent='共同格位：'+cell+' × '+cell+' CSS px。船艙 40 格、背包 24 格（僅示意）。';
    }
  };
  let frame;
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(measureNow)};
  const resize=new ResizeObserver(schedule);
  resize.observe(layout);
  const observeBoards=()=>{resize.disconnect();resize.observe(layout);resize.observe(test);boardRoot.querySelectorAll('.board').forEach(b=>resize.observe(b));schedule()};
  new MutationObserver(observeBoards).observe(boardRoot,{childList:true});
  observeBoards();window.addEventListener('resize',schedule);
  document.getElementById('layout-test-open')?.addEventListener('click',()=>{
    const bounds=layout.querySelector('[data-board="cabin"]')?.getBoundingClientRect();
    const bag=layout.querySelector('[data-board=bag]')?.getBoundingClientRect();
    test.style.height=Math.max(170,bounds?.height||Math.round(innerHeight*.40))+'px';
    test.style.width=(bounds&&bag?bounds.width+bag.width+10:Math.round(innerWidth*.75))+'px';
    test.style.maxWidth='100%';
    test.innerHTML=[['cabin','船艙',8,5],['bag','背包',6,4]].map(([id,label,cols,rows])=>
      '<section class="board" data-board="'+id+'"><div class="board-head"><h3>'+label+'棋盤</h3><span class="count">'+cols+' × '+rows+'</span></div><div class="grid" style="--cols:'+cols+';--rows:'+rows+'">'+Array.from({length:cols*rows},(_,i)=>'<div class="slot '+(i<3?'occupied':'empty')+'">'+(i<3?'<span class="icon">'+['🐚','🪙','🏺'][i]+'</span>':'')+'</div>').join('')+'</div></section>').join('');
    document.getElementById('menu-dialog').close();dialog.showModal();schedule();
  });
  resize.observe(test);
}
if(typeof document!=='undefined') init();
