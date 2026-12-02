"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type Item = { t: string; d: string; href: string; external?: boolean; icon: React.ReactNode };

const ICON = {
  themes: (
    <>
      <circle cx="7.5" cy="7.5" r="3.2" />
      <rect x="13.5" y="4.3" width="6.5" height="6.5" rx="1.6" />
      <path d="M4.5 14.5h6.5v6H4.5zM14 17.5h6M17 14.5v6" />
    </>
  ),
  pin: <path d="M12 21c4.5-4.2 7-7.5 7-11a7 7 0 1 0-14 0c0 3.5 2.5 6.8 7 11Z" />,
  book: (
    <>
      <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3h13v18H5.5A1.5 1.5 0 0 1 4 19.5Z" />
      <path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H18M8 8h7M8 12h5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.2l7 2.6v5.4c0 4.4-3 7.6-7 9.6-4-2-7-5.2-7-9.6V5.8Z" />
      <path d="M9 12l2.2 2.2L15.5 10" />
    </>
  ),
  heart: <path d="M12 20s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7-2.4c0 5.1-7 9.4-7 9.4Z" />,
  kokkai: (
    <>
      <path d="M4 19 L9 9 L14 14 L20 5" /><circle cx="20" cy="5" r="0.5" fill="currentColor" />
    </>
  ),
};

function Ic({ d, size = 20 }: { d: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

const ITEMS: Item[] = [
  { t: "テーマから探す",       d: "保育・防災・道路など暮らしのテーマ", href: "#themes",    icon: ICON.themes },
  { t: "お住まいの市から探す", d: "政令指定都市11市",                   href: "#cities",    icon: ICON.pin   },
  { t: "はじめての方へ",       d: "地方議員って何をする人？",           href: "/hajimete",  icon: ICON.book  },
  { t: "中立性を守るために",   d: "運営方針",                           href: "/about",     icon: ICON.shield },
  { t: "運営を応援する",       d: "応援金（500円〜）",                   href: "/support",   icon: ICON.heart  },
  { t: "国会議員マップ",       d: "国会議員・採決データを見る",         href: "https://kokkaimap.jp", external: true, icon: ICON.kokkai },
];

export default function ChihoDrawer() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
      };
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button className="km-hdr-menu" onClick={() => setOpen(true)} aria-label="メニューを開く">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth={1.7} strokeLinecap="round" aria-hidden="true">
          <path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17" />
        </svg>
      </button>

      <div className={"km-drawer-wrap" + (open ? " is-open" : "")} aria-hidden={!open}
           style={{ pointerEvents: open ? "auto" : "none" }}>
        <div className="km-drawer-scrim" onClick={() => setOpen(false)}
             style={{ opacity: open ? 1 : 0 }} />
        <nav className="km-drawer" style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}>
          <div className="km-drawer-top">
            <span className="km-drawer-title">メニュー</span>
            <button className="km-drawer-x" onClick={() => setOpen(false)} aria-label="閉じる">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth={1.7} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <ul className="km-drawer-list">
            {ITEMS.map((it) => (
              <li key={it.t}>
                <Link href={it.href} onClick={() => setOpen(false)}
                      {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                  <span className="km-drawer-ic"><Ic d={it.icon} /></span>
                  <span className="km-drawer-lab"><b>{it.t}</b><i>{it.d}</i></span>
                  <svg className="km-drawer-chev" width="18" height="18" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="km-drawer-detail" href="/detail" onClick={() => setOpen(false)}>
            くわしい地方議員マップ（データ版）
          </Link>
          <p className="km-drawer-note">広告なし・政党マネーなしで運営しています</p>
        </nav>
      </div>
    </>
  );
}
