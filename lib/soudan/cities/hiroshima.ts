// 広島市 くらしの相談ナビ 窓口データ
// 出典：各窓口の url（広島市 の公式ページ等）。全URLを curl で実測し HTTP 200 とタイトルを確認済み。
// 電話番号・受付時間は各公式ページ記載の転記。変更される場合があるため、掲載ページで最新を確認のこと。
import type { CitySoudanData } from "../types";

export const hiroshima: CitySoudanData = {
  cityId: "hiroshima",
  cityName: "広島市",
  verifiedAt: "2026-08-08",
  windows: {
    cityTop: {
      name: "広島市コールセンター「おしえてコールひろしま」",
      tel: "082-504-0822",
      url: "https://www.city.hiroshima.lg.jp/facility/yakusho/1031723.html",
      urlLabel: "広島市役所",
      note: "市役所代表は082-245-2111（開庁 平日8時30分～17時15分）。",
    },
    jiritsu: {
      name: "広島市くらしサポートセンター",
      url: "https://www.city.hiroshima.lg.jp/living/fukushi-kaigo/1021239/1021955.html",
      urlLabel: "広島市くらしサポートセンター",
      note: "生活困窮者自立支援法に基づく相談機関。各区に窓口あり（中区 082-545-8388 ほか）。住居確保給付金を含む生活困窮の相談先。",
    },
    seikatsuhogo: {
      name: "生活保護の相談・申請（各区厚生部生活課＝福祉事務所）",
      tel: "082-504-2138",
      telLabel: "健康福祉局保護自立支援課 082-504-2138",
      hours: "平日 8時30分から17時15分まで",
      url: "https://www.city.hiroshima.lg.jp/living/fukushi-kaigo/1021239/1021949.html",
      urlLabel: "生活保護制度｜広島市",
      note: "相談・申請はお住まいの区の厚生部生活課（福祉事務所）へ。",
    },
    kokoro: {
      name: "広島市精神保健福祉センター（精神保健福祉相談）",
      tel: "082-245-7731",
      hours: "平日 8時30分～17時",
      url: "https://www.city.hiroshima.lg.jp/living/kenkou/1021217/1006072/1003245.html",
      urlLabel: "精神保健福祉相談（広島市精神保健福祉センター）",
      note: "電話相談・面接相談（面接は予約制・無料）。匿名相談可。",
    },
    mentalMedical: {
      name: "自立支援医療（精神通院医療）の申請（各区福祉課 障害福祉係）",
      url: "https://www.city.hiroshima.lg.jp/living/kenkou/1021217/1013533.html",
      urlLabel: "自立支援医療（精神通院医療）／広島市",
      note: "住所地の区の福祉課障害福祉係で受付。郵送申請も案内されています。",
    },
    kodomo: {
      name: "広島市児童相談所",
      tel: "082-263-0694",
      hours: "平日 8時30分～17時15分",
      url: "https://www.city.hiroshima.lg.jp/living/kosodate/1021253/1025913/1025967/1003515.html",
      urlLabel: "児童相談所｜広島市",
      note: "虐待の通報・相談は24時間電話受付。",
    },
    dv: {
      name: "広島市配偶者暴力相談支援センター",
      tel: "082-504-2412",
      telLabel: "082-504-2412（女性相談員による相談）",
      hours: "平日 10時00分～17時00分",
      url: "https://www.city.hiroshima.lg.jp/shisei/danjo/1021876/1003444.html",
      urlLabel: "配偶者暴力相談支援センター｜広島市",
      note: "休日DV電話相談は082-252-5578（土日祝 10時～17時）。",
    },
    consumer: {
      name: "広島市消費生活センター",
      tel: "082-225-3300",
      telLabel: "082-225-3300（消費生活相談専用）",
      hours: "10時00分～18時00分（休館日：火曜・日曜・祝日・年末年始）",
      url: "https://www.city.hiroshima.lg.jp/living/soudan/1006026/1003215.html",
      urlLabel: "広島市消費生活センターのご案内",
      note: "来所・電話・メールで相談可。",
    },
    kourei: {
      name: "広島市地域包括支援センター（高齢者の総合相談窓口）",
      tel: "082-504-2648",
      telLabel: "地域包括ケア推進課 082-504-2648",
      url: "https://www.city.hiroshima.lg.jp/site/koureisha/792.html",
      urlLabel: "広島市地域包括支援センター",
      note: "市内41か所。お住まいの中学校区ごとに担当センターが決まる。",
    },
    kokuho: {
      name: "国民健康保険料の減免（各区役所保険年金課）",
      url: "https://www.city.hiroshima.lg.jp/living/hoken-nenkin/1021143/1025566/1003465.html",
      urlLabel: "保険料の減免｜広島市",
      note: "災害・失業等で納付が困難な場合は区役所保険年金課へ（中区 082-504-2555 ほか）。",
    },
    shogai: {
      name: "広島市障害者基幹相談支援センター（各区）",
      hours: "平日 8時30分から17時15分まで",
      url: "https://www.city.hiroshima.lg.jp/living/fukushi-kaigo/1014921/1006099/1029774/1029775/1014338.html",
      urlLabel: "障害のある方とそのご家族の身近な相談窓口｜広島市",
      note: "年齢や障害の種類、手帳の有無を問わず無料で相談可。各区に窓口あり（中区 082-298-5575 ほか）。",
    },
    nanbyo: {
      name: "難病対策センターひろしま",
      tel: "082-252-3777",
      telLabel: "難病相談室 082-252-3777",
      hours: "平日 10時00分～正午、13時00分～16時00分",
      url: "https://www.city.hiroshima.lg.jp/faq/seikatsushien/1001577/1028084/1002141.html",
      urlLabel: "難病について相談できる機関はありますか。｜広島市",
      note: "広島大学病院 臨床管理棟1階。専門相談は予約制。",
    },
  },
};
