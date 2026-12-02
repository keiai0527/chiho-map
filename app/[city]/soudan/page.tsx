import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SoudanNavi from "@/components/SoudanNavi";
import { getCities } from "@/lib/data";
import { getCitySoudan } from "@/lib/soudan/cities";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";

export const revalidate = false;
export const dynamicParams = false;

export async function generateStaticParams() {
  const cities = await getCities();
  // 相談ナビのデータがある都市だけ生成（公開中の全都市をカバー）
  return cities.filter((c) => getCitySoudan(c.id)).map((c) => ({ city: c.id }));
}

type Params = Promise<{ city: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { city } = await params;
  const data = getCitySoudan(city);
  if (!data) return {};
  return {
    title: `${data.cityName}のくらしの相談ナビ`,
    description: `お金・仕事・住まい・子育て・介護・医療などの困りごとに、${data.cityName}の公的な相談窓口と使える可能性がある制度を質問形式でご案内します。`,
    alternates: { canonical: `/${data.cityId}/soudan` },
  };
}

export default async function CitySoudanPage({ params }: { params: Params }) {
  const { city } = await params;
  const data = getCitySoudan(city);
  if (!data) notFound();

  return (
    <CrayonPage
      color={COLORS.green}
      homeHref="/"
      backHref={`/${data.cityId}`}
      backLabel={`← ${data.cityName}のページにもどる`}
    >
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden>
          相
        </span>
        <h1 className="sp-h1">{data.cityName}のくらしの相談ナビ</h1>
        <p className="sp-lead">
          いくつかの質問に答えると、{data.cityName}
          の公的な相談窓口と、使える可能性がある制度をご案内します。
          回答は保存されません。
        </p>
      </section>
      <main className="sp-main">
        <SoudanNavi city={data} />
        <p className="sp-note">
          別の市にお住まいの方は
          <Link href="/soudan" style={{ color: "#2B5EA7", textDecoration: "underline", margin: "0 2px" }}>
            都市の選択ページ
          </Link>
          からどうぞ。
        </p>
      </main>
    </CrayonPage>
  );
}
