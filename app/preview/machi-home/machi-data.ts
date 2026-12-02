/* ──────────────────────────────────────────────────────────────────────────
   まち型ナビゲーション 共有データ（まち型トップ／機能ランディングで共用）
   国会議員マップ（島型 island-data.ts）の姉妹版。3層ナビ：
     まちトップ → /preview/machi-home/{key}（やさしい解説ランディング） → 実機能ページ
   ・色/形/文言は handoff の Design Tokens 準拠。
   ・リンク先はすべて実在する本番ページに固定。
   ────────────────────────────────────────────────────────────────────────── */

export const HERO_IMAGE = "/images/machi-home.png";
export const MACHI_TOP = "/preview/machi-home";
export const sub = (key: string) => `/preview/machi-home/${key}`;

/* 各機能の「本物の行き先」（実在ルート） */
export const REAL = {
  detail: "/detail", // くわしく議員を検索（地図・郵便番号・全市）
  themes: "/themes", // 暮らしのテーマ一覧
  theme: (slug: string) => `/themes/${slug}`, // テーマ個別
  about: "/about", // 中立性・運営方針
  hajimete: "/hajimete", // はじめての方へ
  support: "/support", // 運営を応援する
  city: (slug: string) => `/${slug}`, // 市の議員一覧
  contact: "/correction", // お問い合わせ（訂正依頼フォーム）
  kokkai: "https://kokkaimap.jp", // 姉妹サイト（国会議員マップ）
} as const;

export const COLORS = {
  red: "#D94F3D",
  blue: "#2B5EA7",
  green: "#3E8E5C", // 地方版アクセント
  yellow: "#E2A93B",
  pink: "#E58A8A",
} as const;

/* ヒーロー淡色（ページヒーロー帯の背景）。色ごとの薄い地色。 */
export const TINT: Record<string, string> = {
  "#D94F3D": "#F9E3DF",
  "#2B5EA7": "#E1EAF6",
  "#3E8E5C": "#E3F0E8",
  "#E2A93B": "#FAEFD2",
  "#E58A8A": "#FBE7E5",
};

export type Spot = {
  id: string;
  key?: string; // 遷移先ランディング key（無い場合は外部リンク）
  x: number;
  y: number;
  w: number;
  h: number;
  pad?: { t?: number; r?: number; b?: number; l?: number };
  glyph: string;
  color: string;
  label: string;
  desc: string;
  href?: string; // 外部リンク等・key が無いとき
  ext?: boolean;
  noCard?: boolean; // 「できること」カードに出さない
};

/* まちの10スポット（座標・pad は本番イラスト 1881×836 に対する%。目視調整済み） */
export const SPOTS: Spot[] = [
  { id: "postal", key: "postal", x: 6, y: 39, w: 14.5, h: 24, glyph: "〒", color: COLORS.red, label: "郵便番号から探す", desc: "郵便番号で、あなたの街の議員が分かります" },
  { id: "bosai", key: "bosai", x: 23, y: 30, w: 14.5, h: 32, glyph: "防", color: COLORS.blue, label: "テーマ: 防災", desc: "避難所・災害対策など防災の議論を見る" },
  { id: "about", key: "about", x: 39.5, y: 12, w: 23, h: 50, pad: { t: 0.06, b: 0.06 }, glyph: "方", color: COLORS.green, label: "中立性・運営方針", desc: "広告なし・政党マネーなしの4原則" },
  { id: "kanko", key: "kanko", x: 65.5, y: 31, w: 28.5, h: 32, pad: { l: 0.06, r: 0.06 }, glyph: "商", color: COLORS.yellow, label: "テーマ: 観光・商店街", desc: "にぎわいづくり・商店街支援の議論を見る" },
  { id: "cities", key: "cities", x: 1, y: 68, w: 20, h: 28, pad: { b: 0.05 }, glyph: "市", color: COLORS.green, label: "お住まいの市から探す", desc: "全国11市に対応。自分の街の議員を見る" },
  { id: "school", key: "school", x: 22, y: 63, w: 17.5, h: 32, pad: { b: 0.05 }, glyph: "学", color: COLORS.blue, label: "テーマ: 学校・教育", desc: "学校・教育をめぐる議論を見る" },
  { id: "kosodate", key: "kosodate", x: 42, y: 64, w: 20, h: 32, pad: { b: 0.05 }, glyph: "子", color: COLORS.pink, label: "テーマ: 子育て", desc: "公園・保育園など子育て支援の議論を見る" },
  { id: "hajimete", key: "hajimete", x: 63.5, y: 63, w: 11.5, h: 32, pad: { b: 0.05 }, glyph: "初", color: COLORS.yellow, label: "はじめての方へ", desc: "地方議員って何をする人？やさしく解説" },
  { id: "detail", key: "detail", x: 75.5, y: 63, w: 23, h: 32, pad: { b: 0.05 }, glyph: "検", color: COLORS.red, label: "くわしく議員を検索", desc: "名前・会派・選挙区・地図から探せるデータ版" },
  { id: "kokkai", x: 4, y: 5, w: 22, h: 27, pad: { b: 0.05 }, glyph: "国", color: COLORS.blue, label: "国会議員マップへ", desc: "姉妹サイト・国会の島へわたる", href: REAL.kokkai, ext: true, noCard: true },
];

