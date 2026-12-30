# 自動更新の手順（GitHub Pages 版）

公開URL: https://rikito7777.github.io/x-entame-trends/
リポジトリ: https://github.com/rikito7777/x-entame-trends （公開・デフォルトブランチ main）

表示内容は **`public/data.json` の1ファイルだけ** で決まります。main に push すると
`.github/workflows/pages.yml` が自動で `npm ci` → `npm run build` → GitHub Pages へのデプロイを行います
（1〜3分ほど）。アプリのコードは変える必要はありません。

## 1. 書き換えるファイル

| ファイル | 内容 |
| --- | --- |
| `public/data.json` | ダッシュボードのデータ全体。**毎回ファイルごと丸ごと置き換える**（部分追記はしない） |

他のファイル（src/、index.html、vite.config.ts など）は、画面の作りを変えるとき以外は触らない。

## 2. コマンド（/workspace/x-entame-trends で実行）

```bash
cd /workspace/x-entame-trends
git pull --rebase origin main                 # 最新にする
# 新しいデータを /tmp/new-data.json に用意したとする（UTF-8 の JSON）
node scripts/update-data.mjs /tmp/new-data.json  # 検証してOKなら public/data.json を置き換える
npm run build                                 # ローカルでビルドが通るか確認（任意だが推奨）
git add public/data.json
git commit -m "データ更新: <UPDATED_AT の値>"
git push origin main                          # → GitHub Actions が自動デプロイ
```

デプロイの確認:

```bash
gh run list --repo rikito7777/x-entame-trends --workflow pages.yml --limit 3
gh run watch --repo rikito7777/x-entame-trends $(gh run list --repo rikito7777/x-entame-trends --workflow pages.yml -L1 --json databaseId -q '.[0].databaseId')
curl -s https://rikito7777.github.io/x-entame-trends/data.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).UPDATED_AT))'
```

検証（`scripts/update-data.mjs`）でエラーが出たら push しない。エラー内容を直してから再実行する。
push 時の検証はビルド前にも走る（`prebuild`）ので、壊れた JSON は公開されない。

## 3. data.json のスキーマ（トップレベル）

| キー | 形 | 意味 |
| --- | --- | --- |
| `UPDATED_AT` | string | 取得完了時刻。例 `"2026-12-09 21:50 JST"`。ヘッダーとフッターに出る |
| `DATA_WINDOW` | string | いつの検索・件数か |
| `PAGE_SUMMARY` | string | タイトル直下の1文 |
| `LEAD` | string | リード文。いちばん熱い話題を1文で |
| `PARTIAL_BUCKET` | string | 途中の時間帯の呼び方。例 `"21時台（途中）"` |
| `FILTERS` | string[] | 絞り込みチップ。`"すべて"` 必須。`"急上昇・上昇"`・`"噂・未確認"` は特別扱い、それ以外は `TOPICS[].cat` と完全一致 |
| `SORTS` | {id,label}[] | id は `now`（v21）/ `v24` / `rq` |
| `CAPTIONS` | object | `part1`, `part1Note`, `part1Details`, `early`, `earlyDetails`, `chart`, `fns`, `part2`（すべて空でない文字列） |
| `HIGHLIGHTS` | {value,label,detail,tone}[] | tone は `danger` / `warning` / `accent` / `neutral` |
| `POST_ROWS` | 9要素配列[] | `[投稿id, アカウント, 時刻JST, 表示, いいね, 返信, 引用, 種別, 要約]`。id は数字の文字列 |
| `TOPICS` | object[] | 話題。下の表 |
| `TOPIC_DETAILS` | object | 話題id → `{ summary, flow: [{ t, text, src? }] }`。**概要と流れ** |
| `HOUR_LABELS` | string[] | 時間別グラフの横軸。例 `["9",...,"21*"]` |
| `VOLUME` | object | 系列名 → HOUR_LABELS と同じ長さの数値配列 |
| `CHART_GROUPS` | {id,label,ceiling,lines:[{key,label}]}[] | グラフの切り替え |
| `FNS_TIMELINE` | 6要素配列[] | `[時刻JST, 出演者, 表示, いいね, 返信, 引用]`。無ければ `[]` |
| `TAGS` | object[] | ハッシュタグ実態。下の表 |
| `NOTES` | object | `surgeRule`, `strengthRule`, `sample`, `counts`, `reaction` |
| `INSIGHTS` | string[] | 「読み取れること」 |
| `METHOD` | string[] | 「集計方法と注意」 |

