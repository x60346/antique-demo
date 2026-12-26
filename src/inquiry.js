// Authored testimony, separate from supernatural memories and actual item properties.
import {activeVisitor,visitOffers} from './shop.js';
import {items} from './data.js';
import {visitors} from './shop-data.js';
import {dayVisitors} from './world.js';
const identity={
 inspector:['我替幾位藏家尋貨。姓名不便公開。','價錢先不急。原來的登錄號碼和轉手紀錄，能不能讓我抄一份？'],
 proxy:['我替私人藏家跑腿，雇主的名字不能說。','有原盒最好；沒有也無妨，藏家主要看品相。'],
 'retired-fisher':['我在漁灣跑船三十多年，現在只修修漁具。','自用的東西耐不耐用最重要，沒必要抄什麼登錄號碼。'],
 collector:['我收藏地方工藝和航海器物，家裡有一整間展示室。','有原盒、年代或工匠記號，我會一併收下。'],
};
export function identityQuestions(v){
 const replies=identity[v.id]??(v.role==='賣家'?['我在港區收貨轉賣，這些都是這次帶來的貨。','我能說明收貨時的情況，但未必有原始憑證。']:['我在港區找自己需要的收藏，偶爾也替熟人尋貨。','要看物品本身；有來源紀錄當然更好。']);
 return [{id:'occupation',question:'平時做什麼？',reply:replies[0]},{id:'records',question:'在意來源文件嗎？',reply:replies[1]}];
}
export function cargoReply(o){
 const i=o.instance;
 if(i.authenticity==='fake')return '這只盤子是在新窯的貨攤收來的。店主說底下的舊印是照樣畫的。';
 if(i.authenticity==='genuine')return '是舊宅清出來的餐具，原主人說家裡用了很多年。';
 if(i.itemId==='parcel')return '封包是交貨時就包好的，我沒拆過，裡面到底有什麼我也不確定。';
 if(i.stolen)return '那人急著出手，沒留下姓名或收據。';
 if(i.restrictions.length)return '交貨的人沒附登錄文件，原來的收藏盒也沒一起交來。';
 if(i.provenance==='有登錄的私人收藏')return '原收藏家的登錄卡和銀幣一起交給我，還留在盒裡。';
 if(i.provenance==='近期地方工坊')return '上週才從工坊取來，師傅剛上完色。';
 if(i.provenance==='普羅旺斯工坊')return '從地方工坊收的，底座還留著工匠的印記。';
 if(i.itemId==='D1')return '夾在一疊離港旅客留下的信件裡，背面還有些字。';
 if(i.itemId==='F2')return '是私人整理舊藏時交給我的，收藏格上有年代註記。';
 if(i.itemId==='companyMedal')return '原主人說以前在船公司工作，章面還留著紀念年份。';
 return '是港區收回來的一批舊貨，上一手沒交代更早的來歷。';
}
export const visitInquiryKey=s=>s.day+':'+s.visitorIndex;
export const knownInquiry=(s,id)=>s.inquiries?.items?.[id]??null;
export const identityRecord=s=>s.inquiries?.visits?.[visitInquiryKey(s)]??{};
export function askCargo(s,id){
 const o=visitOffers(s).find(o=>o.offerId===id&&!o.sold);
 if(!o)return {state:s,reply:null,fresh:false};
 const reply=cargoReply(o),key=o.instance.instanceId,fresh=!knownInquiry(s,key);
 return {state:{...s,inquiries:{...s.inquiries,items:{...s.inquiries?.items,[key]:reply},itemContext:{...s.inquiries?.itemContext,[key]:{name:items[o.itemId].name,itemId:o.itemId,visitor:activeVisitor(s).name,day:s.day}}}},reply,fresh};
}
export function askIdentity(s,id){
 const v=activeVisitor(s),q=v&&identityQuestions(v).find(q=>q.id===id);
 if(!q)return {state:s,reply:null,fresh:false};
 const old=identityRecord(s),fresh=!old[id];
 return {state:{...s,inquiries:{...s.inquiries,visits:{...s.inquiries?.visits,[visitInquiryKey(s)]:{...old,[id]:q.reply}},visitContext:{...s.inquiries?.visitContext,[visitInquiryKey(s)]:{name:v.name,day:s.day}}}},reply:q.reply,fresh};
}

// Preserve identity and merchandise entries even when the customer or item leaves.
export function inquiryJournal(s){
 const i=s.inquiries??{},owned=Object.values(s.boards??{}).flatMap(b=>b.slots??[]).filter(Boolean),offers=visitOffers(s);
 const cargo=Object.entries(i.items??{}).map(([key,reply])=>{
  const item=owned.find(x=>x.instanceId===key)??offers.find(x=>x.instance.instanceId===key)?.instance;
  const c=i.itemContext?.[key]??{name:items[item?.itemId]?.name??'舊貨記錄',itemId:item?.itemId};
  return {key,...c,reply};
 });
 const people=Object.entries(i.visits??{}).map(([key,answers])=>{
  const [day,index]=key.split(':').map(Number);
  const c=i.visitContext?.[key]??{name:visitors[dayVisitors({...s,day})[index]]?.name??'來訪客人',day};
  return {key,...c,answers:Object.entries(answers).map(([id,reply])=>({question:id==='occupation'?'平時做什麼？':'在意來源文件嗎？',reply}))};
 });
 return {cargo:cargo.reverse(),people:people.reverse()};
}
