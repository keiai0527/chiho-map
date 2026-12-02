import type { Metadata } from "next";

// 旧「くわしい版」トップ（議員検索・日本地図・郵便番号・市一覧など）。
// やさしい版を本番トップ（/）にしたため、従来の詳細トップはここ /detail で見られるようにする。
// 本体は app/page.tsx を再エクスポート（重複実装を避ける）。
export { default } from "../page";

export const metadata: Metadata = {
  title: "くわしい版（議員を検索）",
  description:
    "名前・会派・選挙区・日本地図・郵便番号から、政令指定都市の市議会議員をくわしく検索できます。",
  alternates: { canonical: "/detail" },
};