/* デスクトップ上部ナビ（4件） */
export const NAV_LINKS = [
  { label: "市から探す", key: "cities" },
  { label: "暮らしのテーマ", key: "bosai" },
  { label: "はじめての方へ", key: "hajimete" },
  { label: "議員を検索", key: "detail" },
];

export type MenuLink = { label: string; href: string };

/* ── 機能ランディング（共通シェル）のデータ ─────────────────────────────
   widget: "postal"=実郵便番号検索を埋め込み / "cities"=11市一覧
   form:   実在ページへ ?q= 等で遷移する GET フォーム
   ctas:   本物の機能への導線（内部リンク・同タブ）。primary/secondary/tertiary
   items:  説明カード（静的。href があればリンク）
   chips:  タグ（href に実在ページ）
   ──────────────────────────────────────────────────────────────────────── */
export type CTA = { label: string; href: string; kind?: "primary" | "secondary" | "tertiary" };
export type Item = { title: string; meta: string; desc: string; href?: string };
export type Chip = { label: string; href: string };
export type PageDef = {
  glyph: string;
  color: string;
  label: string; // 関連チップ用の短い名前
  title: string;
  lead: string;
  note?: string;
  widget?: "postal" | "cities";
  chips?: Chip[];
  items?: Item[];
  ctas?: CTA[];
};

// テーマランディングを組み立てる小ヘルパー（防災/観光/学校/子育て で共通）
function themePage(
  glyph: string,
  color: string,
  short: string,
  title: string,
  lead: string,
  slug: string,
): PageDef {
  return {
    glyph,
    color,
    label: short,
    title,
    lead,
    note: "※ 特定の政党・候補者をすすめる機能ではありません。市議会での発言・議論をもとに、テーマに関連する情報を中立的に整理しています。",
    ctas: [
      { label: `「${short}」の議論を見る`, href: REAL.theme(slug), kind: "primary" },
      { label: "ほかの暮らしのテーマも見る", href: REAL.themes, kind: "secondary" },
    ],
  };
}

