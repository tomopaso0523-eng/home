// レシピ・大会・称号・工程メモ（調べた実際の厨房の工程がもと）
export const ING = {
  mustard:{n:'マスタード',k:'sauce',c:'#e8b400'},
  ketchup:{n:'ケチャップ',k:'sauce',c:'#c41a10'},
  special:{n:'特製ソース',k:'sauce',c:'#e79a5c'},
  mayo:{n:'マヨ',k:'sauce',c:'#fbf0cd'},
  tartar:{n:'タルタル',k:'sauce',c:'#f3efda'},
  onion:{n:'オニオン',k:'sprinkle',c:'#f3ead2',g:3,tol:.25,rate:2.6,unit:.1},
  lettuce:{n:'レタス',k:'sprinkle',c:'#a9cf57',g:8,tol:1,rate:6.4,unit:.25},
  leaf:{n:'スライスレタス',k:'place',c:'#a9cf57'},
  pickle:{n:'ピクルス',k:'place',c:'#7f8f2a'},
  cheese:{n:'チーズ',k:'place',c:'#ffae1f'},
  halfcheese:{n:'チーズ半分',k:'place',c:'#ffae1f'},
  patty:{n:'パティ',k:'place',c:'#6b4028'},
  pork:{n:'ポークパティ',k:'dip',c:'#7a4c30'},
  teri:{n:'てりやきソース',k:'pan',c:'#3a1a08'},
  fish:{n:'フィッシュ',k:'place',c:'#c98a35'},
  heel:{n:'下バンズ',k:'place',c:'#d9a05a'},
  crown:{n:'上バンズ',k:'place',c:'#b9702a'},
  bun:{n:'バンズ',k:'toast',c:'#b9702a'},
};

// 案内ありのときの、やさしい呼び名
const EASY={patty:'お肉',pork:'お肉',heel:'下のパン',crown:'上のパン',leaf:'レタス',teri:'タレ',special:'ソース',mayo:'マヨネーズ',halfcheese:'チーズ',fish:'お魚'};
export const nm=(k,easy)=>easy&&EASY[k]||ING[k].n;

const S=(ing,...on)=>({ing,on});
// base: 作業台に最初に並ぶバンズ。inv=逆さに組む（上バンズに具をのせて最後に返す）
export const RECIPES = {
  hamburger:{n:'ハンバーガー',inv:true,bases:['crown'],pack:'wrap',gold:17,label:'HAMBURGER',col:'#e5432d',
    steps:[S('mustard','crown'),S('ketchup','crown'),S('onion','crown'),S('pickle','crown'),S('patty','crown'),S('heel','crown')],
    bins:['mustard','ketchup','onion','pickle','cheese','patty','heel','lettuce']},
  cheese:{n:'チーズバーガー',inv:true,bases:['crown'],pack:'wrap',gold:19,label:'CHEESEBURGER',col:'#f2a71b',
    steps:[S('mustard','crown'),S('ketchup','crown'),S('onion','crown'),S('pickle','crown'),S('cheese','crown'),S('patty','crown'),S('heel','crown')],
    bins:['mustard','ketchup','onion','pickle','cheese','patty','heel','lettuce']},
  dcheese:{n:'ダブルチーズ',inv:true,bases:['crown'],pack:'wrap',gold:24,label:'DOUBLE CHEESE',col:'#d9541e',
    steps:[S('mustard','crown'),S('ketchup','crown'),S('onion','crown'),S('pickle','crown','crown'),S('cheese','crown'),S('patty','crown'),S('cheese','crown'),S('patty','crown'),S('heel','crown')],
    bins:['mustard','ketchup','onion','pickle','cheese','patty','heel','lettuce']},
  teriyaki:{n:'てりやき',inv:true,sesame:true,bases:['crown'],pack:'wrap',gold:18,label:'TERIYAKI',col:'#7a3b14',
    steps:[S('mayo','crown'),S('leaf','crown'),S('pork','crown'),S('heel','crown')],
    bins:['mayo','mustard','leaf','pickle','cheese','pork','teri','heel']},
  fish:{n:'フィッシュ',inv:true,steam:true,bases:['crown'],pack:'wrap',gold:16,label:'FISH',col:'#2a7f9e',
    steps:[S('tartar','crown'),S('fish','crown'),S('halfcheese','crown'),S('heel','crown')],
    bins:['tartar','ketchup','lettuce','onion','pickle','fish','halfcheese','heel']},
  deck:{n:'ダブルデッキ',sesame:true,bases:['club','heel'],pack:'box',gold:31,label:'DOUBLE DECK',col:'#0f6b5c',
    steps:[S('special','club','heel'),S('onion','club','heel'),S('lettuce','club','heel'),S('cheese','heel'),S('pickle','club','club'),S('patty','club','heel'),{stack:true},S('crown','heel')],
    bins:['special','ketchup','onion','lettuce','cheese','pickle','patty','crown']},
};
export const RECIPE_IDS=['hamburger','cheese','dcheese','teriyaki','fish','deck'];

