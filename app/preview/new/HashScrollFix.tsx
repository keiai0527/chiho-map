"use client";

import { useEffect } from "react";

/* ページ内アンカー（#themes / #cities）のスクロールを確実にする。
   Next.js の <Link href="#x"> はハッシュが変わらないと無反応になるため、
   a[href^="#"] のクリックを横取りして必ず対象セクションへスクロールさせる。
   対象セクションは scroll-margin-top を持つので固定ヘッダーに隠れない。 */
export default function HashScrollFix() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const a = target?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") || "";
      const id = decodeURIComponent(href.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ block: "start" });
      try { history.replaceState(null, "", href); } catch { /* noop */ }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
