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
  ['netScrap','破網',null,null,'🕸️','割開漁網後留下的破損網片，不參與普通合成。',false,true],
  ['nail','生鏽鐵釘',null,null,'🔩','鏽蝕的舊鐵釘，不參與普通合成。',false,true],
].map(([id,name,series,level,icon,description,tool=false,junk=false])=>[id,{id,name,series,level,icon,description,tool,junk,generic:!junk&&!!series,price:null}])));

export const recipes = Object.freeze([
  { inputs:['A1','A1'], output:'A2', type:'ordinary' },
  { inputs:['A2','A2'], output:'A3', type:'ordinary' },
  { inputs:['B1','B1'], output:'B2', type:'ordinary' },
  { inputs:['B2','B2'], output:'B3', type:'ordinary' },
  { inputs:['R1','R1'], output:'R2', type:'ordinary' },
  { inputs:['A2','B1'], output:'X1', type:'cross' },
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

export const getRecipe = (a,b) => recipes.find(r=>(r.inputs[0]===a&&r.inputs[1]===b)||(r.inputs[1]===a&&r.inputs[0]===b));
export const ordinaryTerminal = id => !!items[id].series&&!recipes.some(r=>r.type==='ordinary'&&r.inputs.includes(id));
export const categories = id => {
  const p=items[id]; return [p.generic&&'泛用性',p.tool&&'工具性',p.junk&&'小垃圾'].filter(Boolean);
};
