// ── 運営状況：数字の一元管理（地方議員マップ）──────────────────────────────
//
import { SUPPORT_POLICY } from "@/lib/support-policy";

// 地方議員マップは国会議員マップと同じStripeアカウント（共通の支援窓口）を使っている。
//
// 【計上基準（2026-08-01 社長指示・同じ応援金の二重計上禁止）】
//   応援金は両マップ共通の運営資金として一括実測する。
//   決済は metadata.kind で3区分に識別できる（2026-08-01 コード調査で確認）：
//     ・nationalOneTime … kind="donation"（国会議員マップページからの単発応援）
//     ・localOneTime   … kind="donation_chiho"（地方議員マップページからの単発応援）
//     ・commonRaised   … kind="membership"（継続サポーター。商品名が
//                        「国会議員マップ・地方議員マップ」で設計上両マップ共通）
//                        ＋銀行振込などマップに帰属できない共通分
//   達成率・不足額・達成判定は必ず combinedRaised（3区分の合計）を
//   合計目標 combinedGoal（80万円）と比較して算出する。
//   【禁止】単一マップの40万円目標と共通資金を比較する表示（同じ金額で
//   両マップが「40万円達成」になる二重達成表示が起きるため）。
//   40万円＋40万円は「費用目標の内訳」としてのみ表示する（SUPPORT_POLICY 参照）。
//   数値は diet-map の lib/support-status.ts と必ず同値に保つ（更新時は両方同時に）。
//
// 2026-08-01：8月分へ切り替え（社長指示）。全区分 0 円スタート。
//   7月実績（diet-map の 2026-07-28 Stripe実測 ¥443,589・当時の目標40万円を達成）
//   → prevMonth に格納。7月は kind 別集計をしていないため両マップ共通の一括値であり、
//   地方版単独実績ではない（prevMonth.label にもその旨を明記）。
//   ※7月の月末確定値は未確認。Stripe確認後に更新すること。
//   subscribers / monthlySubscriptionTotal は diet-map の 2026-07-28 実測値
//   （114名・¥99,000）に同期。8月1日時点のアクティブ実数は未確認。
export const SUPPORT_STATUS = {
  month: "2026年8月",
  monthShort: "8月",      // 見出し「8月の運営状況」用
  asOf: "2026年8月1日時点（8月分の集計はこれから）",
  // 合計目標（達成率・不足額の分母は必ずこれ。単一マップの40万円は使わない）
  combinedGoal: SUPPORT_POLICY.combinedMonthlyGoal, // 80万円
  // ── 3区分集計（Stripe metadata.kind 別実測・diet-map と同値に保つ）──
  nationalOneTime: 0,    // 国会向け単発（kind=donation）8/1リセット
  localOneTime: 0,       // 地方向け単発（kind=donation_chiho）8/1リセット
  commonRaised: 0,       // 両マップ共通（継続サポーター kind=membership＋銀行振込等）8/1リセット
  refunds: 0,
  subscribers: 114,      // 継続サポーター（diet-map 2026-07-28 実測に同期。8/1実数は未確認）
  oneTimeDonors: 0,      // 8/1以降の単発応援 件数（国会・地方合計。リセット）
  monthlySubscriptionTotal: 99000, // 継続サポーター全員の月額合計（diet-map 2026-07-28 実測に同期）
  perPerson: 300, // 「あと何人」を計算する1人あたり月額の目安
  note: "概算",
  // 前月の確定実績（今月の数字とは混ぜない）
  prevMonth: {
    // 地方版単独実績ではないため、label でその旨を明記する（社長指示 2026-08-01）
    label: "7月の実績（両マップ共通の運営資金・7/28時点の暫定値）",
    raised: 443589,      // 7/1〜7/28 国会側Stripe実測（返金0）。月末確定値は未確認
    goal: 400000,        // 当時の月間目標（2026年7月までの旧目標）
    pct: 111,            // 443,589 ÷ 400,000（当時の目標を達成）
    shortfall: 0,        // 目標達成のため不足なし
  },
  // 4月以降の累積不足額（7月は達成のため加算なし）
  cumulativeShortfall: 530000,
} as const;

// 今月の応援合計（3区分の合計。達成率・不足額はすべてこれが基準）
export const combinedRaised =
  SUPPORT_STATUS.nationalOneTime +
  SUPPORT_STATUS.localOneTime +
  SUPPORT_STATUS.commonRaised;

export const shortfall = Math.max(0, SUPPORT_STATUS.combinedGoal - combinedRaised);
export const goalReached = combinedRaised >= SUPPORT_STATUS.combinedGoal;
export const pct = Math.min(100, Math.round((combinedRaised / SUPPORT_STATUS.combinedGoal) * 100));
export const remainPct = Math.max(0, 100 - pct);
export const needPeople = Math.round(shortfall / SUPPORT_STATUS.perPerson);
// 合計目標到達時の感謝メッセージ（80万円基準）※到達が近づいたら文言を社長に確認すること
export const achievedMessage =
  "2026年8月は、両マップ合計の月間目標80万円を達成しました。応援してくださった皆さま、ありがとうございました。";
export const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
