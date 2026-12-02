import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MemberSearch } from "@/components/MemberSearch";
import {
  getCities,
  getCity,
  getKaihaMap,
  getMembersByCity,
  getParties,
} from "@/lib/data";
import type { CityId } from "@/lib/types";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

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
    title: `${c.name}の市議会議員一覧`,
    description: `${c.councilName}の議員 約${c.approxMemberCount}名を会派・選挙区別に検索・絞り込み。`,
    alternates: { canonical: `/${c.id}` },
  };
}

export default async function CityPage({ params }: { params: Params }) {
  const { city } = await params;
  const c = await getCity(city as CityId);
  if (!c) notFound();

  const members = await getMembersByCity(city as CityId);
  const parties = await getParties();
  const kaihaMap = await getKaihaMap(city as CityId);

  // この市に発言データ（notableQuotes / keyPolicies）が1件でもあるか。
  // 無ければ「基礎情報のみ掲載」の案内を目立つ形で出す（発言欄が空でも
  // 「壊れている・手抜き」と誤解されないための明示）。
  const hasAnySpeech = members.some(
    (m) =>
      (m.notableQuotes && m.notableQuotes.length > 0) ||
      (m.keyPolicies && m.keyPolicies.length > 0),
  );

  // 選挙区一覧（公式名簿に出てきた順を保ちつつ重複除去）
  const districtSet = new Set<string>();
  for (const m of members) districtSet.add(m.electoralDistrict);
  const districts = [...districtSet];

  // 会派一覧（マスタ順）
  const kaihaList = [...kaihaMap.values()].map((k) => ({
    id: k.id,
    name: k.name,
    shortName: k.shortName,
  }));

  // データを client component に渡せる形に変換
  const memberViews = members.map((m) => ({
    id: m.id,
    name: m.name,
    nameKana: m.nameKana,
    partyId: m.partyId,
    parliamentaryGroupId: m.parliamentaryGroupId,
    electoralDistrict: m.electoralDistrict,
    termsServed: m.termsServed,
    hasOfficialLink: Boolean(m.officialProfileUrl || m.websiteUrl),
    hasSnsLink: Boolean(
      m.twitterUrl || m.facebookUrl || m.instagramUrl || m.youtubeUrl,
    ),
    hasCareerMilestones: Boolean(
      m.careerMilestones && m.careerMilestones.length > 0,
    ),
    hasSpeech: Boolean(
      (m.notableQuotes && m.notableQuotes.length > 0) ||
        (m.keyPolicies && m.keyPolicies.length > 0),
    ),
    hasSource: Boolean(m.officialSources && m.officialSources.length > 0),
  }));

  const partyViews = parties.map((p) => ({
    id: p.id,
    name: p.name,
    shortName: p.shortName,
    color: p.color,
  }));

  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <p style={{ margin: 0, fontSize: 12, fontWeight: 900, letterSpacing: "0.14em", color: "#8A7E68" }}>
          {c.councilName}
        </p>
        <h1 className="sp-h1" style={{ marginTop: 8 }}>{c.name}の市議会議員</h1>
        <p style={{ margin: "10px 0 0", fontSize: 14, fontWeight: 700, color: "#6B6050" }}>
          掲載 {members.length} / 想定 {c.approxMemberCount} 名
        </p>
        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
          <Link href={`/hikaku/${c.id}`} className="sp-chip">区ごとに比較する</Link>
          <Link href="/themes" className="sp-chip">生活テーマから探す</Link>
        </div>
      </section>

      <main className="sp-main">
        {/* β版・出典の注意 */}
        <aside className="sp-card" style={{ padding: "16px 18px", background: "#FAEFD2", borderColor: "#E2A93B", fontSize: 12.5, fontWeight: 500, color: "#6b5a2e", lineHeight: 1.8 }}>
          <span style={{ marginRight: 6, borderRadius: 6, background: "#E2A93B", color: "#FFFDF7", padding: "1px 8px", fontWeight: 900, fontSize: 11 }}>β版</span>
          {c.councilName}の公式名簿
          {members[0]?.source?.fetchedAt ? `（取得日: ${members[0].source.fetchedAt}）` : ""}
          をもとに作成しています。
          <strong>複数政党の合同会派に所属する議員の政党表示、ふりがな、当選回数等に暫定情報を含む場合があります</strong>。 公式名簿:{" "}
          <a href={c.sources.byKaiha} style={{ color: "#2B5EA7", fontWeight: 700 }}>{c.councilName} 会派別名簿 →</a>
          {" / "}
          <Link href="/about" style={{ color: "#2B5EA7", fontWeight: 700 }}>データの注意点</Link>
        </aside>

        {!hasAnySpeech && members.length > 0 && (
          <aside className="sp-card" style={{ padding: "16px 18px", background: "#E1EAF6", borderColor: "#2B5EA7", fontSize: 13.5, fontWeight: 500, color: "#2f4a72", lineHeight: 1.85 }}>
            <span style={{ marginRight: 6, borderRadius: 6, background: "#2B5EA7", color: "#FFFDF7", padding: "1px 8px", fontWeight: 900, fontSize: 11 }}>基礎情報を掲載中</span>
            この市は現在、<strong>議員の基本情報（氏名・ふりがな・選挙区・所属会派）</strong>を掲載しています。
            発言・議会質問・経歴・委員会などの詳細データは<strong>順次追加予定</strong>です。
            各議員ページには、市議会の会議録で本人の発言を検索できるリンクを用意しています。
          </aside>
        )}

        {members.length === 0 ? (
          <div className="sp-card" style={{ textAlign: "center" }}>
            <p style={{ margin: 0, fontWeight: 900 }}>データ収集中</p>
          </div>
        ) : (
          <Suspense fallback={<StaticMemberList members={memberViews} parties={partyViews} kaihaList={kaihaList} />}>
            <MemberSearch
              members={memberViews}
              parties={partyViews}
              kaihaList={kaihaList}
              districts={districts}
            />
          </Suspense>
        )}
      </main>
    </CrayonPage>
  );
}

