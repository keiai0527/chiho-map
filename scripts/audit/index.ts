#!/usr/bin/env tsx
/**
 * 地方議員マップ データ品質監査
 *
 * 使い方: npm run audit
 * error が1件でも出たらデプロイしてはいけない。
 *
 * 国会議員マップ（diet-map）の scripts/audit/ パターンを踏襲。
 */

import { promises as fs } from "node:fs";
import path from "node:path";

interface Member {
  id: string;
  cityId: string;
  name: string;
  partyId: string;
  parliamentaryGroupId: string;
  electoralDistrict: string;
  source: { url: string; fetchedAt: string };
}

interface CareerMilestone {
  label?: string;
  content: string;
  source: string;
  sourceUrl: string;
  verifiedAt: string;
}

interface OfficialSource {
  kind: string;
  label: string;
  url: string;
  verifiedAt: string;
}

interface NotableQuote {
  date: string;
  content: string;
  source: string;
  sourceUrl?: string;
}

interface OverrideEntry {
  id: string;
  fields: {
    careerMilestones?: CareerMilestone[];
    officialSources?: OfficialSource[];
    notableQuotes?: NotableQuote[];
    biography?: string;
    dataConfidence?: string;
  };
  reason: string;
  appliedAt: string;
}

interface OverridesFile {
  $schema?: string;
  overrides: OverrideEntry[];
}

const OFFICIAL_SOURCE_KINDS = new Set([
  "council_official",
  "party_official",
  "election_committee",
  "personal_official",
  "government_official",
]);

const REASON_FORBIDDEN_WORDS = [
  // 推測表現
  "らしい",
  "と思われる",
  "未確認",
  "噂",
  "推測",
  "だろう",
  "可能性",
  "思われ",
  // 政治的レッテル
  "親中",
  "極右",
  "極左",
  "反日",
  "ネトウヨ",
  "パヨク",
  "反社",
  // 評価語・印象操作
  "疑惑",
  "利権",
  "地盤継承",
  "政治家家系",
  "遺志を継いで",
  "黒幕",
  "失脚",
  "降ろされた",
  "追放",
  "腹黒",
  "企んでいる",
  "裏で",
  "○○系",
  "金権",
  // 運営の実績認定に見える表現（社長指示 2026-05-30）
  "実績を強調",
  "実績を訴え",
  "実績を作",
  "成功させた",
  "実現に貢献",
  "貢献した",
  "達成した",
  "英断",
  "腕利き",
  // 評価語（クラウド監査官指摘 2026-05-31、井上さくら議員ページ）
  "異例の",
  "異色の",
  "稀有な",
  "傑出した",
];

// biography に含めてはいけない私生活・住所情報
// （クラウド監査官指摘 2026-05-31、編集方針: 公的行動のみ・属性情報禁止）
const BIOGRAPHY_PRIVATE_INFO_WORDS = [
  "町在住",  // ◯◯町在住（町名級住所）
  "家族は夫",
  "家族は妻",
  "妻と息子",
  "妻と娘",
  "夫と息子",
  "夫と娘",
  "趣味は",
  "愛犬",
  "愛車",
  "が目印",
];

// keyPolicies.description / biography 等もスキャンする実績認定語（error 級）
const ACHIEVEMENT_BANNED_WORDS = [
  "実績を強調",
  "実績を訴え",
  "実績を作",
  "成功させた",
  "実現に貢献",
  "貢献した",
  "達成した",
  "英断",
  "腕利き",
];

// 「警告」レベルの実績認定語（運営側の実績認定に見えやすいが、本人公式の言葉なら可）
// keyPolicies に多数あるため warning とし、新規追加時に「本人公式情報では〜を掲げている」
// 形式で書くよう促す。既存データを徐々に置き換える運用。
const ACHIEVEMENT_WARNING_WORDS = [
  "を実現",
  "を推進",
  "実現した",
  "推進した",
];

// notableQuotes content に含まれていたら警告（実績混入の疑い）
const QUOTE_IMPLEMENTATION_KEYWORDS = [
  "議長に就任",
  "副議長に就任",
  "議長就任",
  "副議長就任",
  "議長を歴任",
  "副議長を歴任",
];

interface Party {
  id: string;
  name: string;
}

interface SourcesFile {
  cities: Array<{
    id: string;
    name: string;
    approxMemberCount: number;
  }>;
}

