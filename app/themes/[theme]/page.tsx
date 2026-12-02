import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllMembers, getCities, getPartyMap } from "@/lib/data";
import {
  LIFE_THEMES,
  LIFE_THEME_MAP,
  THEME_COVERS,
  matchThemesForMember,
} from "@/lib/themes";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";

export const revalidate = false;
export const dynamicParams = false;

export async function generateStaticParams() {
  return LIFE_THEMES.map((t) => ({ theme: t.id }));
}

type Params = Promise<{ theme: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { theme } = await params;
  const t = LIFE_THEME_MAP.get(theme);
  if (!t) return {};
  return {
    title: `${t.label}に取り組む市議会議員`,
    description: `${t.label}（${t.blurb}）を市議会で取り上げている議員を一覧。`,
    alternates: { canonical: `/themes/${t.id}` },
  };
}

export default async function ThemePage({ params }: { params: Params }) {
  const { theme } = await params;
  const t = LIFE_THEME_MAP.get(theme);
  if (!t) notFound();

  const all = await getAllMembers();
  const cities = await getCities();
  const cityName = new Map<string, string>(cities.map((c) => [c.id as string, c.name]));
  const partyMap = await getPartyMap();

  const matched = all.filter((m) => matchThemesForMember(m).includes(t.id));

  // 市ごとにまとめる
  const byCity = new Map<string, typeof matched>();
  for (const m of matched) {
    const arr = byCity.get(m.cityId) ?? [];
    arr.push(m);
    byCity.set(m.cityId, arr);
  }

  return (
    <CrayonPage color={COLORS.pink} backHref="/themes">
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">{t.label.slice(0, 1)}</span>
        <h1 className="sp-h1">{t.label}</h1>
        <p className="sp-lead">
          {t.blurb}
          <br />
          このテーマを市議会で取り上げたことがある議員：<strong>{matched.length}名</strong>
        </p>
      </section>

      <main className="sp-main">
        {THEME_COVERS[t.id] && (
          <section className="sp-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 900 }}>{t.label}では、市議会で何を扱う？</h2>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: "#6B6050", lineHeight: 1.8 }}>
              {t.label}では、{THEME_COVERS[t.id]}が議論されます。
            </p>
          </section>
        )}

        {matched.length === 0 ? (
          <section className="sp-card" style={{ textAlign: "center" }}>
            <p style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>まだこのテーマで整備済みの議員がいません</p>
            <p style={{ margin: "6px 0 0", fontSize: 13, fontWeight: 500, color: "#8A7E68" }}>
              議会の会議録をもとに順次追加しています。他のテーマもご覧ください。
            </p>
          </section>
        ) : (
          [...byCity.entries()].map(([cityId, ms]) => (
            <section key={cityId}>
              <h2 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 900, color: "#7A6F5C" }}>
                {cityName.get(cityId) ?? cityId}（{ms.length}名）
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {ms.map((m) => {
                  const party = partyMap.get(m.partyId);
                  return (
                    <Link
                      key={m.id}
                      href={`/giin/${m.id}`}
                      className="sp-item"
                      style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: "12px 16px" }}
                    >
                      <span aria-hidden style={{ height: 8, width: 30, flex: "none", borderRadius: 999, background: party?.color ?? "#94a3b8" }} />
                      <span style={{ fontSize: 15, fontWeight: 900 }}>{m.name}</span>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: "#8A7E68" }}>
                        {party?.shortName ?? "不明"} ／ {m.electoralDistrict}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))
        )}

        <p className="sp-note">
          ※「そのテーマに触れた発言・活動が公的情報で確認できる」議員を集めた<strong>入口の目安</strong>です。
          順序は運営者の評価ではありません。詳しい中身と出典は、各議員ページの「この議員が議会で取り上げたこと」で確認できます。
        </p>

        <section className="sp-related">
          <h2 className="sp-rel-h">ほかのテーマ</h2>
          <div className="sp-rels">
            {LIFE_THEMES.filter((x) => x.id !== t.id).map((x) => (
              <Link className="sp-rel" href={`/themes/${x.id}`} key={x.id}>
                {x.label}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </CrayonPage>
  );
}