// Server-rendered fallback：MemberSearch（client）が読み込まれるまでに表示。
// SEO/SNSクローラ・JS無効環境でも議員一覧を可視化する役割を兼ねる。
function StaticMemberList({
  members,
  parties,
  kaihaList,
}: {
  members: {
    id: string;
    name: string;
    partyId: string;
    parliamentaryGroupId: string;
    electoralDistrict: string;
    hasCareerMilestones?: boolean;
    hasSpeech?: boolean;
    hasSnsLink?: boolean;
    hasSource?: boolean;
  }[];
  parties: { id: string; shortName: string; color: string }[];
  kaihaList: { id: string; shortName: string }[];
}) {
  const partyMap = new Map(parties.map((p) => [p.id, p]));
  const kaihaMap = new Map(kaihaList.map((k) => [k.id, k]));
  const tag = (bg: string, color: string, label: string) => (
    <span style={{ flex: "none", borderRadius: 999, background: bg, color, padding: "2px 8px", fontSize: 10, fontWeight: 900 }}>{label}</span>
  );
  return (
    <div>
      <p style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700, color: "#8A7E68" }}>
        {members.length}名 該当 / 全{members.length}名（検索フィルタはJavaScript有効環境で利用可能）
      </p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
        {members.map((m) => {
          const party = partyMap.get(m.partyId);
          const kaiha = kaihaMap.get(m.parliamentaryGroupId);
          return (
            <li key={m.id}>
              <Link
                href={`/giin/${m.id}`}
                style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, borderRadius: 16, border: "2px solid #EFE3CB", background: "#FFFDF7", padding: "12px 14px", textDecoration: "none", color: "#3A342B" }}
              >
                <span style={{ height: 8, width: 26, flex: "none", borderRadius: 999, backgroundColor: party?.color ?? "#94a3b8" }} />
                <span style={{ fontSize: 15, fontWeight: 900 }}>{m.name}</span>
                {m.hasSpeech && tag("#E1EAF6", "#2B5EA7", "発言あり")}
                {m.hasCareerMilestones && tag("#E3F0E8", "#3E8E5C", "経歴あり")}
                {m.hasSnsLink && tag("#F0E8F6", "#7b4fa0", "SNSあり")}
                {m.hasSource && tag("#FAEFD2", "#a5751a", "公式出典あり")}
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#8A7E68" }}>{party?.shortName ?? "不明"} ／ {m.electoralDistrict}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#A79A82" }}>{kaiha?.shortName ?? ""}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
