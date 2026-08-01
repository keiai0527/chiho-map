import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import HashScrollFix from "./HashScrollFix";
import { CountUp } from "./CountUp";
import ThemeIcon from "./ThemeIcon";
import ChihoDrawer from "./ChihoDrawer";
import { getAllMembers, getCities } from "@/lib/data";
import { LIFE_THEMES } from "@/lib/themes";
import { SUPPORT_STATUS as MONTHLY, combinedRaised, shortfall, pct, yen } from "@/lib/support-status";

/* ──────────────────────────────────────────────────────────────────────────
   /preview/new — 地方議員マップ「やさしい版」トップ（確認用プレビュー）
   ・国会議員マップ（diet-map）のやさしいデザインを移植し、地方版に合わせて中身を差し替え。
   ・地方版は投票データが無いため「投票マッチング診断」は載せない。
     主役は「テーマから探す」「市から探す」。
   ・共通ヘッダー/フッターは app/layout.tsx が付けるため、ここでは本体のみ（独自ヘッダーなし）。
   ・スタイルは .km- 接頭辞で名前空間化。
   ・本番トップ（/）はまだ変更しない。確認 OK 後に切替予定（noindex）。
   ────────────────────────────────────────────────────────────────────────── */

export const metadata: Metadata = {
  title: { absolute: "地方議員マップ｜あなたの街の議員を知る" },
  description:
    "テーマや市から、あなたの街の地方議員をやさしく探せます。広告なし・政党マネーなしの非営利情報サイト（β）。",
  // 本番トップ「/」は /preview/machi-home へ切替済み。旧やさしい版は /preview/new に残すが
  // 正規URL「/」を主張しない＆重複インデックスを避けるため noindex にする。
  alternates: { canonical: "/preview/new" },
  robots: { index: false, follow: false },
};

