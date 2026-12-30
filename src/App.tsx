import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DashboardData, SortOption } from "./types";
import {
  buildPosts,
  matchFilter,
  sortTopics,
  tagGroups,
  tagStrengths,
  updatedDateTime,
} from "./model";
import { ChipRow, FnsTable, HourChart, TagList, TopicDetails, TopicList } from "./ui";

type Theme = "light" | "dark";

class Boundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };

  static getDerivedStateFromError(error: unknown): { message: string } {
    return { message: error instanceof Error ? error.message : "表示できませんでした。" };
  }

  render() {
    if (this.state.message) {
      return (
        <p className="empty" role="alert">
          {this.state.message}
        </p>
      );
    }
    return this.props.children;
  }
}

function initialTheme(): { theme: Theme; explicit: boolean } {
  const saved = localStorage.getItem("entame-theme");
  if (saved === "light" || saved === "dark") return { theme: saved, explicit: true };
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  return { theme, explicit: false };
}

function ThemeSwitch() {
  const [state, setState] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.style.colorScheme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#100e0c" : "#f3efe6");
  }, [state.theme]);

  useEffect(() => {
    if (state.explicit) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setState({ theme: media.matches ? "dark" : "light", explicit: false });
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [state.explicit]);

  function choose(theme: Theme) {
    localStorage.setItem("entame-theme", theme);
    setState({ theme, explicit: true });
  }

  return (
    <div className="theme-switch" role="group" aria-label="表示モード">
      <button type="button" aria-pressed={state.theme === "light"} onClick={() => choose("light")}>
        ライト
      </button>
      <button type="button" aria-pressed={state.theme === "dark"} onClick={() => choose("dark")}>
        ダーク
      </button>
    </div>
  );
}

async function loadData(): Promise<DashboardData> {
  const response = await fetch(`${import.meta.env.BASE_URL}data.json`, { cache: "no-store" });
  if (!response.ok) throw new Error("data.json を読み込めませんでした。");
  const data = (await response.json()) as DashboardData;
  if (!data || !Array.isArray(data.TOPICS) || !Array.isArray(data.POST_ROWS)) {
    throw new Error("data.json の形式が正しくありません。");
  }
  return data;
}

export function App() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;
    loadData()
      .then((next) => {
        if (!cancel) setData(next);
      })
      .catch((reason: unknown) => {
        if (!cancel) {
          setError(reason instanceof Error ? reason.message : "data.json を読み込めませんでした。");
        }
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <>
      <a className="skip" href="#part1">
        本文へ
      </a>
      <div className="wrap" id="top">
        <header className="masthead">
          <div className="masthead-text">
            <h1>Xトレンド ダッシュボード（日本・芸能エンタメ）</h1>
            {data ? (
              <p className="updated">
                最終更新{" "}
                <time dateTime={updatedDateTime(data.UPDATED_AT)}>{data.UPDATED_AT}</time>
              </p>
            ) : (
              <p className="updated">読み込み中…</p>
            )}
          </div>
          <ThemeSwitch />
        </header>
        <p style={{ margin: "10px 0 0", fontSize: "0.92rem" }}>
          <a href={import.meta.env.BASE_URL + "tkl/"}>ニュース系TKL誘導アカウント一覧 →</a>
        </p>
        {error ? (
          <p className="empty" role="alert">
            {error}
          </p>
        ) : data ? (
          <Boundary>
            <Dashboard data={data} />
          </Boundary>
        ) : (
          <p>データを読み込んでいます。</p>
        )}
      </div>
    </>
  );
}

