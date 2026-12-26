import {buyer} from './game-data.js';

// The list is deliberately small for Stage 4. Day parity changes the actual offer pool.
export const shopConfig=Object.freeze({order:['retired-fisher','secondhand','collector','artisan','broker','fishing-supplier','antique-buyer','figure-seller','port-buyer','commissioner'],daysPerStockCycle:2});
const visitorTemplates=Object.freeze({
  'retired-fisher':{
    ...buyer,icon:'🧔',role:'買家',demand:'繩索、各階漁船模型、舊漁具與小垃圾。',
    stock:[
      [{id:'rope',itemId:'R1',price:4},{id:'hook',itemId:'hook',price:3}],
      [{id:'boat',itemId:'B1',price:6},{id:'rope',itemId:'R1',price:4}]
    ],
    chats:{'漁灣近況':'礁石旁常有漁網和漂流木箱。別忘了帶小刀。','打撈工具':'鐵鉤配上長麻繩，便能拉起水面上的東西。','收購偏好':'不一定要成套，單件船模和短麻繩也很實用。'}
  },
  secondhand:{
    id:'secondhand',name:'二手古物商',icon:'🧳',role:'賣家',dialogue:'我收了一批舊貨。可以單買幾件，也有不拆賣的整包。',
    demand:'人偶、陶器、印刷品、繩索、船模與常見古物。',
    prices:{A1:4,A2:9,A3:18,B1:5,B2:9,B3:15,F1:9,F2:20,X2:25,damagedFigure:1,figureMold:6,memorialPainting:8,companyMedal:7,C1:5,C2:11,C3:22,D1:3,D2:8,R1:3,R2:8,scrap:1,nail:1,label:1,float:1,netScrap:1,glass:1,blueGlass:1,capBadge:3,shell:1,compass:7,bell:8,shuttle:4,hook:2},
    visitVariants:[{}, {role:'賣家',dialogue:'今天我只帶貨來賣，等下次再收購。這回也有一包不可拆賣的貨物。',demand:'本次來訪只販售，不收購。',prices:{}}],
    stock:[
      [{id:'plate',itemId:'C1',price:6,profile:'plateReplica'},{id:'plate-old',itemId:'C1',price:6,profile:'plateOld'},{id:'card',itemId:'D1',price:3},{id:'parcel',itemId:'parcel',price:8,contents:['A1','C1','D1']}],
      [{id:'coin',itemId:'F1',price:7,restrictions:['marseille']},{id:'plates',itemId:'C2',price:12},{id:'parcel',itemId:'parcel',price:8,contents:['B1','D1','D1']}]
    ],
    chats:{'貨品來歷':'有幾箱是家族整理收藏時出售的，零散件和整包的來歷不同。','整包貨物':'我不拆開挑賣；買下整包才能打開，請先留好整理空間。','古物行情':'地方人偶、彩釉盤和明信片都有人找。盤底有時會仿造舊窯印，請留意磨痕。'}
  },
  proxy:{
    id:'proxy',name:'代理買家',icon:'🧥',role:'買家',dialogue:'我替藏家尋貨，不方便透露雇主。古錢幣或較難流通的收藏，可以先讓我看看。',
    demand:'古錢幣、陶器、航海收藏及受限物件。',acceptRisk:true,
    prices:{F1:15,F2:28,X2:33,C1:8,C2:16,C3:25,B1:5,compass:10,bell:12},stock:[[],[]],
    chats:{'雇主需求':'稀有收藏較優先，部分貨品來歷不完整也會考慮。','流通公告':'請先自行確認貨品狀態。我不替賣方保證交易沒有風險。'}
  },
  inspector:{
    id:'inspector',name:'來訪的古物買家',icon:'🧑',role:'買家',dialogue:'我想找地方人偶、船模、陶器或古錢幣，附登錄記號的更好。',
    demand:'古錢幣、陶器、地方人偶及船模。',acceptRisk:true,inspection:true,
    prices:{F1:15,F2:28,X2:33,C1:9,C2:16,C3:25,A1:4,A2:9,A3:18,B1:5,B2:9,B3:14,D1:3},stock:[[],[]],
    chats:{'貨品來源':'最近港區正在查核登錄記號與失竊貨物。交易前應先弄清楚來源。','普通古物':'如果是一般合法貨品，我當然也願意收購。'}
  },
  artisan:{
    id:'artisan',name:'人偶工匠',icon:'🧑‍🎨',role:'買家',dialogue:'有普羅旺斯的人偶或模具嗎？舊工坊的作品我願意加價。',
    demand:'地方人偶、村落人偶組、模具與損壞的人偶；具有早期工坊印記者加價。',
    prices:{A1:5,A2:10,A3:21,damagedFigure:1,figureMold:10},preference:{items:['A1','A2','A3'],provenance:'普羅旺斯工坊',bonus:2},
    stock:[[{id:'figure',itemId:'A1',profile:'figure',price:5},{id:'new-figure',itemId:'A1',profile:'figureNew',price:5}],[{id:'group',itemId:'A2',price:10},{id:'mold',itemId:'figureMold',price:7}]],
    chats:{'工坊印記':'早期作品底座常有工匠的壓印；新製品也有價值，但我會依製作年代出價。','地方人偶':'兩件小人偶可整理為人物組；人物組與小漁船也能組成港口景象。'}
  },
  broker:{
    id:'broker',name:'港口仲介',icon:'🧑‍💼',role:'賣家',dialogue:'港口來往的收藏不少。貨運資料、船名、登錄標記，最好都留著。',
    demand:'古錢幣、港市印刷品、古港文物收藏組、船模與航海紀念品。',
    prices:{F1:10,F2:23,X2:29,D1:4,D2:9,B1:6,B2:11,B3:18,companyMedal:10,memorialPainting:9,bell:10,compass:9},
    stock:[[{id:'legal-coin',itemId:'F1',profile:'coinDocumented',price:7},{id:'medal',itemId:'companyMedal',price:7}],[{id:'limited-coin',itemId:'F1',price:7,restrictions:['marseille']},{id:'book',itemId:'D2',price:9}]],
    chats:{'古馬賽錢幣':'古港銀幣有阿提蜜絲與獅子圖像。留有收藏登錄的貨與來源不明的貨不能混為一談。','古港收藏':'將錢幣與港市圖文冊一起整理，也是一種地方歷史收藏。','航海紀念品':'船公司紀念章與海難紀念畫，各有不同的航海故事。'}
  },
  collector:{
    id:'collector',name:'私人收藏家',icon:'🎩',role:'買家',dialogue:'我想收購成套的地方古物、船模、古錢幣和航海紀念品。',
    demand:'成套古物、航海紀念品、地方收藏。',
    prices:{A1:5,A2:10,A3:23,B2:12,B3:22,C3:26,D2:11,X1:24,bell:12,compass:12,F1:11,F2:24,X2:30,figureMold:9,memorialPainting:12,companyMedal:10},
    stock:[[],[]],
    chats:{'收藏偏好':'成套藏品的完整性很重要，尤其是保存良好的地方工藝。','航海收藏':'船模、羅盤及紀念章都值得收藏。'}
  }
});
// Separate permanent buying and selling roles while retaining the old stock and prices.
const {['retired-fisher']:fisher,secondhand,artisan,broker,...other}=visitorTemplates;
const buyerOnly=(v)=>({...v,role:'買家',stock:[[],[]]});
const sellerOnly=(v)=>({...v,role:'賣家',prices:{},demand:'',visitVariants:undefined,preference:undefined});
export const visitors=Object.freeze({
  ...other,
  commissioner:{id:'commissioner',name:'船模收藏家',icon:'🧓',role:'委託人',dialogue:'我在找幾件地方古物。願意幫忙的話，這是委託單。',demand:'',prices:{},stock:[[],[]],chats:{'指定來源':'沿岸漁灣或漁具小屋取得的才符合需求。','委託期限':'不急，找到後寄到委託單上的地址就好。'}},
  'retired-fisher':buyerOnly(fisher),
  secondhand:sellerOnly(secondhand),
  artisan:buyerOnly(artisan),
  broker:sellerOnly(broker),
  'fishing-supplier':sellerOnly({...fisher,id:'fishing-supplier',name:'漁具商',icon:'🧰',dialogue:'我帶了幾件舊漁具供你挑選。',chats:{'漁灣近況':fisher.chats['漁灣近況'],'打撈工具':fisher.chats['打撈工具']}}),
  'antique-buyer':buyerOnly({...secondhand,id:'antique-buyer',name:'古物收購商',icon:'🧐',visitVariants:undefined,dialogue:'我收陶器、人偶、明信片、船模和各式舊貨。',chats:{'古物行情':secondhand.chats['古物行情']}}),
  'figure-seller':sellerOnly({...artisan,id:'figure-seller',name:'陶土人偶商',icon:'🧺',dialogue:'我帶了幾個工坊製作的人偶。'}),
  'port-buyer':buyerOnly({...broker,id:'port-buyer',name:'航海文物買家',icon:'🗺️',dialogue:'有古港錢幣、印刷品、船模或航海紀念品嗎？'}),
});
// Recurring-character prototypes. Everyone else is a transient customer.
export const importantPeople=Object.freeze({
 'retired-fisher':{description:'熟悉沿岸漁灣與漁具的老漁民。',portrait:'retired-fisher-v1.webp'},
 artisan:{description:'普羅旺斯人偶工匠，重視工坊印記。',portrait:'artisan-v1.webp'},
 broker:{description:'熟悉港區貨運與古物登錄的仲介。',portrait:'broker-v1.webp'}
});
export const commission=Object.freeze({id:'fisher-boat',customerId:'commissioner',itemId:'B1',level:1,sources:['bay','hut'],price:15,name:'找尋舊漁船模型',description:'沿岸漁灣／漁具小屋'});
// A second independent request from the same visiting commissioner, without shifting the visit order in older saves.
export const commissions=Object.freeze([commission,Object.freeze({id:'workshop-mold',customerId:'commissioner',itemId:'figureMold',level:null,sources:['warehouse','storage'],price:13,name:'尋找舊人偶模具',description:'私人貨倉／內側儲藏室'})]);
export const commissionStatus=(s,id)=>id===commission.id?s.commissionStatus:(s.commissionStatuses?.[id]??'available');

// Passersby share public-role silhouettes, never secret identity-specific art.
export function visitorArt(visitor){
 return importantPeople[visitor.id]?.portrait??(visitor.role==='賣家'?'passing-seller-v1.webp':'passing-buyer-v1.webp');
}
