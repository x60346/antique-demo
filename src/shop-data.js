import {buyer} from './game-data.js';

// The list is deliberately small for Stage 4. Day parity changes the actual offer pool.
export const shopConfig=Object.freeze({order:['retired-fisher','secondhand','collector'],daysPerStockCycle:2});
export const visitors=Object.freeze({
  'retired-fisher':{
    ...buyer,icon:'🧔',role:'買賣皆可',demand:'繩索、各階漁船模型、舊漁具與小垃圾。',
    stock:[
      [{id:'rope',itemId:'R1',price:4},{id:'hook',itemId:'hook',price:3}],
      [{id:'boat',itemId:'B1',price:6},{id:'rope',itemId:'R1',price:4}]
    ],
    chats:{'漁灣近況':'礁石旁常有漁網和漂流木箱。別忘了帶小刀。','打撈工具':'鐵鉤配上長麻繩，便能拉起水面上的東西。','收購偏好':'不一定要成套，單件船模和短麻繩也很實用。'}
  },
  secondhand:{
    id:'secondhand',name:'二手古物商',icon:'🧳',role:'買賣皆可',dialogue:'我收了一批舊貨。可以單買幾件，也有不拆賣的整包。',
    demand:'人偶、陶器、印刷品、繩索、船模與常見古物。',
    prices:{A1:4,A2:9,A3:18,B1:5,B2:9,C1:5,C2:11,C3:22,D1:3,D2:8,R1:3,R2:8,scrap:1,nail:1,label:1,float:1,netScrap:1,glass:1,blueGlass:1,capBadge:3,shell:1,compass:7,bell:8,shuttle:4,hook:2},
    visitVariants:[{}, {role:'賣家',dialogue:'今天我只帶貨來賣，等下次再收購。這回也有一包不可拆賣的貨物。',demand:'本次來訪只販售，不收購。',prices:{}}],
    stock:[
      [{id:'plate',itemId:'C1',price:6,profile:'plateReplica'},{id:'plate-old',itemId:'C1',price:6,profile:'plateOld'},{id:'card',itemId:'D1',price:3},{id:'parcel',itemId:'parcel',price:8,contents:['A1','C1','D1']}],
      [{id:'coin',itemId:'F1',price:7,restrictions:['marseille']},{id:'plates',itemId:'C2',price:12},{id:'parcel',itemId:'parcel',price:9,contents:['B1','D1','D1']}]
    ],
    chats:{'貨品來歷':'有幾箱是家族整理收藏時出售的，零散件和整包的來歷不同。','整包貨物':'我不拆開挑賣；買下整包才能打開，請先留好整理空間。','古物行情':'地方人偶、彩釉盤和明信片都有人找。盤底有時會仿造舊窯印，請留意磨痕。'}
  },
  proxy:{
    id:'proxy',name:'代理買家',icon:'🧥',role:'買家',dialogue:'我替藏家尋貨，不方便透露雇主。古錢幣或較難流通的收藏，可以先讓我看看。',
    demand:'古錢幣、陶器、航海收藏及受限物件。',acceptRisk:true,
    prices:{F1:15,C1:8,C2:16,C3:25,B1:5,compass:10,bell:12},stock:[[],[]],
    chats:{'雇主需求':'稀有收藏較優先，部分貨品來歷不完整也會考慮。','流通公告':'請先自行確認貨品狀態。我不替賣方保證交易沒有風險。'}
  },
  inspector:{
    id:'inspector',name:'來訪的古物買家',icon:'🧑',role:'買家',dialogue:'我想找一點地方收藏。若有附登錄記號的貨，也希望看看原始來源。',
    demand:'古錢幣、陶器、地方人偶及船模。',acceptRisk:true,inspection:true,
    prices:{F1:15,C1:9,C2:16,C3:25,A1:4,A2:9,A3:18,B1:5,B2:9,B3:14,D1:3},stock:[[],[]],
    chats:{'貨品來源':'最近港區正在查核登錄記號與失竊貨物。交易前應先弄清楚來源。','普通古物':'如果是一般合法貨品，我當然也願意收購。'}
  },
  collector:{
    id:'collector',name:'私人收藏家',icon:'🎩',role:'買家',dialogue:'我偏好完整的藏品，也正在尋找有明確出處的小船模型。',
    demand:'村落人偶組、漁船模型組、地方船型收藏組、彩陶收藏組、港市圖文冊、港口微縮場景、古馬賽錢幣。另有指定來源委託。',
    prices:{A3:23,B2:12,B3:22,C3:26,D2:11,X1:24,bell:12,compass:12,F1:11},
    stock:[[],[]],
    chats:{'收藏偏好':'成套藏品的完整性很重要，尤其是保存良好的地方工藝。','委託來源':'我希望找到沿岸漁灣或漁具小屋取得的單件小漁船模型。','來源紀錄':'請留意物品的取得地點；一般購買的船模不符合這項委託。'}
  }
});
export const commission=Object.freeze({id:'fisher-boat',customerId:'collector',itemId:'B1',level:1,sources:['bay','hut'],price:15,name:'找尋舊漁船模型',description:'小漁船模型（Lv.1），取得地點須為沿岸漁灣或漁具小屋。報酬 15 貨款。'});
