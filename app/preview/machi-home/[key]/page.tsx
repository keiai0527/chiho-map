import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCities, getMembersByCity } from "@/lib/data";
import type { CityId } from "@/lib/types";
import PostalWidget from "../PostalWidget";
import { CrayonHeader, CrayonFooter } from "../crayon";
import {
  MACHI_TOP,
  sub,
  TINT,
  PAGES,
  PAGE_KEYS,
  GEO_ORDER,
  type PageDef,
} from "../machi-data";

export function generateStaticParams() {
  return PAGE_KEYS.map((key) => ({ key }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const page = PAGES[key];
  const title = page ? `${page.title}｜地方議員マップ` : "地方議員マップ";
  // 自ページを canonical に（未指定だとルートレイアウトの「/」を継承してしまう）
  return {
    title,
    description: page?.lead,
    alternates: { canonical: page ? sub(key) : undefined },
  };
}

/** 市カード一覧（cities widget）— 地理順・実データの掲載数 */
async function CityGrid() {
  const all = await getCities();
  const byId = new Map(all.map((c) => [c.id, c]));
  const ids = GEO_ORDER.filter((id) => byId.has(id as CityId));
  const lists = await Promise.all(ids.map((id) => getMembersByCity(id as CityId)));
  return (
    <div className="sp-cities">
      {ids.map((id, i) => (
        <Link className="sp-cityc" href={`/${id}`} key={id}>
          <span className="sp-cityc-name">{byId.get(id as CityId)!.name}</span>
          <span className="sp-cityc-count">議員 {lists[i].length}名</span>
        </Link>
      ))}
    </div>
  );
}

export default async function MachiSubPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const page: PageDef | undefined = PAGES[key];
  if (!page) notFound();

  const tint = TINT[page.color] || "#F4EAD3";
  const related = PAGE_KEYS.filter((k) => k !== key).map((k) => ({ key: k, ...PAGES[k] }));

  return (
    <div
      className="sp-root"
      style={{ "--pc": page.color, "--pt": tint } as React.CSSProperties}
    >
      <CrayonHeader />

      {/* ページヒーロー */}
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">{page.glyph}</span>
        <h1 className="sp-h1">{page.title}</h1>
        <p className="sp-lead">{page.lead}</p>
      </section>

      <main className="sp-main">
        {/* 郵便番号検索：クレヨンUIの検索部品を埋め込み */}
        {page.widget === "postal" && <PostalWidget />}

        {/* 市カード一覧 */}
        {page.widget === "cities" && <CityGrid />}

        {/* チップ */}
        {page.chips && (
          <section className="sp-chips">
            {page.chips.map((ch) => (
              <Link className="sp-chip" href={ch.href} key={ch.label}>{ch.label}</Link>
            ))}
          </section>
        )}

        {/* 説明カード */}
        {page.items && (
          <section className="sp-items">
            {page.items.map((it) =>
              it.href ? (
                <Link className="sp-item" href={it.href} key={it.title}>
                  <span className="sp-item-head">
                    <span className="sp-item-title">{it.title}</span>
                    <span className="sp-item-meta">{it.meta}</span>
                  </span>
                  <span className="sp-item-desc">{it.desc}</span>
                </Link>
              ) : (
                <div className="sp-item" key={it.title}>
                  <span className="sp-item-head">
                    <span className="sp-item-title">{it.title}</span>
                    <span className="sp-item-meta">{it.meta}</span>
                  </span>
                  <span className="sp-item-desc">{it.desc}</span>
                </div>
              ),
            )}
          </section>
        )}

        {page.note && <p className="sp-note">{page.note}</p>}

        {/* 本物の機能への導線 */}
        {page.ctas && page.ctas.length > 0 && (
          <section className="sp-cta-band">
            <p className="sp-cta-lead">この機能を、実際に使ってみましょう。</p>
            <div className="sp-cta-row">
              {page.ctas.map((c) => (
                <Link key={c.label} href={c.href} className={`sp-cta sp-cta-${c.kind || "primary"}`}>
                  {c.label} {c.kind === "tertiary" ? "" : "→"}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ほかの機能 */}
        <section className="sp-related">
          <h2 className="sp-rel-h">ほかのまちの場所もみる</h2>
          <div className="sp-rels">
            {related.map((rl) => (
              <Link className="sp-rel" href={sub(rl.key)} key={rl.key}>
                <span className="sp-rel-ic" aria-hidden="true" style={{ background: rl.color }}>{rl.glyph}</span>
                {rl.label}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <CrayonFooter />
      <p style={{ textAlign: "center", margin: "0 0 24px", fontSize: 12, color: "#B4A88F" }}>
        <Link href={MACHI_TOP} style={{ color: "#B4A88F" }}>← まちトップにもどる</Link>
      </p>
    </div>
  );
}
