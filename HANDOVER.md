# ししログ 引き継ぎ資料

ふたりだけで使う、チェキ風の写真アルバム（iPhone のホーム画面に追加して使う Web アプリ）です。
このリポジトリの中身がすべてです。ビルドの手順はなく、ファイルをそのまま GitHub Pages で配信しています。

- 公開URL：https://shoghaikwa.github.io/shishilog/
- リポジトリ：shoghaikwa/shishilog（公開）、ブランチ `main` に直接 push すると、最大10分ほどで反映される
- 利用者：ふたりだけ。同じ1つのアカウント（合言葉ログイン）を共有し、端末ごとに「名前」を選んで誰の操作かを区別している

## 1. 構成
| ファイル | 役割 |
|---|---|
| `index.html` | 骨組み、起動時のロゴ（#splash、しし丸とロゴの描画後1.5秒。画像待ちは最大4秒）、Service Worker の登録（更新は作業中でないときだけ読み込み直す） |
| `app.js` | すべての動き（約1600行）。Supabase とのやりとり、アルバム・写真の画面・ポスト・送る画面・アクティビティなど |
| `app.css` | 見た目（約1400行）。後ろのほうにある規則ほど優先される。追加の調整はファイルの末尾に足してきた |
| `sw.js` | オフライン用キャッシュ（ネットワーク優先） |
| `bump.sh` | **push の前に必ず実行**。app.css / app.js のバージョンと sw.js のキャッシュ名を上げる |
| `vendor/` | supabase-js（ローカルに置いている） |
| `fonts/` | 手書きフォント「851手書き雑フォント」を常用漢字までに絞ったもの（zatsuA / zatsuB、予備は Yomogi） |
| `frame.webp` / `back.webp` | チェキの台紙（おもて）と裏面。写真は台紙の透明な窓に収まる |
| `stickers/`, `wx/`, `bg/` | シール、天気アイコン、季節の背景（4〜6月 春、7〜9月 夏、10〜11月 秋、12〜3月 冬） |
| `post-shishi.png`, `new.png`, `mascot*.webp`, `stamp.png`, `roomgen/` | ポスト、NEW マーク、マスコットなど |
| `.github/workflows/keepalive.yml` | 3日ごとに Supabase の `ping` を読み、無料プランの一時停止を防ぐ |

## 2. Supabase
- URL と publishable キーは `app.js` の先頭にある（公開してよいキー）。**service_role キーやデータベースのパスワードは、コードにもチャットにも書かないこと**
- 認証：1つのメールアカウントに合言葉でログイン。`persistSession` でログインを保ち続ける
- Storage：バケット `import`（写真の元画像・小さい画像・手書き画像）。表示には署名付きURLを使う
- テーブル（すべて RLS あり。ログインしていない人は読めない）
  - `photos`：写真1枚1行。date, memo, ink, memo_img(手書き画像), tags, tilt, crop(位置), stickers, geo/天気, ord(同じ日の並び), letter_only(送る専用・旧版の下書き), deleted_at(ゴミ箱) など
  - `activity`：通知（追加・書き込みなど）とリアクション（kind='reaction'）
  - `letters`：送ったチェキ。sender, photo_id, msg, ink, msg_img(裏の手書き), crop(位置。おもての書き込み fm/fi/fimg もここに入れている), stickers, hide_sender / hide_receiver(片方だけ消した印), to_self(古いデータのみ), deliver_on
  - `ping`：keepalive 用
- 列を足すときは、ユーザーに SQL Editor で `alter table ...` を1行実行してもらってきた。実行前でも既存機能が壊れない作りにすること

## 3. 主な機能（今の仕様）
- アルバム：古い順。月・タグ・検索で絞り込み、カレンダー表示、上下に飛ぶボタン、季節の背景
- 写真の追加：「アルバムに載せますか？（はい／やめる）」→「加工しますか？（そのまま載せる／加工してから載せる／戻る）」。
  加工してから載せる場合は端末のメモリ上で編集し、「アルバムに載せる」で初めて送信。投稿前に画面を閉じると破棄。元画像とサムネイルは並行送信し、一覧では投稿中から写真を表示する。
