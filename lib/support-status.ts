// ── 運営状況：数字の一元管理（地方議員マップ）──────────────────────────────
//
// 地方議員マップは独自の集金窓口を持たず、国会議員マップ（kokkaimap.jp）と
// 同じ運営チーム・同じ支援窓口で運営している。よってここに持つ「今月の数字」は
// 運営全体（国会＋地方）の実数字であり、**diet-map の lib/support-status.ts と同じ値**にする。
// ⚠️ 金額・人数を更新するときは diet-map 側と必ず同じ値に揃えること（自動同期はない）。
//
// 実データ（2026-06-28 Stripe API直接集計・運営全体）：
//   集まった ¥250,301（単発¥191,301・129件 ＋ サブスク¥59,000・52件）／目標 ¥400,000。
//   ※diet-map の lib/support-status.ts と同じ値（2026-06-28更新）
export const SUPPORT_STATUS = {
  month: "2026年6月",
  asOf: "2026年6月28日",
  goal: 400000,
  raised: 250301,
  subscribers: 52,
  oneTimeDonors: 129,
  perPerson: 300, // 「あと何人」を計算する1人あたり月額の目安
  serverCostLabel: "月18〜20万円",
} as const;

export const shortfall = Math.max(0, SUPPORT_STATUS.goal - SUPPORT_STATUS.raised);
export const pct = Math.round((SUPPORT_STATUS.raised / SUPPORT_STATUS.goal) * 100);
export const remainPct = 100 - pct;
export const needPeople = Math.round(shortfall / SUPPORT_STATUS.perPerson);
export const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