// 特注（今日のオーダー／ラッシュで登場）
export const MODS = {
  nopickle:{n:'ピクルス抜き',ok:r=>has(r,'pickle'),f:r=>drop(r,'pickle')},
  noonion:{n:'オニオン抜き',ok:r=>has(r,'onion'),f:r=>drop(r,'onion')},
  noket:{n:'ケチャップ抜き',ok:r=>has(r,'ketchup'),f:r=>drop(r,'ketchup')},
  nomus:{n:'マスタード抜き',ok:r=>has(r,'mustard'),f:r=>drop(r,'mustard')},
  onionx:{n:'オニオン多め 5g',ok:r=>has(r,'onion')&&!r.bases[1],f:r=>({...r,steps:r.steps.map(s=>s.ing==='onion'?{...s,g:5}:s)})},
  pickle2:{n:'ピクルス2枚',ok:r=>r.steps.some(s=>s.ing==='pickle'&&s.on.length===1),f:r=>({...r,steps:r.steps.map(s=>s.ing==='pickle'?{...s,on:['crown','crown']}:s)})},
};
const has=(r,i)=>r.steps.some(s=>s.ing===i);
const drop=(r,i)=>({...r,steps:r.steps.filter(s=>s.ing!==i)});
export function recipeWith(id,mods=[]){let r={id,...RECIPES[id]};for(const m of mods)if(MODS[m]&&MODS[m].ok(r))r=MODS[m].f(r);return r}

// 1つずつ覚えるレベル。最後まで作れば必ずクリア（★1〜3）
export const LEVELS=[
  {k:'asm',id:'hamburger',d:'光った具を、パンまで運んで離すだけ。時間は気にしなくて大丈夫。',free:true},
  {k:'asm',id:'cheese',d:'チーズがひとつ増えるだけ。50秒以内にできるかな？'},
  {k:'fry',d:'揚げて、塩をふって、箱につめる。合図が出たらタップ。'},
  {k:'grill',n:4,d:'お肉を4枚ならべて、いっぺんに焼く。'},
  {k:'asm',id:'fish',d:'のせるのは4つだけ。はやく、きれいに。'},
  {k:'asm',id:'teriyaki',d:'お肉はタレにつけてからのせる。'},
  {k:'asm',id:'dcheese',d:'お肉もチーズも2枚。高く積もう。'},
  {k:'asm',id:'deck',d:'左右2つを同時に作って、最後に重ねる。'},
  {k:'grill',n:6,d:'今度は6枚。手ぎわよく。'},
  {k:'asm',id:'cheese',d:'卒業試験。案内なしで、チーズバーガーを思い出して作る。',exam:true},
];
export const pt=s=>Math.round(s/10);// 内部は1000点、画面には100点満点で出す
export const starOf=s=>pt(s)>=92?3:pt(s)>=75?2:1;
export const STAGES = [
  {n:'店舗予選',sub:'まずは自分の店で一番になる',tasks:[['asm','cheese']],lv:725,need:3,guide:true},
  {n:'店舗代表決定戦',sub:'焼きから包みまでひとりで',tasks:[['grill',4],['asm','cheese']],lv:790,need:3,guide:true},
  {n:'地区大会',sub:'タレをくぐらせ、塩はM字に',tasks:[['asm','teriyaki'],['fry']],lv:835,need:2},
  {n:'ブロック大会',sub:'6枚焼きとチーズ2段',tasks:[['grill',6],['asm','dcheese']],lv:872,need:2},
  {n:'全国大会 決勝',sub:'焼き、2段、ポテト。全部やる',tasks:[['grill',6],['asm','deck'],['fry']],lv:905,need:1},
];
export const RIVALS=[['ミナト','港南店'],['カエデ','駅前通り店'],['ソウタ','環七店'],['ユズキ','川沿い店'],['レン','空港店'],['ホノカ','大学前店'],['タクミ','国道16号店'],['アオイ','北口店'],['ジュン','湾岸店'],['サクラ','城下町店'],['イツキ','高原店'],['ナギ','島の店']];

