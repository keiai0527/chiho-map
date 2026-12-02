import { promises as fs } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { getAllMembers, getCities } from "@/lib/data";
import type { CityId } from "@/lib/types";

/**
 * サイト内 発言検索（試作・キーワード検索のみ）
 *
 * 既存の取得済み会議録データ（data/speeches/<city>/<memberId>.json）だけを対象に、
 * 発言本文にキーワードを含む発言を横断検索する。新規の会議録取得はしない。
 * AI・テーマ分類は使わない単純なキーワード一致（複数語は AND）。
 */

const SPEECH_DIR = path.join(process.cwd(), "data", "speeches");

/** 発言データが存在する先行5市（それ以外は未取得のため対象外） */
const SPEECH_CITIES: CityId[] = [
  "osaka",
  "yokohama",
  "nagoya",
  "sapporo",
  "fukuoka",
];

interface SpeechRow {
  memberId: string;
  cityId: CityId;
  date: string;
  source: string;
  sourceUrl: string;
  content: string;
}

let _speeches: SpeechRow[] | null = null;

/** 全発言をメモリに一度だけ読み込みキャッシュ（lib/data.ts と同じ方針） */
async function loadAllSpeeches(): Promise<SpeechRow[]> {
  if (_speeches) return _speeches;
  const rows: SpeechRow[] = [];
  for (const city of SPEECH_CITIES) {
    const dir = path.join(SPEECH_DIR, city);
    let files: string[] = [];
    try {
      files = await fs.readdir(dir);
    } catch {
      continue;
    }
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = JSON.parse(await fs.readFile(path.join(dir, file), "utf-8"));
        const memberId: string = raw.memberId;
        for (const sp of raw.speeches ?? []) {
          if (!sp?.content) continue;
          rows.push({
            memberId,
            cityId: city,
            date: sp.date ?? "",
            source: sp.source ?? "",
            sourceUrl: sp.sourceUrl ?? "",
            content: sp.content,
          });
        }
      } catch {
        /* 壊れたファイルはスキップ */
      }
    }
  }
  _speeches = rows;
  return rows;
}

export interface SpeechHit {
  memberId: string;
  memberName: string;
  cityId: CityId;
  cityName: string;
  date: string;
  source: string;
  sourceUrl: string;
  /** キーワード周辺を抜き出し、空白を整えた読みやすい抜粋 */
  snippet: string;
}

export interface SpeechSearchResult {
  query: string;
  terms: string[];
  total: number;
  hits: SpeechHit[];
  tookMs: number;
}

/** 1回の検索で返す最大件数（新しい順） */
export const MAX_HITS = 100;

/** キーワード周辺40字＋一致語＋後80字を抜き出し、空白を1つに畳んで読みやすくする */
function makeSnippet(content: string, term: string): string {
  const norm = content.replace(/\s+/g, " ").trim();
  const idx = norm.indexOf(term);
  if (idx < 0) {
    return norm.length > 120 ? norm.slice(0, 120) + "…" : norm;
  }
  const start = Math.max(0, idx - 40);
  const end = Math.min(norm.length, idx + term.length + 80);
  return (
    (start > 0 ? "…" : "") +
    norm.slice(start, end) +
    (end < norm.length ? "…" : "")
  );
}

export async function searchSpeeches(query: string): Promise<SpeechSearchResult> {
  const t0 = performance.now();
  const terms = query.trim().split(/[\s　]+/).filter(Boolean);
  if (terms.length === 0) {
    return { query, terms, total: 0, hits: [], tookMs: 0 };
  }

  const [speeches, members, cities] = await Promise.all([
    loadAllSpeeches(),
    getAllMembers(),
    getCities(),
  ]);
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const cityName = new Map<string, string>(
    cities.map((c) => [c.id as string, c.name]),
  );

  const matched: SpeechRow[] = [];
  for (const s of speeches) {
    if (!memberMap.has(s.memberId)) continue; // 現名簿に居る議員のみ
    let ok = true;
    for (const t of terms) {
      if (!s.content.includes(t)) {
        ok = false;
        break;
      }
    }
    if (ok) matched.push(s);
  }
  // 新しい順（日付降順）
  matched.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const hits: SpeechHit[] = matched.slice(0, MAX_HITS).map((s) => {
    const m = memberMap.get(s.memberId)!;
    return {
      memberId: s.memberId,
      memberName: m.name,
      cityId: s.cityId,
      cityName: cityName.get(s.cityId) ?? s.cityId,
      date: s.date,
      source: s.source,
      sourceUrl: s.sourceUrl,
      snippet: makeSnippet(s.content, terms[0]),
    };
  });

  return {
    query,
    terms,
    total: matched.length,
    hits,
    tookMs: performance.now() - t0,
  };
}