### TOPICS の1件
`id`, `tier`（`main`=PART 1 / `early`=早期シグナル）, `cat`, `name`, `why`（なぜ今）, `tags`, `shelf`（賞味期限）,
`v24`, `p24`, `v21`（数値か null）, `surge`（勢い）, `verify`（確認状況。`噂・未確認`・`事実関係は未確定` は強調表示）,
`src`（POST_ROWS の投稿idの配列）

### TAGS の1件
`tag`, `group`, `d7`（7日件数）, `l24`, `p24`, `strength`（強い/中/弱い）, `amount`（多い/普通/ほぼ無い）,
`basis`（根拠）, `alt`（代替候補）, `ex`（`[アカウント, 投稿id, 表示, いいね]` か null）

詳しい説明は README.md の「data.json のスキーマ」を参照。

## 4. Grok の Page（canvas）との対応

Page のソース `/workspace/x-trends-dashboard/page.canvas.tsx.txt` のデータ定数は、同じ名前・同じ形で
`public/data.json` のキーになっている:

| Page の定数 | data.json のキー |
| --- | --- |
| `UPDATED_AT` | `UPDATED_AT` |
| `DATA_WINDOW` | `DATA_WINDOW` |
| `POST_ROWS` | `POST_ROWS` |
| `TOPICS` | `TOPICS` |
| `TOPIC_DETAILS`（概要 summary・流れ flow） | `TOPIC_DETAILS` |
| `HOUR_LABELS` / `VOLUME` / `CHART_GROUPS` | 同名 |
| `FNS_TIMELINE` | `FNS_TIMELINE` |
| `TAGS` | `TAGS` |
| `NOTES` | `NOTES` |
| `FILTERS` | `FILTERS` |
| Page の「読み取れること」「集計方法と注意」の箇条書き（JSX に直書き） | `INSIGHTS` / `METHOD` |

Page には定数として無い、サイト側で追加した文言: `PAGE_SUMMARY`, `LEAD`, `PARTIAL_BUCKET`, `SORTS`,
`CAPTIONS`, `HIGHLIGHTS`。これらも毎回の更新で内容に合わせて書き換える（時刻や「21時台」が入っているため）。

変換のコツ: Page の定数は TypeScript の配列リテラルなので、そのまま JSON にはならない。
各定数を `export const ...` にして一時ファイルにし、node で読み込んで JSON に書き出すか、
手で JSON 形式（キーをダブルクォート、末尾カンマなし）に直す。

## 5. 概要・流れ（TOPIC_DETAILS）について

- **サイトには TOPIC_DETAILS が含まれており、画面にも出る。** PART 1 の下に「話題ごとの概要と流れ」、
  早期シグナルの下に「早期シグナルの概要と流れ」があり、各話題の「概要」と「流れ（JST）」（出典リンク付き）を表示する。
- 現在のデータ: 話題 33 件すべてに TOPIC_DETAILS がある（UPDATED_AT = 2026-12-09 21:50 JST）。
- 新しい話題を足すときは、TOPICS に1件足し、同じ id で TOPIC_DETAILS にも `{ summary, flow }` を足す。
  忘れると画面に「確認できず（概要未記入）」と出る。

## 6. 注意

- Vite の base は `/x-entame-trends/`（vite.config.ts）。リポジトリ名を変えない限り触らない。
- トークンや秘密情報をリポジトリに入れない。push は box の `gh` ログイン（rikito7777）を使う。

## 7. ニュース系TKL誘導アカウント一覧（/tkl/）

公開URL: https://rikito7777.github.io/x-entame-trends/tkl/
データ: `public/tkl.json`（画面は `public/tkl/index.html` が読み込む）。ダッシュボード本体の `public/data.json` とは独立。

正本は `/workspace/tkl-news/master.json`。スキーマと追記ルールは `/workspace/tkl-news/README.md`。

更新手順:

```bash
cd /workspace/tkl-news
python3 generate_views.py          # master.json → tkl.json と page.canvas.tsx.txt
cd /workspace/x-entame-trends
git pull --rebase origin main
cp /workspace/tkl-news/tkl.json public/tkl.json
npm run build
git add public/tkl.json
git -c user.name=rikito7777 -c user.email=rikito7777@users.noreply.github.com commit -m "TKL一覧更新: <UPDATED_AT>"
git push origin main
```

確認:

```bash
curl -s https://rikito7777.github.io/x-entame-trends/tkl.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);console.log(d.UPDATED_AT, d.ACCOUNTS.length)})'
curl -s -o /dev/null -w '%{http_code}\n' https://rikito7777.github.io/x-entame-trends/tkl/
```

`public/tkl/index.html` は表示の作りを変えるとき以外は触らない。トップページのヘッダー下に /tkl/ へのリンクがある（src/App.tsx）。
