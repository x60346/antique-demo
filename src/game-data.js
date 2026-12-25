// Stage 3: deterministic, provisional maps; the stage 2 economy remains intact.
export const economy=Object.freeze({startingCash:10,currency:'貨款',knifePrice:6});
export const toolShop=Object.freeze({id:'tool-shop',name:'常設工具店',owner:'工具店老闆',dialogue:'工具要趁手才好。基本工具隨時可以補充，不必等下一位客人。',product:'knife',prices:{knife:6,crowbar:5,axe:5,match:2,brush:3,R1:4}});
export const buyer=Object.freeze({id:'retired-fisher',name:'退休漁民',dialogue:'有麻繩、舊漁具或小船模型嗎？長一點的繩子最實用。',
  prices:{R1:4,R2:10,B1:5,B2:9,B3:14,netScrap:1,scrap:1,nail:1,float:1,glass:1,blueGlass:1,capBadge:3,shell:1,label:1,hook:3,X3:14,damagedFigure:1,memorialPainting:8,companyMedal:7,shuttle:5,bell:9,compass:8}});
const water={name:'海水',icon:'🌊',type:'water'},rock={name:'礁石',icon:'🪨',type:'rock'},wall={name:'牆面',icon:'🧱',type:'wall'},shelf={name:'木貨架',icon:'🪵',type:'wall'},dark={name:'昏暗區域',icon:'',type:'dark',revealBy:'lamp'};
const net={id:'abandoned-net',index:10,name:'廢棄漁網',icon:'🕸️',usedName:'已割開的漁網',usedIcon:'✂️',tool:'knife',drops:['R1','R1','netScrap','float'],preferredSlots:[11,17,18,25],description:'小刀可割開漁網，取得繩索。',result:'已割開漁網！兩件短麻繩、破網與破損浮標散落在地圖上。'};
export const bay=Object.freeze({id:'bay',name:'沿岸漁灣',boardId:'explore',cols:8,rows:5,theme:'bay',next:'hut',
  terrain:{0:water,1:{name:'木造漁船',icon:'⛵',type:'water'},2:water,3:water,4:water,5:rock,8:water,16:rock,24:rock,32:rock,39:{name:'木造小碼頭',icon:'🪵',type:'wall'}},
  initial:{6:'glass',7:'shell',13:'hook',14:'shuttle',15:'R1',21:'shell',22:'scrap',30:'nail',38:'glass'},
  objects:[
    net,
    {id:'floating-box',index:9,name:'漂浮木箱',icon:'📦',usedName:'打撈後的空木箱',usedIcon:'🪵',tool:'X3',drops:['B1','D1','float'],preferredSlots:[12,19,20],description:'水面上的木箱。需要打撈鉤才能拉至岸邊。',result:'已打撈木箱，貨物散落岸邊。'},
    {id:'wood-pile',index:27,name:'堆積木料',icon:'🪵',usedName:'漁具小屋入口',usedIcon:'🚪',tool:'axe',drops:[],preferredSlots:[],entrance:'hut',description:'木料擋住小屋入口，小斧頭可清除障礙。',result:'已清除木料，漁具小屋入口開放。'},
  ]});
export const hut=Object.freeze({id:'hut',name:'漁具小屋',boardId:'explore',cols:8,rows:5,theme:'interior',terrain:{0:wall,1:wall,2:wall,3:shelf,4:shelf,5:wall,6:wall,7:wall,8:wall,13:{name:'補網工作桌',icon:'🪵',type:'wall'},16:wall,24:wall,32:wall,39:wall},
  initial:{10:'B1',11:'B1',12:'D1',14:'shuttle',15:'memorialPainting',17:'R1',20:'compass',26:'B1',28:'D1',30:'bell',33:'float',34:'nail',35:'companyMedal'},
  objects:[{id:'hut-box',index:18,name:'舊木箱',icon:'📦',usedName:'已開啟的木箱',usedIcon:'🪵',tool:'crowbar',drops:['B1','R1','D1'],preferredSlots:[19,21,27],description:'經允許拆除的舊木箱，用撬棍開啟。',result:'已撬開木箱，漁具與收藏品散落地面。'}]});