export const RANKS=[[950,'チャンピオン'],[890,'スター'],[810,'Aクルー'],[700,'Bクルー'],[560,'Cクルー'],[0,'トレーニー']];
export const rankOf=s=>RANKS.find(r=>s>=r[0])[1];

export const ACH={
  first:['初シフト','はじめて1品つくる'],
  t50:['50秒の壁','基準の50秒以内に包み終える'],
  t30:['30秒の手','30秒以内に包み終える'],
  t20:['残像','20秒以内に包み終える'],
  clean:['ノースピル','こぼしゼロで1品つくる'],
  onion:['3.0g','案内なしで、オニオンを3.0gで止める'],
  pickle:['ピクルス職人','ピクルスのズレ1mm以内'],
  g135:['135g','ポテトをちょうど135g詰める'],
  msalt:['M字の達人','塩のM字で95点以上'],
  grill:['グリルマスター','グリルで95点以上'],
  s950:['チャンピオン級','1品で95点以上'],
  s990:['ほぼ機械','1品で98点以上'],
  noguide:['手が覚えた','案内なしで89点以上'],
  rush5:['ランチの主力','ラッシュで5個出す'],
  rush8:['ひとり厨房','ラッシュで8個出す'],
  daily3:['3日連続出勤','今日のオーダーを3日続ける'],
  rep:['店の代表','店舗代表決定戦を突破'],
  champ:['日本一のクルー','全国大会で優勝'],
  duel:['挑戦状に勝つ','届いた挑戦状のスコアを超える'],
  all:['全メニュー制覇','6品すべてで81点以上'],
};

export const FACTS=[
  ['注文から約50秒','作り置きはせず、注文が入ってからバンズを焼き、包み終えるまで約50秒が目安。ゲームの制限線もここに合わせた。','日本マクドナルド公式資料（2017）','https://www.mcdonalds.co.jp/media_library/32342/file.pdf'],
  ['バーガーは逆さに作る','上バンズを裏返し、マスタード、ケチャップ、オニオン、ピクルス、チーズ、肉の順。最後に下バンズをのせて包む。','grape の取材記事ほか','https://grapee.jp/1467547'],
  ['パティは返さない','上下の鉄板で同時にはさむ「クラムシェルグリル」。薄いパティは約42秒。早送りで再現した。','The Takeout','https://www.thetakeout.com/2307309/does-mcdonalds-flip-burgers/'],
  ['置く場所と順番が決まっている','枚数ごとにパティを置く位置と順番が決められている。取り出す順番も同じ。','経験者のQ&A・グリルの取扱説明書','https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q10286749835'],
  ['取り出したら30秒以内に掃除','焼き終わった鉄板はすぐスクレーパーで焦げを落とし、次を焼ける状態に戻す。','経験者のQ&A','https://contents.jobcatalog.yahoo.co.jp/qa/list/11247503141/'],
  ['2段バーガーはグラムで覚える','ソースは両側1回ずつ、オニオン3g、レタス7〜9g、ピクルスは2枚。箱の浅い側と深い側で同時に組む。','元クルーの回答（約18年前の手順）','https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q1418776679'],
  ['てりやきは「くぐらせて切る」','パティをタレにくぐらせ、余分なタレを切ってからレタスにのせる。','元クルーの回答','https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q14309808019'],
  ['ポテトは30秒で一度振る','揚げはじめ30秒で合図が鳴り、くっつかないように3〜4回振る。揚がったら油の上で5〜10秒切る。','Fox News の元店員インタビューほか','https://www.foxnews.com/food-drink/mcdonalds-worker-nuggets-fries-made-tiktok'],
  ['塩はM字','穴が93個あいた専用の缶を45度に傾け、約20cm上からMの字に振る。','grape の記事','https://grapee.jp/1652390'],
  ['Mサイズは約135g','専用スクープで流し込む。人の手なので実際は125〜148gほどの幅がある。','量を測った個人ブログほか','https://www.kirakublog.com/macpotatoweight/'],
  ['技を競う全国大会がある','約20万人のクルーが持ち場ごとに腕を競う大会が実在する。手順、丁寧さ、清潔さ、声かけまで見られる。','日本経済新聞','https://www.nikkei.com/article/DGXZQOUC0816K0Y4A201C2000000/'],
];
