// Stage 3: deterministic, provisional maps; the stage 2 economy remains intact.
export const economy=Object.freeze({startingCash:10,currency:'金錢',knifePrice:6});
export const toolShop=Object.freeze({id:'tool-shop',name:'常設工具店',owner:'工具店老闆',dialogue:'工具要趁手才好。基本工具隨時可以補充，不必等下一位客人。',product:'knife',prices:{knife:6,crowbar:5,axe:5,match:2,brush:3,R1:4}});
export const buyer=Object.freeze({id:'retired-fisher',name:'退休漁民',dialogue:'有麻繩、舊漁具或小船模型嗎？長一點的繩子最實用。',
  prices:{R1:4,R2:10,B1:5,B2:9,B3:14,netScrap:1,scrap:1,nail:1,float:1,glass:1,blueGlass:1,capBadge:3,shell:1,label:1,hook:3,X3:14,damagedFigure:1,memorialPainting:8,companyMedal:7,shuttle:5,bell:9,compass:8}});
const water={name:'海水',icon:'🌊',type:'water'},rock={name:'礁石',icon:'🪨',type:'rock'},wall={name:'牆面',icon:'🧱',type:'wall'},shelf={name:'木貨架',icon:'🪵',type:'wall'},dark={name:'昏暗區域',icon:'',type:'dark',revealBy:'lamp'};
const net={id:'abandoned-net',index:10,name:'廢棄漁網',icon:'🕸️',usedName:'已割開的漁網',usedIcon:'✂️',tool:'knife',drops:['R1','R1','netScrap','float'],preferredSlots:[11,17,18,25],description:'被海水泡得發硬的舊漁網，幾處繩結還牢牢糾纏著。',spentDescription:'繩結已解開，剩下幾片磨破的網眼。',hint:'這張舊漁網的繩結似乎還挺結實呢。',result:'已割開漁網！兩件短麻繩、破網與破損浮標散落在地圖上。'};
export const bay=Object.freeze({id:'bay',name:'沿岸漁灣',boardId:'explore',cols:8,rows:5,theme:'bay',next:'hut',
  terrain:{0:water,1:{name:'木造漁船',icon:'⛵',type:'water'},2:water,3:water,4:water,5:rock,8:water,16:rock,24:rock,32:rock,39:{name:'木造小碼頭',icon:'🪵',type:'wall'}},
  initial:{6:'glass',7:'shell',13:'hook',14:'shuttle',15:'R1',21:'shell',22:'scrap',30:'nail',38:'glass'},
  objects:[
    net,
    {id:'floating-box',index:9,name:'漂浮木箱',icon:'📦',usedName:'打撈後的空木箱',usedIcon:'🪵',tool:'X3',drops:['B1','D1','float'],preferredSlots:[12,19,20],description:'一只隨浪搖晃的木箱，箱角露出水面。',spentDescription:'擱在岸邊的空木箱，木板還滴著海水。',hint:'那只木箱離岸邊有點遠呢。',result:'已打撈木箱，貨物散落岸邊。'},
    {id:'wood-pile',index:27,name:'堆積木料',icon:'🪵',usedName:'漁具小屋入口',usedIcon:'🚪',tool:'axe',drops:[],preferredSlots:[],entrance:'hut',description:'幾根腐朽的木料橫七豎八地堆在一起。',spentDescription:'木料已挪開，露出通往小屋的門。',hint:'這堆木料早就被海風吹得乾透了吧。',result:'已清除木料，漁具小屋入口開放。'},
  ]});
export const hut=Object.freeze({id:'hut',name:'漁具小屋',boardId:'explore',cols:8,rows:5,theme:'interior',terrain:{0:wall,1:wall,2:wall,3:shelf,4:shelf,5:wall,6:wall,7:wall,8:wall,13:{name:'補網工作桌',icon:'🪵',type:'wall'},16:wall,24:wall,32:wall,39:wall},
  initial:{10:'B1',11:'B1',12:'D1',14:'shuttle',15:'memorialPainting',17:'R1',20:'compass',26:'B1',28:'D1',30:'bell',33:'float',34:'nail',35:'companyMedal'},
  objects:[{id:'hut-box',index:18,name:'舊木箱',icon:'📦',usedName:'已開啟的木箱',usedIcon:'🪵',tool:'crowbar',drops:['B1','R1','D1'],preferredSlots:[19,21,27],description:'釘得牢牢的舊木箱，木板上還沾著鹽霜。',spentDescription:'箱蓋被撬起，裡頭只剩幾片木屑。',hint:'木箱的板縫好像有點鬆了。',result:'已撬開木箱，漁具與收藏品散落地面。'}]});
