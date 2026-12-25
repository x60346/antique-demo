// Stage 5: authored, fixed memory profiles. Actual provenance and authenticity
// are separate from the subjective memory fragment and ordinary observation.
const profiles={
  figure:{memoryText:'工匠將小人偶翻過來，在底座刻上自己的姓名，又補了一筆赤色顏料。',provenance:'普羅旺斯工坊',observation:'底座有壓印，紅色顏料略有磨損。',assessment:'可能出自地方工坊；需對照工匠印記。'},
  figureSilent:{memoryStatus:'failed',memoryText:null,provenance:'舊市集',observation:'底座沒有可辨識的印記。',assessment:'僅能從工法與外觀判斷，來歷尚不明。'},
  roundFigure:{memoryText:'工匠把陶土捏得圓滾滾，笑著在底座壓下小巧的花印。',provenance:'普羅旺斯工坊',observation:'人偶身形特別圓，底座有花形印記。'},
  figureNew:{memoryText:'工匠將剛上好色的小人偶放在架上晾乾。',provenance:'近期地方工坊',observation:'顏料鮮明，底座磨損很少。'},
  coinDocumented:{memoryText:'收藏者在銀幣旁放入一張寫有阿提蜜絲與獅子圖像的登錄卡。',provenance:'有登錄的私人收藏',observation:'盒中附有收藏登錄卡，幣面為古馬賽圖像。',assessment:'來源紀錄較完整，仍需比對幣面及年代。'},
  coinSet:{memoryText:'數枚舊錢幣分別放入標有圖像與年代的收藏格。',observation:'收藏格有幣面圖像與年代的手寫資料。'},
  oldPort:{memoryText:'藏家把港市照片與一枚銀幣放在同一頁，筆下描出古商港的輪廓。',observation:'錢幣與港市資料相互參照。'},
  painting:{memoryText:'海邊的小堂裡，有人把描繪風浪與船隻的畫掛上牆，低聲道謝。',observation:'畫框背面有一段手寫日期。'},
  mold:{memoryText:'工匠將濕陶土壓進模具，再小心分開兩片模具。',provenance:'普羅旺斯工坊',observation:'模具接縫與刻痕仍可辨認。'},
  medal:{memoryText:'船公司職員把印有船影的紀念章交給穿制服的船員。',observation:'章面有船影及紀念年份。'},
  boat:{memoryText:'靠港的木造漁船在水面搖晃，有人依照它的船首反覆修整小船模型。',provenance:'馬賽舊港',observation:'木製船首有手工修整的細痕。',assessment:'可能依照實際漁船製作，仍需辨識原型。'},
  plateOld:{memoryText:'一張餐桌旁，婦人把這只盤子與其他盤子逐一擦拭；盤底的印記已被手指磨得發白。',provenance:'馬賽家庭收藏',authenticity:'genuine',observation:'底部磨痕與款識自然相接。',assessment:'記憶與自然磨痕相符，較可能是早期舊窯製品；仍非證明。',valueOverride:10},
  plateReplica:{memoryText:'有人在新燒成的盤底照著一本舊目錄畫下窯印，把它放在砂紙上磨了幾下。',provenance:'近期仿製工坊',authenticity:'fake',observation:'款識邊緣有不規則的細刮痕。',assessment:'記憶與人工磨痕互相吻合，有仿製嫌疑；不能僅憑片段定案。',valueOverride:2},
  card:{memoryText:'碼頭旁的咖啡館裡，有人趁船未離港，在明信片背面寫下地址與日期。',provenance:'馬賽舊港',observation:'背面殘留墨水與郵戳。',assessment:'可從殘留字跡比對來歷。'},
  coin:{memoryText:'一枚銀幣被自有花紋的舊收藏盒移到沒有標記的小盒；手指匆忙地合起盒蓋。',provenance:'私人收藏轉存',observation:'幣面磨損，盒子沒有收藏標記。',assessment:'來源資料不完整，需要查證收藏紀錄。不代表它是贓物。'},
  hook:{memoryText:'有人把長麻繩穿過鐵鉤的環，拉緊繩結；水上的木箱慢慢被拉到岸邊。',observation:'鉤尾有可穿繩的環。',assessment:'長麻繩與鐵鉤可以合成打撈鉤。'},
  parcel:{memoryText:'陶器相碰、紙張摩擦、木板上的腳步聲。片段彼此重疊，無法分清個別貨物。',memoryStatus:'partial',observation:'包裹封口完整，無法看見內部。',assessment:'只能感覺到零碎經歷，拆封前無法辨識內容。'},
  rope:{memoryText:'潮濕的麻繩在木樁上收緊，手掌沿著繩身檢查毛邊。',observation:'麻纖維上有使用痕跡。'},
  tool:{memoryText:'一雙手將工具擦乾，再放回木製工作台。',observation:'表面留有日常使用的痕跡。'},
  debris:{memoryText:'短暫的碰撞聲、海浪拍擊，影像一晃而過。',observation:'表面有零碎磨損，難以追溯。'},
  collection:{memoryText:'數件物品依序放上桌面，手掌仔細調整它們的位置。',observation:'整理痕跡可見，個別來歷仍待查證。'},
};
const defaults={A1:'figure',B1:'boat',C1:'collection',D1:'card',F1:'coin',F2:'coinSet',X2:'oldPort',memorialPainting:'painting',figureMold:'mold',companyMedal:'medal',damagedFigure:'debris',hook:'hook',parcel:'parcel',R1:'rope',R2:'rope',knife:'tool',crowbar:'tool',axe:'tool',match:'tool',brush:'tool',X3:'tool',shuttle:'tool',scrap:'debris',nail:'debris',float:'debris',glass:'debris',blueGlass:'debris',capBadge:'collection',shell:'debris',label:'debris',netScrap:'debris'};
export const failedMessage='看不見這件物品的記憶。';
export function memoryProfile(itemId,instanceId,overrides={}){
  const key=overrides.profile??(itemId==='A1'&&instanceId==='i2'?'figureSilent':itemId==='C1'&&['warehouse','storage'].includes(overrides.source)?'plateOld':defaults[itemId]??'collection');
  const p=profiles[key]??profiles.collection;
  return {memoryText:p.memoryText??null,memoryStatus:p.memoryStatus??'success',memoryRead:false,authenticity:p.authenticity??'unknown',provenance:p.provenance??null,observation:p.observation??null,assessment:p.assessment??'目前線索不足，仍需比對實物與其他資料。',valueOverride:p.valueOverride??null};
}
export const sceneMemories={
  'abandoned-net':'有人收起舊漁網，用小刀沿著糾結的繩索割開。',
  'floating-box':'浪花拍打木箱，有人用長繩繫住鐵鉤，將箱子拖向岸邊。',
  'wood-pile':'堆放木料前，漁民將小屋的門推開。',
  'hut-box':'木箱蓋釘得很緊，有人把撬棍伸進縫隙。',
  bundle:'有人打了好幾個結，將零散的物件包入麻布。',
  crate:'貨倉工人用撬棍撬起木條，木板發出短促的聲響。',
  lamp:'火柴劃亮，昏暗的煤油燈映出貨架與盤子。',
  'dusty-plate':'一雙沾滿陶土的手將花卉紋飾畫在盤底，再拂去粉末。',
  'board-block':'有人用木板擋住儲藏室入口，門後傳來搬箱子的聲響。',
  'collection-box':'幾件收藏被放進箱子，木蓋合上，釘子依序落下。',
};
