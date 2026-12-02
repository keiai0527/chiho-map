/* ─────────────────────────────────────────────────────────────────────────
   くらしの相談ナビ ── 全都市共通の質問分岐データ

   - 8分野は国会議員マップの通常版くらしの相談ナビと同じ：
     子育て・教育費／仕事・収入／介護／生活費・借金／住まい／医療・心の健康
     ／年金・老後／障害・難病。＋「その他・どれにも当てはまらない」。
   - 分岐の深さも通常版を基準にする（分野選択を含め3〜6問）。
     各選択肢は tags で回答を記録し、結果画面（results.ts）は
     「都市データ＋集まったタグ」から優先手順・制度を組み立てる。
     つまり同じ結果ノードでも、回答によって中身が実質的に変わる。
   - 質問は1画面1問。どの選択肢も必ず次の質問（q_）か結果（r_）へつながる
     （scripts/test-soudan.mjs で全経路を機械検査）。
   - DV・虐待・自殺など緊急性のある相談は、この分岐とは別に画面上部の
     「緊急のとき」案内（components/SoudanNavi.tsx）で常時表示する。
   ───────────────────────────────────────────────────────────────────────── */

import type { NodeId, Question } from "./types";

export const START_ID: NodeId = "q_start";

const QUESTIONS: Question[] = [
  {
    id: "q_start",
    title: "いま一番近い悩みはどれですか？",
    hint: "回答は保存されません。どれを選んでも、あとから他の分野も確認できます。",
    choices: [
      { id: "kosodate", label: "子育て・教育費", sub: "保育料・ひとり親・学費", to: "q_kosodate1", tags: ["g_kosodate"] },
      { id: "shigoto", label: "仕事・収入", sub: "失業・パワハラ・給料未払い", to: "q_shigoto1", tags: ["g_shigoto"] },
      { id: "kaigo", label: "介護", sub: "親の介護・費用・仕事との両立", to: "q_kaigo1", tags: ["g_kaigo"] },
      { id: "seikatsuhi", label: "生活費・借金", sub: "生活費が足りない・返済・保険料", to: "q_seikatsuhi1", tags: ["g_seikatsuhi"] },
      { id: "sumai", label: "住まい", sub: "家賃・住むところ", to: "q_sumai1", tags: ["g_sumai"] },
      { id: "iryo", label: "医療・心の健康", sub: "医療費・心のつらさ", to: "q_iryo1", tags: ["g_iryo"] },
      { id: "nenkin", label: "年金・老後", sub: "年金が少ない・保険料が払えない", to: "q_nenkin1", tags: ["g_nenkin"] },
      { id: "shogai", label: "障害・難病", sub: "ご本人・ご家族", to: "q_shogai1", tags: ["g_shogai"] },
      { id: "sonota", label: "その他・どれにも当てはまらない", to: "r_sonota" },
    ],
  },

  /* ── 子育て・教育費（分野選択を含め6問） ── */
  {
    id: "q_kosodate1",
    title: "ひとり親（シングルマザー・シングルファザー）ですか？",
    choices: [
      { id: "yes", label: "はい", to: "q_kosodate2", tags: ["hitorioya"] },
      { id: "no", label: "いいえ", to: "q_kosodate2" },
    ],
  },
  {
    id: "q_kosodate2",
    title: "お子さんの年代にいちばん近いものを教えてください",
    choices: [
      { id: "pre", label: "0〜5歳（未就学）", to: "q_kosodate3", tags: ["age_pre"] },
      { id: "sch", label: "小学生・中学生", to: "q_kosodate3", tags: ["age_sch"] },
      { id: "high", label: "高校生・大学生・専門学校生", to: "q_kosodate3", tags: ["age_high"] },
      { id: "multi", label: "複数の年代にまたがる", to: "q_kosodate3", tags: ["age_pre", "age_sch", "age_high"] },
    ],
  },
  {
    id: "q_kosodate3",
    title: "いまの家計は、正直どのくらい厳しいですか？",
    hint: "多くの制度に所得の条件があるため、お聞きしています",
    choices: [
      { id: "hard", label: "かなり厳しい", sub: "毎月赤字", to: "q_kosodate4", tags: ["kakei_hard"] },
      { id: "mid", label: "やや厳しい", sub: "余裕はない", to: "q_kosodate4", tags: ["kakei_mid"] },
      { id: "ok", label: "ふつう", to: "q_kosodate4" },
    ],
  },
  {
    id: "q_kosodate4",
    title: "お仕事の状況を教えてください",
    choices: [
      { id: "work", label: "働いている", to: "q_kosodate5", tags: ["work_yes"] },
      { id: "hard", label: "働きたいが難しい状況", to: "q_kosodate5", tags: ["work_hard"] },
      { id: "shikaku", label: "資格を取って安定した仕事に就きたい", to: "q_kosodate5", tags: ["work_shikaku"] },
    ],
  },
  {
    id: "q_kosodate5",
    title: "いちばんの負担はどれですか？",
    choices: [
      { id: "hoiku", label: "保育園・幼稚園の費用", to: "r_kosodate", tags: ["fu_hoiku"] },
      { id: "gakuhi", label: "学用品・給食費など学校の費用", to: "r_kosodate", tags: ["fu_gakuhi"] },
      { id: "shingaku", label: "授業料・進学費用", to: "r_kosodate", tags: ["fu_shingaku"] },
      { id: "seikatsu", label: "生活費ぜんぶ", to: "r_kosodate", tags: ["fu_seikatsu"] },
      { id: "sumai", label: "家賃・住まい", to: "r_kosodate", tags: ["fu_sumai"] },
    ],
  },

  /* ── 仕事・収入（3〜4問） ── */
  {
    id: "q_shigoto1",
    title: "いまの状況にいちばん近いものを教えてください",
    choices: [
      { id: "lost", label: "仕事を失った・収入が大きく減った", to: "q_shigoto_koyo", tags: ["job_lost"] },
      { id: "trouble", label: "職場のトラブル", sub: "パワハラ・給料未払い・解雇など", to: "q_shigoto_tbl", tags: ["job_trouble"] },
      { id: "search", label: "働きたいが、仕事が見つからない", to: "q_shushoku_kinkyu", tags: ["job_search"] },
      { id: "mental", label: "心や体がつらくて働けない・休みたい", to: "q_shigoto_mental", tags: ["job_mental"] },
    ],
  },
  {
    id: "q_shigoto_koyo",
    title: "お勤めのとき、給与から「雇用保険料」は引かれていましたか？",
    hint: "引かれていた場合、失業中の生活費を支える給付（基本手当）が受けられる可能性があります",
    choices: [
      { id: "yes", label: "引かれていた", to: "q_shigoto_kinkyu", tags: ["koyo_yes"] },
      { id: "no", label: "引かれていなかった", to: "q_shigoto_kinkyu", tags: ["koyo_no"] },
      { id: "unknown", label: "わからない", to: "q_shigoto_kinkyu", tags: ["koyo_unk"] },
    ],
  },
  {
    id: "q_shigoto_kinkyu",
    title: "生活費の状況を教えてください",
    choices: [
      { id: "now", label: "今すぐ困っている", to: "r_shigoto_shitsugyo", tags: ["kinkyu_now"] },
      { id: "few", label: "数か月なら大丈夫", to: "r_shigoto_shitsugyo", tags: ["kinkyu_few"] },
      { id: "ok", label: "当面は大丈夫", to: "r_shigoto_shitsugyo" },
    ],
  },
  {
    id: "q_shigoto_tbl",
    title: "トラブルの内容にいちばん近いものはどれですか？",
    choices: [
      { id: "hara", label: "パワハラ・いじめを受けている", to: "q_shigoto_zaiseki", tags: ["tbl_hara"] },
      { id: "unpaid", label: "給料・残業代が支払われない", to: "q_shigoto_zaiseki", tags: ["tbl_unpaid"] },
      { id: "kaiko", label: "解雇・雇い止めを言われた", to: "q_shigoto_zaiseki", tags: ["tbl_kaiko"] },
    ],
  },
  {
    id: "q_shigoto_zaiseki",
    title: "いま、会社には在籍していますか？",
    choices: [
      { id: "in", label: "在籍している", sub: "働いている", to: "r_roudou", tags: ["zai_in"] },
      { id: "rest", label: "在籍しているが休んでいる", to: "r_roudou", tags: ["zai_rest"] },
      { id: "out", label: "もう辞めた", to: "r_roudou", tags: ["zai_out"] },
    ],
  },
  {
    id: "q_shushoku_kinkyu",
    title: "生活費の状況を教えてください",
    choices: [
      { id: "now", label: "今すぐ困っている", to: "r_shushoku", tags: ["kinkyu_now"] },
      { id: "few", label: "数か月なら大丈夫", to: "r_shushoku", tags: ["kinkyu_few"] },
      { id: "ok", label: "当面は大丈夫", to: "r_shushoku" },
    ],
  },
  {
    id: "q_shigoto_mental",
    title: "いま、会社には在籍していますか？",
    hint: "会社の健康保険に入っていると、休んだ間の生活費を支える制度（傷病手当金）が使える可能性があるため",
    choices: [
      { id: "rest", label: "在籍している・休みたい", to: "q_shoubyou_status", tags: ["mind_rest", "zai_in"] },
      { id: "out", label: "もう辞めた・働いていない", to: "q_jiritsu_status", tags: ["mind_none", "zai_out"] },
    ],
  },

  /* ── 介護（4〜5問） ── */
  {
    id: "q_kaigo1",
    title: "どなたの介護ですか？",
    choices: [
      { id: "parent", label: "親", to: "q_kaigo2", tags: ["care_parent"] },
      { id: "spouse", label: "配偶者", to: "q_kaigo2", tags: ["care_spouse"] },
      { id: "other", label: "その他の家族", to: "q_kaigo2", tags: ["care_other"] },
    ],
  },
  {
    id: "q_kaigo2",
    title: "介護される方は、要介護認定を受けていますか？",
    hint: "介護保険サービスを使うための認定です",
    choices: [
      { id: "yes", label: "受けている", to: "q_kaigo3", tags: ["nintei_yes"] },
      { id: "no", label: "受けていない・これから", to: "q_kaigo3", tags: ["nintei_no"] },
      { id: "unknown", label: "わからない", to: "q_kaigo3", tags: ["nintei_unk"] },
    ],
  },
  {
    id: "q_kaigo3",
    title: "いま、いちばんつらいことはどれですか？",
    choices: [
      { id: "start", label: "何から始めればいいかわからない", to: "r_kaigo", tags: ["kaigo_start"] },
      { id: "cost", label: "介護の費用が重い", to: "r_kaigo", tags: ["kaigo_cost"] },
      { id: "work", label: "仕事と両立できない", to: "q_kaigo4", tags: ["kaigo_work"] },
      { id: "tired", label: "自分の心や体が疲れきっている", to: "r_kaigo", tags: ["kaigo_tired"] },
    ],
  },
  {
    id: "q_kaigo4",
    title: "お仕事は雇われて働いていますか？",
    hint: "雇用保険に入っていると、介護のための休みに給付が出る可能性があるため",
    choices: [
      { id: "emp", label: "会社などに雇われている", to: "r_kaigo", tags: ["emp_yes"] },
      { id: "self", label: "自営業・フリーランス", to: "r_kaigo", tags: ["emp_no"] },
    ],
  },

  /* ── 生活費・借金（5問） ── */
  {
    id: "q_seikatsuhi1",
    title: "世帯の状況を教えてください",
    choices: [
      { id: "alone", label: "ひとり暮らし", to: "q_seikatsuhi2", tags: ["hh_alone"] },
      { id: "couple", label: "夫婦・パートナーと", to: "q_seikatsuhi2", tags: ["hh_couple"] },
      { id: "child", label: "子どもがいる", to: "q_seikatsuhi2", tags: ["hh_child"] },
      { id: "pension", label: "年金ぐらし", to: "q_seikatsuhi2", tags: ["hh_pension"] },
    ],
  },
  {
    id: "q_seikatsuhi2",
    title: "困っていることにいちばん近いものはどれですか？",
    choices: [
      { id: "low", label: "収入が少なく毎月苦しい", to: "q_seikatsuhi3", tags: ["mk_low"] },
      { id: "temp", label: "一時的にお金が足りない", to: "q_seikatsuhi3", tags: ["mk_temp"] },
      { id: "tax", label: "税金・保険料が払えない", to: "q_seikatsuhi3", tags: ["mk_tax"] },
      { id: "debt", label: "借金の返済が苦しい", to: "q_seikatsuhi3", tags: ["mk_debt"] },
      { id: "rent", label: "家賃も払えなくなりそう", to: "q_seikatsuhi3", tags: ["mk_rent"] },
    ],
  },
  {
    id: "q_seikatsuhi3",
    title: "お仕事の状況を教えてください",
    choices: [
      { id: "work", label: "働いている", to: "q_seikatsuhi4", tags: ["work_yes"] },
      { id: "jobless", label: "失業中・仕事を探している", to: "q_seikatsuhi4", tags: ["work_no"] },
      { id: "cannot", label: "病気などで働けない", to: "q_seikatsuhi4", tags: ["work_cannot"] },
    ],
  },
  {
    id: "q_seikatsuhi4",
    title: "いまの逼迫度はどれくらいですか？",
    choices: [
      { id: "urgent", label: "今月の生活費が足りない", to: "r_seikatsuhi", tags: ["urgent_now"] },
      { id: "chronic", label: "赤字が続いている", to: "r_seikatsuhi", tags: ["urgent_chronic"] },
      { id: "tight", label: "余裕がないが何とかなっている", to: "r_seikatsuhi", tags: ["urgent_tight"] },
    ],
  },

  /* ── 住まい（4問） ── */
  {
    id: "q_sumai1",
    title: "住まいについて、いちばん近いものはどれですか？",
    choices: [
      { id: "rent", label: "家賃が払えない・払えなくなりそう", to: "q_sumai2", tags: ["sm_rent"] },
      { id: "lost", label: "住む場所がない・失いそう", to: "q_sumai2", tags: ["sm_lost"] },
      { id: "search", label: "家賃の安い住まいを探している・入居を断られる", to: "q_sumai2", tags: ["sm_search"] },
    ],
  },
  {
    id: "q_sumai2",
    title: "最近、失業や収入の減少がありましたか？",
    hint: "家賃を支える給付（住居確保給付金）の主な条件に関わるため",
    choices: [
      { id: "yes", label: "あった", to: "q_sumai3", tags: ["dec_yes"] },
      { id: "no", label: "ない", sub: "もともと苦しい", to: "q_sumai3" },
    ],
  },
  {
    id: "q_sumai3",
    title: "どのくらい急いでいますか？",
    choices: [
      { id: "now", label: "今週にも住まいを失いそう・すでに失った", to: "r_sumai", tags: ["sm_now"] },
      { id: "soon", label: "1〜2か月の余裕はある", to: "r_sumai", tags: ["sm_soon"] },
      { id: "ok", label: "当面は住み続けられる", to: "r_sumai" },
    ],
  },

  /* ── 医療・心の健康（3〜4問） ── */
  {
    id: "q_iryo1",
    title: "どちらが近いですか？",
    choices: [
      { id: "body", label: "体の病気・けが", to: "q_iryo2", tags: ["md_body"] },
      { id: "mind", label: "心のつらさ", to: "q_iryo_mind1", tags: ["md_mind"] },
      { id: "both", label: "両方", to: "q_iryo2", tags: ["md_body", "md_mind"] },
    ],
  },
  {
    id: "q_iryo2",
    title: "いまの状況を教えてください",
    choices: [
      { id: "kayoi", label: "通院している", to: "q_iryo3", tags: ["st_kayoi"] },
      { id: "nyuin", label: "入院・手術の予定がある", to: "q_iryo3", tags: ["st_nyuin"] },
      { id: "notgo", label: "お金が心配で病院に行けていない", to: "q_iryo3", tags: ["st_notgo"] },
    ],
  },
  {
    id: "q_iryo3",
    title: "健康保険はどちらに入っていますか？",
    choices: [
      { id: "shaho", label: "会社の健康保険", to: "r_iryo_body", tags: ["ins_shaho"] },
      { id: "kokuho", label: "国民健康保険", to: "r_iryo_body", tags: ["ins_kokuho"] },
      { id: "unknown", label: "わからない", to: "r_iryo_body", tags: ["ins_unk"] },
    ],
  },
  {
    id: "q_iryo_mind1",
    title: "いま、お仕事はどうしていますか？",
    hint: "会社の健康保険に入っていると、休んだ間の生活費を支える制度（傷病手当金）が使える可能性があるため",
    choices: [
      { id: "rest", label: "休んでいる・休みたい", to: "q_shoubyou_status", tags: ["mind_rest"] },
      { id: "ok", label: "働けている", to: "q_jiritsu_status", tags: ["mind_ok"] },
      { id: "none", label: "働いていない", to: "q_jiritsu_status", tags: ["mind_none"] },
    ],
  },
  {
    id: "q_shoubyou_status",
    title: "傷病手当金について、いまの状況はどれですか？",
    hint: "会社の健康保険に入っている方が、病気やけがで働けず給与を受けられないときの生活保障です",
    choices: [
      { id: "receiving", label: "受給している", to: "q_jiritsu_status", tags: ["shoubyou_receiving"] },
      { id: "applying", label: "申請している途中", to: "q_jiritsu_status", tags: ["shoubyou_applying"] },
      { id: "not_applied", label: "まだ申請していない", to: "q_jiritsu_status", tags: ["shoubyou_not_applied"] },
      { id: "unknown", label: "制度を知らなかった・わからない", to: "q_jiritsu_status", tags: ["shoubyou_unknown"] },
    ],
  },
  {
    id: "q_jiritsu_status",
    title: "自立支援医療（精神通院医療）について、いまの状況はどれですか？",
    hint: "心の治療で継続して通院するときの医療費負担を軽くする制度です",
    choices: [
      { id: "receiving", label: "利用している", to: "r_kokoro", tags: ["jiritsu_receiving"] },
      { id: "applying", label: "申請している途中", to: "r_kokoro", tags: ["jiritsu_applying"] },
      { id: "not_applied", label: "まだ申請していない", to: "r_kokoro", tags: ["jiritsu_not_applied"] },
      { id: "unknown", label: "制度を知らなかった・わからない", to: "r_kokoro", tags: ["jiritsu_unknown"] },
    ],
  },

  /* ── 年金・老後（3問） ── */
  {
    id: "q_nenkin1",
    title: "いまの状況にいちばん近いものはどれですか？",
    choices: [
      { id: "low", label: "年金だけでは生活が苦しい", to: "q_nenkin2", tags: ["nk_low"] },
      { id: "pay", label: "年金保険料が払えない", to: "q_nenkin2", tags: ["nk_pay"] },
      { id: "izoku", label: "家族が亡くなった", sub: "遺族年金のこと", to: "q_nenkin2", tags: ["nk_izoku"] },
      { id: "future", label: "将来いくらもらえるか不安", to: "q_nenkin2", tags: ["nk_future"] },
    ],
  },
  {
    id: "q_nenkin2",
    title: "年代を教えてください",
    choices: [
      { id: "senior", label: "65歳以上", to: "r_nenkin", tags: ["age65"] },
      { id: "active", label: "現役世代", sub: "65歳未満", to: "r_nenkin", tags: ["age_active"] },
    ],
  },

  /* ── 障害・難病（4問） ── */
  {
    id: "q_shogai1",
    title: "どなたのことですか？",
    choices: [
      { id: "self", label: "自分のこと", to: "q_shogai2", tags: ["sg_self"] },
      { id: "child", label: "子どものこと", to: "q_shogai2", tags: ["sg_child"] },
      { id: "family", label: "その他の家族のこと", to: "q_shogai2", tags: ["sg_family"] },
    ],
  },
  {
    id: "q_shogai2",
    title: "状況にいちばん近いものを教えてください",
    choices: [
      { id: "shindan", label: "障害の診断・指摘を受けた", to: "q_shogai3", tags: ["sg_shindan"] },
      // 難病の医療費助成・相談は障害者手帳とは別の制度なので、手帳の質問は挟まず結果へ
      { id: "nanbyo", label: "難病と診断された", to: "r_shogai", tags: ["sg_nanbyo"] },
      { id: "shisho", label: "障害があって生活や仕事に困っている", to: "q_shogai3", tags: ["sg_shisho"] },
      { id: "mind", label: "心の病気が長引いている", to: "q_shogai3", tags: ["sg_mind"] },
    ],
  },
  {
    id: "q_shogai3",
    title: "障害者手帳は持っていますか？",
    hint: "手帳がなくても利用できる相談・支援があります。分からなくても大丈夫です",
    choices: [
      { id: "yes", label: "持っている", to: "r_shogai", tags: ["techo_yes"] },
      { id: "no", label: "持っていない", to: "r_shogai", tags: ["techo_no"] },
      { id: "unknown", label: "対象になるか分からない", to: "r_shogai", tags: ["techo_unk"] },
    ],
  },
];

export const QUESTION_MAP: Record<string, Question> = Object.fromEntries(
  QUESTIONS.map((q) => [q.id, q]),
);

/** 結果IDの一覧（results.ts のビルダーと1対1。機械検査で突き合わせる） */
export const RESULT_IDS: NodeId[] = [
  "r_kosodate",
  "r_shigoto_shitsugyo",
  "r_roudou",
  "r_shushoku",
  "r_kokoro",
  "r_kaigo",
  "r_seikatsuhi",
  "r_sumai",
  "r_iryo_body",
  "r_nenkin",
  "r_shogai",
  "r_sonota",
];

/**
 * 現在の質問から結果まで、最大であと何問あるか（進捗バー用）。
 * グラフは小さい木構造なので深さ優先でその場で数える。
 */
export function maxRemainingQuestions(id: NodeId): number {
  if (id.startsWith("r_")) return 0;
  const q = QUESTION_MAP[id];
  if (!q) return 0;
  let max = 0;
  for (const c of q.choices) {
    const rest = c.to.startsWith("q_") ? maxRemainingQuestions(c.to) : 0;
    if (rest > max) max = rest;
  }
  return 1 + max;
}
