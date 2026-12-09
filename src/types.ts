export type PostRow = [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  string,
  string,
];

export interface Topic {
  id: string;
  tier: "main" | "early";
  cat: string;
  name: string;
  why: string;
  tags: string;
  shelf: string;
  v24: number | null;
  p24: number | null;
  v21: number | null;
  surge: string;
  verify: string;
  src: string[];
}

export interface FlowStep {
  t: string;
  text: string;
  src?: string;
}

export interface TopicDetail {
  summary: string;
  flow: FlowStep[];
}

export interface ChartGroup {
  id: string;
  label: string;
  ceiling: number;
  lines: { key: string; label: string }[];
}

export type FnsRow = [string, string, number, number, number, number];

export interface TagRow {
  tag: string;
  group: string;
  d7: number;
  l24: number;
  p24: number | null;
  strength: string;
  amount: string;
  basis: string;
  alt: string;
  ex: [string, string, number, number] | null;
}

export interface Notes {
  surgeRule: string;
  strengthRule: string;
  sample: string;
  counts: string;
  reaction: string;
}

export interface Highlight {
  value: string;
  label: string;
  detail: string;
  tone: "danger" | "warning" | "accent" | "neutral";
}

export interface SortOption {
  id: "now" | "v24" | "rq";
  label: string;
}

export interface Captions {
  part1: string;
  part1Note: string;
  part1Details: string;
  early: string;
  earlyDetails: string;
  chart: string;
  fns: string;
  part2: string;
}

export interface DashboardData {
  UPDATED_AT: string;
  DATA_WINDOW: string;
  PAGE_SUMMARY: string;
  LEAD: string;
  PARTIAL_BUCKET: string;
  FILTERS: string[];
  SORTS: SortOption[];
  CAPTIONS: Captions;
  HIGHLIGHTS: Highlight[];
  POST_ROWS: PostRow[];
  TOPICS: Topic[];
  TOPIC_DETAILS: Record<string, TopicDetail>;
  HOUR_LABELS: string[];
  VOLUME: Record<string, number[]>;
  CHART_GROUPS: ChartGroup[];
  FNS_TIMELINE: FnsRow[];
  TAGS: TagRow[];
  NOTES: Notes;
  INSIGHTS: string[];
  METHOD: string[];
}