- 写真の画面：書き込む（文字 or 指で書く、5色）、シール、位置、日付、タグ、並び替え、削除、保存（元画質）。左右スワイプ、長押しメニュー（保存・削除）
- ゴミ箱：30日残る（ベル →「設定」→「最近削除した項目」）。まとめて日付変更あり
- ポスト（左下）：チェキはすぐ相手に届く（日付指定・自分宛てはなし）。届くとポストが揺れ、NEW マークが付く。おもて／うらの両方にひとことを書ける。送る前に確認あり。返事を送る機能、長押しで「自分だけ消す／ふたりから消す」
  - 未開封は封筒で表示し、開封するとチェキとスタンプを表示。新規・返信ともに 端末の標準カメラ（capture="environment"）で1枚ずつ撮影。撮影日時の古いファイルは判別できる範囲で除外する。カメラの起動方法はブラウザに依存する。返信は新しく撮ったチェキに付箋で添える。送るときは返事は入力中の付箋、複数枚は共通の裏面、1枚は表裏を別々に保存する。
- アクティビティ（ベル）：1画面に収まる。通知ごとの × と一括削除。ホーム画面のアイコンの件数は朝6時までの分をまとめて出す（アプリが開いているときしか更新できない）
- 電波がなくても追加（あとで送信）

## 4. デザインの決まりごと（ユーザーが何度も調整して決めたもの）
- 背景はチャコール #3a3a38、アクセントはロゴのオレンジ。女の子っぽい色（ピンクなど）は使わない
- 文字は「サインペンで書いた、きれいめの手書き」。にじませない、ほぼ黒
- 日付はチェキ上の余白、書き込みは下の余白（現在の位置で確定）
- **iPhone 15 で、写真の画面・送る画面・アクティビティがスクロールなしで1画面に収まること**
- ボタンはむやみに増やさない。説明の小さい文字も必要最低限
- 「閉じる／やめる」は必ず直前の画面と位置に戻る（`NAV` スタック）。投稿・送信のあとは、その写真やチェキが見える位置に戻る
- 確認ダイアログは iPhone 標準ではなく、アプリ内の `ask()` を使う

## 5. ハマりどころ（iPhone）
- ホーム画面から開いたアプリでは、画面の一番下に描けない帯が出ることがある。下から出る画面は帯より上に収める
- スクロールのロックは `html.locked`（`body{position:fixed}` は使わない。位置がずれる）
- 大きな写真を 3D 表示のまま置き続けると Safari が落ちる。チェキを裏返す 3D 表示は回転中だけ。開いたチェキの写真は 1400px に縮めて表示している
- 変更が届かないときは、まず `bump.sh` を実行し忘れていないか確認する

## 6. 変更の進め方
1. `git pull` してから作業する（複数の AI が `main` に push してきた）
2. 変更する
3. `./bump.sh` を実行する
4. README の「確認すること」を確かめる（Playwright で iPhone 15 の大きさ 393×852 にして見るのが便利）
5. `main` に push する
6. ユーザーには「反映まで最大10分。アプリを完全に閉じてから開き直す」と伝える

## 7. ふたりの記録とチェキの更新
- ベル → 設定の「ふたりの記録」。Supabase Auth の共有アカウントの user_metadata に shishiSince（開始日、当日を1日目とする）と shishiPick_ + URLエンコードした名前（今年の選択）を保存。名前変更時は別人扱い。認可には使わない。
- 地図は端末内で投影。撮影地点と推定の地域を区別する（下記参照）。land.json は Natural Earth 1:50m Physical Land の輪郭を丸めて変換したもの（public domain、https://www.naturalearthdata.com/）。天気取得の処理は従来どおり。
- letters.crop に thread（最初の手紙のID）、trace と rearTrace（筆順）、sticky.trace（付箋の筆順）を保存。開封は受信端末の shishi-opened にのみ保存。旧 seen は受信側の未開封判定にだけ使い、返信時は除く。過去の筆順や返信元は推測しない。
- ゴミ箱で完全削除する際、手紙で使用中の写真は letter_only に切り替える。手紙や写真から参照中の手書き画像は削除しない。
- 追加確認項目はチェキPNG保存、返事と既読非表示、手書き再生、地図、ベストチェキ、記念日。送信時は手書き・シール・位置調整も393×852で確認。

## 起動時の案内（v8.5）
- 認証後の start() で showBriefing() を一度だけ呼ぶ。写真一覧の応答を待たない。ガイドや部屋のあいさつは afterLaunch() で案内を閉じるまで待つ。
- 天気画面の次に、端末ごとに一度だけ「撮って送る」を案内。表示時に localStorage の shishi-mail-camera-intro を記録し、以降の更新でも再表示しない。
- 天気は固定2地点の Open-Meteo 予報。日本時間で日付を照合し、現在値が30分以上前なら表示しない。
- 鉄道の公式情報はブラウザから直接取得できない。Supabase の SQL Editor で下記を一度実行すると、認証済みの利用者に限り固定2サイトを照会できる。未設定でもアプリは利用可能。引数に任意の URL を受け付けないこと。応答は保存・公開せず端末で路線別に分類する。取得が失敗した場合や形式が不明な場合に平常と推測しない。

