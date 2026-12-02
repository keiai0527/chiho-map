import type { Metadata } from "next";
import { getCities, getMembersByCity } from "@/lib/data";
import type { CityId } from "@/lib/types";
import { SUPPORT_POLICY, formatGoal } from "@/lib/support-policy";
import { SUPPORT_STATUS, combinedRaised, shortfall, pct, yen } from "@/lib/support-status";
import MachiHome, { type CityCard, type StatItem } from "./MachiHome";

export const metadata: Metadata = {
  title: "あなたの街を、もっと身近に。",
  description:
    "郵便番号やお住まいの市から、地方議員をやさしく調べられます。政令指定都市11市に対応。国会議員マップの姉妹サイト。",
  alternates: { canonical: "/" },
};

// 地理順（北→南）。ユーザーは自分の街を地理感覚で探すため（デザイン指定）。
const GEO_ORDER: CityId[] = [
  "sapporo",
  "sendai",
  "saitama",
  "kawasaki",
  "yokohama",
  "nagoya",
  "osaka",
  "kobe",
  "hiroshima",
  "fukuoka",
];

const THEME_COUNT = 12;

export default async function MachiHomePage() {
  const allCities = await getCities();
  const byId = new Map(allCities.map((c) => [c.id, c]));

  // 地理順で存在する市のみ（データ駆動）
  const orderedIds = GEO_ORDER.filter((id) => byId.has(id));
  const membersLists = await Promise.all(
    orderedIds.map((id) => getMembersByCity(id)),
  );

  const cities: CityCard[] = orderedIds.map((id, i) => ({
    name: byId.get(id)!.name,
    count: membersLists[i].length,
    slug: id,
  }));

  const totalMembers = membersLists.reduce((sum, list) => sum + list.length, 0);
  const cityCount = cities.length;
  const partyCount = new Set(
    membersLists.flat().map((m) => m.partyId).filter(Boolean),
  ).size;

  const stats: StatItem[] = [
    { value: `${totalMembers}名`, label: "掲載議員" },
    { value: `${cityCount}市`, label: "対応都市" },
    { value: `${partyCount}政党等`, label: "会派・政党" },
    { value: `${THEME_COUNT}テーマ`, label: "暮らしのテーマ" },
  ];

  const supportStats: StatItem[] = [
    { value: yen(combinedRaised), label: "集まった応援金" },
    { value: yen(shortfall), label: "目標まであと" },
    { value: `${SUPPORT_STATUS.subscribers}名`, label: "継続サポーター" },
    { value: `${pct}%`, label: "達成率" },
  ];

  // フォント（Zen Maru Gothic）・グローバルchrome非表示は共有 layout.tsx が担当。
  return (
    <MachiHome
      cities={cities}
      stats={stats}
      supportMonth={`${SUPPORT_STATUS.monthShort}の運営状況（両マップ合計・目標${formatGoal(SUPPORT_POLICY.combinedMonthlyGoal)}）／${SUPPORT_STATUS.asOf}`}
      supportStats={supportStats}
    />
  );
}
