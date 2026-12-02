"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// スマホ用ハンバーガーメニュー（国会議員マップと同じ作り）。機能（リンク）が増えても
// 横並びが破綻しないよう、md 未満では ☰ をタップして右からメニューを開く。md 以上では
// layout 側の横並びナビが表示され、こちらは非表示（md:hidden）。
const NAV_GROUPS: {
  heading: string;
  links: { href: string; label: string; external?: boolean }[];
}[] = [
  {
    // 姉妹サイト「国会議員マップ」への導線（外部サイト）。両マップを行き来できるように。
    heading: "ほかのマップ",
    links: [
      {
        href: "https://kokkaimap.jp",
        label: "国会議員マップ",
        external: true,
      },
    ],
  },
  {
    heading: "さがす・くらべる",
    links: [
      { href: "/", label: "議員を探す" },
      { href: "/themes", label: "テーマから探す" },
    ],
  },
  {
    heading: "このサイトについて",
    links: [
      { href: "/hajimete", label: "はじめての方へ" },
      { href: "/about", label: "このサイトについて" },
    ],
  },
  {
    heading: "応援する",
    links: [{ href: "/support", label: "♥ サイトを応援する" }],
  },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);

  // メニューを開いている間は背面のスクロールを止める
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "メニューを閉じる" : "メニューを開く"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-9 h-9 rounded-md border border-border text-primary hover:bg-background"
      >
        <span className="text-xl leading-none" aria-hidden>
          {open ? "✕" : "☰"}
        </span>
      </button>

      {open && (
        <>
          {/* 背景の覆い（タップで閉じる） */}
          <div
            className="fixed inset-0 z-40 bg-black/30"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          {/* 右から出るメニュー */}
          <nav
            aria-label="メニュー"
            className="fixed top-0 right-0 z-50 h-full w-72 max-w-[82%] bg-surface border-l border-border shadow-xl p-5 overflow-y-auto flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-primary">メニュー</span>
              <button
                type="button"
                aria-label="メニューを閉じる"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-primary hover:bg-background"
              >
                <span className="text-lg leading-none" aria-hidden>
                  ✕
                </span>
              </button>
            </div>

            {NAV_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-1">
                <p className="text-[11px] font-bold text-muted-foreground px-2">
                  {group.heading}
                </p>
                {group.links.map((l) =>
                  l.external ? (
                    // 外部サイト（国会議員マップ）は別タブで開く
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className="block py-2.5 px-2 rounded text-sm text-primary hover:bg-background"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className="block py-2.5 px-2 rounded text-sm text-primary hover:bg-background"
                    >
                      {l.label}
                    </Link>
                  ),
                )}
              </div>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