function Dashboard({ data }: { data: DashboardData }) {
  const posts = useMemo(() => buildPosts(data.POST_ROWS), [data]);
  const [filter, setFilter] = useState("すべて");
  const [sort, setSort] = useState<SortOption["id"]>(data.SORTS[0]?.id ?? "now");
  const [chartId, setChartId] = useState(data.CHART_GROUPS[0]?.id ?? "");
  const [tagGroup, setTagGroup] = useState("すべて");
  const [tagStrength, setTagStrength] = useState("すべて");

  const main = useMemo(() => data.TOPICS.filter((topic) => topic.tier === "main"), [data]);
  const early = useMemo(() => data.TOPICS.filter((topic) => topic.tier === "early"), [data]);
  const visible = useMemo(
    () => sortTopics(main.filter((topic) => matchFilter(topic, filter)), sort, posts),
    [main, filter, sort, posts],
  );
  const filterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const name of data.FILTERS) {
      counts.set(name, main.filter((topic) => matchFilter(topic, name)).length);
    }
    return counts;
  }, [data.FILTERS, main]);

  const chart = data.CHART_GROUPS.find((group) => group.id === chartId) ?? data.CHART_GROUPS[0];
  const tags = data.TAGS.filter(
    (tag) =>
      (tagGroup === "すべて" || tag.group === tagGroup) &&
      (tagStrength === "すべて" || tag.strength === tagStrength),
  );
  const when = updatedDateTime(data.UPDATED_AT);

  const nav = [
    { href: "#part1", label: "PART 1 話題" },
    early.length > 0 ? { href: "#early", label: "早期シグナル" } : null,
    data.FNS_TIMELINE.length > 0 ? { href: "#fns", label: "FNSの流れ" } : null,
    { href: "#part2", label: "PART 2 タグ" },
    data.INSIGHTS.length > 0 ? { href: "#insight", label: "読み取れること" } : null,
    data.METHOD.length > 0 ? { href: "#method", label: "集計方法" } : null,
  ].filter((item): item is { href: string; label: string } => item !== null);

  return (
    <>
      <p className="deck">{data.PAGE_SUMMARY}</p>
      <p className="lead">{data.LEAD}</p>
      <ul className="metrics">
        {data.HIGHLIGHTS.map((item) => (
          <li key={item.label} className={`metric metric-${item.tone}`}>
            <p className="metric-value">{item.value}</p>
            <p className="metric-label">{item.label}</p>
            <p className="metric-detail">{item.detail}</p>
          </li>
        ))}
      </ul>
      <nav className="toc" aria-label="ページ内">
        {nav.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
          </a>
        ))}
      </nav>

      <section className="section" id="part1" aria-labelledby="part1-h">
        <h2 id="part1-h">PART 1 今伸びている芸能・エンタメの話題</h2>
        <p className="caption">{data.CAPTIONS.part1}</p>
        <ChipRow
          label="絞り込み"
          value={filter}
          onChange={setFilter}
          counts={filterCounts}
          options={data.FILTERS.map((name) => ({ value: name, label: name }))}
        />
        <ChipRow
          label="並び順"
          value={sort}
          onChange={(value) => setSort(value as SortOption["id"])}
          options={data.SORTS.map((option) => ({ value: option.id, label: option.label }))}
        />
        <p className="showing" aria-live="polite">
          表示中 {visible.length}件
          {when ? (
            <span className="sr-only">
              {" "}
              最終更新 {data.UPDATED_AT}
            </span>
          ) : null}
        </p>
        {visible.length === 0 ? (
          <p className="empty">該当する話題はありません。</p>
        ) : (
          <>
            <TopicList
              topics={visible}
              posts={posts}
              partialBucket={data.PARTIAL_BUCKET}
              caption="PART 1 の話題"
            />
            <p className="note">{data.CAPTIONS.part1Note}</p>
            <h3>話題ごとの概要と流れ</h3>
            <p className="caption">{data.CAPTIONS.part1Details}</p>
            <TopicDetails
              topics={visible}
              posts={posts}
              partialBucket={data.PARTIAL_BUCKET}
              details={data.TOPIC_DETAILS}
            />
          </>
        )}
      </section>

      {early.length > 0 ? (
        <section className="section" id="early" aria-labelledby="early-h">
          <h2 id="early-h">早期シグナル（小さいが加速中の話題）</h2>
          <p className="caption">{data.CAPTIONS.early}</p>
          <TopicList
            topics={early}
            posts={posts}
            partialBucket={data.PARTIAL_BUCKET}
            caption="早期シグナル"
          />
          <h3>早期シグナルの概要と流れ</h3>
          <p className="caption">{data.CAPTIONS.earlyDetails}</p>
          <TopicDetails
            topics={early}
            posts={posts}
            partialBucket={data.PARTIAL_BUCKET}
            details={data.TOPIC_DETAILS}
          />
          {chart ? (
            <>
              <ChipRow
                label="時間別のグループ"
                value={chart.id}
                onChange={setChartId}
                options={data.CHART_GROUPS.map((group) => ({ value: group.id, label: group.label }))}
              />
              <HourChart group={chart} labels={data.HOUR_LABELS} volume={data.VOLUME} />
              <p className="note">{data.CAPTIONS.chart}</p>
            </>
          ) : null}
        </section>
      ) : null}

      {data.FNS_TIMELINE.length > 0 ? (
        <section className="section" id="fns" aria-labelledby="fns-h">
          <h2 id="fns-h">FNS歌謡祭 放送中の流れ</h2>
          <p className="caption">{data.CAPTIONS.fns}</p>
          <FnsTable rows={data.FNS_TIMELINE} />
        </section>
      ) : null}

      <section className="section" id="part2" aria-labelledby="part2-h">
        <h2 id="part2-h">PART 2 ハッシュタグ実態調査</h2>
        <p className="caption">{data.CAPTIONS.part2}</p>
        <ChipRow
          label="グループ"
          value={tagGroup}
          onChange={setTagGroup}
          options={tagGroups(data.TAGS).map((name) => ({ value: name, label: name }))}
        />
        <ChipRow
          label="強さ"
          value={tagStrength}
          onChange={setTagStrength}
          options={tagStrengths(data.TAGS).map((name) => ({ value: name, label: name }))}
        />
        <p className="showing" aria-live="polite">
          表示中 {tags.length}件
        </p>
        {tags.length === 0 ? (
          <p className="empty">該当するタグはありません。</p>
        ) : (
          <TagList tags={tags} />
        )}
        <p className="note">
          強さの基準: {data.NOTES.strengthRule}。{data.NOTES.sample}。
        </p>
      </section>

      {data.INSIGHTS.length > 0 ? (
        <section className="section" id="insight" aria-labelledby="insight-h">
          <h2 id="insight-h">読み取れること</h2>
          <ul className="insights">
            {data.INSIGHTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.METHOD.length > 0 ? (
        <section className="section" id="method" aria-labelledby="method-h">
          <h2 id="method-h">集計方法と注意</h2>
          <ul className="method">
            {data.METHOD.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="footer">
        <p>
          表示内容は <code>data.json</code> のスナップショットです。取得時刻は {data.UPDATED_AT}。
          {data.DATA_WINDOW}
        </p>
        <a className="toplink" href="#top">
          先頭へ戻る
        </a>
      </footer>
    </>
  );
}
