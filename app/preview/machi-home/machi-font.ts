import { Zen_Maru_Gothic } from "next/font/google";

/* まち型トップ／機能ページ専用フォント。handoff 指定の Zen Maru Gothic を
   next/font でビルド時セルフホスト（実行時に外部 CDN へ取りに行かない）。
   日本語グリフは重いため preload は無効化し、表示は swap（本文が先に出る）。
   国会議員マップ（島型）の island-font.ts と同一構成で姉妹サイトのトーンを揃える。 */
export const zenMaru = Zen_Maru_Gothic({
  weight: ["500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  fallback: ["Hiragino Maru Gothic ProN", "sans-serif"],
});
