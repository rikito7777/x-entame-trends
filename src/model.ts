import type { PostRow, SortOption, TagRow, Topic } from "./types";

export interface Post {
  id: string;
  user: string;
  time: string;
  impressions: number;
  likes: number;
  replies: number;
  quotes: number;
  kind: string;
  title: string;
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

export function buildPosts(rows: PostRow[]): Map<string, Post> {
  const posts = new Map<string, Post>();
  for (const row of rows) {
    posts.set(row[0], {
      id: row[0],
      user: row[1],
      time: row[2],
      impressions: row[3],
      likes: row[4],
      replies: row[5],
      quotes: row[6],
      kind: row[7],
      title: row[8],
    });
  }
  return posts;
}

/** Public post URL. Returns null unless both parts are safe path segments. */
export function xStatusUrl(user: string, id: string): string | null {
  if (!/^[A-Za-z0-9_]+$/.test(user) || !/^\d{5,30}$/.test(id)) return null;
  return `https://x.com/${encodeURIComponent(user)}/status/${id}`;
}

export function reactionPer1k(topic: Topic, posts: Map<string, Post>): number | null {
  const picked: Post[] = [];
  for (const id of topic.src) {
    const post = posts.get(id);
    if (post && post.impressions >= 10000) picked.push(post);
  }
  if (picked.length === 0) return null;
  const impressions = picked.reduce((sum, post) => sum + post.impressions, 0);
  const engagement = picked.reduce((sum, post) => sum + post.replies + post.quotes, 0);
  if (impressions <= 0) return null;
  return (engagement / impressions) * 1000;
}

export function reactionValue(topic: Topic, posts: Map<string, Post>): string {
  const value = reactionPer1k(topic, posts);
  if (value === null) return "確認できず（代表ポストの表示が少ない）";
  return value.toFixed(2);
}

export function reactionDetail(topic: Topic, posts: Map<string, Post>): string {
  const value = reactionPer1k(topic, posts);
  if (value === null) return "確認できず（代表ポストの表示が少ない）";
  return `返信+引用 ${value.toFixed(2)} /1k表示`;
}

export interface VolumeParts {
  kind: "missing" | "ok";
  primary: string;
  prev: string;
  partialCount: string;
  inline: string;
}

export function volumeParts(topic: Topic, partialBucket: string): VolumeParts {
  if (topic.v24 === null || topic.p24 === null || topic.v21 === null) {
    const missing = "確認できず（件数を計測していない）";
    return { kind: "missing", primary: missing, prev: "", partialCount: "", inline: missing };
  }
  const ratio = topic.p24 > 0 ? ` （×${(topic.v24 / topic.p24).toFixed(1)}）` : "";
  const inlineRatio =
    topic.p24 > 0 ? `（前の24時間の×${(topic.v24 / topic.p24).toFixed(1)}）` : "";
  return {
    kind: "ok",
    primary: `${formatCount(topic.v24)}件${ratio}`,
    prev: `前24h ${formatCount(topic.p24)}件`,
    partialCount: `${formatCount(topic.v21)}件`,
    inline: `直近24h ${formatCount(topic.v24)}件${inlineRatio} ／ 前24h ${formatCount(topic.p24)}件 ／ ${partialBucket}${formatCount(topic.v21)}件`,
  };
}

export function matchFilter(topic: Topic, filter: string): boolean {
  if (filter === "すべて") return true;
  if (filter === "急上昇・上昇") return topic.surge === "急上昇" || topic.surge === "上昇";
  if (filter === "噂・未確認") {
    return topic.verify === "噂・未確認" || topic.verify === "事実関係は未確定";
  }
  return topic.cat === filter;
}

export function sortTopics(
  topics: Topic[],
  sort: SortOption["id"],
  posts: Map<string, Post>,
): Topic[] {
  const key = (topic: Topic): number => {
    if (sort === "v24") return topic.v24 === null ? -1 : topic.v24;
    if (sort === "rq") {
      const value = reactionPer1k(topic, posts);
      return value === null ? -1 : value;
    }
    return topic.v21 === null ? -1 : topic.v21;
  };
  return [...topics].sort((a, b) => key(b) - key(a));
}

export function isUnverified(verify: string): boolean {
  return verify === "噂・未確認" || verify === "事実関係は未確定";
}

export function surgeTone(surge: string): "danger" | "warning" | "accent" | "neutral" {
  if (surge === "急上昇") return "danger";
  if (surge === "上昇") return "warning";
  if (surge === "高止まり" || surge === "ピーク圏") return "accent";
  return "neutral";
}

export function verifyTone(verify: string): "warning" | "success" | "neutral" {
  if (isUnverified(verify)) return "warning";
  if (verify === "報道で確認" || verify === "公式ポストで確認") return "success";
  return "neutral";
}

export function strengthTone(strength: string): "success" | "accent" | "neutral" {
  if (strength === "強い") return "success";
  if (strength === "中") return "accent";
  return "neutral";
}

export function fnsReaction(impressions: number, replies: number, quotes: number): string {
  if (impressions < 10000) return "確認できず";
  return (((replies + quotes) / impressions) * 1000).toFixed(2);
}

export function tagGroups(tags: TagRow[]): string[] {
  const preferred = ["カテゴリ語", "話題ワード", "グループ名"];
  const present = new Set(tags.map((tag) => tag.group));
  const ordered = preferred.filter((group) => present.has(group));
  for (const group of present) {
    if (!ordered.includes(group)) ordered.push(group);
  }
  return ["すべて", ...ordered];
}

export function tagStrengths(tags: TagRow[]): string[] {
  const preferred = ["強い", "中", "弱い"];
  const present = new Set(tags.map((tag) => tag.strength));
  const ordered = preferred.filter((strength) => present.has(strength));
  for (const strength of present) {
    if (!ordered.includes(strength)) ordered.push(strength);
  }
  return ["すべて", ...ordered];
}

export function updatedDateTime(updatedAt: string): string | undefined {
  const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/.exec(updatedAt);
  if (!match) return undefined;
  return `${match[1]}T${match[2]}+09:00`;
}

export function detailOf(
  details: Record<string, { summary: string; flow: { t: string; text: string; src?: string }[] }>,
  id: string,
): { summary: string; flow: { t: string; text: string; src?: string }[] } {
  return details[id] ?? { summary: "確認できず（概要未記入）", flow: [] };
}
