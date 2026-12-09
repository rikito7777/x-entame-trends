# Xトレンド ダッシュボード（日本・芸能エンタメ）

日本の芸能・エンタメについて、X（旧Twitter）上の話題とハッシュタグの件数を一覧する静的サイトです。サインインはありません。表示はすべて [`public/data.json`](public/data.json) を読み込んで描画します。話題の追加や数字の更新は、このファイルを差し替えて再公開すれば足ります。アプリのコードは変えません。

## 公開URL（GitHub Pages）

- サイト: https://rikito7777.github.io/x-entame-trends/
- リポジトリ: https://github.com/rikito7777/x-entame-trends

**更新方法はかんたん:** `public/data.json` を新しい内容に差し替えて、main に push するだけです。
push すると GitHub Actions（`.github/workflows/pages.yml`）が自動でビルドして公開し直します（1〜3分ほど）。

```bash
git pull --rebase origin main
node scripts/update-data.mjs ./新しいdata.json   # 検証して public/data.json を置き換え
git add public/data.json
git commit -m "データ更新"
git push origin main
```

自動更新の詳細は [UPDATE.md](UPDATE.md) を見てください。
Vite の base は `/x-entame-trends/` です（`vite.config.ts`。環境変数 `VITE_BASE` で上書き可）。

## 開発

```bash
npm install
npm run dev
```

ブラウザで http://127.0.0.1:5173 を開きます。本番と同じ静的成果物は次で確認できます。

```bash
npm run build
npm run preview
```

`npm run build` の前に `scripts/update-data.mjs` が `public/data.json` を検証します。問題があるとビルドは止まります。

## データを更新して再公開する

1. 新しい JSON を用意する（形は下のスキーマ。ファイルごと置き換える）。
2. 検証して配置する。

```bash
node scripts/update-data.mjs ./path/to/new-data.json
```

引数なしの `node scripts/update-data.mjs`（`npm run data:check` と同じ）は、いまの `public/data.json` を検証するだけです。

3. `npm run dev` で表示を確認する。
4. 変更をコミットして push する。
5. 同じアプリを再公開する。ホスティングがソースからビルドする場合、`public/data.json` はビルド時に `dist/data.json` へコピーされます。ページは起動のたびに `/data.json` を取りにいくので、配信先の `data.json` だけを差し替えても表示は更新されます。

更新のたびに、数字だけでなく次の文章も一緒に書き換えてください。これらは自動計算ではありません。

- `UPDATED_AT` / `DATA_WINDOW` / `PARTIAL_BUCKET`
- `PAGE_SUMMARY` / `LEAD` / `HIGHLIGHTS`
- `CAPTIONS`（日付や「21時台」が入っている文）
- `INSIGHTS` / `METHOD`
- `SORTS` のラベル（「いま（21時台）順」など）

`verify` が `噂・未確認` または `事実関係は未確定` の話題は、その文字列のまま残してください。画面はこの2つを、他の確認ラベルより強い枠で出します。

## 画面

- 先頭に最終更新時刻、1行の概要（`PAGE_SUMMARY`）、リード（`LEAD`）、注目の数値（`HIGHLIGHTS`）
- PART 1: カテゴリと「急上昇・上昇」「噂・未確認」での絞り込み、並び順、話題の指標、概要、JST の流れと出典リンク
- 早期シグナル: 同じ項目と、グループを切り替える時間別の折れ線
- FNS の予告ポスト（`FNS_TIMELINE` が空ならこの節は出ません）
- PART 2: ハッシュタグをグループと強さで絞り込み
- 読み取れること、集計方法

幅が狭い画面では話題とタグをカードで並べ、広い画面では表にします。表示はライトとダークに切り替えられます。

## data.json のスキーマ

UTF-8 の JSON オブジェクトです。コメントは書けません。

### 文言

| キー | 形 | 意味 |
| --- | --- | --- |
| `UPDATED_AT` | string | 取得完了時刻。例: `"2026-12-09 21:50 JST"` |
| `DATA_WINDOW` | string | いつの検索・件数か |
| `PAGE_SUMMARY` | string | タイトル直下の1文 |
| `LEAD` | string | その下のリード。いちばん熱い話題を1文で |
| `PARTIAL_BUCKET` | string | 途中の時間帯の呼び方。例: `"21時台（途中）"` |
| `FILTERS` | string[] | 絞り込みチップ。先頭側に `"すべて"` が必要。`"急上昇・上昇"` は勢いが急上昇または上昇の話題、`"噂・未確認"` は `verify` が `噂・未確認` または `事実関係は未確定` の話題。それ以外の文字列は `TOPICS[].cat` と完全一致 |
| `SORTS` | `{ id, label }[]` | `id` は `now`（`v21`）/ `v24` / `rq`（返信+引用/1k）。ラベルは表示用 |
| `CAPTIONS` | object | 各節の説明。キーは `part1`, `part1Note`, `part1Details`, `early`, `earlyDetails`, `chart`, `fns`, `part2` |
| `HIGHLIGHTS` | object[] | `{ value, label, detail, tone }`。`value` は表示用の文字列。`tone` は `danger` / `warning` / `accent` / `neutral` |
| `INSIGHTS` | string[] | 「読み取れること」。空なら節を出さない |
| `METHOD` | string[] | 「集計方法と注意」。空なら節を出さない |
| `NOTES` | object | `surgeRule`, `strengthRule`, `sample`, `counts`, `reaction`。PART 2 の注記は `strengthRule` と `sample` |

