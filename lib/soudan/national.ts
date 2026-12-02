/* ─────────────────────────────────────────────────────────────────────────
   くらしの相談ナビ ── 全国共通の公式リンク台帳・共通ホットライン

   絶対ルール：
   - この台帳以外のURLを制度案内に使わない。
   - 掲載URLはすべて curl で実際に取得し、HTTP 200 とページタイトルを
     確認したもののみ（verifiedAt に確認日を記録。未確認の日付は書かない）。
   - 金額・受給可否は断定しない。「〜の可能性があります」で止める。
   ───────────────────────────────────────────────────────────────────────── */

import type { Contact, NationalSource } from "./types";

/** 公式リンクを最後に全件検証した日 */
export const NATIONAL_LINKS_VERIFIED = "2026-08-08";

export const NATIONAL_SOURCES = {
  hogo: {
    label: "厚生労働省：生活保護制度",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/seikatsuhogo/seikatuhogo/index.html",
    verifiedAt: "2026-08-08",
  },
  konkyu: {
    label: "厚生労働省：生活困窮者自立支援制度",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000059425.html",
    verifiedAt: "2026-08-08",
  },
  jukyo: {
    label: "厚生労働省：住居確保給付金（制度概要）",
    url: "https://corona-support.mhlw.go.jp/jukyokakuhokyufukin/index.html",
    verifiedAt: "2026-08-08",
  },
  seifuku: {
    label: "厚生労働省：生活福祉資金貸付制度",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/seikatsuhogo/seikatsu-fukushi-shikin1/index.html",
    verifiedAt: "2026-08-08",
  },
  shakyo: {
    label: "全国社会福祉協議会：福祉の貸付制度",
    url: "https://www.shakyo.or.jp/guide/shikin/index.html",
    verifiedAt: "2026-08-08",
  },
  rodo: {
    label: "厚生労働省：総合労働相談コーナーのご案内",
    url: "https://www.mhlw.go.jp/general/seido/chihou/kaiketu/soudan.html",
    verifiedAt: "2026-08-08",
  },
  hw: {
    label: "ハローワーク インターネットサービス",
    url: "https://www.hellowork.mhlw.go.jp/",
    verifiedAt: "2026-08-08",
  },
  koyou: {
    label: "ハローワーク：雇用保険手続きのご案内",
    url: "https://www.hellowork.mhlw.go.jp/insurance/insurance_guide.html",
    verifiedAt: "2026-08-08",
  },
  hou: {
    label: "法テラス（日本司法支援センター）",
    url: "https://www.houterasu.or.jp/",
    verifiedAt: "2026-08-08",
  },
  kokoro: {
    label: "厚生労働省：まもろうよ こころ（相談窓口のまとめ）",
    url: "https://www.mhlw.go.jp/mamorouyokokoro/",
    verifiedAt: "2026-08-08",
  },
  yorisoi: {
    label: "よりそいホットライン（24時間・通話料無料）",
    url: "https://www.since2011.net/yorisoi/",
    verifiedAt: "2026-08-08",
  },
  inochi: {
    label: "いのちの電話",
    url: "https://www.inochinodenwa.org/",
    verifiedAt: "2026-08-08",
  },
  hotline188: {
    label: "消費者庁：消費者ホットライン188",
    url: "https://www.caa.go.jp/policies/policy/local_cooperation/local_consumer_administration/hotline/",
    verifiedAt: "2026-08-08",
  },
  dvnavi: {
    label: "内閣府：DV相談について（DV相談ナビ #8008）",
    url: "https://www.gender.go.jp/policy/no_violence/dv_navi/index.html",
    verifiedAt: "2026-08-08",
  },
  dvplus: {
    label: "内閣府：DV相談プラス（24時間電話・チャット相談）",
    url: "https://soudanplus.jp/",
    verifiedAt: "2026-08-08",
  },
  cfa189: {
    label: "こども家庭庁：児童虐待防止対策（児童相談所虐待対応ダイヤル189）",
    url: "https://www.cfa.go.jp/policies/jidougyakutai",
    verifiedAt: "2026-08-08",
  },
  jidoteate: {
    label: "こども家庭庁：児童手当制度のご案内",
    url: "https://www.cfa.go.jp/policies/kokoseido/jidouteate/annai",
    verifiedAt: "2026-08-08",
  },
  fuyoteate: {
    label: "こども家庭庁：児童扶養手当について",
    url: "https://www.cfa.go.jp/policies/hitori-oya/fuyou-teate",
    verifiedAt: "2026-08-08",
  },
  shugaku: {
    label: "文部科学省：就学援助制度について",
    url: "https://www.mext.go.jp/a_menu/shotou/career/05010502/017.htm",
    verifiedAt: "2026-08-08",
  },
  mushoka: {
    label: "文部科学省：高校生等への修学支援",
    url: "https://www.mext.go.jp/a_menu/shotou/mushouka/index.htm",
    verifiedAt: "2026-08-08",
  },
  jasso: {
    label: "日本学生支援機構（JASSO）：奨学金",
    url: "https://www.jasso.go.jp/",
    verifiedAt: "2026-08-08",
  },
  kenpoShoubyou: {
    label: "協会けんぽ：傷病手当金（給付と手続き）",
    url: "https://www.kyoukaikenpo.or.jp/benefit/injury_and_sickness_allowance/",
    verifiedAt: "2026-08-08",
  },
  kenpoShoubyouForm: {
    label: "協会けんぽ：健康保険傷病手当金支給申請書",
    url: "https://www.kyoukaikenpo.or.jp/application_form/benefit/001/",
    verifiedAt: "2026-08-08",
  },
  kogaku: {
    label: "厚生労働省：高額療養費制度を利用される皆さまへ",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryouhoken/juuyou/kougakuiryou/index.html",
    verifiedAt: "2026-08-08",
  },
  nenkin: {
    label: "日本年金機構",
    url: "https://www.nenkin.go.jp/",
    verifiedAt: "2026-08-08",
  },
  nenkinmenjo: {
    label: "日本年金機構：国民年金保険料の免除制度・納付猶予制度",
    url: "https://www.nenkin.go.jp/service/kokunen/menjo/20150428.html",
    verifiedAt: "2026-08-08",
  },
  nenkindial: {
    label: "日本年金機構：電話での年金相談窓口（ねんきんダイヤル）",
    url: "https://www.nenkin.go.jp/section/tel/index.html",
    verifiedAt: "2026-08-08",
  },
  kyufukin: {
    label: "厚生労働省：年金生活者支援給付金制度 特設サイト",
    url: "https://www.mhlw.go.jp/nenkinkyuufukin/",
    verifiedAt: "2026-08-08",
  },
  nenkinnet: {
    label: "日本年金機構：ねんきんネット",
    url: "https://www.nenkin.go.jp/n_net/",
    verifiedAt: "2026-08-08",
  },
  kaigo: {
    label: "厚生労働省：介護保険制度の概要",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/kaigo_koureisha/gaiyo/index.html",
    verifiedAt: "2026-08-08",
  },
  kaigoryoritsu: {
    label: "厚生労働省：仕事と介護の両立 〜介護離職を防ぐために〜",
    url: "https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/koyou_roudou/koyoukintou/ryouritsu/index.html",
    verifiedAt: "2026-08-08",
  },
  nanbyou: {
    label: "難病情報センター",
    url: "https://www.nanbyou.or.jp/",
    verifiedAt: "2026-08-08",
  },
} as const satisfies Record<string, NationalSource>;

