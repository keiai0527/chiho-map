"use client";

import { useEffect, useRef, useState } from "react";
import { SPOTS, sub } from "./machi-data";

/**
 * 地方議員マップ「まち型ナビゲーション」トップ（デザインハンドオフ Machi Home の移植）。
 * 国会議員マップ（島型ナビ）の姉妹デザイン。トーン共通・構図と色で差別化。
 * hifi 指定：色・タイポ・余白・角丸・hover演出は最終仕様（ピクセル再現）。
 */

// ── データ props（page.tsx から実データを渡す）───────────────────────────
export interface CityCard {
  name: string;
  count: number;
  slug: string;
}
export interface StatItem {
  value: string;
  label: string;
}
export interface MachiHomeProps {
  cities: CityCard[]; // 地理順（北→南）
  stats: StatItem[]; // 掲載議員/対応都市/会派・政党/テーマ
  supportMonth: string;
  supportStats: StatItem[]; // 応援総額/不足額/継続サポーター/達成率
}

// ── ルート（本番＝同タブ遷移・相対パス）──────────────────────────────────
const ROUTES = {
  detail: "/detail",
  hajimete: "/hajimete",
  about: "/about",
  support: "/support",
  themes: "/themes",
  kokkai: "https://kokkaimap.jp",
  cities: "#cities",
};

// まちホットスポット（座標・key・色）は machi-data.ts に集約（3層ナビで共用）。
// リンク先は「key があれば /preview/machi-home/{key} のクレヨン解説ランディング、
// 無ければ外部リンク」に統一する（下の spotViews で算出）。

const THEMES: [string, string][] = [
  ["子育て", "kosodate"], ["学校・教育", "education"], ["高齢者・介護", "kaigo"], ["税金・財政", "zaisei"],
  ["防災", "bosai"], ["道路・交通", "kotsu"], ["ゴミ・環境", "gomi"], ["治安・防犯", "chian"],
  ["観光・商店街", "kanko"], ["福祉・医療", "fukushi"], ["行政・デジタル", "gyoukaku"], ["まちづくり・住まい", "kaihatsu"],
];

// ── 郵便番号→市 判定（既存 PostalCodeSearch と同一ロジック・11市）───────────
const CITY_MAP: Record<string, string> = {
  "大阪市": "osaka", "名古屋市": "nagoya", "横浜市": "yokohama", "福岡市": "fukuoka", "札幌市": "sapporo",
  "神戸市": "kobe", "川崎市": "kawasaki", "さいたま市": "saitama", "広島市": "hiroshima", "仙台市": "sendai",
};
function parseAddress(address2: string): { cityId: string; cityName: string; district: string } | null {
  for (const [prefix, cityId] of Object.entries(CITY_MAP)) {
    if (address2.startsWith(prefix)) {
      const district = address2.replace(prefix, "").replace("ヶ", "ケ");
      return { cityId, cityName: prefix, district };
    }
  }
  return null;
}

type ZipState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "match"; cityId: string; cityName: string; district: string }
  | { kind: "soft"; message: string };

