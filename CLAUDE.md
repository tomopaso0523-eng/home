# minervalab.jp（home リポジトリ）— Claude Code 向け引き継ぎメモ

このリポジトリは https://minervalab.jp のソース。GitHub Pages（ブランチ `main`）でそのまま公開される。
持ち主は初心者。専門用語には短い例えを添え、途中経過より「何が変わったか」を1〜3行で伝える。
修正して push したら、最後に必ず公開先のURL（https://minervalab.jp/<フォルダ名>/）を伝える。

## 基本ルール
- アプリは1フォルダ＝1アプリ。`<slug>/index.html` → `https://minervalab.jp/<slug>/`
- ルートの `index.html`（トップページ）と `CNAME`（`minervalab.jp`）は頼まれない限り触らない。`.nojekyll` は消さない
- 他のアプリのフォルダを消す・上書きしない。ファイル削除は持ち主に確認してから
- データの保存先（localStorage のキー名・形式）を変えるときは、前のデータを読み込めるようにする（持ち主のデータを消さない）
- パスワード・秘密のAPIキー・個人情報をコードに書かない（公開ページは誰でも中身を見られる）。Supabase の publishable キーは公開前提なのでOK
- `window.claude` は claude.ai の中でしか動かない。使うなら存在チェックをして、なくても動くようにする
- 新しいアプリを足したら `README.md` の「## 公開中のアプリ」に1行追加する
- push 後、反映まで1〜2分。こちらから公開サイトは開けないので、表示確認は持ち主にお願いする
- コミットメッセージは日本語で短く（例: `予定帳：〇〇を修正`）

## アプリ一覧と注意点

