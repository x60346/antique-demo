import {items,boardConfig} from './data.js';
import {maps} from './game-data.js';
import {dayVisitors,rememberVisitor} from './world.js';
import {visitors} from './shop-data.js';

export const SAVE_KEY='antique-demo.save.v1';
const integer=(n,min=0)=>Number.isInteger(n)&&n>=min;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const strings=x=>Array.isArray(x)&&x.every(i=>typeof i==='string');
function validate(s){
  if(!object(s)||!integer(s.day,1)||!integer(s.nextId,1)||!integer(s.cash)||!integer(s.visits)||!integer(s.sales)||!integer(s.visitorIndex)||!object(s.boards)||!['shop','explore'].includes(s.scene)||typeof s.open!=='boolean'||typeof s.packing!=='boolean')throw Error('存檔基本資料不完整。');
  const config={...boardConfig};
  if(s.scene==='explore'){
    const m=maps[s.mapId];
    if(!m||!object(s.mapObjects)||!m.objects.every(o=>object(s.mapObjects[o.id])&&typeof s.mapObjects[o.id].used==='boolean'))throw Error('存檔探索資料不完整。');
    config.explore={cols:m.cols,rows:m.rows,name:m.name};
  }else if(s.mapId!==null||s.packing||s.mapObjects!==null)throw Error('存檔場景不一致。');
  const ids=new Set();
  if(Object.keys(s.boards).length!==Object.keys(config).length)throw Error('存檔棋盤數量不符。');
  for(const [id,c] of Object.entries(config)){
    const b=s.boards[id];
    if(!object(b)||b.id!==id||b.name!==c.name||b.cols!==c.cols||b.rows!==c.rows||!Array.isArray(b.slots)||b.slots.length!==c.cols*c.rows)throw Error('存檔棋盤規格不符。');
    for(const i of b.slots){
      if(i===null)continue;
      if(!object(i)||!Object.hasOwn(items,i.itemId)||typeof i.instanceId!=='string'||ids.has(i.instanceId)||!strings(i.restrictions)||!strings(i.lineage)||!strings(i.sourceHistory)||typeof i.stolen!=='boolean'||typeof i.memoryRead!=='boolean'||typeof i.locked!=='boolean'||!['success','partial','failed'].includes(i.memoryStatus))throw Error('存檔物品資料不完整。');
      if(i.itemId==='parcel'&&(!Array.isArray(i.parcelContents)||!i.parcelContents.every(x=>Object.hasOwn(items,x))))throw Error('存檔貨包資料不完整。');
      ids.add(i.instanceId);
    }
  }
  for(const k of ['news','pendingNews','gifts','roomCollection','shipCollection','knownRecipes','knownInteractions','soldOffers'])if(!Array.isArray(s[k]))throw Error('存檔進度不完整。');
  for(const k of ['offerReads','toolStock','toolReads','port'])if(!object(s[k]))throw Error('存檔進度不完整。');
  if(s.visitorQueue!==undefined&&(!Array.isArray(s.visitorQueue)||!s.visitorQueue.length||!s.visitorQueue.every(id=>Object.hasOwn(visitors,id))||new Set(s.visitorQueue).size!==s.visitorQueue.length||s.visitorQueueDay!==s.day))throw Error('存檔來客資料不完整。');
  if(s.scheduleSeed!=null&&(!integer(s.scheduleSeed)||s.scheduleSeed>4294967295))throw Error('存檔來客資料不完整。');
  if(!['available','accepted','completed'].includes(s.commissionStatus)||!['security','economy','modernization'].every(k=>integer(s.port[k])&&s.port[k]<=100)||s.open&&s.visitorIndex>=dayVisitors(s).length)throw Error('存檔營業資料不完整。');
  if(s.commissionStatuses!==undefined&&(!object(s.commissionStatuses)||!Object.values(s.commissionStatuses).every(v=>['available','accepted','completed'].includes(v))))throw Error('委託進度不完整。');
  if(s.inquiries!==undefined&&(!object(s.inquiries)||!object(s.inquiries.items)||!object(s.inquiries.visits)||!Object.values(s.inquiries.items).every(v=>typeof v==='string')||!Object.values(s.inquiries.visits).every(v=>object(v)&&Object.values(v).every(x=>typeof x==='string'))))throw Error('詢問紀錄不完整。');
  return s;
}
// Optional UI metadata: old schema-1 saves remain valid and are never rewritten on load.
const readUi=(ui,state)=>({guideHidden:!!ui?.guideHidden,toolsOpen:state.scene==='shop'&&!!ui?.toolsOpen,seenNews:[...new Set((Array.isArray(ui?.seenNews)?ui.seenNews:[]).filter(key=>state.news.some(n=>n&&n.day+':'+n.id===key)))]});
export function encodeSave(state,ui={},now=new Date()){
  validate(state);
  return JSON.stringify({schema:1,savedAt:now.toISOString(),state,ui:readUi(ui,state)});
}
export function decodeSave(raw){
  if(typeof raw!=='string')throw Error('尚無本機存檔。');
  let record;try{record=JSON.parse(raw);}catch{throw Error('無法解析本機存檔。');}
  if(!object(record)||record.schema!==1||typeof record.savedAt!=='string'||!Number.isFinite(Date.parse(record.savedAt)))throw Error('存檔版本不相容。');
  validate(record.state);
  const state=rememberVisitor({...record.state,inquiries:record.state.inquiries?.visit===record.state.day+':'+record.state.visitorIndex?record.state.inquiries:{items:{},visits:{}}});
  return {...record,state,ui:readUi(record.ui,state)};
}
export function storeSave(storage,state,ui,now){
  const raw=encodeSave(state,ui,now);storage.setItem(SAVE_KEY,raw);return decodeSave(raw);
}
export const loadSave=storage=>decodeSave(storage.getItem(SAVE_KEY));
export const clearSave=storage=>storage.removeItem(SAVE_KEY);