export default function MachiHome({ cities, stats, supportMonth, supportStats }: MachiHomeProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [canHover, setCanHover] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [zip, setZip] = useState("");
  const [zipState, setZipState] = useState<ZipState>({ kind: "idle" });
  const mqRef = useRef<MediaQueryList | null>(null);

  useEffect(() => {
    // グローバルchromeの非表示・フォント適用は共有 layout.tsx が担当。
    // hotspot表示判定は画面幅ではなく hover 能力で行う（HANDOFF指定）
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    mqRef.current = mq;
    const onMq = () => setCanHover(mq.matches);
    mq.addEventListener("change", onMq);
    onMq();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      mq.removeEventListener("change", onMq);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  async function submitZip(e: React.FormEvent) {
    e.preventDefault();
    const digits = zip.replace(/[^0-9]/g, "");
    if (digits.length !== 7) {
      setZipState({ kind: "soft", message: "郵便番号は7桁の数字で入力してください（例: 060-0001）" });
      return;
    }
    setZipState({ kind: "loading" });
    try {
      const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${digits}`, {
        cache: "force-cache",
      });
      const json = (await res.json()) as {
        status: number;
        results: { address1: string; address2: string; address3: string }[] | null;
      };
      if (json.status !== 200 || !json.results || json.results.length === 0) {
        setZipState({ kind: "soft", message: "この番号の住所が見つかりませんでした。もう一度お確かめください。" });
        return;
      }
      const m = parseAddress(json.results[0].address2);
      if (m) {
        setZipState({ kind: "match", cityId: m.cityId, cityName: m.cityName, district: m.district });
      } else {
        setZipState({ kind: "soft", message: "この地域はまだ対応していません。順次ひろげていきます。" });
      }
    } catch {
      setZipState({ kind: "soft", message: "通信に失敗しました。時間をおいて試してください。" });
    }
  }

  // ホットスポットの hover 演出（切り抜き拡大 pop の計算値）
  const spotViews = SPOTS.map((s) => {
    const on = hovered === s.id;
    const pad = { t: 0.15, r: 0.15, b: 0.15, l: 0.15, ...(s.pad || {}) };
    const ex = s.x - s.w * pad.l;
    const ey = s.y - s.h * pad.t;
    const ew = s.w * (1 + pad.l + pad.r);
    const eh = s.h * (1 + pad.t + pad.b);
    // key があればクレヨン解説ランディングへ、無ければ外部リンク（kokkai）
    const linkHref = s.key ? sub(s.key) : (s.href ?? "#");
    return {
      ...s,
      on,
      linkHref,
      bgSize: `${((10000 / ew)).toFixed(3)}% ${((10000 / eh)).toFixed(3)}%`,
      bgPos: `${((ex / (100 - ew)) * 100).toFixed(3)}% ${((ey / (100 - eh)) * 100).toFixed(3)}%`,
      popInset: `${-pad.t * 100}% ${-pad.r * 100}% ${-pad.b * 100}% ${-pad.l * 100}%`,
    };
  });
  const cards = spotViews.filter((s) => !s.noCard);

  const navLinks = [
    { label: "市から探す", href: ROUTES.cities },
    { label: "暮らしのテーマ", href: ROUTES.themes },
    { label: "はじめての方へ", href: ROUTES.hajimete },
    { label: "議員を検索", href: ROUTES.detail },
  ];
  const menuGroups = [
    { title: "さがす", links: [
      { label: "お住まいの市から探す", href: ROUTES.cities },
      { label: "くわしく議員を検索（データ版）", href: ROUTES.detail },
      { label: "郵便番号から探す", href: ROUTES.detail },
      { label: "くらしの相談ナビ", href: "/soudan" },
    ]},
    { title: "知る", links: [
      { label: "暮らしのテーマから探す", href: ROUTES.themes },
      { label: "はじめての方へ（地方議員とは）", href: ROUTES.hajimete },
    ]},
    { title: "サイトについて", links: [
      { label: "中立性・運営方針", href: ROUTES.about },
      { label: "運営を応援する", href: ROUTES.support },
      { label: "国会議員マップ（姉妹サイト）", href: ROUTES.kokkai },
      { label: "お問い合わせ", href: "mailto:info@kokkaimap.jp" },
    ]},
  ];
  const footerLinks = [
    { label: "投稿ガイドライン", href: "/guidelines" },
    { label: "利用規約", href: "/terms" },
    { label: "プライバシー", href: "/privacy" },
    { label: "特定商取引法", href: "/tokushoho" },
    { label: "削除依頼", href: "/takedown" },
    { label: "訂正依頼", href: "/correction" },
    { label: "国会議員マップ", href: ROUTES.kokkai },
    { label: "お問い合わせ", href: "mailto:info@kokkaimap.jp" },
  ];

  return (
    <div className="mh-root">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* ヘッダー */}
      <header className="mh-header">
        <a href="#home" aria-label="地方議員マップ トップへ" className="mh-brand">
          <span className="mh-brand-mark">地</span>
          <span className="mh-brand-name">地方議員マップ</span>
        </a>
        <div className="mh-header-right">
          <nav aria-label="姉妹サイト切替" className="mh-pill">
            <a href={ROUTES.kokkai} aria-label="国会議員マップへ" className="mh-pill-link">国会</a>
            <span aria-current="page" className="mh-pill-current">地方</span>
          </nav>
          {canHover && (
            <nav aria-label="メインメニュー" className="mh-nav">
              {navLinks.map((nl) => (
                <a key={nl.label} href={nl.href} className="mh-nav-link">{nl.label}</a>
              ))}
            </nav>
          )}
          <button aria-label="メニューを開く" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="mh-burger">
            <span /><span /><span />
          </button>
        </div>
      </header>

      {/* ドロワー */}
      {menuOpen && (
        <div className="mh-drawer-wrap">
          <div className="mh-drawer-overlay" onClick={() => setMenuOpen(false)} />
          <nav aria-label="全メニュー" className="mh-drawer">
            <div className="mh-drawer-head">
              <span className="mh-drawer-title">メニュー</span>
              <button aria-label="メニューを閉じる" onClick={() => setMenuOpen(false)} className="mh-drawer-close">×</button>
            </div>
            {menuGroups.map((grp) => (
              <div key={grp.title} className="mh-drawer-group">
                <div className="mh-drawer-group-title">{grp.title}</div>
                <div className="mh-drawer-links">
                  {grp.links.map((gl) => (
                    <a key={gl.label} href={gl.href} className="mh-drawer-link">{gl.label}</a>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>
      )}

      {/* ヒーロー */}
      <section id="home" className="mh-hero">
        <h1 className="mh-hero-title">あなたの街を、もっと身近に。</h1>
        <p className="mh-hero-sub">知ることから、はじめよう。</p>
      </section>

      {/* まち型ナビゲーション */}
      {!imageFailed && (
        <section aria-label="まち型ナビゲーション" className="mh-town-sec">
          <div className="mh-town">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/machi-home.png"
              alt="クレヨンで描いたまちのイラスト。郵便局、消防署、商店街、駅、市役所、学校、公園、掲示板、図書館が並び、遠くの海に国会の島が見えます。"
              className="mh-town-img"
              onError={() => setImageFailed(true)}
            />
            {canHover &&
              spotViews.map((s) => (
                <a
                  key={s.id}
                  href={s.linkHref}
                  aria-label={s.label}
                  onMouseEnter={() => setHovered(s.id)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(s.id)}
                  onBlur={() => setHovered(null)}
                  className="mh-spot"
                  style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%`, zIndex: s.on ? 10 : 1 }}
                >
                  <span aria-hidden className="mh-spot-glow" style={{ opacity: s.on ? 1 : 0, transform: `scale(${s.on ? 1 : 0.9})` }} />
                  <span
                    aria-hidden
                    className="mh-spot-pop"
                    style={{
                      inset: s.popInset,
                      backgroundSize: s.bgSize,
                      backgroundPosition: s.bgPos,
                      opacity: s.on ? 1 : 0,
                      transform: s.on ? "scale(1.25) translateY(-8px)" : "scale(1)",
                      filter: s.on ? "drop-shadow(0 16px 12px rgba(58, 52, 43, 0.32))" : "none",
                    }}
                  />
                  <span
                    aria-hidden
                    className="mh-spot-label"
                    style={{
                      opacity: s.on ? 1 : 0,
                      transform: `translateY(${s.on ? "-6px" : "0px"})`,
                      boxShadow: s.on ? "0 5px 0 rgba(58, 52, 43, 0.25)" : "0 3px 0 rgba(58, 52, 43, 0.12)",
                    }}
                  >
                    {s.label} →
                  </span>
                </a>
              ))}
          </div>
          <p className="mh-town-hint">まちの気になるところを、クリックしてみてください</p>
        </section>
      )}

      {/* 郵便番号検索 */}
      <section aria-label="郵便番号から議員を探す" className="mh-zip-sec">
        <form onSubmit={submitZip} className="mh-zip-card">
          <label htmlFor="zip-input" className="mh-zip-label">
            <span aria-hidden className="mh-zip-mark">〒</span>
            郵便番号で、あなたの街の議員が分かります
          </label>
          <div className="mh-zip-row">
            <input
              id="zip-input"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="例: 060-0001"
              value={zip}
              onChange={(e) => setZip(e.target.value)}
              className="mh-zip-input"
            />
            <button type="submit" className="mh-zip-btn" disabled={zipState.kind === "loading"}>
              {zipState.kind === "loading" ? "検索中" : "探す"}
            </button>
          </div>
          {/* 結果（入力直下・レイアウトシフト最小・aria-live） */}
          <div aria-live="polite" className="mh-zip-result">
            {zipState.kind === "match" && (
              <a href={`/${zipState.cityId}?district=${encodeURIComponent(zipState.district)}`} className="mh-zip-hit">
                {zipState.cityName}{zipState.district}ですね → 議員一覧を見る
              </a>
            )}
            {zipState.kind === "soft" && <p className="mh-zip-soft">{zipState.message}</p>}
          </div>
          <p className="mh-zip-note">対応地域: 札幌・仙台から福岡まで、全国11市（順次拡大中）</p>
        </form>
      </section>

      {/* できること（カード） */}
      <section aria-label="機能メニュー" className="mh-cards-sec">
        <h2 className="mh-h2">できること</h2>
        <div className="mh-cards-grid">
          {cards.map((c) => (
            <a key={c.id} href={c.linkHref} aria-label={c.label} className="mh-card">
              <span aria-hidden className="mh-card-glyph" style={{ background: c.color }}>{c.glyph}</span>
              <span className="mh-card-text">
                <span className="mh-card-label">{c.label}</span>
                <span className="mh-card-desc">{c.desc}</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* お住まいの市から探す */}
      <section id="cities" aria-label="お住まいの市から議員を探す" className="mh-cities-sec">
        <h2 className="mh-h2">お住まいの市から探す</h2>
        <p className="mh-lead">いまは全国11の市に対応しています（β版）。順次ひろげていきます。</p>
        <div className="mh-cities-grid">
          {cities.map((ct) => (
            <a key={ct.slug} href={`/${ct.slug}`} aria-label={`${ct.name}の議員一覧（${ct.count}名）`} className="mh-city">
              <span className="mh-city-name">{ct.name}</span>
              <span className="mh-city-count">議員 {ct.count}名</span>
            </a>
          ))}
        </div>
      </section>

      {/* 暮らしのテーマ */}
      <section id="themes" aria-label="暮らしのテーマから探す" className="mh-themes-sec">
        <h2 className="mh-h2">暮らしのテーマから探す</h2>
        <p className="mh-lead">気になる言葉のボタンを押すだけ。むずかしい言葉が分からなくても大丈夫。</p>
        <div className="mh-themes-wrap">
          {THEMES.map(([name, slug]) => (
            <a key={slug} href={`${ROUTES.themes}/${slug}`} className="mh-theme">{name}</a>
          ))}
        </div>
      </section>

      {/* はじめての方へ */}
      <section aria-label="はじめての方へ" className="mh-hajimete-sec">
        <a href={ROUTES.hajimete} className="mh-hajimete">
          <span aria-hidden className="mh-hajimete-mark">初</span>
          <span className="mh-hajimete-text">
            <span className="mh-hajimete-title">はじめての方へ — 地方議員って何をする人？</span>
            <span className="mh-hajimete-desc">市議会や議員の役割を、やさしい言葉で解説します。</span>
          </span>
          <span className="mh-hajimete-arrow">→</span>
        </a>
      </section>

      {/* 統計 */}
      <section aria-label="掲載データの規模" className="mh-stats-sec">
        <h2 className="mh-h2">あなたの街の議会を、まるごと見える化</h2>
        <div className="mh-stats-grid">
          {stats.map((st) => (
            <div key={st.label} className="mh-stat">
              <div className="mh-stat-value">{st.value}</div>
              <div className="mh-stat-label">{st.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 運営方針 */}
      <section aria-label="運営方針" className="mh-policy-sec">
        <div className="mh-policy">
          <h2 className="mh-policy-title">広告なし・政党マネーなしで運営しています</h2>
          <div className="mh-policy-principles">
            <span>出典を確認できる情報を重視します</span>
            <span>投票・不投票の呼びかけはしません</span>
            <span>特定の政党・候補者をすすめません</span>
          </div>
          <div className="mh-support-grid">
            {supportStats.map((ss) => (
              <div key={ss.label} className="mh-support-card">
                <div className="mh-support-value">{ss.value}</div>
                <div className="mh-support-label">{ss.label}</div>
              </div>
            ))}
          </div>
          <p className="mh-support-month">{supportMonth}</p>
          <p className="mh-support-note">
            40万円・80万円は継続運営のための目標で、毎月の請求額や支援受付の上限ではありません。
            応援金は国会議員マップと地方議員マップの共通運営資金として管理します。
          </p>
          <div className="mh-policy-btns">
            <a href={ROUTES.support} className="mh-btn-support">運営を応援する</a>
            <a href={ROUTES.about} className="mh-btn-about">運営方針をくわしく読む</a>
          </div>
        </div>
      </section>

      {/* フッター */}
      <footer className="mh-footer">
        <div className="mh-footer-links">
          {footerLinks.map((fl) => (
            <a key={fl.label} href={fl.href} className="mh-footer-link">{fl.label}</a>
          ))}
        </div>
        <p className="mh-footer-note">
          当サイトは投票・不投票の呼びかけをしません。β版のため暫定的な情報を含みます。
          <br />
          議員・関係者へのいやがらせ目的の利用はかたくお断りします。
        </p>
        <p className="mh-footer-preview">/preview/machi-home — 公開前プレビュー</p>
      </footer>
    </div>
  );
}

const CSS = `
/* グローバルchromeの非表示・フォントは共有 layout.tsx（crayon.tsx の CRAYON_CSS）が担当。
   font-family は layout の zenMaru.className から継承する（inherit）。 */
.mh-root { min-height: 100vh; background: #F7F4E6; font-family: inherit; color: #3A342B; }
.mh-root * { box-sizing: border-box; }
.mh-root a { -webkit-tap-highlight-color: transparent; }
.mh-root :focus-visible { outline: none; box-shadow: 0 0 0 3px #2B5EA7; }

/* ヘッダー */
.mh-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 24px; background: #FFFDF7; border-bottom: 2px solid #EFE6D2; }
.mh-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; color: #3A342B; }
.mh-brand-mark { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 50%; background: #3E8E5C; color: #FFFDF7; font-weight: 900; font-size: 18px; }
.mh-brand-name { font-weight: 900; font-size: 19px; letter-spacing: 0.04em; }
.mh-header-right { display: flex; align-items: center; gap: 10px; }
.mh-pill { display: flex; align-items: center; background: #F4EAD3; border-radius: 999px; padding: 3px; }
.mh-pill-link { display: flex; align-items: center; min-height: 38px; padding: 4px 16px; border-radius: 999px; text-decoration: none; color: #6B6050; font-weight: 700; font-size: 13px; transition: color 0.2s ease; }
.mh-pill-link:hover { color: #3A342B; }
.mh-pill-current { display: flex; align-items: center; min-height: 38px; padding: 4px 16px; border-radius: 999px; background: #FFFDF7; border: 2px solid #3A342B; color: #3A342B; font-weight: 900; font-size: 13px; }
.mh-nav { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.mh-nav-link { padding: 8px 14px; border-radius: 999px; text-decoration: none; color: #3A342B; font-weight: 700; font-size: 14px; transition: background 0.2s ease; }
.mh-nav-link:hover { background: #F4EAD3; }
.mh-burger { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; width: 44px; height: 44px; border-radius: 12px; border: 2px solid #EFE3CB; background: #FFFDF7; cursor: pointer; transition: border-color 0.2s ease; }
.mh-burger:hover { border-color: #3A342B; }
.mh-burger span { width: 18px; height: 2.5px; border-radius: 2px; background: #3A342B; }

/* ドロワー */
.mh-drawer-wrap { position: fixed; inset: 0; z-index: 100; }
.mh-drawer-overlay { position: absolute; inset: 0; background: rgba(58, 52, 43, 0.4); }
.mh-drawer { position: absolute; top: 0; right: 0; bottom: 0; width: min(340px, 88vw); background: #FFFDF7; box-shadow: -8px 0 24px rgba(58, 52, 43, 0.18); padding: 16px 20px 32px; overflow-y: auto; }
.mh-drawer-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.mh-drawer-title { font-weight: 900; font-size: 16px; }
.mh-drawer-close { width: 44px; height: 44px; border-radius: 12px; border: 2px solid #EFE3CB; background: #FFFDF7; cursor: pointer; font-size: 18px; font-weight: 900; color: #3A342B; }
.mh-drawer-close:hover { border-color: #3A342B; }
.mh-drawer-group { margin-top: 18px; }
.mh-drawer-group-title { font-size: 12px; font-weight: 900; color: #A79A82; letter-spacing: 0.12em; margin-bottom: 6px; }
.mh-drawer-links { display: flex; flex-direction: column; gap: 2px; }
.mh-drawer-link { display: flex; align-items: center; min-height: 44px; padding: 8px 10px; border-radius: 12px; text-decoration: none; color: #3A342B; font-weight: 700; font-size: 15px; transition: background 0.2s ease; }
.mh-drawer-link:hover { background: #F4EAD3; }

/* ヒーロー */
.mh-hero { text-align: center; padding: 40px 20px 0; }
.mh-hero-title { margin: 0; font-size: clamp(28px, 4.5vw, 44px); font-weight: 900; letter-spacing: 0.06em; }
.mh-hero-sub { margin: 12px 0 0; font-size: clamp(15px, 2vw, 19px); font-weight: 700; color: #7A6F5C; letter-spacing: 0.08em; }

/* まち */
.mh-town-sec { width: 100%; margin: 28px 0 0; padding: 0; overflow-x: clip; }
.mh-town { position: relative; width: 100%; aspect-ratio: 1881 / 836; }
.mh-town-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.mh-town-hint { text-align: center; margin: 14px 0 0; font-size: 13px; font-weight: 700; color: #A79A82; }
.mh-spot { position: absolute; min-width: 44px; min-height: 44px; display: flex; align-items: flex-end; justify-content: center; text-decoration: none; border-radius: 28px; cursor: pointer; outline: none; }
.mh-spot-glow { position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(ellipse at center, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.15) 45%, rgba(255,255,255,0) 72%); transition: opacity 0.2s ease, transform 0.2s ease; }
.mh-spot-pop { position: absolute; pointer-events: none; background-image: url('/images/machi-home.png'); background-repeat: no-repeat; -webkit-mask-image: radial-gradient(ellipse at center, black 48%, transparent 72%); mask-image: radial-gradient(ellipse at center, black 48%, transparent 72%); transition: opacity 0.2s ease, transform 0.2s ease, filter 0.2s ease; will-change: transform; }
.mh-spot-label { position: relative; margin-bottom: -8px; padding: 7px 14px; border-radius: 999px; background: #FFFDF7; border: 2px solid #3A342B; font-size: 13px; font-weight: 700; white-space: nowrap; color: #3A342B; transition: opacity 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease; }

/* 郵便番号 */
.mh-zip-sec { max-width: 620px; margin: 0 auto; padding: 26px 16px 0; }
.mh-zip-card { display: flex; flex-direction: column; gap: 10px; padding: 22px 24px 20px; border-radius: 24px; background: #FFFDF7; border: 2px solid #3A342B; box-shadow: 0 6px 0 rgba(58, 52, 43, 0.15); }
.mh-zip-label { display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 16px; font-weight: 900; }
.mh-zip-mark { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: #3E8E5C; color: #FFFDF7; font-size: 14px; font-weight: 900; }
.mh-zip-row { display: flex; gap: 8px; }
.mh-zip-input { flex: 1; min-width: 0; min-height: 48px; padding: 8px 18px; border-radius: 999px; border: 2px solid #EFE3CB; background: #FBF6EC; font-family: inherit; font-size: 16px; font-weight: 700; color: #3A342B; outline: none; transition: border-color 0.2s ease; }
.mh-zip-input:focus { border-color: #2B5EA7; }
.mh-zip-btn { flex: none; min-height: 48px; padding: 8px 26px; border-radius: 999px; border: 2px solid #3A342B; background: #3E8E5C; color: #FFFDF7; font-family: inherit; font-size: 15px; font-weight: 900; cursor: pointer; box-shadow: 0 4px 0 rgba(58, 52, 43, 0.2); transition: transform 0.2s ease; }
.mh-zip-btn:hover { transform: translateY(-2px); }
.mh-zip-btn:disabled { opacity: 0.7; cursor: default; transform: none; }
.mh-zip-result:empty { display: none; }
.mh-zip-hit { display: inline-block; font-size: 14px; font-weight: 900; color: #3E8E5C; text-decoration: none; border-bottom: 2px solid #3E8E5C; padding-bottom: 1px; }
.mh-zip-soft { margin: 0; font-size: 13px; font-weight: 700; color: #8A7E68; }
.mh-zip-note { margin: 0; text-align: center; font-size: 11.5px; font-weight: 500; color: #A79A82; }

/* できること */
.mh-cards-sec { max-width: 1180px; margin: 0 auto; padding: 32px 16px 48px; }
.mh-h2 { text-align: center; margin: 0 0 20px; font-size: 20px; font-weight: 900; letter-spacing: 0.08em; }
.mh-cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 14px; }
.mh-card { display: flex; align-items: center; gap: 14px; min-height: 76px; padding: 14px 16px; border-radius: 18px; background: #FFFDF7; border: 2px solid #EFE3CB; text-decoration: none; color: #3A342B; transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.mh-card:hover { transform: translateY(-3px); box-shadow: 0 6px 0 rgba(58, 52, 43, 0.1); border-color: #3A342B; }
.mh-card-glyph { flex: none; display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 50%; color: #FFFDF7; font-size: 19px; font-weight: 900; }
.mh-card-text { display: flex; flex-direction: column; gap: 2px; }
.mh-card-label { font-size: 15px; font-weight: 900; }
.mh-card-desc { font-size: 12px; font-weight: 500; color: #8A7E68; line-height: 1.5; }

/* 市 */
.mh-cities-sec { max-width: 980px; margin: 0 auto; padding: 0 16px 40px; text-align: center; }
.mh-lead { margin: 0 0 16px; font-size: 13px; font-weight: 500; color: #8A7E68; }
.mh-cities-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.mh-city { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 18px 14px; border-radius: 18px; background: #FFFDF7; border: 2px solid #EFE3CB; text-decoration: none; color: #3A342B; transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; }
.mh-city:hover { transform: translateY(-3px); box-shadow: 0 6px 0 rgba(58, 52, 43, 0.1); border-color: #3E8E5C; }
.mh-city-name { font-size: 17px; font-weight: 900; }
.mh-city-count { font-size: 12px; font-weight: 700; color: #3E8E5C; }

/* テーマ */
.mh-themes-sec { max-width: 980px; margin: 0 auto; padding: 0 16px 40px; text-align: center; }
.mh-themes-wrap { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.mh-theme { display: flex; align-items: center; min-height: 44px; padding: 8px 18px; border-radius: 999px; background: #FFFDF7; border: 2px solid #EFE3CB; text-decoration: none; color: #3A342B; font-size: 14px; font-weight: 700; transition: border-color 0.2s ease, transform 0.2s ease; }
.mh-theme:hover { border-color: #3E8E5C; transform: translateY(-2px); }

/* はじめて */
.mh-hajimete-sec { max-width: 760px; margin: 0 auto; padding: 0 16px 40px; }
.mh-hajimete { display: flex; align-items: center; gap: 16px; padding: 22px 24px; border-radius: 22px; background: #FAEFD2; border: 2px solid #3A342B; text-decoration: none; color: #3A342B; box-shadow: 0 5px 0 rgba(58, 52, 43, 0.15); transition: transform 0.2s ease, box-shadow 0.2s ease; }
.mh-hajimete:hover { transform: translateY(-3px); box-shadow: 0 8px 0 rgba(58, 52, 43, 0.2); }
.mh-hajimete-mark { flex: none; display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 50%; background: #E2A93B; color: #FFFDF7; font-size: 22px; font-weight: 900; }
.mh-hajimete-text { display: flex; flex-direction: column; gap: 2px; }
.mh-hajimete-title { font-size: 17px; font-weight: 900; }
.mh-hajimete-desc { font-size: 13px; font-weight: 500; color: #6B6050; line-height: 1.6; }
.mh-hajimete-arrow { margin-left: auto; font-weight: 900; }

/* 統計 */
.mh-stats-sec { max-width: 980px; margin: 0 auto; padding: 0 16px 40px; text-align: center; }
.mh-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; max-width: 760px; margin: 0 auto; }
.mh-stat { padding: 18px 12px; border-radius: 18px; background: #FFFDF7; border: 2px solid #EFE3CB; }
.mh-stat-value { font-size: 30px; font-weight: 900; color: #3E8E5C; }
.mh-stat-label { font-size: 13px; font-weight: 700; color: #8A7E68; }

/* 運営方針 */
.mh-policy-sec { max-width: 980px; margin: 0 auto; padding: 0 16px 48px; }
.mh-policy { background: #F4EAD3; border-radius: 22px; padding: 26px 24px; text-align: center; }
.mh-policy-title { margin: 0 0 14px; font-size: 18px; font-weight: 900; letter-spacing: 0.08em; }
.mh-policy-principles { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 18px; font-size: 13px; font-weight: 700; color: #6B6050; }
.mh-support-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 20px auto 0; max-width: 640px; }
.mh-support-card { flex: 1; min-width: 130px; padding: 12px 10px; border-radius: 14px; background: #FFFDF7; border: 2px solid #EFE3CB; }
.mh-support-value { font-size: 20px; font-weight: 900; }
.mh-support-label { font-size: 12px; font-weight: 700; color: #8A7E68; }
.mh-support-month { margin: 8px 0 0; font-size: 11px; color: #A79A82; }
.mh-support-note { max-width: 680px; margin: 10px auto 0; font-size: 12px; font-weight: 700; color: #6B6050; line-height: 1.8; }
.mh-policy-btns { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-top: 18px; }
.mh-btn-support { display: flex; align-items: center; min-height: 44px; padding: 8px 22px; border-radius: 999px; background: #2B5EA7; border: 2px solid #3A342B; color: #FFFDF7; text-decoration: none; font-size: 14px; font-weight: 900; box-shadow: 0 4px 0 rgba(58, 52, 43, 0.2); transition: transform 0.2s ease; }
.mh-btn-support:hover { transform: translateY(-2px); }
.mh-btn-support:focus-visible { box-shadow: 0 0 0 3px #D94F3D; }
.mh-btn-about { display: flex; align-items: center; min-height: 44px; padding: 8px 22px; border-radius: 999px; background: #FFFDF7; border: 2px solid #3A342B; color: #3A342B; text-decoration: none; font-size: 14px; font-weight: 900; transition: transform 0.2s ease; }
.mh-btn-about:hover { transform: translateY(-2px); }

/* フッター */
.mh-footer { background: #FFFDF7; border-top: 2px solid #EFE6D2; padding: 24px 20px 32px; }
.mh-footer-links { max-width: 1180px; margin: 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 4px; }
.mh-footer-link { padding: 6px 12px; border-radius: 999px; text-decoration: none; color: #7A6F5C; font-size: 13px; font-weight: 700; transition: background 0.2s ease; }
.mh-footer-link:hover { background: #F4EAD3; }
.mh-footer-note { text-align: center; margin: 16px 8px 0; font-size: 12px; color: #B4A88F; line-height: 1.8; }
.mh-footer-preview { text-align: center; margin: 10px 0 0; font-size: 12px; color: #B4A88F; }
`;