export type NationalSourceKey = keyof typeof NATIONAL_SOURCES;

/* ─────────────────────────────────────────────────────────────────────────
   全国共通のホットライン（結果画面・緊急案内で使う連絡先）
   電話番号は上の台帳の各公式ページに記載されているもの。
   ───────────────────────────────────────────────────────────────────────── */

/** 緊急のとき（画面上部に常時表示する連絡先） */
export const EMERGENCY_CONTACTS: Contact[] = [
  {
    name: "警察（事件・暴力の危険があるとき）",
    tel: "110",
    telLabel: "110",
    hours: "24時間",
    note: "いますぐ危険があるときは、ためらわず電話してください。",
  },
  {
    name: "救急・消防",
    tel: "119",
    telLabel: "119",
    hours: "24時間",
    note: "急病・大けが・火事のとき。",
  },
  {
    name: "児童相談所 虐待対応ダイヤル",
    tel: "189",
    telLabel: "189（いちはやく）",
    hours: "24時間・通話料無料",
    note: "子どもへの虐待かもと思ったら（連絡は匿名でできます）。",
  },
  {
    name: "DV相談プラス",
    tel: "0120-279-889",
    telLabel: "0120-279-889",
    hours: "24時間・通話料無料",
    note: "配偶者・パートナーからの暴力の相談（チャット・メールも可）。",
  },
  {
    name: "よりそいホットライン",
    tel: "0120-279-338",
    telLabel: "0120-279-338",
    hours: "24時間・通話料無料",
    note: "どんな悩みでも。死にたいほどつらいときも、まず電話を。",
  },
];

/** 全国共通の相談先（結果画面で都市窓口とあわせて使う） */
export const NATIONAL_CONTACTS = {
  yorisoi: {
    name: "よりそいホットライン",
    tel: "0120-279-338",
    hours: "24時間・通話料無料",
    note: "どんな悩みでも相談できる国の補助事業の窓口。",
  },
  inochi: {
    name: "いのちの電話",
    tel: "0570-783-556",
    telLabel: "ナビダイヤル 0570-783-556",
    hours: "10時〜22時（フリーダイヤル0120-783-556は毎日16時〜21時など）",
    note: "つらい気持ちをそのまま話せる民間の相談窓口。",
  },
  dvnavi: {
    name: "DV相談ナビ",
    // 「#」付き短縮番号は tel: リンクで正しく発信できない端末があるため、
    // リンクにせず番号の表示のみとする（#9110 も同様）
    telLabel: "#8008（はれれば）",
    note: "スマートフォン等から「#8008」をダイヤルすると、最寄りの配偶者暴力相談支援センターにつながります。",
  },
  hotline188: {
    name: "消費者ホットライン",
    tel: "188",
    telLabel: "188（いやや）",
    note: "最寄りの消費生活相談窓口につながります。",
  },
  keisatsu9110: {
    name: "警察相談専用電話",
    telLabel: "#9110",
    note: "緊急ではない犯罪被害・トラブルの相談（最寄りの警察本部につながります）。",
  },
  nenkindial: {
    name: "ねんきんダイヤル",
    tel: "0570-05-1165",
    telLabel: "0570-05-1165（ナビダイヤル）",
    note: "年金の一般的な相談（日本年金機構）。",
  },
  kokorodial: {
    name: "こころの健康相談統一ダイヤル",
    tel: "0570-064-556",
    telLabel: "0570-064-556（おこなおう まもろうよ こころ）",
    note: "お住まいの地域の公的な相談機関につながります。",
  },
} as const satisfies Record<string, Contact>;
