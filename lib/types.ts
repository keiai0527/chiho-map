/**
 * 地方議員マップ 型定義
 *
 * 重要: partyId（政党）と parliamentaryGroupId（会派）は別フィールド。
 * 公式名簿の「政党」列は実は会派を指していることが多いので、最初から分離する。
 */

export type CityId =
  | "osaka"
  | "kyoto"
  | "nagoya"
  | "yokohama"
  | "fukuoka"
  | "sapporo"
  | "kobe"
  | "kawasaki"
  | "saitama"
  | "hiroshima"
  | "sendai";

export type PartyId =
  | "ldp" // 自由民主党
  | "cdp" // 立憲民主党
  | "dpp" // 国民民主党
  | "ishin" // 日本維新の会
  | "komei" // 公明党
  | "jcp" // 日本共産党
  | "reiwa" // れいわ新選組
  | "sansei" // 参政党
  | "sdp" // 社会民主党
  | "nhk" // NHKから国民を守る党系
  | "genzei" // 減税日本（名古屋ローカル）
  | "regional" // その他地域政党
  | "coalition" // 複数政党の合同会派（特定政党に寄せず「合同会派」と表示）
  | "unknown" // 政党未確認（会派名からは各議員の所属政党を断定できない場合。推測で政党を割り当てない）
  | "independent"; // 無所属

export interface Party {
  id: PartyId;
  name: string;
  shortName: string;
  color: string; // Tailwindに合うhex
}

/**
 * 会派（市議会内の議員グループ）
 * 政党とは別物。例: 大阪市会の「自民市民」は自民党+市民クラブの合同会派
 */
export interface ParliamentaryGroup {
  id: string; // 例: "osaka-ishin", "nagoya-genzei"
  cityId: CityId;
  name: string;
  shortName: string;
  /** この会派を構成する政党（複数あり得る） */
  partyIds: PartyId[];
}

/**
 * データの信頼度
 * - verified: 公式情報と照合済、本人発信等で確認済
 * - partial: 一部のフィールドが暫定（混合会派の partyId、推定ふりがな等）
 * - estimated: 多くが推定（β初版段階）
 */
export type DataConfidence = "verified" | "partial" | "estimated";

/**
 * 政策・提案の「その後」を表すステータス。
 * 議会での提案・質問が、実際にどうなったかを横並びで可視化するための区分。
 * 運営者の主観評価ではなく、議事録・採決結果・市公式発表など一次ソースで確認できる事実のみで付与する。
 */
export type PolicyStatus =
  // ── 議員の行為（質問しただけ等。過剰主張を避けるための弱い区分）──
  | "questioned"    // 質疑・質問・確認した（市の対応を確認した等。提案とは断定しない）
  | "requested"     // 要望した
  | "raised"        // 議題化・意見表明・問題提起した
  // ── 議案・陳情の結果（一次ソース＝議事録/採決結果/公式資料で確認できる場合のみ）──
  | "proposed"      // 提案した（条例案・予算案等を正式に提出した場合）
  | "under_review"  // 審議中・継続審査（採決で確認できる場合のみ）
  | "passed"        // 可決・採択された（議会の議決で確認できる場合のみ）
  | "implemented"   // 実行された（予算化・施策として実施を一次ソースで確認できる場合のみ）
  | "rejected"      // 否決・不採択された（議決で確認できる場合のみ）
  | "not_implemented" // 提案されたが実行に至っていない（一次ソースで確認できる場合のみ）
  | "unknown";      // その後が未確認（要調査）

/**
 * 議員の主張・政策の一項目（本人発信ベース）
 * 偏向回避のため、出典URL必須・本人の公式発信から引用または要約のみ
 */
export interface PolicyItem {
  /** カテゴリ（例: "教育・子育て", "防災", "産業"） */
  category: string;
  /** 短いタイトル（例: "保育所増設", "地下鉄延伸"） */
  title: string;
  /** 主張・政策の説明（本人発信からの要約、運営者の評価は含めない） */
  description: string;
  /** 出典URL（本人公式・市議会議事録・党公式等） */
  sourceUrl?: string;

  // ── 「実行されたのか／されてないのか」を追える深掘り枠 ──
  /** 提案・発言の時期（ISO date or 「2024-03-15」）。議事録の年月日 */
  proposedAt?: string;
  /** その後の状況（提案/審議中/可決/実行済/否決/未実行/未確認） */
  status?: PolicyStatus;
  /** その後の経過の事実説明（一次ソースで確認できた事実のみ。解釈・評価は入れない） */
  outcome?: string;
  /** その後（status/outcome）の根拠となる一次ソースURL */
  outcomeSourceUrl?: string;

  // ── 初心者向け：「だから何？」を消すための補助説明（任意・運営者が中立にかみ砕く） ──
  /** この発言をざっくり言うと（専門用語を避けた一文。事実の範囲内で言い換える） */
  plainSummary?: string;
  /** このテーマが生活にどう関係するか（一般論として暮らしとの接点を示す。特定の評価はしない） */
  lifeRelevance?: string;
}

/**
 * 本人発言・議会質問の1項目
 * 本人の議会質問・本会議発言・本人公式SNS投稿・本人ブログの直接引用のみ。
 * 実績・役職・経歴は CareerMilestone に分けること。
 * 第三者解説・要約・評価は入れない。
 * 出典URLは運用ルールで必須（型では既存互換のため optional）。
 */
