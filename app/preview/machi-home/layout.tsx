import { zenMaru } from "./machi-font";
import HideGlobalChrome from "./HideGlobalChrome";
import { CRAYON_CSS } from "./crayon";

/**
 * まち型ページ（トップ /preview/machi-home と 機能ランディング /preview/machi-home/[key]）共通シェル。
 * ・Zen Maru Gothic を next/font でセルフホスト適用（zenMaru.className）
 * ・共有クレヨンCSS（sp-*）を注入し、機能ランディングで再利用
 * ・全面デザインのため、このルート配下の間だけ共有レイアウトのグローバルchromeを隠す
 */
export default function MachiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={zenMaru.className}>
      <HideGlobalChrome />
      <style dangerouslySetInnerHTML={{ __html: CRAYON_CSS }} />
      {children}
    </div>
  );
}