| フォルダ | アプリ | 中身の形 | データ | 注意 |
|---|---|---|---|---|
| `taxi/` | 送迎お小遣いメモ | 1ファイル・読めるコード | Supabase（2人共有、合言葉付きURL `#...`）＋ localStorage `taxi.key` | 父親と2人で毎日使う。共有URLを伝えるときは合言葉付きの押せるリンクで |
| `schedule/` | きょうあした予定帳 | 1ファイル・読めるコード | localStorage `kyouashita.v1` | 今日・明日だけ。タイムラインは6〜24時。長押しで時間を決める操作＋振動 |
| `english/` | DailyEnglish | **ビルド済み（圧縮済み）**1ファイル。元は React 18 + TypeScript + Vite | localStorage（端末内） | 元のソースはこのリポジトリにない。小さな修正は圧縮済みファイルを直接直す。大きく直すなら作り直しを持ち主に相談 |
| `meishiki/` | 命式計算（四柱推命） | **ビルド済み（圧縮済み）**1ファイル | 端末内 | 同上。計算ロジックを変えるときは既存の結果と見比べて確認 |
| `tabinoashi/` | 旅の足跡 | **Viteのビルド結果**（`assets/` の圧縮JS）＋ PWA（`sw.js`, `manifest.webmanifest`） | localStorage（端末内） | 元のソースはこのリポジトリにない。直したら `sw.js` のキャッシュ名を更新しないと古い版が表示され続ける |
| `tabiji/` | Tabiji（旅路アニメマップ） | **`src/` からビルド**して `index.html` を生成 | localStorage `tabiji.trips` など | 直すのは `src/template.html`・`src/cities.js`。`cd tabiji/src && npm i d3@7 topojson-client@3 world-atlas@2 && node build.js` で `../index.html` を作り直す。`index.html` を直接編集しない |
| `habita/` | Habita Daily | 1ファイル（一部圧縮） | 端末内 | 英単語10語・ランニング3km・睡眠ルールの記録 |
| `soonsoon/` | soon soon | 1ファイル＋PWA | Supabase（合言葉付きURLで2人共有） | `sw.js` のキャッシュ名に注意。通知（Web Push）の「送る側」は Supabase にある：Edge Function `soonsoon-push`（コードの控えは `soonsoon/supabase/functions/soonsoon-push/index.ts`。これを変えても Supabase には反映されないので、反映は持ち主が Supabase で行う）。データベースの SQL 控えは `soonsoon/supabase/sql/`（`rooms.sql`＝部屋・予定・パスコード、`history.sql`＝思い出カレンダー）。2026-12-15 時点で Supabase に soon 系が何もなかったので作り直した。通知は `push.sql`（購読表 `soon_push`、秘密の設定表 `soon_config`、pg_cron で5分ごとに `soon_push_daily`、更新時は `soon_push_notify` → pg_net で Edge Function を呼ぶ）。2026-12-15 に VAPID 鍵を作り直した（公開鍵は `index.html` と Edge Function に、秘密鍵は Supabase の `soon_config` だけ）。合言葉（部屋のキー）はリポジトリに書かない。下のタブで「カウントダウン／思い出」を切り替える。VAPID 秘密鍵などの秘密の値はリポジトリに入れない |
| `news/` | AIニュース | `index.html` ＋ `data/`（日ごとのJSON） | — | 毎朝のスケジュール済みタスクが `tools/add_day.py` で `data/` に追加する。形式を変えない。各ニュースの `rel`（`level`: use＝すぐ使える／part＝条件つき／read＝読むだけ、`text`: 40字以内）が「俺に関係ある？」の一言で、2026-12-24 以降は必須（12/17 以前の日には無い）。デザインは apple-design スキル＋Refero「Apple」の型（薄いグレー地に白い丸カード、すりガラスの日付バー、角ばらせない＝持ち主の希望）。黄色のラベルは「すぐ使える」の印にだけ使う。更新の通知（Web Push）：受け取りは `sw.js` とベルのボタン、送る側は Supabase の `news/supabase/news_push.sql`（pg_cron で3分ごとに公開中の `data/index.json` を見て、新しい日付があれば送る。送信は soon soon の `soon_push_send`・Edge Function `soonsoon-push`・同じ VAPID 鍵を借りているので、soon soon 側の鍵を変えたら `news/index.html` の `VAPID` も直す）。SQL を変えたら持ち主が SQL Editor で Run する |
| `ahoge/` | アホ毛3mm（射撃ゲーム） | 1ファイル・読めるコード（Canvas＋Web Audio） | localStorage `ahoge.best` / `ahoge.yami` / `ahoge.sound` / `ahoge.cat` / `ahoge.stats` / `ahoge.order` / `ahoge.daily` / `ahoge.dstreak` / `ahoge.ach` / `ahoge.catsSeen` / `ahoge.dreams` | 「5mm上を撃て！」から着想したが、絵・テーマ・コードはすべてオリジナル（元のコードは流用しない）。モード4つ（連続／今日の1発＝日付から作る同じ条件／指令10発／極秘任務＝砂漠・砂嵐・制限時間・残機3の5作戦）、猫6匹（`CATS`、砂漠の猫スナは任務完遂で解放）、称号（`ACH`）。夢日記（`DREAMS`、猫1匹につき3枚・計18枚。ズレ0.1mm以内で1枚のぞける。見ていない夢が先に出る）。クリアすると障子の枝に季節の花（`SEASON`）が咲き、数は `ahoge.stats` の clears / justs から決まる（別に保存しない）。撃つ・息止めは指を離したときではなく「押した瞬間」（`pointerdown`）に反応させる（なぞる指を置いたまま撃てるように）。PCはクリックで撃つ・右クリックで息止め。極秘任務はドラマ『VIVANT』風の雰囲気だが、作品名・人物名・組織名・セリフ・ロゴは権利上使わない方針（持ち主と合意済み）。コルクが飛んでいる間は猫の時間を止めて、撃った瞬間の見た目で判定する |
| `kitchen50/` | 50秒キッチン（3Dバーガー調理ゲーム） | **`src/` からビルド**して `index.html` を生成（three.js 入りの1ファイル） | localStorage `kitchen50.v1` | 直すのは `src/` の中。`cd kitchen50/src && npm i three@0.188 esbuild && node build.js` で `../index.html` を作り直す（`node_modules` はコミットしない）。`index.html` を直接編集しない。画面の文言を変えて新しい漢字が増えたら `node build.js --fonts`（使う字だけの書体を取り直す）。ファイル分担：`data.js`＝レシピ・大会・称号・工程メモ、`asm.js`＝組み立て、`grill.js`＝グリル、`fry.js`＝ポテト、`food.js`＝食材の3D、`kitchen.js`＝台・包み紙・箱、`hero.js`＝仕上がり画面、`main.js`＝進行。**持ち主の希望は「分かりやすいこと」**（2027-01-02 に作り替え）：トップは大きな「あそぶ」1つ、`LEVELS`（10段階・★1〜3、作り終えれば必ずクリア）が本編、大会などは「ほかの遊び」に置く。案内あり（`guide`）のときは、使うビンだけ光る・指の見本（`hud.hand`）・大きな1行の指示・近くで吸いつく・分量は自動・間違えても減点なし。操作は「運んで離す」と「タップ」を基本にし、画面の言葉はやさしく（パン・お肉）。案内なしは上級者向け。採点は内部で品質600＋速さ250＋清潔150＝1000点、画面には100点満点（`pt()`）で出す。店名は架空の「OWL BURGER」。実在チェーンのロゴ・商品名・配色は権利上使わず、工程の出典としてだけ「工程メモ」に名前を出す。挑戦状は `#c=` にスコアと区間タイムを入れたURL（サーバーなし）。`#test` を付けて開くと自動テスト用の `__k` が使える |
| `sotsupa-0218/` | 卒業お祝い 告知サイト（転送のみ） | 転送用の1ファイル | — | 本体は別リポジトリ `tomopaso0523-eng/notmcpam`（https://notmcpam.minervalab.jp/）に移した。ここは新URLへ飛ばすだけなので触らない |

持ち物リストは別リポジトリ `tomopaso0523-eng/list`（https://list.minervalab.jp/）。

## 引き継ぎ時点（2026-12-11）
- 上のアプリは claude.ai のアーティファクトでも作っていたが、**このリポジトリの方が新しい**。今後はここを正とする
- claude.ai 版は「window.claude」やアーティファクトのデータ保存を使っていた部分があり、minervalab版は端末内保存に置き換え済み
