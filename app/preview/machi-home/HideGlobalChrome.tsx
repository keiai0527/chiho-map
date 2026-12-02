"use client";

import { useEffect } from "react";

/**
 * まち型ページ（全面クレヨンデザイン）の間だけ、共有レイアウト app/layout.tsx の
 * グローバルsky色ヘッダー/フッターを body クラスで隠す。scoped・アンマウントで確実に戻す。
 * CSS 側の実体は crayon.tsx の CRAYON_CSS（body.machi-fullpage > header/footer）。
 */
export default function HideGlobalChrome() {
  useEffect(() => {
    document.body.classList.add("machi-fullpage");
    return () => document.body.classList.remove("machi-fullpage");
  }, []);
  return null;
}
