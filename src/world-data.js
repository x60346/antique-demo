// Fixed, fictional Marseille trial events. Dates refer to demo days, not real history.
export const portBase=Object.freeze({security:60,economy:60,modernization:45});
export const newsData=Object.freeze([
  {id:'circulation',start:1,end:null,category:'流通公告',title:'古文物交易查緝公告',body:'港區要求持有特殊登錄記號的古錢幣及陶器出示來源文件。查緝人員可能以一般買家身分詢價。來源不明不等同贓物。',effect:'流通受限或已知贓物的交易具有查緝風險；一般買家不收購。'},
  {id:'wind',start:2,end:3,category:'探索消息',title:'強風過後沿岸出現漂流物',body:'昨夜海風吹起浪湧，漁灣岸邊出現新的舊貨。漁民提醒留意漂流物。',effect:'第 2～3 日重訪沿岸漁灣時新增兩件散落物。',map:'bay',additions:{23:{itemId:'C1',restrictions:['marseille'],observation:'盤背黏有港區文物登錄記號。'},29:{itemId:'capBadge'}}},
  {id:'exhibit',start:2,end:3,category:'市場需求',title:'舊航海器具收藏展徵件',body:'商會與地方收藏家籌備航海器具展，正尋找船模、船鐘及指南針。',effect:'第 2～3 日收藏家對船模、船鐘、指南針收購價增加 3 貨款。',buyer:'collector',items:['B2','B3','bell','compass'],bonus:3},
  {id:'trade',start:2,end:null,category:'地方消息',title:'港口商會完成新貨運登記處',body:'新的貨運登記處開始運作，商家預期秋季交易回暖。',effect:'第 2 日起經濟與現代化程度各提高 5 點（試作）。',portDelta:{economy:5,modernization:5}},
  {id:'craft-fair',start:3,end:4,category:'市場需求',title:'地方工藝展徵集早期陶土人偶',body:'普羅旺斯工藝展徵集地方工坊人偶與成套村落作品。',effect:'第 3～4 日人偶工匠與私人收藏家收購人偶系列加 3 貨款。',buyers:['artisan','collector'],items:['A1','A2','A3'],bonus:3},
  {id:'private-sale',start:3,end:4,category:'市場供應',title:'私人收藏整理出售',body:'港市一戶人家整理舊藏，委託二手古物商帶來一批收藏品。',effect:'第 3～4 日二手古物商額外出售古錢幣收藏組與船公司紀念章。',stockBuyer:'secondhand',stockAdditions:[{id:'estate-coin-set',itemId:'F2',price:18},{id:'estate-medal',itemId:'companyMedal',price:7}]},
  {id:'warehouse-tidy',start:3,end:4,category:'探索消息',title:'港區貨倉即將整頓',body:'貨倉重新整理貨物，先前堆放在角落的圖文冊與模具露出。',effect:'第 3～4 日私人貨倉新增港市圖文冊與一件人偶模具。',map:'warehouse',additions:{38:'D2',39:'figureMold'}},
  {id:'coin-circulation',category:'交易後續',title:'港區古錢幣流通引起收藏界關注',body:'近日有一枚來源需查證的古馬賽錢幣轉手。收藏界重新談起古錢幣的來歷，商會也提醒交易時應保留原有登錄資料。',effect:'古錢幣交易後續消息。受限不等於贓物，本報導不額外改變治安或價格。'},
  {id:'crime',category:'查緝消息',title:'港區竊案增加，警方擴大古物查緝',body:'近期失竊通報增加，港區提醒商家詳查來源。警方將加強古物交易稽查。',effect:'治安低於 50 時於隔日刊登；若固定稽查尚未觸發，安排補充來客。'},
]);
export const giftData=Object.freeze({
  roundFigure:{response:'罐罐：「圓滾滾的，跟我一樣！就放在我的房間吧。」',affection:1,collection:'特別圓的小人偶'},
  B1:{response:'罐罐：「我的小漁船！雖然不能開，也要停在我的房間。」',affection:1,collection:'小漁船模型'},
  blueGlass:{response:'罐罐：「這顏色像海！……好啦，今天讓你少聽我抱怨一句。」',affection:1},
  capBadge:{response:'罐罐：「看，我也有船員帽了！我是不是比你更像船長？」',affection:1,outfit:'水手帽'},
  X1:{response:'罐罐：「太好了！把這個小港口放在我那邊，我想每天看。」',affection:1,collection:'港口微縮場景'},
});
export const hintData={
  X3:{inputs:['R2','hook'],text:'罐罐：「那個鐵鉤尾端有個環呢。長一點的繩子，也許能派上用場。」'},
  X2:{inputs:['F1','D2'],text:'罐罐：「錢幣上的古港圖像，跟圖文冊放在一起好像更有意思。」'},
  X1:{inputs:['A2','B1'],text:'罐罐：「把人物組擺在船模附近，看起來就像一座小小的港口。」'},
};