export const PAGES: Record<string, PageDef> = {
  postal: {
    glyph: "〒", color: COLORS.red, label: "郵便番号から探す", title: "郵便番号から、あなたの街の議員を探す",
    lead: "お住まいの郵便番号を入れると、あなたの市・区が分かり、その地域の市議会議員の一覧へ進めます。ハイフンあり・なしどちらでもOK、数字7桁だけで大丈夫です。",
    widget: "postal",
    ctas: [{ label: "名前・会派・地図からも探す（くわしい版）", href: REAL.detail, kind: "secondary" }],
  },
  cities: {
    glyph: "市", color: COLORS.green, label: "市から探す", title: "お住まいの市から探す",
    lead: "いまは全国11の市に対応しています（β版）。お住まいの市を選ぶと、その市議会の議員一覧が見られます。順次ひろげていきます。",
    widget: "cities",
    ctas: [{ label: "郵便番号から探す", href: sub("postal"), kind: "secondary" }],
  },
  detail: {
    glyph: "検", color: COLORS.red, label: "くわしく検索", title: "くわしく議員を検索する（データ版）",
    lead: "名前・ふりがな・会派・選挙区・日本地図・郵便番号から、市議会議員をくわしく検索できます。所属会派や選挙区でしぼり込みもできます。",
    items: [
      { title: "名前・会派・選挙区で検索", meta: "しぼり込み", desc: "氏名やふりがな、所属会派、選挙区（区）でしぼり込んで探せます" },
      { title: "日本地図から選ぶ", meta: "地図", desc: "対応11市を地図から選んで、その市の議員一覧へ進めます" },
      { title: "郵便番号から選挙区へ", meta: "郵便番号", desc: "郵便番号で、あなたの住む区の議員へまっすぐたどり着けます" },
    ],
    ctas: [{ label: "くわしい検索ページを開く", href: REAL.detail, kind: "primary" }],
  },
  about: {
    glyph: "方", color: COLORS.green, label: "運営方針", title: "中立性・運営方針",
    lead: "地方議員マップは、広告なし・政党マネーなしで運営している個人運営の非公式情報サイト（β版）です。大切にしている4つの原則があります。",
    items: [
      { title: "出典を確認できる情報を重視します", meta: "中立性", desc: "各市議会の公式名簿・公式会議録など、一次情報をたどれる情報を扱います" },
      { title: "投票・不投票の呼びかけはしません", meta: "中立性", desc: "特定の議員・政党への賛否を促すことはありません" },
      { title: "特定の政党・候補者をすすめません", meta: "中立性", desc: "見える化はしますが、評価やおすすめはしません" },
      { title: "暫定情報は暫定と明記します", meta: "透明性", desc: "合同会派の政党表示・ふりがな・当選回数などに暫定を含む場合は明示します" },
    ],
    ctas: [{ label: "運営方針をくわしく読む", href: REAL.about, kind: "primary" }],
  },
  hajimete: {
    glyph: "初", color: COLORS.yellow, label: "はじめての方へ", title: "はじめての方へ — 地方議員って何をする人？",
    lead: "市議会や地方議員の役割を、やさしい言葉で解説します。「市長とのちがい」「会派って何？」など、はじめての方が気になることをまとめました。",
    items: [
      { title: "市議会議員とは", meta: "きほん", desc: "わたしたちの暮らしに近いことを話し合い、決めている人たちです" },
      { title: "市長とのちがい", meta: "やくわり", desc: "市長は「実行する人」、議員は「チェックし、決める人」。役割がちがいます" },
      { title: "政党と会派のちがい", meta: "ことば", desc: "会派は市議会の中のグループ。政党とはイコールではありません" },
    ],
    ctas: [{ label: "はじめての方へをくわしく読む", href: REAL.hajimete, kind: "primary" }],
  },
  bosai: themePage("防", COLORS.blue, "防災", "テーマ: 防災", "地震・水害・避難所・災害対策など、防災をめぐって市議会でどんな議論がされているかを中立的に整理して見られます。むずかしい言葉が分からなくても大丈夫。", "bosai"),
  kanko: themePage("商", COLORS.yellow, "観光・商店街", "テーマ: 観光・商店街", "まちのにぎわいづくり、商店街支援、観光振興について、市議会でどんな議論がされているかを中立的に整理して見られます。", "kanko"),
  school: themePage("学", COLORS.blue, "学校・教育", "テーマ: 学校・教育", "学校・教育・いじめ対策など、子どもの学びをめぐって市議会でどんな議論がされているかを中立的に整理して見られます。", "education"),
  kosodate: themePage("子", COLORS.pink, "子育て", "テーマ: 子育て", "公園・保育園・子育て支援など、子育てをめぐって市議会でどんな議論がされているかを中立的に整理して見られます。", "kosodate"),
};

export const PAGE_KEYS = Object.keys(PAGES);

/* 市カードの並び＝地理順（北→南）。ユーザーは自分の街を地理感覚で探すため（デザイン指定）。 */
export const GEO_ORDER = [
  "sapporo", "sendai", "saitama", "kawasaki", "yokohama",
  "nagoya", "kyoto", "osaka", "kobe", "hiroshima", "fukuoka",
];