interface ExpectedFile {
  expectations: Array<{
    cityId: string;
    totalApprox: number;
    byParty: Record<string, number>;
  }>;
}

interface Finding {
  level: "error" | "warning" | "info";
  check: string;
  message: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const findings: Finding[] = [];

function add(level: Finding["level"], check: string, message: string) {
  findings.push({ level, check, message });
}

async function readJson<T>(rel: string): Promise<T> {
  return JSON.parse(await fs.readFile(path.join(DATA_DIR, rel), "utf-8")) as T;
}

async function loadAllMembers(cityIds: string[]): Promise<Member[]> {
  const all: Member[] = [];
  for (const id of cityIds) {
    try {
      const list = await readJson<Member[]>(`members/${id}.json`);
      all.push(...list);
    } catch {
      add(
        "warning",
        "load_members",
        `members/${id}.json が読めない or 存在しない`,
      );
    }
  }
  return all;
}

async function main() {
  const sources = await readJson<SourcesFile>("sources.json");
  const parties = await readJson<Party[]>("parties.json");
  const expected = await readJson<ExpectedFile>(
    "audit/expected-party-counts.json",
  );
  const cityIds = sources.cities.map((c) => c.id);
  const partyIds = new Set(parties.map((p) => p.id));
  const members = await loadAllMembers(cityIds);

  // ── 1. counts: 市別の議員数を表示
  for (const c of sources.cities) {
    const list = members.filter((m) => m.cityId === c.id);
    const ratio = list.length / c.approxMemberCount;
    if (list.length === 0) {
      add(
        "info",
        "counts",
        `${c.name}: 掲載 0 / 想定 ${c.approxMemberCount}（未収集）`,
      );
    } else if (ratio < 0.95) {
      add(
        "warning",
        "counts",
        `${c.name}: 掲載 ${list.length} / 想定 ${c.approxMemberCount}（5%以上少ない）`,
      );
    } else if (ratio > 1.05) {
      add(
        "error",
        "counts",
        `${c.name}: 掲載 ${list.length} / 想定 ${c.approxMemberCount}（多すぎ・重複疑い）`,
      );
    }
  }

  // ── 2. unique ids: 議員IDの一意性
  const idSet = new Set<string>();
  for (const m of members) {
    if (idSet.has(m.id)) {
      add("error", "unique_ids", `重複ID: ${m.id}`);
    }
    idSet.add(m.id);
  }

  // ── 3. party_consistency: partyId がマスタに存在するか
  for (const m of members) {
    if (!partyIds.has(m.partyId)) {
      add(
        "error",
        "party_consistency",
        `${m.id} の partyId "${m.partyId}" が parties.json に存在しない`,
      );
    }
  }

  // ── 4. required_fields: 必須項目の存在チェック
  for (const m of members) {
    if (!m.name) add("error", "required_fields", `${m.id}: name が空`);
    if (!m.electoralDistrict) {
      add(
        "error",
        "required_fields",
        `${m.id}: electoralDistrict が空`,
      );
    }
    if (!m.parliamentaryGroupId) {
      add(
        "error",
        "required_fields",
        `${m.id}: parliamentaryGroupId が空（無所属でも独立した会派IDを必須）`,
      );
    }
    if (!m.source?.url) {
      add("error", "required_fields", `${m.id}: source.url が空`);
    }
  }

  // ── 5. expected_party_counts: 市×政党 の期待値乖離
  for (const exp of expected.expectations) {
    const cityMembers = members.filter((m) => m.cityId === exp.cityId);
    if (cityMembers.length === 0) continue; // 未収集はスキップ
    for (const [partyId, expCount] of Object.entries(exp.byParty)) {
      const actual = cityMembers.filter((m) => m.partyId === partyId).length;
      const diff = actual - expCount;
      if (Math.abs(diff) >= 3) {
        add(
          "warning",
          "expected_party_counts",
          `${exp.cityId} ${partyId}: 期待 ${expCount} / 実際 ${actual}（差 ${diff}）`,
        );
      }
    }
  }

  // ── 6. id_format: id が cityId-slug の形式か
  for (const m of members) {
    if (!m.id.startsWith(`${m.cityId}-`)) {
      add(
        "error",
        "id_format",
        `${m.id}: cityId "${m.cityId}" で始まっていない`,
      );
    }
  }

  // ── 7. overrides を読み込んで追加チェック ──
  let overrides: OverridesFile | null = null;
  try {
    overrides = await readJson<OverridesFile>("member-overrides.json");
  } catch {
    add(
      "warning",
      "overrides_load",
      "data/member-overrides.json が読めません",
    );
  }
  if (overrides) {
    // 7-A. reason の禁止語句スキャン
    for (const o of overrides.overrides) {
      if (!o.reason) continue;
      for (const word of REASON_FORBIDDEN_WORDS) {
        if (o.reason.includes(word)) {
          add(
            "error",
            "overrides_reason_forbidden",
            `${o.id}: reason に禁止語「${word}」を含む`,
          );
        }
      }
    }

    // 7-A2. biography の禁止語句スキャン（フロント表示されるので最重要）
    for (const o of overrides.overrides) {
      const bio = o.fields.biography;
      if (!bio) continue;
      for (const word of REASON_FORBIDDEN_WORDS) {
        if (bio.includes(word)) {
          add(
            "error",
            "biography_forbidden",
            `${o.id}: biography に禁止語「${word}」を含む（フロント表示されるため必修正）`,
          );
        }
      }
      // 私生活・住所情報スキャン（編集方針: 公的行動のみ、属性情報禁止）
      for (const word of BIOGRAPHY_PRIVATE_INFO_WORDS) {
        if (bio.includes(word)) {
          add(
            "error",
            "biography_private_info",
            `${o.id}: biography に私生活/住所情報「${word}」を含む（編集方針違反・嫌がらせ誘発リスク）`,
          );
        }
      }
    }

    // 7-A3. keyPolicies.description の実績認定語スキャン
    for (const o of overrides.overrides) {
      const kps = (o.fields as { keyPolicies?: { description?: string }[] })
        .keyPolicies;
      if (!kps) continue;
      kps.forEach((kp, i) => {
        if (!kp.description) return;
        for (const word of ACHIEVEMENT_BANNED_WORDS) {
          if (kp.description.includes(word)) {
            add(
              "error",
              "keypolicies_achievement_word",
              `${o.id}.keyPolicies[${i}]: description に運営実績認定語「${word}」を含む。本人公式記載の引用スタイル「○○と本人公式サイトに記載されている」に置き換えてください`,
            );
          }
        }
        // 警告レベル: 「実現」「推進」など、本人主張なら可だが運営実績認定に見える表現
        for (const word of ACHIEVEMENT_WARNING_WORDS) {
          if (kp.description.includes(word)) {
            add(
              "warning",
              "keypolicies_evaluative_word",
              `${o.id}.keyPolicies[${i}]: description に評価寄り表現「${word}」（本人公式の言葉なら「本人公式情報では〜を掲げている」形式に書き換え推奨）`,
            );
          }
        }
      });
    }

    // 7-B. notableQuotes に実績キーワードが混入していないか
    for (const o of overrides.overrides) {
      const quotes = o.fields.notableQuotes;
      if (!quotes || quotes.length === 0) continue;
      for (const q of quotes) {
        for (const kw of QUOTE_IMPLEMENTATION_KEYWORDS) {
          if (q.content.includes(kw)) {
            add(
              "warning",
              "notable_quotes_implications",
              `${o.id}: notableQuotes に実績キーワード「${kw}」が混入している疑い → careerMilestones への移行を検討`,
            );
          }
        }
      }
    }

    // 7-C. careerMilestones の必須項目
    for (const o of overrides.overrides) {
      const cms = o.fields.careerMilestones;
      if (!cms || cms.length === 0) continue;
      cms.forEach((cm, i) => {
        if (!cm.content)
          add(
            "error",
            "career_milestone_required",
            `${o.id}.careerMilestones[${i}]: content が空`,
          );
        if (!cm.source)
          add(
            "error",
            "career_milestone_required",
            `${o.id}.careerMilestones[${i}]: source が空`,
          );
        if (!cm.sourceUrl)
          add(
            "error",
            "career_milestone_required",
            `${o.id}.careerMilestones[${i}]: sourceUrl が空（必須）`,
          );
        if (!cm.verifiedAt)
          add(
            "error",
            "career_milestone_required",
            `${o.id}.careerMilestones[${i}]: verifiedAt が空（必須）`,
          );
      });
    }

    // 7-D. officialSources の kind が許可リスト内か
    for (const o of overrides.overrides) {
      const oss = o.fields.officialSources;
      if (!oss || oss.length === 0) continue;
      oss.forEach((os, i) => {
        if (!OFFICIAL_SOURCE_KINDS.has(os.kind))
          add(
            "error",
            "official_source_kind",
            `${o.id}.officialSources[${i}]: kind "${os.kind}" は許可外（news 等の第三者情報は禁止）`,
          );
        if (!os.url)
          add(
            "error",
            "official_source_kind",
            `${o.id}.officialSources[${i}]: url が空`,
          );
        if (!os.verifiedAt)
          add(
            "error",
            "official_source_kind",
            `${o.id}.officialSources[${i}]: verifiedAt が空`,
          );
      });
    }
  }

  // ── 8. kaiha_reference: 会派IDの参照整合（逆参照チェック）
  //  8-A. 各議員の parliamentaryGroupId が、その市の kaiha/{city}.json に実在するか（孤立議員 → error）
  //  8-B. kaiha に定義された各会派に、最低1名の議員がいるか（孤立会派 → warning）
  interface KaihaGroup {
    id: string;
    cityId: string;
    name: string;
  }
  for (const cityId of cityIds) {
    let groups: KaihaGroup[] = [];
    try {
      const parsed = await readJson<{ groups: KaihaGroup[] }>(
        `kaiha/${cityId}.json`,
      );
      groups = parsed.groups ?? [];
    } catch {
      // kaiha ファイルが無い市：所属会派を持つ議員がいれば error
      const cityMembers = members.filter((m) => m.cityId === cityId);
      if (cityMembers.some((m) => m.parliamentaryGroupId)) {
        add(
          "error",
          "kaiha_reference",
          `${cityId}: kaiha/${cityId}.json が無いのに議員が parliamentaryGroupId を持つ`,
        );
      }
      continue;
    }
    const groupIds = new Set(groups.map((g) => g.id));
    const usedGroupIds = new Set<string>();
    const cityMembers = members.filter((m) => m.cityId === cityId);
    // 8-A: 孤立議員（存在しない会派IDを指す）
    for (const m of cityMembers) {
      if (!groupIds.has(m.parliamentaryGroupId)) {
        add(
          "error",
          "kaiha_reference",
          `${m.id}: parliamentaryGroupId "${m.parliamentaryGroupId}" が kaiha/${cityId}.json に存在しない（孤立議員）`,
        );
      } else {
        usedGroupIds.add(m.parliamentaryGroupId);
      }
      // cityId 整合：会派の cityId と議員の cityId が一致するか
      const g = groups.find((x) => x.id === m.parliamentaryGroupId);
      if (g && g.cityId !== m.cityId) {
        add(
          "error",
          "kaiha_reference",
          `${m.id}: 議員 cityId "${m.cityId}" と会派 cityId "${g.cityId}" が不一致`,
        );
      }
    }
    // 8-B: 孤立会派（1名も所属議員がいない）
    for (const g of groups) {
      if (!usedGroupIds.has(g.id)) {
        add(
          "warning",
          "kaiha_reference",
          `${cityId}: 会派 "${g.id}"(${g.name}) に所属議員が0名（孤立会派）`,
        );
      }
    }
  }

  // ── レポート出力
  const errors = findings.filter((f) => f.level === "error");
  const warnings = findings.filter((f) => f.level === "warning");
  const infos = findings.filter((f) => f.level === "info");

  console.log("\n📊 地方議員マップ データ品質監査\n");
  console.log(`総議員数: ${members.length}`);
  console.log(`対応市数: ${cityIds.length}\n`);

  if (errors.length > 0) {
    console.log(`❌ ERROR (${errors.length}件)`);
    for (const f of errors) console.log(`   [${f.check}] ${f.message}`);
    console.log();
  }
  if (warnings.length > 0) {
    console.log(`⚠️  WARNING (${warnings.length}件)`);
    for (const f of warnings) console.log(`   [${f.check}] ${f.message}`);
    console.log();
  }
  if (infos.length > 0) {
    console.log(`ℹ️  INFO (${infos.length}件)`);
    for (const f of infos) console.log(`   [${f.check}] ${f.message}`);
    console.log();
  }

  if (errors.length === 0) {
    console.log("✅ error 0件。デプロイ可能です。");
  } else {
    console.log(
      `❌ error ${errors.length}件。修正してからデプロイしてください。`,
    );
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
