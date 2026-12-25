// Stage 2 provisional content. No daily system, tool wear or randomized supply.
export const economy = Object.freeze({startingCash:10, currency:'貨款', knifePrice:6});
export const toolShop = Object.freeze({id:'tool-shop',name:'常設工具店',product:'knife'});
export const buyer = Object.freeze({
  id:'retired-fisher',name:'退休漁民',
  dialogue:'有麻繩或舊漁具嗎？長一點的繩子最實用。',
  prices:{R1:4,R2:10,B1:5,B2:9,B3:14,netScrap:1,scrap:1,nail:1},
});
export const bay = Object.freeze({
  id:'bay',name:'沿岸漁灣',boardId:'explore',cols:7,rows:4,
  // Fixed scenery is not inventory. Only open ground can receive loose items.
  terrain:{
    0:{name:'海水',icon:'🌊',type:'water'},
    1:{name:'海水',icon:'🌊',type:'water'},
    2:{name:'海水',icon:'🌊',type:'water'},
    3:{name:'海水',icon:'🌊',type:'water'},
    4:{name:'礁石',icon:'🪨',type:'rock'},
    7:{name:'海水',icon:'🌊',type:'water'},
    14:{name:'礁石',icon:'🪨',type:'rock'},
    21:{name:'礁石',icon:'🪨',type:'rock'},
  },
  objects:[{
    id:'abandoned-net',index:10,name:'廢棄漁網',icon:'🕸️',
    usedName:'已割開的漁網',usedIcon:'✂️',
    tool:'knife',drops:['R1','R1','netScrap'],preferredSlots:[11,17,18],
    description:'將小刀拖到漁網上，割開後產物會散落在附近的空格。',
  }],
});
