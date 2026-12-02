// 神戸市 くらしの相談ナビ 窓口データ
// 出典：各窓口の url（神戸市 の公式ページ等）。全URLを curl で実測し HTTP 200 とタイトルを確認済み。
// 電話番号・受付時間は各公式ページ記載の転記。変更される場合があるため、掲載ページで最新を確認のこと。
import type { CitySoudanData } from "../types";

export const kobe: CitySoudanData = {
  cityId: "kobe",
  cityName: "神戸市",
  verifiedAt: "2026-08-08",
  windows: {
    cityTop: {
      name: "神戸市お問い合わせセンター",
      tel: "078-333-3330",
      telLabel: "0570-083-330 または 078-333-3330",
      hours: "オペレーター対応：毎日8時～21時（年中無休）",
      url: "https://www.city.kobe.lg.jp/contact/",
      urlLabel: "神戸市：お問い合わせ",
      note: "総合コールセンターと代表電話を統合した窓口。",
    },
    jiritsu: {
      name: "くらし支援窓口（各区役所保健福祉部等）",
      url: "https://www.city.kobe.lg.jp/a38463/kenko/chiikifukushi/sekatsukonkyusha/gaiyou.html",
      urlLabel: "生活にお困りの方への相談窓口",
      note: "生活困窮者自立相談支援の窓口。住居確保給付金の相談先でもある。電話は区ごとに異なる（例：中央 078-335-7511）。",
    },
    seikatsuhogo: {
      name: "生活保護の相談・申請（各区保健福祉部等）",
      url: "https://www.city.kobe.lg.jp/a49925/kenko/chiikifukushi/care/111.html",
      urlLabel: "生活保護のあらまし",
      note: "申請はお住まいの区の福祉事務所（区役所保健福祉部等）へ。電話は区ごとに異なる。",
    },
    kokoro: {
      name: "神戸市こころといのちの電話相談（神戸市精神保健福祉センター）",
      tel: "078-371-1855",
      telLabel: "078-371-1855（神戸市民専用ダイヤル）",
      hours: "月曜～金曜 10時30分～18時30分（祝日・年末年始を除く）",
      url: "https://www.city.kobe.lg.jp/a37430/kenko/health/kokoro/life/soudann/index.html",
      urlLabel: "悩みごと相談窓口（神戸市精神保健福祉センター）",
    },
    mentalMedical: {
      name: "自立支援医療（精神通院医療）の申請（区役所・支所 保健福祉課）",
      url: "https://www.city.kobe.lg.jp/a37430/jiritushienniryou/tetudukiannnai.html",
      urlLabel: "自立支援医療の手続き／神戸市",
      note: "住所地の区役所・支所で受付。一部の手続きは電子申請の案内があります。",
    },
    kodomo: {
      name: "神戸市こども家庭センター（児童相談所）",
      tel: "078-599-7300",
      hours: "月～金曜 8時45分～17時30分",
      url: "https://www.city.kobe.lg.jp/a46945/kosodate/sodan/center/index.html",
      urlLabel: "神戸市こども家庭センター",
      note: "18歳未満の子どもに関する相談を無料で受付。虐待の通告は189（24時間）も利用可。",
    },
    dv: {
      name: "神戸市配偶者暴力相談支援センター（女性のためのDV相談室）",
      tel: "078-382-0037",
      hours: "毎日 9時～17時（年末年始を除く）",
      url: "https://www.city.kobe.lg.jp/a86732/kurashi/activate/cooperation/dv/dvmadoguti.html",
      urlLabel: "DV相談窓口のご案内",
      note: "夜間はDV相談＋（0120-279-889・24時間）等の案内あり。",
    },
    consumer: {
      name: "神戸市消費生活センター",
      tel: "078-371-1221",
      telLabel: "平日 078-371-1221／土日祝は188",
      hours: "平日 9時00分～17時00分（祝日・年末年始除く）",
      url: "https://faq.city.kobe.lg.jp/faq/show/622?site_domain=default",
      urlLabel: "消費者トラブルなどの相談窓口（神戸市FAQ）",
      note: "市公式FAQページで電話番号・受付時間を確認。",
    },
    kourei: {
      name: "あんしんすこやかセンター（地域包括支援センター）",
      url: "https://www.city.kobe.lg.jp/a46210/kenko/fukushi/carenet/ansuko-center/index.html",
      urlLabel: "あんしんすこやかセンター（地域包括支援センター）",
      note: "高齢者の総合相談窓口。概ね中学校区に1か所。お住まいの地域の担当センターへ。",
    },
    kokuho: {
      name: "国民健康保険・後期高齢者医療コールセンター",
      tel: "078-381-7726",
      hours: "平日 8時45分～17時15分",
      url: "https://www.city.kobe.lg.jp/a52670/kurashi/support/insurance/index.html",
      urlLabel: "国民健康保険（神戸市）",
      note: "減免・納付相談など個別の相談は住所地の区役所・支所の国保窓口へ。",
    },
    shogai: {
      name: "神戸市障害者相談支援センター",
      hours: "月曜～金曜 9時～19時、土日祝 9時～17時（センターにより異なる）",
      url: "https://www.city.kobe.lg.jp/a95295/kenko/handicap/soudan/thiikiseikatu.html",
      urlLabel: "神戸市障害者相談支援センター",
      note: "市内各区18ヶ所に設置。地域担当センターへ直接電話する方式（例：ひがしなだ 078-431-5003）。",
    },
    nanbyo: {
      name: "神戸市難病相談支援センター",
      tel: "078-382-6600",
      hours: "9時～12時、13時～16時30分（土日祝・年末年始を除く）",
      url: "https://www.city.kobe.lg.jp/a00685/kenko/health/promotion/intractable/consultationcenter.html",
      urlLabel: "神戸市難病相談支援センター",
      note: "神戸大学医学部附属病院内。療養相談・就労相談・患者会支援に対応。",
    },
    shurou: {
      name: "就労相談窓口（KOBE JOB PORT掲載の各窓口）",
      url: "https://www.city.kobe.lg.jp/life/livelihood/kobejobport/kyushoku/sagasu_soudan.html",
      urlLabel: "KOBE JOB PORT 仕事を探す・就職相談",
      note: "市のポータルで各就労相談窓口を案内。生活困窮者の就労相談は各区くらし支援窓口でも対応。",
    },
  },
};
