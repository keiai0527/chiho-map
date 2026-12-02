"use client";

import { useEffect, useState } from "react";

type Mode = "easy" | "detail";

/**
 * 議員ページの「やさしく見る／くわしく見る」切り替え。
 * - 既定は easy（やさしく見る）。初心者がまず要点だけ見られるようにする。
 * - 状態は <html data-giin-mode> 属性で表し、CSS で詳細セクション(.giin-detail-only)の表示/非表示を制御。
 * - 選択は localStorage に保存し、ページ遷移後も維持。
 * - チラつき防止のため、ページ側に描画前インラインスクリプトを入れて detail を先に反映する。
 */
export function GiinViewModeToggle() {
  const [mode, setMode] = useState<Mode>("easy");

  // マウント時に保存値・現在のhtml属性から状態を復元
  useEffect(() => {
    const current =
      document.documentElement.getAttribute("data-giin-mode") === "detail"
        ? "detail"
        : "easy";
    setMode(current);
  }, []);

  const apply = (next: Mode) => {
    setMode(next);
    if (next === "detail") {
      document.documentElement.setAttribute("data-giin-mode", "detail");
    } else {
      document.documentElement.removeAttribute("data-giin-mode");
    }
    try {
      localStorage.setItem("giinViewMode", next);
    } catch {
      // localStorage 不可環境は無視（表示は属性で動く）
    }
  };

  return (
    <div className="mb-6 flex items-center gap-2">
      <span className="text-xs text-slate-500">表示：</span>
      <div className="inline-flex rounded-full border border-sky-200 bg-white p-0.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => apply("easy")}
          aria-pressed={mode === "easy"}
          className={
            mode === "easy"
              ? "rounded-full bg-sky-600 px-3 py-1.5 text-white"
              : "rounded-full px-3 py-1.5 text-slate-600 hover:text-sky-700"
          }
        >
          やさしく見る
        </button>
        <button
          type="button"
          onClick={() => apply("detail")}
          aria-pressed={mode === "detail"}
          className={
            mode === "detail"
              ? "rounded-full bg-sky-600 px-3 py-1.5 text-white"
              : "rounded-full px-3 py-1.5 text-slate-600 hover:text-sky-700"
          }
        >
          くわしく見る
        </button>
      </div>
    </div>
  );
}