export const warehouse=Object.freeze({id:'warehouse',name:'私人貨倉',boardId:'explore',cols:8,rows:5,theme:'warehouse',next:'storage',
  terrain:{0:wall,1:wall,2:shelf,3:shelf,4:wall,5:wall,6:wall,7:wall,8:wall,16:wall,24:wall,32:wall,14:dark,15:dark,22:dark,23:dark},
  initial:{9:'D1',11:'label',17:{itemId:'A1',giftVariant:'roundFigure',profile:'roundFigure'},20:'scrap',25:'D1',26:'C1',31:'nail',33:'B1',36:'damagedFigure',37:'figureMold'},
  objects:[
    {id:'bundle',index:10,name:'綁繩麻布包裹',icon:'🪢',usedName:'已拆開的包裹',usedIcon:'🧺',tool:'knife',drops:['A1','D1','R1'],preferredSlots:[12,18,19],description:'一包用粗麻布裹起的貨物，外頭綁了幾圈麻繩。',spentDescription:'麻布攤開，斷繩散落在一旁。',hint:'這包東西綁得可真緊。',result:'已拆開包裹，物品散落地面。'},
    {id:'crate',index:13,name:'待拆舊貨箱',icon:'📦',usedName:'已撬開的貨箱',usedIcon:'🪵',tool:'crowbar',drops:['C1','B1','scrap'],preferredSlots:[21,28,29],description:'外側印有褪色貨運標記的木箱，箱蓋仍緊閉。',spentDescription:'貨箱的蓋子敞著，箱底積了薄薄一層灰。',hint:'木箱的接縫看起來沒那麼緊了。',result:'已撬開貨箱，陶器與船模散落地面。'},
    {id:'lamp',index:27,name:'未點亮煤油燈',icon:'🏮',usedName:'已點亮煤油燈',usedIcon:'🕯️',tool:'match',drops:[],preferredSlots:[],description:'一盞老式煤油燈，玻璃罩有些燻黑。',spentDescription:'橙黃的火苗在玻璃罩內輕輕搖曳。',hint:'這裡暗得連我的鼻子都快看不見了。',result:'煤油燈已點亮，昏暗區域與展示盤露出。'},
    {id:'dusty-plate',index:30,name:'灰塵遮住的展示盤',icon:'🍽️',usedName:'已清理的展示盤',usedIcon:'✨',tool:'brush',drops:[],preferredSlots:[],requires:'lamp',description:'一只積了厚厚灰塵的小盤，隱約可見釉色。',hint:'這盤子底下說不定藏著花紋呢。',result:'盤底露出花卉紋飾與舊窯印；可與讀取記憶互相比對，但不能單憑款識確認真偽。',spentDescription:'盤底可見花卉紋飾與一枚斑駁的舊窯印。'},
    {id:'board-block',index:35,name:'廢棄木板障礙',icon:'🪵',usedName:'內側儲藏室入口',usedIcon:'🚪',tool:'axe',drops:[],preferredSlots:[],entrance:'storage',description:'幾塊釘在一起的舊木板，邊緣已經腐朽。',spentDescription:'木板後露出一扇通往儲藏室的窄門。',hint:'這些木板看起來快散架了。',result:'已移除木板，內側儲藏室入口開放。'},
  ]});
export const storage=Object.freeze({id:'storage',name:'內側儲藏室',boardId:'explore',cols:8,rows:5,theme:'interior',terrain:{0:wall,1:shelf,2:shelf,3:wall,4:wall,5:shelf,6:wall,7:wall,8:wall,16:wall,24:wall,32:wall,39:wall},
  initial:{10:'C2',11:'A2',12:'D1',14:'B2',15:{itemId:'F1',profile:'coinDocumented'},17:'C1',20:'label',26:'D1',28:'A1',30:'compass',33:'scrap',34:'C1',36:'F2'},
  objects:[{id:'collection-box',index:18,name:'舊收藏箱',icon:'📦',usedName:'已開啟收藏箱',usedIcon:'🪵',tool:'crowbar',drops:['C2','B2','D1','F1'],preferredSlots:[19,21,27,22],description:'一只裝飾過的舊收藏箱，箱蓋緊扣。',spentDescription:'箱蓋敞開，內側襯著褪色的布料。',hint:'這箱子的做工可比外頭那些精緻多了。',result:'已開啟收藏箱，較高階收藏品散落地面。'}]});
export const maps=Object.freeze({bay,hut,warehouse,storage});
export const destinations=['bay','warehouse'];
