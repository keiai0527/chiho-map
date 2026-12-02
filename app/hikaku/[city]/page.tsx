import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getCities,
  getCity,
  getKaihaMap,
  getMembersByCity,
  getPartyMap,
} from "@/lib/data";
import { LIFE_THEME_MAP, matchThemesForMember } from "@/lib/themes";
import type { CityId, Member } from "@/lib/types";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";

export const revalidate = false;
export const dynamicParams = false;

export async function generateStaticParams() {
  const cities = await getCities();
  return cities.map((c) => ({ city: c.id }));
}

type Params = Promise<{ city: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { city } = await params;
  const c = await getCity(city as CityId);
  if (!c) return {};
  return {
    title: `${c.name}の市議を区ごとに比較`,
    description: `${c.councilName}の議員を、選挙区（区）ごとに横並びで比較。政党・会派・当選回数・議会で取り上げたテーマ・公式情報をまとめて確認できます。`,
    alternates: { canonical: `/hikaku/${c.id}` },
  };
}

function themeLabelsFor(m: Member): string[] {
  return matchThemesForMember(m)
    .map((id) => LIFE_THEME_MAP.get(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .slice(0, 4)
    .map((t) => `${t.emoji}${t.label}`);
}

export default async function HikakuCityPage({ params }: { params: Params }) {
  const { city } = await params;
  const c = await getCity(city as CityId);
  if (!c) notFound();

  const members = await getMembersByCity(city as CityId);
  const partyMap = await getPartyMap();
  const kaihaMap = await getKaihaMap(city as CityId);

  // 選挙区（区）ごとにまとめる
  const byDistrict = new Map<string, Member[]>();
  for (const m of members) {
    const arr = byDistrict.get(m.electoralDistrict) ?? [];
    arr.push(m);
    byDistrict.set(m.electoralDistrict, arr);
  }
  const districts = [...byDistrict.keys()];

  return (
    <CrayonPage color={COLORS.green} backHref={`/${c.id}`} backLabel={`← ${c.name}の議員一覧`}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">比</span>
        <h1 className="sp-h1">{c.name}の市議を、区ごとに比較する</h1>
        <p className="sp-lead">
          <span style={{ fontSize: 13, fontWeight: 700, color: "#3E8E5C" }}>{c.councilName}</span>
          <br />
          選挙の前や、自分の区の議員を知りたいときに。同じ区の議員を横に並べて、政党・会派・当選回数・
          議会で取り上げているテーマ・公式情報の有無を見くらべられます。
        </p>
      </section>

      <main className="sp-main">
        <p style={{ margin: 0, textAlign: "center", fontSize: 12, fontWeight: 500, color: "#A79A82", lineHeight: 1.8 }}>
          ※ 並び順は名簿順で、運営者による評価・順位づけではありません。
          「テーマ」は会議録・公式情報に基づく入口の目安です。詳しい発言内容と出典は各議員ページで確認できます。
        </p>

        <section className="sp-card" style={{ background: "#E9F3EC", borderColor: "#C7E1D1" }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 900, color: "#2f6d47" }}>このページの見方</h2>
          <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 5, fontSize: 14, fontWeight: 700, color: "#2f6d47", lineHeight: 1.7 }}>
            <li>まず自分の区を選ぶ</li>
            <li>同じ区の議員を見比べる</li>
            <li>気になるテーマを見つける</li>
            <li>詳しい発言は議員ページで確認する</li>
          </ol>
        </section>

        {/* 区へのジャンプ */}
        <nav className="sp-chips" style={{ justifyContent: "flex-start" }}>
          {districts.map((d) => (
            <a key={d} className="sp-chip" href={`#${encodeURIComponent(d)}`}>
              {d}（{byDistrict.get(d)!.length}）
            </a>
          ))}
        </nav>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {districts.map((d) => {
            const ms = byDistrict.get(d)!;
            return (
              <section key={d} id={encodeURIComponent(d)} style={{ scrollMarginTop: 16 }}>
                <h2 style={{ margin: "0 0 12px", fontSize: 19, fontWeight: 900, color: "#3A342B", letterSpacing: "0.04em" }}>
                  {d}
                  <span style={{ marginLeft: 8, fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>{ms.length}名</span>
                </h2>

                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 12 }}>
                  {ms.map((m) => {
                    const party = partyMap.get(m.partyId);
                    const kaiha = kaihaMap.get(m.parliamentaryGroupId);
                    const themes = themeLabelsFor(m);
                    const hasOfficial = Boolean(
                      m.officialProfileUrl || m.websiteUrl,
                    );
                    const hasSns = Boolean(
                      m.twitterUrl ||
                        m.facebookUrl ||
                        m.instagramUrl ||
                        m.youtubeUrl,
                    );
                    const verified = m.dataConfidence === "verified";
                    return (
                      <li key={m.id} className="sp-item" style={{ padding: "18px 20px" }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                          <span
                            style={{
                              marginTop: 7,
                              width: 10,
                              height: 10,
                              flexShrink: 0,
                              borderRadius: "50%",
                              backgroundColor: party?.color ?? "#94a3b8",
                            }}
                            aria-hidden
                          />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 8px" }}>
                              <Link
                                href={`/giin/${m.id}`}
                                style={{ fontSize: 16, fontWeight: 900, color: "#3A342B", borderBottom: "2px solid #EFE3CB", paddingBottom: 1 }}
                              >
                                {m.name}
                              </Link>
                              <span style={{ fontSize: 12, fontWeight: 700, color: "#8A7E68" }}>
                                {party?.name ?? "政党不明"}
                                {kaiha?.name ? ` ／ ${kaiha.name}` : ""}
                              </span>
                            </div>

                            <dl style={{ margin: "10px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "6px 16px" }}>
                              <Cell label="当選回数">
                                {m.termsServed != null ? `${m.termsServed}期` : "収集中"}
                              </Cell>
                              <Cell label="情報の確かさ">
                                {verified ? (
                                  <span style={{ borderRadius: 6, padding: "2px 8px", background: "#DCEFE3", color: "#2f6d47", fontWeight: 700 }}>
                                    公式情報で確認済み
                                  </span>
                                ) : (
                                  <span style={{ borderRadius: 6, padding: "2px 8px", background: "#F1EADB", color: "#8A7E68", fontWeight: 700 }}>
                                    整備中（一部暫定）
                                  </span>
                                )}
                              </Cell>
                              <Cell label="公式サイト">{hasOfficial ? "あり" : "—"}</Cell>
                              <Cell label="公式SNS">{hasSns ? "あり" : "—"}</Cell>
                            </dl>

                            {themes.length > 0 && (
                              <div style={{ marginTop: 10 }}>
                                <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 700, color: "#A79A82" }}>
                                  議会で取り上げたテーマ
                                </p>
                                <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 6 }}>
                                  {themes.map((t) => (
                                    <li key={t} style={{ borderRadius: 999, padding: "2px 10px", background: "#E9F3EC", fontSize: 11.5, fontWeight: 700, color: "#3E8E5C" }}>
                                      {t}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </CrayonPage>
  );
}

function Cell({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
      <dt style={{ color: "#A79A82", fontWeight: 700 }}>{label}：</dt>
      <dd style={{ margin: 0, color: "#4a4437", fontWeight: 700 }}>{children}</dd>
    </div>
  );
}
