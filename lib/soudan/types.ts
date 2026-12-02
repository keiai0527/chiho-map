/* ─────────────────────────────────────────────────────────────────────────
   くらしの相談ナビ（全都市共通）── 型定義

   設計方針（diet-map の熊本相談ナビの構造を一般化）
   - 質問・選択肢・分岐は「全都市共通のデータ」(flow.ts) として持つ。
   - 窓口名・電話番号・URLなど都市ごとに違う部分だけ cities/<cityId>.ts に分離。
   - 結果画面は「共通テンプレート＋都市データ注入」(results.ts) で組み立てる。
   - 行き先のIDは接頭辞で種類が決まる：`q_` = 質問 ／ `r_` = 結果。
     どの選択肢も必ず次の質問か結果を持ち、行き止まりを作らない
     （scripts/test-soudan.mjs で機械検査）。
   - 掲載する窓口・電話番号・URLは、市・国などの公式ページで実測確認できたものだけ。
   - 受給資格は断定しない。「対象になる可能性があります」「最終確認は窓口で」を必ず添える。
   ───────────────────────────────────────────────────────────────────────── */

export type NodeId = string; // "q_..." = 質問 / "r_..." = 結果

/** 都市別データの窓口1件（電話・URLは公式ページで実測確認済みのもののみ） */
export type CityWindow = {
  /** 窓口の正式名称（例「札幌市生活就労支援センター ステップ」） */
  name: string;
  /** tel: リンク用（ハイフン付き）。電話が無い窓口では省略 */
  tel?: string;
  /** 画面に出す電話表記（ページ記載どおり）。tel と同じなら省略可 */
  telLabel?: string;
  /** 受付時間（公式ページに記載があるときだけ） */
  hours?: string;
  /** 確認した公式ページURL */
  url: string;
  /** 公式ページ名（リンクラベル） */
  urlLabel: string;
  /** 補足（「各区役所に窓口があります」等） */
  note?: string;
};

/** 都市別データで必須になる窓口の種類 */
export type CityWindowKey =
  | "cityTop" // 市の総合案内・代表電話
  | "jiritsu" // 生活困窮者自立相談支援（住居確保給付金の相談先を兼ねることが多い）
  | "seikatsuhogo" // 生活保護の相談・申請の案内
  | "kokoro" // こころの健康相談（精神保健福祉センター）
  | "mentalMedical" // 自立支援医療（精神通院医療）の申請窓口・公式手続
  | "kodomo" // 子育て・子どもの相談
  | "dv" // 配偶者からの暴力（DV）相談
  | "consumer" // 消費生活センター
  | "kourei" // 高齢者の相談（地域包括支援センター）
  | "kokuho" // 国民健康保険料の減免・納付相談
  | "shogai" // 障害のある方の相談（基幹相談支援センター等）
  | "nanbyo"; // 難病の相談（難病相談支援センター等。県設置の場合あり）

/** 任意の窓口（無い市もある） */
export type CityWindowOptionalKey = "shurou"; // 市の就労支援窓口

export type CitySoudanData = {
  cityId: string;
  cityName: string;
  /** 掲載URL・電話を最後に実測確認した日（確認したときだけ更新する） */
  verifiedAt: string;
  windows: Record<CityWindowKey, CityWindow> &
    Partial<Record<CityWindowOptionalKey, CityWindow>>;
};

/** 全国共通の窓口・制度リンク（national.ts の台帳） */
export type NationalSource = {
  label: string;
  url: string;
  /** 実測確認した日（未確認のURLは台帳に載せない） */
  verifiedAt: string;
};

export type Contact = {
  name: string;
  tel?: string;
  telLabel?: string;
  hours?: string;
  note?: string;
};

/** 結果カードに載せる制度・支援1件 */
export type SupportItem = {
  name: string;
  /** やさしい説明（断定しない表現） */
  summary: string;
  /** 申請や利用の手順を具体的に案内できる制度だけに付ける */
  guide?: {
    /** 申請・利用すると何が変わるか */
    effect: string;
    /** 主な申請先。保険者・自治体で異なる場合はその旨を書く */
    applicationWindow: string;
    steps: string[];
    documents: string[];
    afterApplying: string[];
    /** 回答した現在の段階に合わせた、次にすること */
    currentStatus?: {
      label: string;
      actions: string[];
    };
    cautions?: string[];
  };
};

export type SourceLinkItem = {
  label: string;
  url: string;
  verifiedAt: string;
};

export type ResultNext = {
  label: string;
  to: NodeId;
};

/** 結果画面のデータ（都市データを注入して results.ts で組み立てる） */
export type Result = {
  id: NodeId;
  title: string;
  lead: string;
  /** まず行うこと（優先順） */
  firstSteps: string[];
  /** 利用できる可能性がある制度・支援 */
  supports: SupportItem[];
  /** 注意点（期限・断定回避の但し書きなど） */
  cautions: string[];
  /** 電話・相談窓口（必ず1件以上） */
  contacts: Contact[];
  /** 公式ページ（実測確認済みURLのみ） */
  sources: SourceLinkItem[];
  /** 次に確認する支援 */
  next: ResultNext[];
};

export type Choice = {
  id: string;
  label: string;
  sub?: string;
  to: NodeId;
  /**
   * この選択肢を選んだときに記録するタグ。
   * 結果画面は「都市データ＋集まったタグ」から組み立てるため、
   * 同じ結果ノードでも回答によって優先手順・制度・窓口が変わる。
   */
  tags?: string[];
};

export type Question = {
  id: NodeId;
  title: string;
  hint?: string;
  choices: Choice[];
};

export function isResultId(id: NodeId): boolean {
  return id.startsWith("r_");
}

/** 全ページ共通の但し書き（断定を避けるための固定文言） */
export const DISCLAIMER =
  "ここで案内しているのは「対象になる可能性がある」制度・窓口です。受けられるかどうかの最終確認は、必ず市や窓口で行ってください。";