const CSS = `
.km-easy{
  --ink:#1b2b3b; --ink-2:#465a6c; --ink-3:#778799;
  --line:#e6ecf2;
  --surface:#fff; --surface-soft:#f4f7fa;
  --accent:#16708a; --accent-2:#34a0bd; --accent-pale:#e6f3f7; --accent-soft:#bfe1ea;
  --alert:#c5352f; --alert-ink:#8a2a25; --alert-pale:#fcebea; --alert-line:#f1c9c6;
  --r:16px; --r-lg:20px;
  --shadow:0 1px 2px rgba(27,43,59,.05), 0 8px 24px rgba(27,43,59,.06);
  --shadow-card:0 1px 2px rgba(27,43,59,.04), 0 4px 14px rgba(27,43,59,.05);
  background:var(--surface);
  font-family:"Noto Sans JP", system-ui, sans-serif;
  color:var(--ink); -webkit-font-smoothing:antialiased;
  display:flex; justify-content:center; padding:0;
}
.km-easy *{box-sizing:border-box;}
.km-easy a{color:inherit; text-decoration:none;}

.km-screen{position:relative; width:100%; max-width:540px; font-size:16px; background:var(--surface); overflow:hidden;}

/* ボタン */
.km-btn{display:flex; align-items:center; justify-content:center; gap:9px; height:54px; border-radius:14px; font-weight:700; font-size:.96rem; width:100%; border:1.5px solid transparent; transition:transform .08s; white-space:nowrap;}
.km-btn:active{transform:translateY(1px);}
.km-btn-primary{background:var(--accent); color:#fff; box-shadow:0 6px 16px rgba(22,112,138,.22);}
.km-btn-secondary{background:#fff; color:var(--accent); border-color:var(--accent-soft);}
.km-btn-ghost{background:var(--accent-pale); color:var(--accent);}

/* ヒーロー */
.km-main{padding-bottom:8px;}
.km-hero{padding:26px 20px 28px; text-align:left;}
.km-hero-figure{margin:2px 0 20px; border-radius:18px; box-shadow:0 1px 2px rgba(27,43,59,.04), 0 10px 24px rgba(31,78,121,.07);}
.km-hero-figure svg{width:100%; height:auto; border-radius:18px; display:block;}
.km-hero-figure img{width:100%; height:auto; border-radius:18px; display:block;}
.km-sronly{position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0;}
.km-eyebrow{display:inline-block; font-size:.74rem; font-weight:700; color:var(--accent-2); background:var(--accent-pale); padding:5px 12px; border-radius:999px; letter-spacing:.02em;}
.km-hero-title{font-size:2.05rem; line-height:1.28; font-weight:700; letter-spacing:.01em; margin:16px 0 0; color:var(--ink); text-wrap:balance;}
.km-em{color:var(--accent);}
.km-hero-sub{font-size:.96rem; line-height:1.85; color:var(--ink-2); margin:14px 0 0; text-wrap:pretty;}
.km-trust{list-style:none; display:flex; flex-wrap:wrap; gap:8px 14px; margin:18px 0 0; padding:0;}
.km-trust li{display:flex; align-items:center; gap:6px; font-size:.78rem; font-weight:500; color:var(--ink-2);}
.km-trust-ic{color:var(--accent-2); display:grid; place-items:center;}
.km-hero-cta{display:flex; flex-direction:column; gap:10px; margin-top:22px;}
.km-hero-subcta{display:flex; align-items:center; justify-content:center; gap:6px; font-size:.86rem; font-weight:700; color:var(--accent); padding:6px;}

/* セクション共通 */
.km-sec{padding:24px 20px;}
.km-sec-head{margin-bottom:18px;}
.km-sec-kicker{font-size:.74rem; font-weight:700; color:var(--accent-2); letter-spacing:.04em;}
.km-sec-title{font-size:1.35rem; font-weight:700; margin:6px 0 0; letter-spacing:.01em;}
.km-sec-lead{font-size:.86rem; line-height:1.75; color:var(--ink-2); margin:8px 0 0; text-wrap:pretty;}
.km-sec-more{display:flex; align-items:center; justify-content:center; gap:6px; margin-top:16px; color:var(--accent); font-weight:700; font-size:.88rem;}

/* 動く数字バンド */
.km-stats{margin:0; padding:30px 20px 32px; background:linear-gradient(155deg,#16708a 0%,#125f76 58%,#0e4d61 100%); color:#fff;}
.km-stats-kicker{font-size:.72rem; font-weight:700; letter-spacing:.14em; color:#9bd0de;}
.km-stats-title{font-size:1.4rem; font-weight:700; margin:8px 0 0; letter-spacing:.01em; color:#fff; line-height:1.35;}
.km-stats-grid{display:grid; grid-template-columns:repeat(2,1fr); gap:22px 16px; margin-top:24px;}
.km-stat-num{font-size:2.3rem; font-weight:800; line-height:1; letter-spacing:-.01em; color:#fff;}
.km-stat-label{font-size:.78rem; color:#bfe1ea; margin-top:8px;}
.km-stats-foot{font-size:.7rem; color:#80b3c2; margin-top:24px; line-height:1.7;}

/* テーマ・グリッド */
.km-themes{display:grid; grid-template-columns:1fr 1fr; gap:10px;}
.km-theme{display:flex; gap:11px; align-items:flex-start; background:#fff; border:1px solid var(--line); border-radius:14px; padding:13px 12px; box-shadow:var(--shadow-card); transition:transform .1s;}
.km-theme:active{transform:translateY(1px);}
.km-theme-emoji{font-size:1.55rem; line-height:1.1; flex:none;}
.km-theme-txt{display:flex; flex-direction:column; gap:3px; min-width:0;}
.km-theme-txt b{font-size:.92rem; font-weight:700;}
.km-theme-txt i{font-size:.7rem; font-style:normal; color:var(--ink-3); line-height:1.5;}

/* 市・グリッド */
.km-cities{display:grid; grid-template-columns:1fr 1fr; gap:10px;}
.km-city{display:flex; align-items:center; justify-content:space-between; background:#fff; border:1px solid var(--line); border-radius:14px; padding:15px 16px; box-shadow:var(--shadow-card); transition:transform .1s;}
.km-city:active{transform:translateY(1px);}
.km-city b{font-size:1.02rem; font-weight:700;}
.km-city small{font-size:.72rem; color:var(--ink-3); font-weight:600; margin-left:6px;}
.km-city-chev{color:var(--accent);}

/* 入口カード */
.km-cards{display:flex; flex-direction:column; gap:12px;}
.km-card{position:relative; display:flex; gap:14px; background:#fff; border:1px solid var(--line); border-radius:var(--r); padding:16px; box-shadow:var(--shadow-card); transition:transform .1s;}
.km-card:active{transform:translateY(1px);}
.km-card-ic{flex:none; width:52px; height:52px; border-radius:13px; background:var(--accent-pale); color:var(--accent); display:grid; place-items:center;}
.km-card-body{display:flex; flex-direction:column; gap:5px;}
.km-card-title{font-size:1.02rem; font-weight:700;}
.km-card-desc{font-size:.82rem; line-height:1.7; color:var(--ink-2); text-wrap:pretty;}
.km-card-tag{display:inline-flex; align-items:center; gap:5px; font-size:.74rem; font-weight:700; color:var(--accent); margin-top:3px;}

/* 中立性 */
.km-sec-neutral{padding-top:8px;}
.km-neutral-card{background:linear-gradient(180deg,var(--accent-pale),var(--surface-soft)); border:1px solid var(--accent-soft); border-radius:var(--r-lg); padding:22px 18px;}
.km-neutral-head{display:flex; gap:13px; align-items:flex-start;}
.km-neutral-badge{flex:none; width:44px; height:44px; border-radius:13px; background:#fff; color:var(--accent); display:grid; place-items:center; box-shadow:var(--shadow-card);}
.km-neutral-title{font-size:1.18rem; font-weight:700; margin:2px 0 0;}
.km-neutral-lead{font-size:.82rem; line-height:1.7; color:var(--ink-2); margin:6px 0 0;}
.km-neutral-list{list-style:none; margin:18px 0 0; padding:0; display:flex; flex-direction:column; gap:10px;}
.km-neutral-list li{display:flex; gap:12px; align-items:flex-start; background:rgba(255,255,255,.7); border:1px solid #fff; border-radius:13px; padding:12px 13px;}
.km-neutral-ic{flex:none; color:var(--accent); margin-top:1px;}
.km-neutral-txt{display:flex; flex-direction:column;}
.km-neutral-txt b{font-size:.88rem; font-weight:700; line-height:1.45;}
.km-neutral-txt i{font-size:.76rem; font-style:normal; color:var(--ink-2); line-height:1.6; margin-top:3px;}
.km-neutral-link{display:flex; align-items:center; justify-content:center; gap:6px; margin-top:16px; color:var(--accent); font-weight:700; font-size:.86rem;}

/* 運営支援（国会＋地方を同じチームで運営・実数字を目立たせる） */
.km-sec-fund{padding-top:8px;}
.km-fund-card{background:#fff; border:1px solid var(--line); border-radius:var(--r-lg); padding:20px 18px; box-shadow:var(--shadow-card);}
.km-fund-stats{display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:16px;}
.km-fund-stats4{grid-template-columns:repeat(2,1fr);}
.km-fund-stat{background:#fff; border:1px solid var(--line); border-radius:13px; padding:14px 10px; text-align:center;}
.km-fund-stat i{display:block; font-size:.68rem; font-style:normal; color:var(--ink-3); font-weight:500; margin-bottom:5px;}
.km-fund-stat b{font-size:1.3rem; font-weight:800; color:var(--accent); letter-spacing:-.01em;}
.km-fund-stat b small{font-size:.66rem; font-weight:700; color:var(--ink-2); margin-left:1px;}
.km-fund-stat b.is-raised{color:#1e6cc7;}
.km-fund-stat b.is-alert{color:var(--alert);}
.km-fund-stat b.is-subs{color:#d97706;}
.km-fund-stat b.is-pct{color:#15803d;}
.km-fund-bar{height:14px; border-radius:999px; background:var(--surface-soft); overflow:hidden; border:1px solid var(--line); margin:4px 0;}
.km-fill{display:block; height:100%; border-radius:999px; background:linear-gradient(90deg,var(--accent),var(--accent-2));}
.km-fund-bar-labels{display:flex; justify-content:space-between; align-items:baseline; margin-top:8px; font-size:.74rem; color:var(--ink-3); font-weight:500;}
.km-fund-bar-labels span{white-space:nowrap;}
.km-fund-bar-now{color:#1e6cc7; font-weight:800; font-size:.8rem;}
.km-fund-prev{margin:18px 0 0; padding:11px 14px; border-radius:12px; background:var(--surface-soft); border:1px solid var(--line); font-size:.74rem; color:var(--ink-2); line-height:1.7;}
.km-fund-prev b{display:block; font-weight:700; color:var(--ink-2); margin-bottom:2px;}
.km-fund-cumulative{margin:8px 0 0; font-size:.68rem; color:var(--ink-3); text-align:right;}
.km-fund-cta{display:flex; flex-direction:column; gap:10px; margin-top:18px;}
.km-fund-note{margin:14px 0 0; font-size:.7rem; color:var(--ink-3); line-height:1.7; text-align:center;}

/* TikTok */
.km-tiktok{display:flex; align-items:center; gap:14px; margin:24px 20px 8px; padding:16px 18px; border-radius:var(--r); background:#15161b; color:#fff; box-shadow:var(--shadow-card);}
.km-tiktok:active{transform:translateY(1px);}
.km-tiktok-ic{flex:none; width:54px; height:54px; border-radius:15px; background:#fff; display:grid; place-items:center; box-shadow:0 2px 8px rgba(0,0,0,.3);}
.km-tiktok-txt{display:flex; flex-direction:column; flex:1; min-width:0; line-height:1.3;}
.km-tiktok-txt b{font-size:1rem; font-weight:800; color:#fff;}
.km-tiktok-txt i{font-size:.76rem; font-style:normal; color:#c9ccd6; margin-top:3px;}
.km-tiktok-chev{color:#9aa0ad; flex:none;}

/* ヘッダー */
.km-hdr{position:sticky; top:0; z-index:30; display:flex; align-items:center; justify-content:space-between; padding:12px 16px; background:rgba(255,255,255,.95); border-bottom:1px solid var(--line);}
.km-brand{display:flex; align-items:center; gap:10px;}
.km-brand-mark{width:34px; height:34px; border-radius:10px; background:var(--accent); color:#fff; display:grid; place-items:center; box-shadow:0 2px 6px rgba(22,112,138,.28);}
.km-brand-text{display:flex; flex-direction:column; line-height:1.1;}
.km-brand-name{font-weight:700; font-size:1rem; letter-spacing:.01em;}
.km-brand-sub{font-size:.66rem; color:var(--accent-2); font-weight:500; margin-top:2px;}
.km-hdr-menu{width:42px; height:42px; border:1px solid var(--line); border-radius:11px; background:#fff; color:var(--ink); display:grid; place-items:center;}
.km-hdr-menu:active{background:var(--surface-soft);}

/* ドロワー */
.km-drawer-wrap{position:fixed; inset:0; z-index:60; pointer-events:none;}
.km-drawer-scrim{position:absolute; inset:0; background:rgba(20,33,46,.34); transition:opacity .25s;}
.km-drawer{position:absolute; top:0; right:0; height:100%; width:300px; max-width:84vw; background:#fff; transition:transform .28s cubic-bezier(.4,0,.2,1); display:flex; flex-direction:column; padding:14px; box-shadow:-20px 0 50px rgba(20,33,46,.18); overflow-y:auto;}
.km-drawer-top{display:flex; align-items:center; justify-content:space-between; padding:6px 6px 10px;}
.km-drawer-title{font-weight:700; font-size:.92rem; color:var(--ink-2);}
.km-drawer-x{width:38px; height:38px; border:0; background:var(--surface-soft); border-radius:10px; display:grid; place-items:center; color:var(--ink);}
.km-drawer-list{list-style:none; margin:0; padding:4px 0; display:flex; flex-direction:column; gap:2px;}
.km-drawer-list a{display:flex; align-items:center; gap:12px; padding:10px 8px; border-radius:10px; transition:background .12s;}
.km-drawer-list a:active{background:var(--accent-pale);}
.km-drawer-ic{flex:none; width:38px; height:38px; border-radius:10px; background:var(--accent-pale); color:var(--accent); display:grid; place-items:center;}
.km-drawer-lab{flex:1; display:flex; flex-direction:column; gap:2px; min-width:0;}
.km-drawer-lab b{font-size:.92rem; font-weight:700; color:var(--ink); line-height:1.3;}
.km-drawer-lab i{font-size:.72rem; font-style:normal; color:var(--ink-3); line-height:1.4;}
.km-drawer-chev{color:var(--ink-3); flex:none;}
.km-drawer-detail{display:flex; align-items:center; justify-content:center; margin:12px 4px 4px; padding:11px; border-radius:12px; background:var(--surface-soft); font-size:.82rem; font-weight:700; color:var(--ink-2); border:1px solid var(--line);}
.km-drawer-note{margin:8px 0 4px; font-size:.7rem; color:var(--ink-3); text-align:center; padding:4px 8px 4px; line-height:1.7;}

/* PC（860px以上） */
@media (min-width: 860px){
  .km-easy{ background:var(--surface-soft); }
  .km-screen{ max-width:960px; box-shadow:var(--shadow); }
  .km-hero{ padding:48px 48px 36px; text-align:center; }
  .km-hero-figure{ max-width:620px; margin:0 auto 24px; }
  .km-hero-title{ font-size:2.6rem; }
  .km-hero-sub{ font-size:1.05rem; max-width:600px; margin:14px auto 0; }
  .km-trust{ justify-content:center; }
  .km-hero-cta{ flex-direction:row; flex-wrap:wrap; justify-content:center; }
  .km-hero-cta .km-btn{ width:auto; min-width:240px; }
  .km-hero-subcta{ width:100%; }
  .km-sec{ padding:44px 48px; }
  .km-sec-title{ font-size:1.55rem; }
  .km-stats{ padding:48px; }
  .km-stats-grid{ grid-template-columns:repeat(4,1fr); }
  .km-stat-num{ font-size:2.6rem; }
  .km-themes{ grid-template-columns:repeat(3,1fr); }
  .km-cities{ grid-template-columns:repeat(3,1fr); }
  .km-cards{ display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .km-neutral-card{ padding:34px 36px; }
  .km-neutral-list{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .km-fund-card{ max-width:680px; margin-left:auto; margin-right:auto; }
  .km-fund-stats4{ grid-template-columns:repeat(4,1fr); }
  .km-fund-cta{ flex-direction:row; justify-content:center; flex-wrap:wrap; }
  .km-fund-cta .km-btn{ width:auto; min-width:240px; }
  .km-tiktok{ margin:28px 48px 12px; }
}
`;

