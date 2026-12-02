import type { ReactNode } from "react";

/* 地方版やさしいトップのテーマ用アイコン（国会版と同様、絵文字をやめオリジナルSVGに）。
   テーマ色の角丸タイル＋二色調（薄い塗り＋濃い線）。slug は lib/themes.ts の LifeTheme.id。 */

const COLORS: Record<string, string> = {
  kosodate: "#2e9e6b",
  education: "#e08a2b",
  kaigo: "#7c5cd6",
  zaisei: "#c2683b",
  bosai: "#2b6fb3",
  kotsu: "#1f9b8e",
  gomi: "#2faa5a",
  chian: "#4f63c4",
  kanko: "#d6457a",
  fukushi: "#e0506a",
  gyoukaku: "#1aa3c4",
  kaihatsu: "#8a8a3f",
};

const F = { fill: "currentColor", fillOpacity: 0.13 } as const;
const F2 = { fill: "currentColor", fillOpacity: 0.1 } as const;
const SOLID = { fill: "currentColor" } as const;

const ICONS: Record<string, ReactNode> = {
  // 子育て：大人と子ども
  kosodate: (
    <>
      <circle cx="8.5" cy="6" r="2.5" {...F} />
      <path d="M4.8 19v-3.2a3.7 3.7 0 0 1 7.4 0V19" />
      <circle cx="16.6" cy="9.6" r="1.9" {...F} />
      <path d="M13.5 19v-2.4a3.1 3.1 0 0 1 6.2 0V19" />
    </>
  ),
  // 学校・教育：卒業帽
  education: (
    <>
      <path d="M12 4.5 2.5 9 12 13.5 21.5 9 12 4.5Z" {...F} />
      <path d="M6.5 11.2V15c0 1.4 2.6 2.4 5.5 2.4s5.5-1 5.5-2.4v-3.8" />
      <path d="M21.5 9v4.2" />
    </>
  ),
  // 高齢者・介護：杖をついた人
  kaigo: (
    <>
      <circle cx="10.5" cy="5.5" r="2.3" {...F} />
      <path d="M10.5 8v5.5M10.5 13.5l-2.5 6.5M10.5 11l3.4 1.6" />
      <path d="M15.5 9.5v10.5" />
    </>
  ),
  // 税金・財政：レシート＋¥
  zaisei: (
    <>
      <path d="M6 3.5h12v16.8l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2-2 1.2z" {...F} />
      <path d="M9 7.5h6M9 10h6" />
      <path d="M10.3 12.6 12 14.4l1.7-1.8M12 14.4v2.6M10.4 15.4h3.2" />
    </>
  ),
  // 防災：家＋波（浸水）
  bosai: (
    <>
      <path d="M6.5 12 12 7.5l5.5 4.5" />
      <path d="M8 10.8V14h8v-3.1" {...F} />
      <path d="M3 16.8c1.4 0 1.4 1.3 2.8 1.3S7.2 16.8 8.6 16.8s1.4 1.3 2.8 1.3 1.4-1.3 2.8-1.3 1.4 1.3 2.8 1.3" />
      <path d="M3 19.8c1.4 0 1.4 1.3 2.8 1.3S7.2 19.8 8.6 19.8s1.4 1.3 2.8 1.3 1.4-1.3 2.8-1.3 1.4 1.3 2.8 1.3" />
    </>
  ),
  // 道路・交通：バス
  kotsu: (
    <>
      <rect x="4" y="5.5" width="16" height="11" rx="2.2" {...F} />
      <path d="M4 12.5h16M8.5 5.5v7M15.5 5.5v7" />
      <circle cx="8" cy="18" r="1.4" {...SOLID} />
      <circle cx="16" cy="18" r="1.4" {...SOLID} />
    </>
  ),
  // ゴミ・環境：葉
  gomi: (
    <>
      <path d="M5 19C5 11 11 6 19 6c0 8-5.5 13-13 13-.3 0-.7 0-1 0Z" {...F} />
      <path d="M8.5 15.5c2.2-3.2 5.2-5.3 8.5-6.3" />
    </>
  ),
  // 治安・防犯：盾＋チェック
  chian: (
    <>
      <path d="M12 3.2 19 5.8v5.4c0 4.4-3 7.6-7 9.6-4-2-7-5.2-7-9.6V5.8Z" {...F} />
      <path d="M9 12l2.2 2.2L15.5 9.5" />
    </>
  ),
  // 観光・商店街：店（テント屋根＋扉）
  kanko: (
    <>
      <path d="M5 10h14v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" {...F2} />
      <path d="M4 10 6 5.5h12L20 10Z" {...F} />
      <path d="M4 10h16" />
      <path d="M9.5 20v-4.3a2.5 2.5 0 0 1 5 0V20" />
    </>
  ),
  // 福祉・医療：ハート＋脈
  fukushi: (
    <>
      <path d="M12 20s-7-4.4-7-9.4A3.6 3.6 0 0 1 12 8a3.6 3.6 0 0 1 7-1.4C19 11.6 12 20 12 20Z" {...F} />
      <path d="M6.4 12.2h2.7l1.4-2.4 1.9 4 1.2-2h2.9" />
    </>
  ),
  // 行政・デジタル：スマホ
  gyoukaku: (
    <>
      <rect x="7" y="3.5" width="10" height="17" rx="2.3" {...F2} />
      <path d="M10.8 17.6h2.4" />
      <path d="M9.6 8c1.6-1.2 3.2-1.2 4.8 0M11.1 10c.7-.5 1.1-.5 1.8 0" />
    </>
  ),
  // まちづくり・住まい：家＋ビル
  kaihatsu: (
    <>
      <path d="M3 20V9.5l5-3 5 3V20" {...F} />
      <rect x="13.5" y="11" width="7" height="9" rx="1" {...F2} />
      <path d="M2.5 20h19" />
      <path d="M6 11.5h1.6M6 14.5h1.6M15.5 14h1.4M15.5 17h1.4M18 14h1.4M18 17h1.4" />
    </>
  ),
};

const DEFAULT_ICON: ReactNode = (
  <>
    <circle cx="7.5" cy="7.5" r="3.2" />
    <rect x="13.5" y="4.3" width="6.5" height="6.5" rx="1.6" />
    <path d="M4.5 14.5h6.5v6H4.5zM14 17.5h6M17 14.5v6" />
  </>
);

export default function ThemeIcon({ slug, size = 40 }: { slug: string; size?: number }) {
  const color = COLORS[slug] ?? "#176b7e";
  const inner = ICONS[slug] ?? DEFAULT_ICON;
  const icon = Math.round(size * 0.56);
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: Math.round(size * 0.27),
        background: color + "1c",
        display: "grid",
        placeItems: "center",
        color,
      }}
    >
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {inner}
      </svg>
    </span>
  );
}
