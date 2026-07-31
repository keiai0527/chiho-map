// ── 運営状況：数字の一元管理（地方議員マップ）──────────────────────────────
//
import { JULY_2026_NATIONAL_ACHIEVEMENT, SUPPORT_POLICY } from "@/lib/support-policy";

// 地方議員マップは国会議員マップと同じ支援窓口を使っている。
// 2026年8月から、地方議員マップにも独自の月間目標40万円を設定
// （SUPPORT_POLICY.localMonthlyGoal・effectiveMonth 2026年8月）。
//
// 2026-08-01：8月分へ切り替え（社長指示）。raised / oneTimeDonors を 0 にリセット。
//   7月実績（diet-map の 2026-07-28 Stripe実測 ¥443,589・目標達成）→ prevMonth に格納。
//   ※7月の月末確定値は未確認。Stripe確認後に prevMonth を確定値へ更新すること。
//   subscribers / monthlySubscriptionTotal は diet-map の 2026-07-28 実測値
//   （114名・¥99,000）に同期。8月1日時点のアクティブ実数は未確認。
//
// 【計上基準（2026-08-01 社長指示・同じ応援金の二重計上禁止）】
//   応援金は両マップ共通の運営資金として、国会側（diet-map）のStripeで一括実測する。
//   ・本ファイルの raised は共通総額の「再掲」であり、地方版単独実績ではない。
//     画面には必ず「国会＋地方の運営全体の数字」であることを明記する
//     （/preview/new は km-fund-note で明記済み）
//   ・diet-map 側の raised と合算しない（同一資金の再掲のため二重計上になる。
//     合計目標80万円への進捗は共通総額1本で評価する）
//   ・7月実績 ¥443,589 も地方版単独実績ではなく、7/28時点の共通運営資金
//     （国会側で実測）の暫定値（prevMonth.label にもその旨を明記）。
export const SUPPORT_STATUS = {
  month: "2026年8月",
  monthShort: "8月",      // 見出し「8月の運営状況」用
  asOf: "2026年8月1日時点（8月分の集計はこれから）",
  goal: SUPPORT_POLICY.localMonthlyGoal, // 2026年8月からの地方議員マップ月間目標（40万円）
  raised: 0,             // 8/1リセット。以後、Stripe集計で随時更新
  refunds: 0,
  subscribers: 114,      // 継続サポーター（diet-map 2026-07-28 実測に同期。8/1実数は未確認）
  oneTimeDonors: 0,      // 8/1以降の単発応援 件数（リセット）
  monthlySubscriptionTotal: 99000, // 継続サポーター全員の月額合計（diet-map 2026-07-28 実測に同期）
  perPerson: 300, // 「あと何人」を計算する1人あたり月額の目安
  note: "概算",
  // 前月の確定実績（メインカード下に小さく表示。今月の数字とは混ぜない）
  prevMonth: {
    // 地方版単独実績ではないため、label でその旨を明記する（社長指示 2026-08-01）
    label: "7月の実績（両マップ共通の運営資金・7/28時点の暫定値）",
    raised: 443589,      // 7/1〜7/28 国会側Stripe実測（返金0）。月末確定値は未確認
    goal: 400000,
    pct: 111,            // 443,589 ÷ 400,000（当時の目標を達成）
    shortfall: 0,        // 目標達成のため不足なし
  },
  // 4月以降の累積不足額（7月は達成のため加算なし）
  cumulativeShortfall: 530000,
} as const;

export const shortfall = Math.max(0, SUPPORT_STATUS.goal - SUPPORT_STATUS.raised);
export const goalReached = SUPPORT_STATUS.raised >= SUPPORT_STATUS.goal;
export const pct = Math.min(100, Math.round((SUPPORT_STATUS.raised / SUPPORT_STATUS.goal) * 100));
export const remainPct = Math.max(0, 100 - pct);
export const needPeople = Math.round(shortfall / SUPPORT_STATUS.perPerson);
export const achievedMessage = JULY_2026_NATIONAL_ACHIEVEMENT;
export const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
