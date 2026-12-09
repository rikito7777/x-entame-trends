#!/usr/bin/env node
/**
 * public/data.json を検証する。
 *
 *   node scripts/update-data.mjs
 *       いまの public/data.json を検証するだけ。
 *   node scripts/update-data.mjs ./incoming/data.json
 *       検証に通ったら public/data.json をその内容で置き換える。
 *
 * 置き換えはファイル全体。話題の配列だけを継ぎ足す処理はしない。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dest = path.join(root, "public", "data.json");
const arg = process.argv[2];

if (arg === "--help" || arg === "-h") {
  console.log(`使い方:
  node scripts/update-data.mjs                  public/data.json を検証
  node scripts/update-data.mjs <新しいdata.json>  検証して public/data.json を置換

通ったあと:
  npm run dev      ローカルで確認
  npm run build    dist/ を作る（data.json は dist にコピーされる）
公開中のアプリは、このファイルをコミットして同じフォルダを再公開する。`);
  process.exit(0);
}

const input = !arg || arg === "--check" ? dest : path.resolve(arg);
const errors = [];
const fail = (message) => errors.push(message);

function isStr(value) {
  return typeof value === "string" && value.length > 0;
}
function isNum(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
function isNumOrNull(value) {
  return value === null || isNum(value);
}

let raw;
try {
  raw = fs.readFileSync(input, "utf8");
} catch (error) {
  console.error(`読めません: ${input}`);
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1);
if (Buffer.byteLength(raw) > 5_000_000) fail("5MB を超えています");

let data;
try {
  data = JSON.parse(raw);
} catch (error) {
  console.error("JSON として解析できません。");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
if (!data || typeof data !== "object" || Array.isArray(data)) fail("トップレベルはオブジェクト");

const requiredStrings = ["UPDATED_AT", "DATA_WINDOW", "PAGE_SUMMARY", "LEAD", "PARTIAL_BUCKET"];
for (const key of requiredStrings) {
  if (!isStr(data[key])) fail(`${key} は空でない文字列`);
}

const captionKeys = [
  "part1",
  "part1Note",
  "part1Details",
  "early",
  "earlyDetails",
  "chart",
  "fns",
  "part2",
];
if (!data.CAPTIONS || typeof data.CAPTIONS !== "object") fail("CAPTIONS がありません");
else for (const key of captionKeys) if (!isStr(data.CAPTIONS[key])) fail(`CAPTIONS.${key} は空でない文字列`);

const noteKeys = ["surgeRule", "strengthRule", "sample", "counts", "reaction"];
if (!data.NOTES || typeof data.NOTES !== "object") fail("NOTES がありません");
else for (const key of noteKeys) if (!isStr(data.NOTES[key])) fail(`NOTES.${key} は空でない文字列`);

if (!Array.isArray(data.FILTERS) || data.FILTERS.length === 0) fail("FILTERS は空でない配列");
else {
  if (!data.FILTERS.includes("すべて")) fail('FILTERS に "すべて" が必要です');
  data.FILTERS.forEach((item, index) => {
    if (!isStr(item)) fail(`FILTERS[${index}] は文字列`);
  });
}

const sortIds = new Set(["now", "v24", "rq"]);
if (!Array.isArray(data.SORTS) || data.SORTS.length === 0) fail("SORTS は空でない配列");
else {
  const seen = new Set();
  for (const [index, sort] of data.SORTS.entries()) {
    if (!sort || !sortIds.has(sort.id)) fail(`SORTS[${index}].id は now / v24 / rq`);
    else if (seen.has(sort.id)) fail(`SORTS id が重複: ${sort.id}`);
    else seen.add(sort.id);
    if (!sort || !isStr(sort.label)) fail(`SORTS[${index}].label は文字列`);
  }
}

const tones = new Set(["danger", "warning", "accent", "neutral"]);
if (!Array.isArray(data.HIGHLIGHTS)) fail("HIGHLIGHTS は配列");
else {
  data.HIGHLIGHTS.forEach((item, index) => {
    if (!item || !isStr(item.value) || !isStr(item.label) || typeof item.detail !== "string") {
      fail(`HIGHLIGHTS[${index}] の value / label / detail`);
    }
    if (!item || !tones.has(item.tone)) fail(`HIGHLIGHTS[${index}].tone が不正`);
  });
}

for (const key of ["INSIGHTS", "METHOD"]) {
  if (!Array.isArray(data[key])) fail(`${key} は配列`);
  else data[key].forEach((item, index) => {
    if (typeof item !== "string") fail(`${key}[${index}] は文字列`);
  });
}

const postIds = new Set();
if (!Array.isArray(data.POST_ROWS)) fail("POST_ROWS は配列");
else {
  data.POST_ROWS.forEach((row, index) => {
    const where = `POST_ROWS[${index}]`;
    if (!Array.isArray(row) || row.length !== 9) {
      fail(`${where} は9要素 [id, user, time, 表示, いいね, 返信, 引用, 種別, 要約]`);
      return;
    }
    if (!/^\d{5,30}$/.test(row[0])) fail(`${where} の id`);
    if (!isStr(row[1]) || !/^[A-Za-z0-9_]+$/.test(row[1])) fail(`${where} のアカウント名`);
    if (!isStr(row[2])) fail(`${where} の時刻`);
    for (const n of [3, 4, 5, 6]) if (!isNum(row[n])) fail(`${where} の数値 (${n})`);
    if (typeof row[7] !== "string" || typeof row[8] !== "string") fail(`${where} の種別・要約`);
    if (postIds.has(row[0])) fail(`${where} id 重複 ${row[0]}`);
    postIds.add(row[0]);
  });
}

const topicIds = new Set();
if (!Array.isArray(data.TOPICS)) fail("TOPICS は配列");
else {
  data.TOPICS.forEach((topic, index) => {
    const where = `TOPICS[${index}]`;
    if (!topic || typeof topic !== "object") {
      fail(`${where} はオブジェクト`);
      return;
    }
    if (!isStr(topic.id)) fail(`${where}.id`);
    else if (topicIds.has(topic.id)) fail(`${where}.id 重複 ${topic.id}`);
    else topicIds.add(topic.id);
    if (topic.tier !== "main" && topic.tier !== "early") fail(`${where}.tier は main / early`);
    for (const key of ["cat", "name", "why", "tags", "shelf", "surge", "verify"]) {
      if (!isStr(topic[key])) fail(`${where}.${key}`);
    }
    for (const key of ["v24", "p24", "v21"]) {
      if (!isNumOrNull(topic[key])) fail(`${where}.${key} は数値か null`);
    }
    if (!Array.isArray(topic.src)) fail(`${where}.src は配列`);
    else {
      topic.src.forEach((id) => {
        if (!postIds.has(id)) fail(`${where}.src に無い投稿 id ${id}`);
      });
    }
  });
}

if (!data.TOPIC_DETAILS || typeof data.TOPIC_DETAILS !== "object" || Array.isArray(data.TOPIC_DETAILS)) {
  fail("TOPIC_DETAILS はオブジェクト");
} else {
  for (const [id, detail] of Object.entries(data.TOPIC_DETAILS)) {
    if (!topicIds.has(id)) fail(`TOPIC_DETAILS.${id} に対応する TOPICS がありません`);
    if (!detail || typeof detail.summary !== "string" || !Array.isArray(detail.flow)) {
      fail(`TOPIC_DETAILS.${id} は { summary, flow }`);
      continue;
    }
    detail.flow.forEach((step, index) => {
      if (!step || !isStr(step.t) || typeof step.text !== "string") {
        fail(`TOPIC_DETAILS.${id}.flow[${index}] の t / text`);
      }
      if (step && step.src !== undefined && !postIds.has(step.src)) {
        fail(`TOPIC_DETAILS.${id}.flow[${index}].src に無い投稿 id ${step.src}`);
      }
    });
  }
}

if (!Array.isArray(data.HOUR_LABELS) || data.HOUR_LABELS.length === 0) fail("HOUR_LABELS は空でない配列");
else data.HOUR_LABELS.forEach((label, index) => {
  if (!isStr(label)) fail(`HOUR_LABELS[${index}]`);
});
const hours = Array.isArray(data.HOUR_LABELS) ? data.HOUR_LABELS.length : 0;

if (!data.VOLUME || typeof data.VOLUME !== "object" || Array.isArray(data.VOLUME)) fail("VOLUME はオブジェクト");
else {
  for (const [key, series] of Object.entries(data.VOLUME)) {
    if (!Array.isArray(series) || series.length !== hours) {
      fail(`VOLUME.${key} は HOUR_LABELS と同じ長さ (${hours})`);
    } else if (series.some((value) => !isNum(value))) fail(`VOLUME.${key} は 0 以上の数値`);
  }
}

if (!Array.isArray(data.CHART_GROUPS)) fail("CHART_GROUPS は配列");
else {
  const seen = new Set();
  data.CHART_GROUPS.forEach((group, index) => {
    if (!group || !isStr(group.id) || !isStr(group.label)) fail(`CHART_GROUPS[${index}] の id / label`);
    if (group && seen.has(group.id)) fail(`CHART_GROUPS id 重複 ${group.id}`);
    if (group) seen.add(group.id);
    if (!group || !isNum(group.ceiling) || group.ceiling <= 0) fail(`CHART_GROUPS[${index}].ceiling`);
    if (!group || !Array.isArray(group.lines) || group.lines.length === 0) {
      fail(`CHART_GROUPS[${index}].lines`);
    } else {
      group.lines.forEach((line, lineIndex) => {
        if (!line || !isStr(line.key) || !isStr(line.label)) {
          fail(`CHART_GROUPS[${index}].lines[${lineIndex}]`);
        } else if (!data.VOLUME || !Array.isArray(data.VOLUME[line.key])) {
          fail(`CHART_GROUPS[${index}] の ${line.key} が VOLUME にありません`);
        }
      });
    }
  });
}

if (!Array.isArray(data.FNS_TIMELINE)) fail("FNS_TIMELINE は配列（無ければ []）");
else {
  data.FNS_TIMELINE.forEach((row, index) => {
    if (!Array.isArray(row) || row.length !== 6) {
      fail(`FNS_TIMELINE[${index}] は [時刻, 出演者, 表示, いいね, 返信, 引用]`);
      return;
    }
    if (!isStr(row[0]) || !isStr(row[1])) fail(`FNS_TIMELINE[${index}] の時刻・出演者`);
    for (const n of [2, 3, 4, 5]) if (!isNum(row[n])) fail(`FNS_TIMELINE[${index}] の数値`);
  });
}

if (!Array.isArray(data.TAGS)) fail("TAGS は配列");
else {
  const seen = new Set();
  data.TAGS.forEach((tag, index) => {
    const where = `TAGS[${index}]`;
    if (!tag || typeof tag !== "object") {
      fail(`${where} はオブジェクト`);
      return;
    }
    if (!isStr(tag.tag)) fail(`${where}.tag`);
    else if (seen.has(tag.tag)) fail(`${where}.tag 重複 ${tag.tag}`);
    else seen.add(tag.tag);
    for (const key of ["group", "strength", "amount", "basis", "alt"]) {
      if (typeof tag[key] !== "string") fail(`${where}.${key}`);
    }
    if (!isNum(tag.d7) || !isNum(tag.l24) || !isNumOrNull(tag.p24)) fail(`${where} の d7 / l24 / p24`);
    if (tag.ex !== null) {
      const ex = tag.ex;
      if (
        !Array.isArray(ex) ||
        ex.length !== 4 ||
        !isStr(ex[0]) ||
        !/^[A-Za-z0-9_]+$/.test(ex[0]) ||
        !/^\d{5,30}$/.test(ex[1]) ||
        !isNum(ex[2]) ||
        !isNum(ex[3])
      ) {
        fail(`${where}.ex は null か [アカウント, 投稿id, 表示, いいね]`);
      }
    }
  });
}

if (errors.length > 0) {
  console.error(`data.json に ${errors.length} 件の問題があります（${input}）`);
  errors.forEach((message, index) => console.error(`${index + 1}. ${message}`));
  process.exit(1);
}

if (path.resolve(input) !== path.resolve(dest)) {
  const normalized = JSON.stringify(data, null, 2) + "\n";
  const tmp = `${dest}.tmp`;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(tmp, normalized);
  fs.renameSync(tmp, dest);
  console.log(`置き換えました: ${dest}`);
}

const mainCount = data.TOPICS.filter((topic) => topic.tier === "main").length;
const earlyCount = data.TOPICS.filter((topic) => topic.tier === "early").length;
const labeled = data.TOPICS.filter(
  (topic) => topic.verify === "噂・未確認" || topic.verify === "事実関係は未確定",
);
console.log(`OK  ${data.UPDATED_AT}`);
console.log(
  `話題 ${data.TOPICS.length}（PART 1: ${mainCount} / 早期: ${earlyCount}）  投稿 ${data.POST_ROWS.length}  タグ ${data.TAGS.length}  チャート ${data.CHART_GROUPS.length}  FNS ${data.FNS_TIMELINE.length}`,
);
console.log(
  labeled.length
    ? `未確認ラベル: ${labeled.map((topic) => `${topic.name} [${topic.verify}]`).join(" / ")}`
    : "未確認ラベル: なし",
);
console.log("次: npm run dev で確認し、コミットしてから再公開する。");
