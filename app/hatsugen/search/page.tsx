import Link from "next/link";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";
import { searchSpeeches } from "@/lib/speech-search";

/**
 * サイト内 発言検索（試作）。
 * GET フォーム（?q=）を真実の源にし、サーバー側で検索して結果をそのまま描画する。
 * JavaScript 無効でも動く。クライアントコンポーネント不要。
 */

export const dynamic = "force-dynamic";

export const metadata = {
  title: "発言を検索する",
  description:
    "キーワードを入れると、市議会での議員の発言を横断して探せます（大阪・横浜・名古屋・札幌・福岡）。出典・原文リンク付き。",
  alternates: { canonical: "/hatsugen/search" },
};

type SearchParams = Promise<{ q?: string }>;

const EXAMPLES = ["保育所", "防災", "介護", "給食", "自転車"];

export default async function SpeechSearchPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const result = query ? await searchSpeeches(query) : null;

  return (
    <CrayonPage color={COLORS.blue}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">探</span>
        <h1 className="sp-h1">発言を検索する</h1>
        <p className="sp-lead">
          気になる言葉を入れると、市議会での議員の発言を横断して探せます。
          いまは <strong>大阪・横浜・名古屋・札幌・福岡</strong> の会議録に対応しています（β版）。
        </p>
      </section>

      <main className="sp-main">
        <form className="sp-form" method="get" action="/hatsugen/search">
          <input
            className="sp-input"
            type="search"
            name="q"
            defaultValue={query}
            placeholder="例：保育所、防災、介護"
            aria-label="発言のキーワード"
          />
          <button className="sp-form-btn" type="submit">さがす</button>
        </form>

        <div className="sp-chips">
          {EXAMPLES.map((ex) => (
            <Link className="sp-chip" key={ex} href={`/hatsugen/search?q=${encodeURIComponent(ex)}`}>
              {ex}
            </Link>
          ))}
        </div>

        {result && (
          <>
            <p className="sp-note" style={{ textAlign: "left", fontSize: 13 }}>
              「<strong>{query}</strong>」を含む発言 <strong>{result.total}</strong> 件
              {result.total > result.hits.length &&
                `（新しい順に ${result.hits.length} 件を表示）`}
            </p>

            {result.total === 0 ? (
              <p className="sp-note">
                見つかりませんでした。別の言葉でお試しください（短い語・ひらがな等）。
              </p>
            ) : (
              <div className="sp-items">
                {result.hits.map((h, i) => (
                  <div className="sp-item" key={`${h.memberId}-${i}`}>
                    <div className="sp-item-head">
                      <Link
                        className="sp-item-title"
                        href={`/giin/${h.memberId}`}
                        style={{ color: "#2B5EA7" }}
                      >
                        {h.memberName}
                      </Link>
                      <span className="sp-item-meta">{h.cityName}</span>
                      <span className="sp-item-meta" style={{ color: "#8A7E68" }}>
                        {h.date}
                      </span>
                    </div>
                    <p className="sp-item-desc">{h.snippet}</p>
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        flexWrap: "wrap",
                        alignItems: "baseline",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ color: "#A79A82" }}>{h.source}</span>
                      {h.sourceUrl && (
                        <a
                          href={h.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#2B5EA7", textDecoration: "underline" }}
                        >
                          原文（会議録）を見る ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {!result && (
          <p className="sp-note">
            キーワードを入れて「さがす」を押すと、市議会での発言から探せます。
          </p>
        )}

        <p className="sp-note">
          ※ 出典は各市議会の公式会議録です。発言は一部抜粋のため、全文は
          「原文（会議録）を見る」からご確認ください。運営者による評価は加えていません。
        </p>
      </main>
    </CrayonPage>
  );
}
