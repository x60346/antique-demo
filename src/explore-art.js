// Presentation-only scene art. Game-state coordinates and interactions are not modified.
const propByObject=Object.freeze({
  'abandoned-net':['net','cut-net'],
  'floating-box':['crate','open-crate'],
  'wood-pile':['wood-pile','door'],
  'hut-box':['crate','open-crate'],
  'bundle':['bundle','open-bundle'],
  'crate':['crate','open-crate'],
  'lamp':['lantern','lit-lantern'],
  'dusty-plate':['dusty-plate','clean-plate'],
  'board-block':['wood-pile','door'],
  'collection-box':['crate','open-crate']
});
export const mapArt=Object.freeze({bay:'bay',hut:'hut',warehouse:'warehouse',storage:'storage'});
export function sceneArt(cell){
  if(!cell)return null;
  if(cell.kind==='terrain'){
    if(cell.type==='dark')return null;
    if(cell.type==='water')return cell.icon==='⛵'?'boat':null;
    if(cell.type==='rock')return 'rocks';
    if(cell.name==='木造小碼頭')return 'dock';
    if(cell.name==='木貨架')return 'shelf';
    if(cell.name==='補網工作桌')return 'workbench';
    return null;
  }
  if(cell.kind==='entrance')return 'door';
  return propByObject[cell.id]?.[cell.spent?1:0]??null;
}
export const itemArt=Object.freeze({
 knife:'knife',crowbar:'crowbar',axe:'axe',match:'match',brush:'brush',R1:'rope',R2:'long-rope',X3:'salvage-hook',
 hook:'fishhook',shell:'shell',blueGlass:'blue-glass',glass:'glass',B1:'boat-model',D1:'postcard',netScrap:'net-scrap',C1:'clean-plate',
 A1:'santon',A2:'santon-pair',A3:'santon-village',B2:'boat-pair',B3:'boat-collection',X1:'harbor-diorama',
 scrap:'pottery-shard',C2:'plate-set',C3:'faience-collection',D2:'port-booklet',shuttle:'netting-shuttle',bell:'ship-bell',compass:'brass-compass',float:'broken-float',label:'shipping-tag',F1:'massalia-coin',
 F2:'coin-collection',X2:'port-collection',damagedFigure:'damaged-santon',memorialPainting:'memorial-painting',figureMold:'santon-mold',companyMedal:'company-medal',capBadge:'cap-badge',parcel:'wrapped-parcel',nail:'rusty-nail'
});
export function artUrl(category,name){return new URL('./art/explore/'+category+'/'+name+'.webp',import.meta.url).href;}
export function mapUrl(id){return new URL('./art/explore/'+mapArt[id]+'.webp',import.meta.url).href;}

// 4×4 transparent atlas, ordered alphabetically to match the packaged files.
// One network request per category rather than a request per rendered item.
export const atlasNames=Object.freeze({
 items:Object.freeze(['axe','blue-glass','boat-model','brush','clean-plate','crowbar','fishhook','glass','knife','long-rope','match','net-scrap','postcard','rope','salvage-hook','shell']),
 props:Object.freeze(['boat','bundle','crate','cut-net','dock','door','dusty-plate','lantern','lit-lantern','net','open-bundle','open-crate','rocks','shelf','wood-pile','workbench'])
});
// UI-6: a separate 5×5 atlas preserves the original two art requests.
export const extraItemAtlas=Object.freeze(['santon','santon-pair','santon-village','boat-pair','boat-collection','harbor-diorama','pottery-shard','plate-set','faience-collection','port-booklet','netting-shuttle','ship-bell','brass-compass','broken-float','shipping-tag','massalia-coin','coin-collection','port-collection','damaged-santon','memorial-painting','santon-mold','company-medal','cap-badge','wrapped-parcel','rusty-nail']);
export function atlasSprite(category,name){
 const extra=category==='items'?extraItemAtlas.indexOf(name):-1;
 if(extra>=0)return {url:new URL('./art/explore/items-chapter1-atlas.webp',import.meta.url).href,x:extra%5*25,y:Math.floor(extra/5)*25,size:500};
 const index=atlasNames[category]?.indexOf(name)??-1;
 if(index<0)return null;
 return {url:new URL('./art/explore/'+category+'-atlas.webp',import.meta.url).href,x:(index%4)*100/3,y:Math.floor(index/4)*100/3};
}