/* まちなみ＋市役所のシンプル線画（中立トーン）。差し替え用に残置（現在はAIイラストのヒーロー画像を使用）。 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function TownLineArt() {
  const A = "var(--accent)";
  const A2 = "var(--accent-2)";
  const PALE = "var(--accent-pale)";
  const SOFT = "var(--accent-soft)";
  return (
    <svg viewBox="0 0 360 200" width="100%" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="cmsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent-pale)" />
          <stop offset="0.8" stopColor="#ffffff" />
        </linearGradient>
        <clipPath id="cmclip"><rect width="360" height="200" rx="18" /></clipPath>
      </defs>
      <g clipPath="url(#cmclip)">
        <rect width="360" height="200" fill="url(#cmsky)" />
        <rect x="0" y="170" width="360" height="30" fill={PALE} opacity="0.5" />
        <g stroke={A} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" fill="#fff">
          <rect x="34" y="110" width="50" height="60" rx="3" />
          <rect x="90" y="92" width="34" height="78" rx="3" />
          <rect x="236" y="102" width="40" height="68" rx="3" />
          <rect x="282" y="120" width="44" height="50" rx="3" />
        </g>
        <g stroke={A} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
          <rect x="138" y="76" width="84" height="94" rx="4" fill="#fff" />
          <path d="M133 76 L180 52 L227 76 Z" fill={PALE} />
          <rect x="173" y="32" width="14" height="20" rx="2" fill="#fff" />
          <circle cx="180" cy="42" r="3.2" fill={PALE} stroke={A2} strokeWidth="1.2" />
          <path d="M180 32 V26" />
          <circle cx="180" cy="24.5" r="2" fill={PALE} />
          <rect x="166" y="146" width="28" height="24" rx="2" fill={PALE} />
        </g>
        <g stroke={A2} strokeWidth="1.3" fill="#fff">
          <rect x="150" y="92" width="10" height="16" rx="2" />
          <rect x="166" y="92" width="10" height="16" rx="2" />
          <rect x="184" y="92" width="10" height="16" rx="2" />
          <rect x="200" y="92" width="10" height="16" rx="2" />
          <rect x="150" y="116" width="10" height="16" rx="2" />
          <rect x="200" y="116" width="10" height="16" rx="2" />
        </g>
        <line x1="0" y1="170" x2="360" y2="170" stroke={SOFT} strokeWidth="1.2" />
      </g>
    </svg>
  );
}

function Ic({ d, size = 24, sw = 1.6 }: { d: ReactNode; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}
const I = {
  pin: (<><path d="M12 21c4.5-4.2 7-7.5 7-11a7 7 0 1 0-14 0c0 3.5 2.5 6.8 7 11Z" /><circle cx="12" cy="10" r="2.6" /></>),
  themes: (<><circle cx="7.5" cy="7.5" r="3.2" /><rect x="13.5" y="4.3" width="6.5" height="6.5" rx="1.6" /><path d="M4.5 14.5h6.5v6H4.5zM14 17.5h6M17 14.5v6" /></>),
  book: (<><path d="M5 4.5h9a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H5z" /><path d="M19 4.5h-3a2 2 0 0 0-2 2V18a2 2 0 0 1 2-2h3z" /></>),
  search: (<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></>),
  shield: (<><path d="M12 3.2l7 2.6v5.4c0 4.4-3 7.6-7 9.6-4-2-7-5.2-7-9.6V5.8Z" /><path d="M9 12l2.2 2.2L15.5 10" /></>),
  noads: (<><rect x="4" y="6" width="16" height="12" rx="2.2" /><path d="M5 5l14 14" /></>),
  balance: (<><path d="M12 4v15M6 19h12M12 6l-6 2 6-2 6 2" /><path d="M3.5 13a2.5 2.5 0 0 0 5 0L6 8ZM15.5 13a2.5 2.5 0 0 0 5 0L18 8Z" /></>),
  source: (<><path d="M5 4.5h9l4 4V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" /><path d="M13.5 4.5V8h4" /><circle cx="10" cy="13" r="2" /><path d="M14 18l-2.4-2.4" /></>),
  arrow: <path d="M5 12h13M13 6l6 6-6 6" />,
  chev: <path d="M9 6l6 6-6 6" />,
};

const ENTRY = [
  { icon: I.themes, t: "テーマから探す", d: "保育・防災・道路など、暮らしのテーマから市議会の動きを見られます。", tag: "暮らしのテーマ", href: "#themes" },
  { icon: I.pin, t: "お住まいの市から探す", d: "政令指定都市11市の市議会議員を一覧で見られます。", tag: "11市に対応", href: "#cities" },
  { icon: I.book, t: "はじめての方へ", d: "「地方議員って何をする人？」をやさしく解説します。", tag: "やさしい解説", href: "/hajimete" },
  { icon: I.search, t: "くわしく議員を検索", d: "名前・会派・選挙区・地図・郵便番号からくわしく探せます。", tag: "くわしい版", href: "/detail" },
];

const NEUTRAL = [
  { icon: I.noads, t: "広告は載せません", d: "ページに広告枠を置かず、表示順を広告で歪めません。" },
  { icon: I.balance, t: "政党・候補者からの資金は受け取りません", d: "特定の政治勢力に資金面で依存しない運営です。" },
  { icon: I.source, t: "出典を確認できる情報を重視します", d: "各市議会の公開情報など、一次ソースをたどれる情報を扱います。" },
  { icon: I.shield, t: "投票・不投票の呼びかけはしません", d: "特定の議員・政党への賛否を促すことはありません。" },
];

const TRUST = [
  { icon: I.noads, t: "広告なし" },
  { icon: I.balance, t: "政党マネーなし" },
  { icon: I.source, t: "出典つき" },
];

export default async function ChihoEasyTop() {
  const [members, cities] = await Promise.all([getAllMembers(), getCities()]);
  const totalMembers = members.length;
  const cityCount = cities.length;
  const partyCount = new Set(members.map((m) => m.partyId).filter(Boolean)).size;
  const themeCount = LIFE_THEMES.length;

  const STATS: { value: number; suffix: string; label: string }[] = [
    { value: totalMembers, suffix: "名", label: "掲載議員" },
    { value: cityCount, suffix: "市", label: "対応エリア" },
    { value: partyCount, suffix: "", label: "政党など" },
    { value: themeCount, suffix: "", label: "暮らしのテーマ" },
  ];

  return (
    <div className="km-easy">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <HashScrollFix />
      <div className="km-screen">
        <header className="km-hdr">
          <Link href="/" className="km-brand">
            <span className="km-brand-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </span>
            <span className="km-brand-text">
              <span className="km-brand-name">地方議員マップ</span>
              <span className="km-brand-sub">あなたの街の議員を知る</span>
            </span>
          </Link>
          <ChihoDrawer />
        </header>
        <main className="km-main">

          {/* ヒーロー */}
          <section className="km-hero">
            <h1 className="km-sronly">地方議員マップ — あなたの街の議員を知る</h1>
            <div className="km-hero-figure">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hero-chiho.jpg" alt="あなたの街の政治を見える化 — 地方議員マップ" />
            </div>
            <p className="km-hero-sub">保育・防災・道路など、暮らしのテーマやお住まいの市から、あなたの街の市議会議員を見られます。</p>
            <ul className="km-trust">
              {TRUST.map((x) => (
                <li key={x.t}><span className="km-trust-ic"><Ic d={x.icon} size={16} /></span>{x.t}</li>
              ))}
            </ul>
            <div className="km-hero-cta">
              <Link className="km-btn km-btn-primary" href="#themes"><Ic d={I.themes} size={20} /> テーマから探す</Link>
              <Link className="km-btn km-btn-secondary" href="#cities"><Ic d={I.pin} size={20} /> お住まいの市から探す</Link>
              <Link className="km-hero-subcta" href="/detail">くわしく議員を検索する <Ic d={I.arrow} size={16} /></Link>
            </div>
          </section>

          {/* 動く数字バンド（実データ集計） */}
          <section className="km-stats">
            <span className="km-stats-kicker">OPEN DATA</span>
            <h2 className="km-stats-title">あなたの街の議会、まるごと見える化。</h2>
            <div className="km-stats-grid">
              {STATS.map((s, i) => (
                <div key={s.label}>
                  <div className="km-stat-num"><CountUp value={s.value} dur={1100 + i * 120} suffix={s.suffix} /></div>
                  <div className="km-stat-label">{s.label}</div>
                </div>
              ))}
            </div>
            <p className="km-stats-foot">出典：各市議会の公式情報（β版）。政令指定都市11市（大阪・京都・名古屋・横浜・福岡・札幌・神戸・川崎・さいたま・広島・仙台）に対応しています。数字は掲載中の議員データから集計しています。</p>
          </section>

          {/* テーマから探す（地方版の主役） */}
          <section className="km-sec" id="themes" style={{ scrollMarginTop: 72 }}>
            <div className="km-sec-head">
              <span className="km-sec-kicker">暮らしのテーマ</span>
              <h2 className="km-sec-title">テーマから探す</h2>
              <p className="km-sec-lead">気になる暮らしのテーマを選ぶと、そのテーマを市議会で取り上げた議員が分かります。</p>
            </div>
            <div className="km-themes">
              {LIFE_THEMES.map((t) => (
                <Link className="km-theme" key={t.id} href={`/themes/${t.id}`}>
                  <ThemeIcon slug={t.id} size={40} />
                  <span className="km-theme-txt"><b>{t.label}</b><i>{t.blurb}</i></span>
                </Link>
              ))}
            </div>
            <Link className="km-sec-more" href="/themes">すべてのテーマを見る <Ic d={I.arrow} size={16} /></Link>
          </section>

          {/* 市から探す */}
          <section className="km-sec" id="cities" style={{ scrollMarginTop: 72 }}>
            <div className="km-sec-head">
              <span className="km-sec-kicker">11市に対応</span>
              <h2 className="km-sec-title">お住まいの市から探す</h2>
              <p className="km-sec-lead">お住まい・気になる市を選ぶと、その市の市議会議員を一覧で見られます。</p>
            </div>
            <div className="km-cities">
              {cities.map((c) => (
                <Link className="km-city" key={c.id} href={`/${c.id}`}>
                  <span><b>{c.name}</b><small>{c.approxMemberCount}名</small></span>
                  <span className="km-city-chev"><Ic d={I.chev} size={18} /></span>
                </Link>
              ))}
            </div>
          </section>

          {/* 入口カード */}
          <section className="km-sec">
            <div className="km-sec-head">
              <span className="km-sec-kicker">はじめての方へ</span>
              <h2 className="km-sec-title">まずは、ここから</h2>
              <p className="km-sec-lead">やりたいことから選べます。気になる入口を選んでください。</p>
            </div>
            <div className="km-cards">
              {ENTRY.map((c) => (
                <Link className="km-card" href={c.href} key={c.t}>
                  <span className="km-card-ic"><Ic d={c.icon} /></span>
                  <span className="km-card-body">
                    <span className="km-card-title">{c.t}</span>
                    <span className="km-card-desc">{c.d}</span>
                    <span className="km-card-tag">{c.tag} <Ic d={I.arrow} size={15} /></span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* 中立性カード */}
          <section className="km-sec km-sec-neutral">
            <div className="km-neutral-card">
              <div className="km-neutral-head">
                <span className="km-neutral-badge"><Ic d={I.shield} size={22} /></span>
                <div>
                  <h2 className="km-neutral-title">中立性を守るために</h2>
                  <p className="km-neutral-lead">「議員を叩く」ためではなく、判断材料を整理するためのサイトです。</p>
                </div>
              </div>
              <ul className="km-neutral-list">
                {NEUTRAL.map((n) => (
                  <li key={n.t}>
                    <span className="km-neutral-ic"><Ic d={n.icon} size={20} /></span>
                    <span className="km-neutral-txt"><b>{n.t}</b><i>{n.d}</i></span>
                  </li>
                ))}
              </ul>
              <Link className="km-neutral-link" href="/about">運営方針をくわしく読む <Ic d={I.arrow} size={16} /></Link>
            </div>
          </section>

          {/* 運営支援（国会＋地方を同じチームで運営・数字は lib/support-status.ts の1か所管理） */}
          <section className="km-sec km-sec-fund">
            <div className="km-sec-head">
              <span className="km-sec-kicker">運営状況</span>
              <h2 className="km-sec-title">{MONTHLY.monthShort}の運営状況（両マップ合計）</h2>
              <p className="km-sec-lead">国会議員マップと地方議員マップを<b>同じチーム</b>で、広告も政党マネーも使わずに運営しています。運営は皆さまの応援で成り立っています。</p>
            </div>
            <div className="km-fund-card">
              <div className="km-fund-stats km-fund-stats4">
                <div className="km-fund-stat"><i>集まった支援金</i><b className="is-raised">{yen(combinedRaised)}</b></div>
                <div className="km-fund-stat"><i>今月の不足額</i><b className="is-alert">{yen(shortfall)}</b></div>
                <div className="km-fund-stat"><i>継続サポーター</i><b className="is-subs">{MONTHLY.subscribers}<small>人</small></b></div>
                <div className="km-fund-stat"><i>今月の達成率</i><b className="is-pct">{pct}<small>%</small></b></div>
              </div>
              <div className="km-fund-bar"><span className="km-fill" style={{ width: pct + "%" }} /></div>
              <div className="km-fund-bar-labels">
                <span>¥0</span>
                <span className="km-fund-bar-now">{yen(combinedRaised)}・{pct}%達成</span>
                <span>合計目標 {yen(MONTHLY.combinedGoal)}</span>
              </div>
              <p className="km-fund-note">内訳：国会向け単発 {yen(MONTHLY.nationalOneTime)}／地方向け単発 {yen(MONTHLY.localOneTime)}／両マップ共通（継続サポーター等） {yen(MONTHLY.commonRaised)}</p>
              <div className="km-fund-prev">
                <b>{MONTHLY.prevMonth.label}</b>
                <span>集まった支援金 {yen(MONTHLY.prevMonth.raised)}／達成率 {MONTHLY.prevMonth.pct}%／不足額 {yen(MONTHLY.prevMonth.shortfall)}</span>
              </div>
              <p className="km-fund-cumulative">4月以降の累積不足額：{yen(MONTHLY.cumulativeShortfall)}</p>
              <div className="km-fund-cta">
                <a className="km-btn km-btn-primary" href="https://kokkaimap.jp/preview/support/membership">月額サポーターになる（月500円〜）</a>
                <Link className="km-btn km-btn-ghost" href="/support">一度だけ応援する</Link>
              </div>
              <p className="km-fund-note">{MONTHLY.asOf}・国会＋地方の運営全体の数字・更新は不定期</p>
            </div>
          </section>

          {/* TikTok バナー（運営共通の公式アカウントへ） */}
          <a className="km-tiktok" href="https://www.tiktok.com/@kokkai_map" target="_blank" rel="noopener noreferrer">
            <span className="km-tiktok-ic" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M16.5 3.2c.35 1.9 1.5 3.3 3.4 3.6v2.6c-1.25.05-2.45-.35-3.4-1.05v5.95c0 3.25-2.65 5.9-5.9 5.9s-5.9-2.65-5.9-5.9 2.65-5.9 5.9-5.9c.3 0 .6.02.9.07v2.7c-.29-.09-.59-.14-.9-.14-1.75 0-3.15 1.42-3.15 3.16s1.4 3.15 3.15 3.15 3.2-1.4 3.2-3.15V3.2h2.7z" fill="#25f4ee" transform="translate(-1.3 1.3)" />
                <path d="M16.5 3.2c.35 1.9 1.5 3.3 3.4 3.6v2.6c-1.25.05-2.45-.35-3.4-1.05v5.95c0 3.25-2.65 5.9-5.9 5.9s-5.9-2.65-5.9-5.9 2.65-5.9 5.9-5.9c.3 0 .6.02.9.07v2.7c-.29-.09-.59-.14-.9-.14-1.75 0-3.15 1.42-3.15 3.16s1.4 3.15 3.15 3.15 3.2-1.4 3.2-3.15V3.2h2.7z" fill="#fe2c55" transform="translate(1.3 -1.3)" />
                <path d="M16.5 3.2c.35 1.9 1.5 3.3 3.4 3.6v2.6c-1.25.05-2.45-.35-3.4-1.05v5.95c0 3.25-2.65 5.9-5.9 5.9s-5.9-2.65-5.9-5.9 2.65-5.9 5.9-5.9c.3 0 .6.02.9.07v2.7c-.29-.09-.59-.14-.9-.14-1.75 0-3.15 1.42-3.15 3.16s1.4 3.15 3.15 3.15 3.2-1.4 3.2-3.15V3.2h2.7z" fill="#111" />
              </svg>
            </span>
            <span className="km-tiktok-txt">
              <b>暮らしの「？」が、政治につながる</b>
              <i>TikTokでマンガ・アニメ動画を発信中　@kokkai_map</i>
            </span>
            <span className="km-tiktok-chev"><Ic d={I.arrow} size={18} /></span>
          </a>

        </main>
      </div>
    </div>
  );
}