export interface NotableQuote {
  /** 発言日（ISO date or 「2024-03-15」）。実績の時期は CareerMilestone へ */
  date: string;
  /** 発言内容（出典通りに引用 or 本人発信の要約のみ。実績・役職は不可） */
  content: string;
  /** 出典タイプ（例: "市議会本会議質問", "本人ブログ", "X投稿"） */
  source: string;
  /** 出典URL（運用上は必須） */
  sourceUrl?: string;
  /** 補足コンテクスト（任意） */
  context?: string;
}

/**
 * 経歴・役職の1項目（公式資料で確認できる事実のみ）
 * 「6期」「平成24年5月30日〜平成25年5月30日」など原文表現を label に入れる。
 * 出典URL + 確認日必須。解釈・要約・政治的背景説明は加えない。
 */
export interface CareerMilestone {
  /** 短い見出し（例: "西成区：6期", "第108代大阪市会議長", "略歴", "役職・委員会"） */
  label?: string;
  /** 公式資料の記載をそのまま引用または事実のみ（解釈を加えない） */
  content: string;
  /** 出典名（例: "大阪市会公式 歴代議長・副議長一覧"） */
  source: string;
  /** 出典URL（必須） */
  sourceUrl: string;
  /** 確認日 ISO date "YYYY-MM-DD" */
  verifiedAt: string;
}

/**
 * 公式プロフィール・一次情報の出典リンク
 * 議員ページ末尾「出典・確認情報」セクションに表示。
 * news（報道・第三者記事）は意図的に除外、一次情報のみ。
 */
export type OfficialSourceKind =
  | "council_official"      // 議会公式
  | "party_official"         // 政党公式
  | "election_committee"     // 選挙管理委員会
  | "personal_official"      // 本人公式サイト
  | "government_official";   // 自治体公式

export interface OfficialSource {
  kind: OfficialSourceKind;
  label: string;
  url: string;
  verifiedAt: string;
}

export interface Member {
  /** 一意ID: `${cityId}-${slug}` 例: "osaka-yamada-taro" */
  id: string;
  cityId: CityId;
  name: string;
  nameKana?: string;
  /** 政党所属（無所属なら "independent"） */
  partyId: PartyId;
  /** 所属会派ID（必ず存在。会派に所属しない議員は cityId + "-independent" などのダミー会派） */
  parliamentaryGroupId: string;
  /** 選挙区（市議会の場合は「区」が選挙区になることが多い） */
  electoralDistrict: string;
  /** 当選回数 */
  termsServed?: number;
  photoUrl?: string;

  // ── 公式リンク（追加予定枠を含む）──
  /** 市議会公式の議員プロフィールページURL */
  officialProfileUrl?: string;
  /** 議員個人サイト/事務所サイト */
  websiteUrl?: string;
  /** X (Twitter) URL */
  twitterUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;

  // ── 活動・政策（追加予定枠）──
  /** 所属委員会名（公式情報から取得） */
  committees?: string[];
  /** 過去の発言・質問記録の入口URL（市議会公式の議事録検索等） */
  speechRecordUrl?: string;
  /** 議案賛否記録URL（将来枠：市議会公式の本会議採決結果等） */
  voteRecordUrl?: string;
  /** 政策タグ（運営者が公式発言から付与する分類） */
  policyTags?: string[];

  // ── プロフィール・経歴 ──
  /** 生年月日（ISO date or 「1972-08-15」形式） */
  birthDate?: string;
  /** 出身地（例: 「大阪府大阪市」「北海道札幌市東区」） */
  birthPlace?: string;
  /** 学歴リスト（時系列降順 or 最終学歴のみ） */
  education?: string[];
  /** 職歴リスト（議員以前の主要キャリア） */
  career?: string[];
  /** 経歴・略歴の自然文（150〜500字程度、出典のある事実のみ） */
  biography?: string;

  // ── 主張・政策（深掘り） ──
  /** 主要政策・主張のリスト（本人発信に基づく） */
  keyPolicies?: PolicyItem[];

  // ── 発言・実績 ──
  /** 本人発言・議会質問の記録（直接引用のみ。実績は careerMilestones へ） */
  notableQuotes?: NotableQuote[];

  // ── 経歴・役職（構造化）──
  /** 経歴・役職・委員会・議長就任等の構造化記録（出典URL + 確認日必須） */
  careerMilestones?: CareerMilestone[];

  // ── 公式プロフィール出典 ──
  /** 一次情報の出典リンク集（議会公式・政党公式・選管・本人公式・自治体公式のみ） */
  officialSources?: OfficialSource[];

  // ── データ品質（追加予定枠）──
  /** データ信頼度 */
  dataConfidence?: DataConfidence;
  /** 暫定情報を含むかのフラグ（合同会派の partyId、推定ふりがな等） */
  hasProvisionalData?: boolean;
  /** 最終確認日（ISO date）。空なら未確認 */
  lastVerifiedAt?: string;

  /** データ取得元と取得日 */
  source: {
    url: string;
    fetchedAt: string; // ISO date
  };
}

/**
 * 手動補正: スクレイピングで上書きされない議員データ補正
 * 国会議員マップで効いている仕組みを最初から導入
 */
export interface MemberOverride {
  id: string; // Member.id
  fields: Partial<Omit<Member, "id" | "cityId">>;
  reason: string;
  appliedAt: string; // ISO date
}