export const warehouse=Object.freeze({id:'warehouse',name:'私人貨倉',boardId:'explore',cols:8,rows:5,theme:'warehouse',next:'storage',
  terrain:{0:wall,1:wall,2:shelf,3:shelf,4:wall,5:wall,6:wall,7:wall,8:wall,16:wall,24:wall,32:wall,14:dark,15:dark,22:dark,23:dark},
  initial:{9:'D1',11:'label',17:{itemId:'A1',giftVariant:'roundFigure',profile:'roundFigure'},20:'scrap',25:'D1',26:'C1',31:'nail',33:'B1',36:'damagedFigure',37:'figureMold'},
  objects:[
    {id:'bundle',index:10,name:'綁繩麻布包裹',icon:'🪢',usedName:'已拆開的包裹',usedIcon:'🧺',tool:'knife',drops:['A1','D1','R1'],preferredSlots:[12,18,19],description:'用小刀割開包裝繩索。',result:'已拆開包裹，物品散落地面。'},
    {id:'crate',index:13,name:'待拆舊貨箱',icon:'📦',usedName:'已撬開的貨箱',usedIcon:'🪵',tool:'crowbar',drops:['C1','B1','scrap'],preferredSlots:[21,28,29],description:'經允許拆除的舊木箱，需撬棍開啟。',result:'已撬開貨箱，陶器與船模散落地面。'},
    {id:'lamp',index:27,name:'未點亮煤油燈',icon:'🏮',usedName:'已點亮煤油燈',usedIcon:'🕯️',tool:'match',drops:[],preferredSlots:[],description:'用火柴點亮煤油燈，照亮右上方區域。',result:'煤油燈已點亮，昏暗區域與展示盤露出。'},
    {id:'dusty-plate',index:30,name:'灰塵遮住的展示盤',icon:'🍽️',usedName:'已清理的展示盤',usedIcon:'✨',tool:'brush',drops:[],preferredSlots:[],requires:'lamp',description:'用軟毛刷清除灰塵，露出原有款識。',result:'盤底露出花卉紋飾與舊窯印；可與讀取記憶互相比對，但不能單憑款識確認真偽。',spentDescription:'盤底可見花卉紋飾與舊窯印；目前不作真偽判定。'},
    {id:'board-block',index:35,name:'廢棄木板障礙',icon:'🪵',usedName:'內側儲藏室入口',usedIcon:'🚪',tool:'axe',drops:[],preferredSlots:[],entrance:'storage',description:'以小斧頭移除木板，露出內側儲藏室入口。',result:'已移除木板，內側儲藏室入口開放。'},
  ]});
export const storage=Object.freeze({id:'storage',name:'內側儲藏室',boardId:'explore',cols:8,rows:5,theme:'interior',terrain:{0:wall,1:shelf,2:shelf,3:wall,4:wall,5:shelf,6:wall,7:wall,8:wall,16:wall,24:wall,32:wall,39:wall},
  initial:{10:'C2',11:'A2',12:'D1',14:'B2',15:{itemId:'F1',profile:'coinDocumented'},17:'C1',20:'label',26:'D1',28:'A1',30:'compass',33:'scrap',34:'C1',36:'F2'},
  objects:[{id:'collection-box',index:18,name:'舊收藏箱',icon:'📦',usedName:'已開啟收藏箱',usedIcon:'🪵',tool:'crowbar',drops:['C2','B2','D1','F1'],preferredSlots:[19,21,27,22],description:'使用撬棍開啟收藏箱，取得貨物。',result:'已開啟收藏箱，較高階收藏品散落地面。'}]});
export const maps=Object.freeze({bay,hut,warehouse,storage});
export const destinations=['bay','warehouse'];
