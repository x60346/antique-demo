// Item and fixture data; names and recipes follow project documents 07, 14 and 15.
export const items = Object.freeze(Object.fromEntries([
  ['A1','小人偶','A',1,'🧍','普羅旺斯陶土製成的小型人偶。'],
  ['A2','地方人物組','A',2,'🧑‍🤝‍🧑','成套整理的地方職業與居民人偶。'],
  ['A3','村落人偶組','A',3,'🏘️','完整的村落人物收藏。'],
  ['B1','小漁船模型','B',1,'⛵','地中海木造小漁船的縮小模型。'],
  ['B2','漁船模型組','B',2,'🛶','成套整理的地方漁船模型。'],
  ['B3','地方船型收藏組','B',3,'⚓','完整的地方船型收藏。'],
  ['X1','港口微縮場景','X',null,'🏖️','地方人物與漁船模型組成的港口情景收藏。'],
  ['R1','短麻繩','R',1,'🪢','可整理貨物，亦能合成長麻繩。',true],
  ['R2','長麻繩','R',2,'🧵','可拖動貨物；也是進階工具的材料。',true],
  ['knife','小刀',null,null,'🔪','可割除廢棄漁網；本階段不計耗損。',true],
  ['scrap','彩陶碎片',null,null,'🏺','破損的陶器碎片，不參與普通合成。',false,true],
  ['crowbar','撬棍',null,null,'🔧','可撬開經允許拆除的舊木箱。',true],
  ['axe','小斧頭',null,null,'🪓','可清除廢棄木料或木板障礙。',true],
  ['match','火柴',null,null,'🕯️','可點亮煤油燈，照亮昏暗區域。',true],
  ['brush','軟毛刷',null,null,'🖌️','可清理灰塵，露出物品款識。',true],
  ['hook','鐵鉤',null,null,'🪝','與長麻繩合成可打撈水面貨物的工具。',true],
  ['X3','打撈鉤','X',null,'🪝','可拉起水面或低處不易取得的物件。',true],
  ['C1','彩釉小盤','C',1,'🍽️','帶有地方彩繪工藝的小盤。'],
  ['C2','彩釉餐盤組','C',2,'🍽️','成套整理的彩釉餐盤。'],
  ['C3','彩陶收藏組','C',3,'🏺','完整的彩陶收藏。'],
  ['D1','港口明信片','D',1,'✉️','印有馬賽港市照片的明信片。'],
  ['D2','港市圖文冊','D',2,'📖','整理成冊的港市圖文。'],
  ['shuttle','補網梭',null,null,'🧶','傳統漁民用來補網的工具。',true],
  ['bell','黃銅船鐘',null,null,'🔔','舊船上的航海收藏品。'],
  ['compass','舊式指南針',null,null,'🧭','舊式航海用品。'],
  ['float','破損浮標',null,null,'🟠','破損的漁業浮標。',false,true],
  ['glass','海玻璃',null,null,'💎','海浪磨圓的玻璃碎片。',false,true],
  ['shell','貝殼',null,null,'🐚','碎石灘上的貝殼。',false,true],
  ['label','破損貨運標籤',null,null,'🏷️','舊貨物留下的破損標籤。',false,true],
  ['netScrap','破網',null,null,'🕸️','割開漁網後留下的破損網片，不參與普通合成。',false,true],
  ['F1','古馬賽錢幣','F',1,'🪙','帶有古馬賽圖像的舊錢幣，取得來源需另行查證。'],
  ['F2','古錢幣收藏組','F',2,'🪙','依古馬賽幣面圖像與年代整理的收藏組。'],
  ['X2','古港文物收藏組','X',null,'📜','古馬賽錢幣與港市圖文冊組成的地方歷史收藏；保留組件流通限制。'],
  ['damagedFigure','損壞的人偶',null,null,'🧱','破裂的普羅旺斯陶土人偶，不參與普通合成。',false,true],
  ['memorialPainting','海難紀念畫',null,null,'🖼️','描繪海難與祈求平安的地方紀念畫。'],
  ['figureMold','小型人偶模具',null,null,'🧩','工坊製作陶土人偶時使用的舊模具。'],
  ['companyMedal','船公司紀念章',null,null,'🏅','刻有船公司船影與紀念年份的金屬章。'],
  ['blueGlass','藍色海玻璃',null,null,'🔹','深藍色的圓潤海玻璃，映著海面光澤。',false,true],
  ['capBadge','小帽徽',null,null,'⚓','小小的船員制服帽徽，金屬邊緣略有磨損。'],
  ['parcel','未拆貨包',null,null,'📦','商人整包出售的貨物。購入後可在船上整理時拆包，內容在拆包前不公開。'],
  ['nail','生鏽鐵釘',null,null,'🔩','鏽蝕的舊鐵釘，不參與普通合成。',false,true],
].map(([id,name,series,level,icon,description,tool=false,junk=false])=>[id,{id,name,series,level,icon,description,tool,junk,generic:!junk&&!!series,price:null}])));

export const recipes = Object.freeze([
  { inputs:['A1','A1'], output:'A2', type:'ordinary' },
  { inputs:['A2','A2'], output:'A3', type:'ordinary' },
  { inputs:['B1','B1'], output:'B2', type:'ordinary' },
  { inputs:['B2','B2'], output:'B3', type:'ordinary' },
  { inputs:['R1','R1'], output:'R2', type:'ordinary' },
  { inputs:['A2','B1'], output:'X1', type:'cross' },
  { inputs:['R2','hook'], output:'X3', type:'cross' },
  { inputs:['C1','C1'], output:'C2', type:'ordinary' },
  { inputs:['C2','C2'], output:'C3', type:'ordinary' },
  { inputs:['D1','D1'], output:'D2', type:'ordinary' },
  { inputs:['F1','F1'], output:'F2', type:'ordinary' },
  { inputs:['F1','D2'], output:'X2', type:'cross' },
]);

export const boardConfig = Object.freeze({
  cabin:{id:'cabin',name:'船艙',cols:6,rows:4,scene:'shop',persistence:'permanent'},
  bag:{id:'bag',name:'背包',cols:4,rows:3,scene:'shared',persistence:'permanent'},
});

export const fixtures = {
  mvp:{cabin:['A1','A1','B1'],bag:[]},
  standard:{
    cabin:['A1','A1','A2','A2','A3',null,'B1','B1','X1','X1','R1','R1','knife','knife','scrap','scrap',null,null,null,null,null,null,null,null],
    bag:['A1','A2','B1','nail',null,null,null,null,null,null,null,null]
  },
  full:{
    cabin:['A1','A2','A3','B1','X1','knife','R1','R2','scrap','nail','B2','B3','A1','A2','A3','B1','X1','knife','R1','R2','scrap','nail','B2','B3'],
    bag:['A1','A2','A3','B1','X1','knife','R1','R2','scrap','nail','B2','B3']
  }
};

export const itemName=inst=>inst?.giftVariant==='roundFigure'?'特別圓的小人偶':items[inst?.itemId]?.name??'';
export const getRecipe = (a,b) => recipes.find(r=>(r.inputs[0]===a&&r.inputs[1]===b)||(r.inputs[1]===a&&r.inputs[0]===b));
export const ordinaryTerminal = id => !!items[id].series&&!recipes.some(r=>r.type==='ordinary'&&r.inputs.includes(id));
export const categories = id => {
  const p=items[id]; return [p.generic&&'泛用性',p.tool&&'工具性',p.junk&&'小垃圾'].filter(Boolean);
};
