import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ChartGroup, FnsRow, TagRow, Topic } from "./types";
import {
  detailOf,
  fnsReaction,
  formatCount,
  isUnverified,
  reactionDetail,
  reactionValue,
  strengthTone,
  surgeTone,
  type Post,
  verifyTone,
  volumeParts,
  xStatusUrl,
} from "./model";

export function Badge({
  tone,
  stamp = false,
  children,
}: {
  tone: "danger" | "warning" | "accent" | "neutral" | "success";
  stamp?: boolean;
  children: string;
}) {
  return <span className={stamp ? "badge badge-stamp" : `badge badge-${tone}`}>{children}</span>;
}

export function ChipRow({
  label,
  value,
  options,
  onChange,
  counts,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  counts?: Map<string, number>;
}) {
  return (
    <div className="controls">
      <p className="control-label" id={`${label}-label`}>
        {label}
      </p>
      <div className="chips" role="group" aria-labelledby={`${label}-label`}>
        {options.map((option) => {
          const count = counts?.get(option.value);
          const pressed = option.value === value;
          const alert = option.value === "噂・未確認" || option.value === "急上昇・上昇";
          return (
            <button
              key={option.value}
              type="button"
              className={alert ? "chip chip-alert" : "chip"}
              aria-pressed={pressed}
              onClick={() => onChange(option.value)}
            >
              {option.label}
              {count !== undefined ? <span className="chip-count">{count}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function XLink({ user, id, children }: { user: string; id: string; children: ReactNode }) {
  const href = xStatusUrl(user, id);
  if (!href) return <span>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Sources({ ids, posts }: { ids: string[]; posts: Map<string, Post> }) {
  if (ids.length === 0) return <>確認できず（個別ポスト未取得）</>;
  return (
    <div className="sources">
      {ids.map((id) => {
        const post = posts.get(id);
        if (!post) return <div key={id}>確認できず</div>;
        return (
          <div key={id}>
            <XLink user={post.user} id={post.id}>
              @{post.user} {post.time}
            </XLink>
          </div>
        );
      })}
    </div>
  );
}

function VolumeBlock({ topic, partialBucket }: { topic: Topic; partialBucket: string }) {
  const parts = volumeParts(topic, partialBucket);
  if (parts.kind === "missing") return <>{parts.primary}</>;
  return (
    <div className="volume">
      <div>{parts.primary}</div>
      <div>{parts.prev}</div>
      <div>
        {partialBucket}
        {parts.partialCount}
      </div>
    </div>
  );
}

const TOPIC_COLUMNS = [
  "話題（人物・番組・出来事）",
  "なぜ今伸びているか",
  "付いているタグ",
  "賞味期限の目安",
  "勢い",
  "返信+引用 /1k表示",
  "ソース（投稿時刻JST）",
] as const;

export function TopicList({
  topics,
  posts,
  partialBucket,
  caption,
}: {
  topics: Topic[];
  posts: Map<string, Post>;
  partialBucket: string;
  caption: string;
}) {
  const volumeHeader = `投稿数（24h／前24h／${partialBucket}）`;
  return (
    <>
      <div className="table-wrap topic-table">
        <p className="hint">表は横にスクロールできます。</p>
        <table className="data-table">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{TOPIC_COLUMNS[0]}</th>
              <th scope="col">{TOPIC_COLUMNS[1]}</th>
              <th scope="col">{TOPIC_COLUMNS[2]}</th>
              <th scope="col">{TOPIC_COLUMNS[3]}</th>
              <th scope="col">{volumeHeader}</th>
              <th scope="col" className="num">
                {TOPIC_COLUMNS[5]}
              </th>
              <th scope="col">{TOPIC_COLUMNS[4]}</th>
              <th scope="col">{TOPIC_COLUMNS[6]}</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((topic) => (
              <tr key={topic.id} className={isUnverified(topic.verify) ? "unverified" : undefined}>
                <th scope="row">
                  <a className="topic-name" href={`#topic-${topic.id}`}>
                    {topic.name}
                  </a>
                  <div className="badges">
                    <Badge tone={verifyTone(topic.verify)} stamp={isUnverified(topic.verify)}>
                      {topic.verify}
                    </Badge>
                  </div>
                </th>
                <td>{topic.why}</td>
                <td className="tags">{topic.tags}</td>
                <td>{topic.shelf}</td>
                <td>
                  <VolumeBlock topic={topic} partialBucket={partialBucket} />
                </td>
                <td className="num">{reactionValue(topic, posts)}</td>
                <td>
                  <Badge tone={surgeTone(topic.surge)}>{topic.surge}</Badge>
                </td>
                <td>
                  <Sources ids={topic.src} posts={posts} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="cards">
        {topics.map((topic) => (
          <li key={topic.id} className={isUnverified(topic.verify) ? "card unverified" : "card"}>
            <a className="topic-name" href={`#topic-${topic.id}`}>
              {topic.name}
            </a>
            <div className="badges">
              <Badge tone={verifyTone(topic.verify)} stamp={isUnverified(topic.verify)}>
                {topic.verify}
              </Badge>
              <Badge tone={surgeTone(topic.surge)}>{topic.surge}</Badge>
              <Badge tone="neutral">{topic.shelf}</Badge>
            </div>
            <div className="card-field">
              <span>なぜ今</span>
              {topic.why}
            </div>
            <div className="card-field">
              <span>タグ</span>
              {topic.tags}
            </div>
            <div className="card-field">
              <span>投稿数</span>
              <VolumeBlock topic={topic} partialBucket={partialBucket} />
            </div>
            <div className="card-field">
              <span>返信+引用 /1k表示</span>
              {reactionValue(topic, posts)}
            </div>
            <div className="card-field">
              <span>ソース（投稿時刻JST）</span>
              <Sources ids={topic.src} posts={posts} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function TopicDetails({
  topics,
  posts,
  partialBucket,
  details,
}: {
  topics: Topic[];
  posts: Map<string, Post>;
  partialBucket: string;
  details: Record<string, { summary: string; flow: { t: string; text: string; src?: string }[] }>;
}) {
  return (
    <div className="details">
      {topics.map((topic, index) => {
        const detail = detailOf(details, topic.id);
        const parts = volumeParts(topic, partialBucket);
        const unverified = isUnverified(topic.verify);
        return (
          <article
            key={topic.id}
            id={`topic-${topic.id}`}
            className={unverified ? "detail unverified" : "detail"}
          >
            <h4>
              {index + 1}. {topic.name}
            </h4>
            <div className="badges">
              <Badge tone="neutral">{topic.cat}</Badge>
              <Badge tone={verifyTone(topic.verify)} stamp={unverified}>
                {topic.verify}
              </Badge>
              <Badge tone={surgeTone(topic.surge)}>{topic.surge}</Badge>
            </div>
            <dl className="props">
              <div className="full">
                <dt>概要</dt>
                <dd>{detail.summary}</dd>
              </div>
              <div className="full">
                <dt>なぜ今</dt>
                <dd>{topic.why}</dd>
              </div>
              <div>
                <dt>タグ</dt>
                <dd>{topic.tags}</dd>
              </div>
              <div>
                <dt>賞味期限</dt>
                <dd>{topic.shelf}</dd>
              </div>
              <div className="full">
                <dt>投稿数</dt>
                <dd>{parts.inline}</dd>
              </div>
              <div className="full">
                <dt>反応</dt>
                <dd>{reactionDetail(topic, posts)}</dd>
              </div>
            </dl>
            <p className="flow-title">流れ（JST）</p>
            {detail.flow.length === 0 ? (
              <p>確認できず（流れ未記入）</p>
            ) : (
              <ol className="flow">
                {detail.flow.map((step, stepIndex) => {
                  const post = step.src ? posts.get(step.src) : undefined;
                  return (
                    <li key={`${step.t}-${stepIndex}`}>
                      <time>{step.t}</time>
                      <p>{step.text}</p>
                      {post ? (
                        <p className="source-line">
                          <XLink user={post.user} id={post.id}>
                            出典: @{post.user}（{post.time}）
                          </XLink>
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            )}
          </article>
        );
      })}
    </div>
  );
}

function axisLabel(value: number): string {
  const rounded = Math.round(value);
  if (rounded >= 10000) {
    const man = Math.round((rounded / 10000) * 100) / 100;
    return `${man}万`;
  }
  return formatCount(rounded);
}

export function HourChart({
  group,
  labels,
  volume,
}: {
  group: ChartGroup;
  labels: string[];
  volume: Record<string, number[]>;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState(Math.max(0, labels.length - 1));
  const labelId = useId();

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    setWidth(element.clientWidth);
    return () => observer.disconnect();
  }, []);

  const series = group.lines.map((line, index) => ({
    label: line.label,
    color: `var(--c${(index % 3) + 1})`,
    values: volume[line.key] ?? [],
  }));
  const peak = Math.max(group.ceiling, ...series.flatMap((item) => item.values), 1);
  const vbW = 720;
  const vbH = 268;
  const pad = { l: 52, r: 10, t: 16, b: 32 };
  const innerW = vbW - pad.l - pad.r;
  const innerH = vbH - pad.t - pad.b;
  const xAt = (index: number) =>
    pad.l + (labels.length <= 1 ? innerW / 2 : (index / (labels.length - 1)) * innerW);
  const yAt = (value: number) => pad.t + innerH - (value / peak) * innerH;
  const sparse = width < 460;

  function pick(clientX: number, target: SVGSVGElement) {
    const rect = target.getBoundingClientRect();
    if (rect.width === 0) return;
    const px = ((clientX - rect.left) / rect.width) * vbW;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    labels.forEach((_, index) => {
      const dist = Math.abs(xAt(index) - px);
      if (dist < bestDist) {
        bestDist = dist;
        best = index;
      }
    });
    setActive(best);
  }

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((step) => peak * step);
  const activeLabel = labels[active] ?? "";

  return (
    <figure className="chart-card">
      <figcaption className="legend" id={labelId}>
        {series.map((item) => (
          <span key={item.label}>
            <i className="swatch" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </figcaption>
      <div ref={wrapRef}>
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          role="img"
          aria-labelledby={labelId}
          tabIndex={0}
          onPointerDown={(event) => pick(event.clientX, event.currentTarget)}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse") return;
            pick(event.clientX, event.currentTarget);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              setActive((index) => Math.min(labels.length - 1, index + 1));
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              setActive((index) => Math.max(0, index - 1));
            }
          }}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={pad.l}
                x2={vbW - pad.r}
                y1={yAt(tick)}
                y2={yAt(tick)}
                stroke="var(--grid)"
              />
              <text x={pad.l - 8} y={yAt(tick) + 4} textAnchor="end" className="axis">
                {axisLabel(tick)}
              </text>
            </g>
          ))}
          {labels.map((label, index) =>
            !sparse || index % 2 === 0 || index === labels.length - 1 ? (
              <text key={label + index} x={xAt(index)} y={vbH - 8} textAnchor="middle" className="axis">
                {label}
              </text>
            ) : null,
          )}
          <line
            x1={xAt(active)}
            x2={xAt(active)}
            y1={pad.t}
            y2={pad.t + innerH}
            stroke="var(--muted)"
            strokeDasharray="3 3"
          />
          {series.map((item) => (
            <g key={item.label}>
              <polyline
                fill="none"
                stroke={item.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={item.values
                  .map((value, index) => `${xAt(index)},${yAt(value)}`)
                  .join(" ")}
              />
              {item.values.map((value, index) => (
                <circle
                  key={index}
                  cx={xAt(index)}
                  cy={yAt(value)}
                  r={index === active ? 4.5 : 2.4}
                  fill={item.color}
                />
              ))}
            </g>
          ))}
        </svg>
      </div>
      <p className="readout" aria-live="polite">
        <strong>{activeLabel}時</strong>
        {series.map((item) => (
          <span key={item.label}>
            {item.label} {formatCount(item.values[active] ?? 0)}件
          </span>
        ))}
      </p>
      <div className="table-wrap chart-scroll">
        <table className="chart-table">
          <caption className="sr-only">{group.label}の時間ごと投稿数</caption>
          <thead>
            <tr>
              <th scope="col">系列</th>
              {labels.map((label, index) => (
                <th key={label + index} scope="col" className={index === active ? "is-active num" : "num"}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {series.map((item) => (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                {labels.map((label, index) => (
                  <td key={label + index} className={index === active ? "is-active num" : "num"}>
                    {formatCount(item.values[index] ?? 0)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export function FnsTable({ rows }: { rows: FnsRow[] }) {
  return (
    <div className="table-wrap">
      <p className="hint">表は横にスクロールできます。</p>
      <table className="data-table fns-table">
        <caption className="sr-only">FNS歌謡祭 公式予告ポスト</caption>
        <thead>
          <tr>
            <th scope="col">投稿時刻（JST）</th>
            <th scope="col">予告された出演者</th>
            <th scope="col" className="num">
              表示
            </th>
            <th scope="col" className="num">
              いいね
            </th>
            <th scope="col" className="num">
              返信
            </th>
            <th scope="col" className="num">
              引用
            </th>
            <th scope="col" className="num">
              返信+引用/1k
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row[0]}-${row[1]}`}>
              <td>{row[0]}</td>
              <td className="emphasis">{row[1]}</td>
              <td className="num">{formatCount(row[2])}</td>
              <td className="num">{formatCount(row[3])}</td>
              <td className="num">{formatCount(row[4])}</td>
              <td className="num">{formatCount(row[5])}</td>
              <td className="num">{fnsReaction(row[2], row[4], row[5])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TagExample({ tag }: { tag: TagRow }) {
  if (tag.ex === null) return <>確認できず（完全一致の投稿がサンプルにない）</>;
  const [user, id, impressions, likes] = tag.ex;
  return (
    <XLink user={user} id={id}>
      @{user} {formatCount(impressions)}表示・♥{formatCount(likes)}
    </XLink>
  );
}

function tagCounts(tag: TagRow): string {
  const prev = tag.p24 === null ? "" : `（${formatCount(tag.p24)}件）`;
  return `${formatCount(tag.d7)}件／${formatCount(tag.l24)}件${prev}`;
}

export function TagList({ tags }: { tags: TagRow[] }) {
  return (
    <>
      <div className="table-wrap tag-table">
        <p className="hint">表は横にスクロールできます。</p>
        <table className="data-table">
          <caption className="sr-only">ハッシュタグの件数と強さ</caption>
          <thead>
            <tr>
              <th scope="col">タグ</th>
              <th scope="col">強さ</th>
              <th scope="col">直近量</th>
              <th scope="col" className="num">
                7日／24h（前24h）
              </th>
              <th scope="col">根拠</th>
              <th scope="col">より使われている代替候補</th>
              <th scope="col">ベスト例（表示・いいね）</th>
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.tag}>
                <th scope="row">{tag.tag}</th>
                <td>
                  <Badge tone={strengthTone(tag.strength)}>{tag.strength}</Badge>
                </td>
                <td>{tag.amount}</td>
                <td className="num">{tagCounts(tag)}</td>
                <td>{tag.basis}</td>
                <td>{tag.alt}</td>
                <td>
                  <TagExample tag={tag} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="cards tag-cards">
        {tags.map((tag) => (
          <li key={tag.tag} className="card">
            <p className="topic-name">{tag.tag}</p>
            <div className="badges">
              <Badge tone={strengthTone(tag.strength)}>{tag.strength}</Badge>
              <Badge tone="neutral">{tag.amount}</Badge>
              <Badge tone="neutral">{tag.group}</Badge>
            </div>
            <div className="card-field">
              <span>7日／24h（前24h）</span>
              {tagCounts(tag)}
            </div>
            <div className="card-field">
              <span>根拠</span>
              {tag.basis}
            </div>
            <div className="card-field">
              <span>より使われている代替候補</span>
              {tag.alt}
            </div>
            <div className="card-field">
              <span>ベスト例（表示・いいね）</span>
              <TagExample tag={tag} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