### POST_ROWS

代表投稿。1行は長さ9の配列です。

```text
[投稿id, アカウント名, 時刻JST, 表示数, いいね, 返信, 引用, 種別, 内容の要約]
```

- 投稿 id は数字の文字列（JSON の数値にしない）
- アカウント名は英数字と `_`。リンクは `https://x.com/{アカウント}/status/{id}`
- 時刻は画面に出す文字列。例: `"12/9 15:04"`

### TOPICS

話題1件が1オブジェクト。

| フィールド | 形 | 意味 |
| --- | --- | --- |
| `id` | string | `TOPIC_DETAILS` のキーと一致 |
| `tier` | `"main"` または `"early"` | `main` は PART 1、`early` は早期シグナル（ファイル順のまま） |
| `cat` | string | カテゴリ。フィルタの文字列と一致させる |
| `name` | string | 話題名 |
| `why` | string | なぜ今伸びているか |
| `tags` | string | 付いていたタグ。無ければ `"確認できず"` のように理由を書く |
| `shelf` | string | 賞味期限の目安（今日中 / 今週中 / 今月中、など） |
| `v24` | number または null | 最後に完了した24時間の投稿数。未計測は null |
| `p24` | number または null | その前の24時間 |
| `v21` | number または null | `PARTIAL_BUCKET` の途中値。24時間には混ぜない |
| `surge` | string | 勢い。`急上昇` と `上昇` は「急上昇・上昇」に入る |
| `verify` | string | 確認状況。`噂・未確認` と `事実関係は未確定` は強調される |
| `src` | string[] | `POST_ROWS` の投稿 id。無ければ `[]` |

概要が未記入の id は、画面に「確認できず（概要未記入）」と出ます。

投稿数の横の倍率は `v24 / p24`（`p24` が 0 より大きいとき）です。反応「返信+引用 /1k表示」は、`src` のうち表示 1万以上の投稿について `(返信 + 引用) / 表示 × 1000` を合計比で出します。該当が無いときは「確認できず（代表ポストの表示が少ない）」です。

### TOPIC_DETAILS

`話題id` → `{ summary, flow }`。

- `summary`: 知らない人にも分かる2〜3文。未確認の話は事実として書かない
- `flow`: `{ t, text, src? }` の配列。`t` は JST の時刻や「19時台」「現在（21:50時点）」。`src` がある段階だけ出典リンクが出る

### VOLUME / HOUR_LABELS / CHART_GROUPS

- `HOUR_LABELS`: 横軸のラベル。例: `["9","10",...,"21*"]`。`21*` は途中値
- `VOLUME`: ラベルをキーにした、`HOUR_LABELS` と同じ長さの数値配列（1時間ごとの件数）
- `CHART_GROUPS`: `{ id, label, ceiling, lines: [{ key, label }] }`。`key` は `VOLUME` のキー。`ceiling` は縦軸の目安（データが超えたら軸を広げる）

### FNS_TIMELINE

放送回の公式予告。無ければ `[]`。1行は次の配列です。

```text
[時刻JST, 予告された出演者, 表示, いいね, 返信, 引用]
```

表示が 1万未満の行は「返信+引用/1k」を「確認できず」にします。

### TAGS

| フィールド | 形 | 意味 |
| --- | --- | --- |
| `tag` | string | ハッシュタグ。例: `"#熱愛"` |
| `group` | string | グループ。画面の絞り込みに出る |
| `d7` | number | 7日の投稿数 |
| `l24` | number | 直近の完了した24時間 |
| `p24` | number または null | その前の24時間 |
| `strength` | string | 強さ。`強い` / `中` / `弱い` を想定 |
| `amount` | string | 直近量。`多い` / `普通` / `ほぼ無い` を想定 |
| `basis` | string | 根拠 |
| `alt` | string | より使われている代替 |
| `ex` | `[アカウント, 投稿id, 表示, いいね]` または null | サンプル内で本文がタグに完全一致した最大表示の投稿。全体の1位ではない |

目安（`NOTES` の文と揃える）: 強さは7日件数で 強い 5,000以上 / 中 500〜4,999 / 弱い 500未満。直近量は 多い 2,000以上 / 普通 100〜1,999 / ほぼ無い 100未満。

## ライセンス

このリポジトリのコードは、公開に必要な範囲でそのまま配信して構いません。`data.json` の文章は取得時点の公開投稿の要約です。