```sql
create extension if not exists http with schema extensions; create or replace function public.shishi_rail(line text) returns text language sql security definer set search_path='' as $$ select content from extensions.http_get(case line when 'T' then 'https://www.tokyometro.jp/library/common/operation/status.json' when 'SI' then 'https://www.seiburailway.jp/api/v1/travelinfo/raw/IDS2Web.xml' end) where status=200 $$; revoke all on function public.shishi_rail(text) from public,anon; grant execute on function public.shishi_rail(text) to authenticated;
```

### 通勤区間（v11.1）
- 三鷹〜中野（JR中央・総武各駅停車）と中野〜大手町（東西線）を合わせて表示。石神井公園〜池袋は西武池袋線。路線の公式発表に記載された区間を照合し、不明な場合は断定しない。列車ごとの遅れは対象外。JRは原則30分以上の遅れが対象。
- JR公式を追加する場合のみ、下記をSQL Editorで一度実行。既存のshishi_railには変更なし。設定前や取得失敗時はJR未確認とする。

```sql
create or replace function public.shishi_jr() returns text language sql security definer set search_path='' as $$ select content from extensions.http_get('https://traininfo.jreast.co.jp/train_info/line.aspx?gid=1&lineid=chuo_sobuline_local') where status=200 $$; revoke all on function public.shishi_jr() from public,anon; grant execute on function public.shishi_jr() to authenticated;
```

## 思い出と地図（v8.7）
- 同じ写真が月別一覧と「思い出」に重複する。表示枠は `cardKey` で区別し、全選択・スワイプ用の写真IDは月別一覧から取る。暦日・検索条件も描画の判定に含む。
- `readPhotoInfo` は画像の縮小前にEXIFを読み、撮影日と緯度経度を取得。新規分の座標は小数第3位で丸め、既存の photos.geo を使用する。iPhoneからアプリにGPSが渡されない場合、現在地で補わない。
- `memory-map.js` はマップを開いた時のみ読み込む。過去のGPS欠落分は署名済みURLで画像の先頭16KiBを確認し、必要に応じて全体を取得する。成功結果をアセットごとに localStorage の shishi-map-v1 に保存し、通信失敗は次回再試行。復元分と地名からの推定はDBに書き戻さない。手紙専用・削除済みの写真は対象外。
- `vendor/photo-exif.js` は exifr 7.1.3 のブラウザ用サブセット（MIT、vendor/exifr.LICENSE）。BlobReader、jpeg/heif/png/tiff、tiff-exif、ifd0/exif/gps のキーを使用。HEIF の iloc で base_offset を加算し、サイズ0のボックスで探索を終了するよう変更した。
- `prefectures.json` は Natural Earth 1:10m Admin 1 States, Provinces（public domain、日本の47都道府県を抽出し簡略化）に、[気象庁の区域データ](https://www.jma.go.jp/bosai/common/const/area.json) の市区町村名を都道府県単位で加工して追加した。境界は概略。候補が複数のときは推定しない。GPSや写真を地図サービスに送らない。

### しし丸郵便局（15.4）
- 日本時間8〜19時は部屋を留守にし、郵便局画面で配達を再現。12時から30分は昼休み。post-office.js の route が時刻とその日の配達手段から場面を決定。勤務時間外は早送り再生できる。開き続ける必要はない。
- 32軒にそれぞれ固定の住人を割り当て、毎日巡回順を変更。2026年12月25日からのチップは post-office.js の tipSchedule で日本時間の日付と配達段階から決定。配達完了時刻以降の分だけ balance で加算し、再生や端末ごとの書き込みはしない。
- コインは従来の room-coins-v1-* の受領記録を使う。1枚は従来どおり無印、他はファイル名末尾に -3 / -5 / -10 / -30 / -100。19時の入金は保存せず、過去の受領日別合計と各日のお給料から balance で復元。2026/12/23から前日累計による乗り物手当と日替わり手当。過去の報酬式・価格・順番を変更すると残高も変わるので、変更時は適用日または世代を区切る。
- ふたり共通の改装は room-upgrades-v1/level-N.json を順番に追記。上書きしない。無料切替は共有 user_metadata.slHomeStyle の {level,id} に保存し、購入レベルが違う場合や未設定時は最新の購入を表示。activity-live の room-changed 通知・復帰・定期同期で再取得。ふたりだけの共有アカウント前提で、ゲーム内の時計・購入条件は端末で判定。
- node tests/post-office.cjs で全段階の配達、入金境界、同時購入、キャッシュ用の素材を確認できる。
