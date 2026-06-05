import Link from "next/link";
import { JapanMap } from "@/components/JapanMap";
import { PostalCodeSearch } from "@/components/PostalCodeSearch";
import { getCities, getMembersByCity } from "@/lib/data";
import type { CityId } from "@/lib/types";

export const revalidate = false;

export default async function Home() {
  const cities = await getCities();
  const counts = await Promise.all(
    cities.map(async (c) => {
      const members = await getMembersByCity(c.id as CityId);
      const cmCount = members.filter(
        (m) => m.careerMilestones && m.careerMilestones.length > 0,
      ).length;
      return { id: c.id, count: members.length, cmCount };
    }),
  );
  const totalReal = counts.reduce((sum, c) => sum + c.count, 0);
  const totalApprox = cities.reduce((sum, c) => sum + c.approxMemberCount, 0);
  const totalCm = counts.reduce((sum, c) => sum + c.cmCount, 0);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <header className="mb-10 sm:mb-14">
        <p className="mb-2 text-xs font-medium tracking-widest text-slate-500">
          CHIHOGIIN.JP
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          地方議員マップ
        </h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600 sm:text-lg">
          あなたの街の市議会議員を、公式情報をもとに見える化するサイトです。
          「名前は見たことがあるけど、何をしている人か分からない」
          「自分の区の議員を知りたい」「選挙前に活動を確認したい」——
          そんなとき、<strong>まず最初に見るための入口</strong>を目指しています。
        </p>
        <p className="mt-2 text-sm text-slate-500">
          国会議員マップ（
          <a
            href="https://kokkaimap.jp"
            target="_blank"
            rel="noopener"
            className="text-slate-700 underline-offset-2 hover:underline"
          >
            kokkaimap.jp
          </a>
          ）の地方議員バージョンです。
        </p>
      </header>

      {/* ── 地方議員は生活に近いことを決めている（初心者向け説明） ── */}
      <section className="mb-8 rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-sky-900 sm:text-xl">
          🗳️ 地方議員は、あなたの生活に近いことを決めています
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          国会が「国全体のこと」を決めるのに対して、市議会議員は
          <strong>保育・学校・給食・ゴミ・道路・公園・介護・防災・市営住宅・
          上下水道・地域の交通</strong>など、
          <strong>あなたの暮らしに近いテーマ</strong>を話し合って決めています。
        </p>
        <ul className="mt-3 grid grid-cols-3 gap-1.5 text-xs text-sky-900 sm:grid-cols-6">
          {[
            "🧸 保育", "🏫 学校・給食", "🌳 ゴミ・公園",
            "🚌 道路・交通", "🧓 介護・福祉", "🌊 防災",
          ].map((x) => (
            <li
              key={x}
              className="rounded-lg bg-white/80 px-2 py-1.5 text-center"
            >
              {x}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/themes"
            className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-4 py-2 text-sm font-bold text-white hover:bg-sky-700"
          >
            🏷 生活テーマから探す
          </Link>
          <Link
            href="/hajimete"
            className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-white px-4 py-2 text-sm font-bold text-sky-700 hover:border-sky-400"
          >
            📖 はじめての地方議会
          </Link>
        </div>
      </section>

      <details
        className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 detail-toggle"
      >
        <summary className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-emerald-900 flex items-center gap-2">
                <span aria-hidden>🌱</span>
                <span>運営からのお願い</span>
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-emerald-900 leading-relaxed">
                本サイトは<strong>個人運営のβ版</strong>です。長く運営を続けられるよう、温かい目で見守ってください。
              </p>
            </div>
            <span className="text-[11px] sm:text-xs text-emerald-700 whitespace-nowrap shrink-0 mt-1 underline-offset-2 hover:underline">
              <span className="when-closed">続きを見る ▼</span>
              <span className="when-open">閉じる ▲</span>
            </span>
          </div>
        </summary>
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 space-y-2.5 text-xs sm:text-sm leading-relaxed text-emerald-900 border-t border-emerald-200 pt-3 mt-1">
          <p>
            現在は政令指定都市5市（札幌・横浜・名古屋・大阪・福岡）からスタートしていますが、他の自治体も順次追加していく予定です。
          </p>
          <p>
            サーバー費用や運営の継続性については、サイト応援金、将来的には<strong>クラウドファンディング等の活用も視野に</strong>、長く運営を続けられる仕組みを考えています。
          </p>
          <p>
            ご意見・誤りのご指摘は
            <Link href="/correction" className="underline-offset-2 hover:underline font-medium">
              訂正依頼フォーム
            </Link>
            よりお気軽にお寄せください。
          </p>
        </div>
      </details>

      <details
        className="mb-8 rounded-xl border border-amber-200 bg-amber-50 detail-toggle"
      >
        <summary className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="rounded bg-amber-200 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-amber-900">
                  β版（機能拡張中・データ整備中）
                </span>
              </div>
              <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                5市対応・暫定表示あり・<strong>非公式・個人運営</strong>の情報サイトです。
              </p>
            </div>
            <span className="text-[11px] sm:text-xs text-amber-700 whitespace-nowrap shrink-0 mt-1 underline-offset-2 hover:underline">
              <span className="when-closed">詳細を見る ▼</span>
              <span className="when-open">閉じる ▲</span>
            </span>
          </div>
        </summary>
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 border-t border-amber-200 pt-3 mt-1">
          <p className="mb-3 text-xs sm:text-sm text-amber-900">
            「β版＝情報が薄い」という意味ではなく、
            <strong>基礎データから段階的に機能・情報を拡張中</strong>の意味です。
          </p>
          <ul className="space-y-1.5 text-xs sm:text-sm text-amber-900">
            <li className="flex gap-2">
              <span aria-hidden>•</span>
              <span>
                <strong>対応は5市のみ</strong>（大阪・名古屋・横浜・福岡・札幌）。
                他の政令指定都市は順次拡張予定。
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden>•</span>
              <span>
                <strong>各市議会公式名簿をもとに作成</strong>（取得日: 2026年5月29日）。
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden>•</span>
              <span>
                <strong>一部に暫定表示があります</strong>。
                合同会派の政党表示・推定ふりがな等（
                <Link href="/about" className="underline-offset-2 hover:underline">
                  詳細
                </Link>
                ）。
              </span>
            </li>
            <li className="flex gap-2">
              <span aria-hidden>•</span>
              <span>
                <strong>誤りを見つけたら訂正依頼を</strong>。各議員ページに窓口あり。
              </span>
            </li>
          </ul>
        </div>
      </details>

      <div className="mb-10">
        <JapanMap />
      </div>

      <PostalCodeSearch />

      <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900">
        一部議員から、<strong>本人発言・議会質問の出典付き掲載</strong>を開始しています。今後、対象議員や対応自治体を順次拡大予定です。
      </p>

      <section
        aria-label="掲載項目"
        className="mb-10 grid gap-4 sm:mb-12 sm:grid-cols-2"
      >
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <h2 className="mb-2 text-sm font-semibold text-emerald-900">
            ✓ 現在掲載中の情報
          </h2>
          <ul className="space-y-1 text-sm text-emerald-900">
            <li>・氏名 / ふりがな</li>
            <li>・所属市議会 / 所属政党 / 所属会派 / 選挙区</li>
            <li>・当選回数（5市の主要議員 100名以上）</li>
            <li>・<strong>経歴・役職（議長歴・委員会・党/会派内役職）約189名分</strong></li>
            <li>・<strong>所属委員会（5市すべて全議員 362名分）</strong></li>
            <li>・公式SNS（X / Facebook / Instagram / YouTube）</li>
            <li>・本人公式サイト / 事務所サイト</li>
            <li>・市議会公式 議員プロフィールリンク</li>
            <li>・会議録検索リンク（議員名で本人発言を全件検索）</li>
            <li>・<strong>本人発言・議会質問の出典付き掲載（一部議員から開始済み）</strong></li>
            <li>・<strong>一次情報の出典リンク集（議会公式 / 政党公式 / 本人公式）約148名分・269件</strong></li>
            <li>・データ信頼度・最終確認日</li>
          </ul>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">
            ◯ 今後追加予定の情報
          </h2>
          <ul className="space-y-1 text-sm text-slate-600">
            <li>・本人発言・議会質問の出典付き掲載の<strong>対象議員を順次拡大</strong>（本会議発言・本人公式SNS投稿・本人ブログ等の直接引用を含む。引用部分は引用として明示）</li>
            <li>・議案への賛否記録（市議会公式の採決結果）</li>
            <li>・政策タグ（本人公式発信に基づく分類）</li>
            <li>・経歴・役職カバー率の拡大（残り 約 173名分）</li>
            <li>・主要政策・公約（本人公式発信から）</li>
            <li>・対応市の追加（堺市・千葉市・新潟市など）</li>
          </ul>
        </div>
      </section>

      <section className="mb-6 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-slate-900">対応市</h2>
        <p className="text-sm text-slate-500">
          掲載 {totalReal} / 想定 {totalApprox} 名{" "}
          <span className="ml-1 text-emerald-700">
            （うち経歴・役職 整備済み {totalCm} 名）
          </span>
        </p>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((c) => {
          const entry = counts.find((x) => x.id === c.id);
          const count = entry?.count ?? 0;
          const cmCount = entry?.cmCount ?? 0;
          return (
            <li key={c.id}>
              <Link
                href={`/${c.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-sm"
              >
                <p className="text-xs font-medium tracking-widest text-slate-500">
                  {c.councilName}
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {c.name}
                </h3>
                <p className="mt-3 text-sm text-slate-600">
                  掲載 {count} / 全 {c.approxMemberCount} 名
                </p>
                {cmCount > 0 && (
                  <p className="mt-1 text-xs text-emerald-700">
                    経歴・役職 整備済み {cmCount} 名
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {/* 継続応援（サポーター）バナー — 国会議員マップと共通の応援。
          両マップ共通の画像バナーを設置し、登録は国会議員マップのページで行う（1登録で両マップを応援）。 */}
      <section className="mt-10 sm:mt-14">
        <a
          href="https://kokkaimap.jp/support/membership"
          className="block rounded-2xl overflow-hidden transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-accent"
          aria-label="国会議員マップ・地方議員マップ サポーター募集 — 月額500円から両マップを応援できます。登録ページ（国会議員マップ）へ"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/supporter-banner-both.jpg"
            alt="国会議員マップ・地方議員マップ サポーター募集 — 月額500円から両マップを応援できます。見返りはなく、中立性を守るための応援です。サポーターになる"
            width={1536}
            height={1024}
            className="w-full h-auto"
            loading="lazy"
          />
        </a>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          ※「サポーター（継続応援）」は<strong>国会議員マップ・地方議員マップ共通</strong>の応援です。
          同じ運営者が両方を運営しているため、ご登録は国会議員マップのページ（kokkaimap.jp）で行います。
          1回のご登録で<strong>両マップを応援</strong>できます。下記は地方議員マップへの「1回だけの応援」です。
        </p>
      </section>

      {/* 応援バナー（国会議員マップと同形式・HTML/CSS で再現）
          画像バナー (kokkaigiinmap_support_banner_clean_layout.png) は国会議員マップ用のテキストが
          焼き込まれているため、地方議員マップでは正確性を担保する目的で HTML/CSS でリッチカード化。
          将来、地方議員マップ専用のバナー画像が用意できれば差し替え可能。 */}
      <section className="mt-10 sm:mt-14">
        <Link
          href="/support"
          className="block rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 p-5 transition hover:border-amber-400 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-accent sm:p-7"
          aria-label="地方議員マップを応援するページへ"
        >
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            {/* 左：「応」アイコン */}
            <div className="shrink-0">
              <div className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl border-2 border-amber-300 bg-white shadow-sm sm:h-24 sm:w-24">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-2xl font-bold text-white shadow-inner sm:h-14 sm:w-14 sm:text-3xl">
                  応
                </div>
                <p className="mt-1 text-[10px] font-medium text-amber-900 sm:text-xs">
                  運営支援
                </p>
              </div>
            </div>

            {/* 中央：テキスト */}
            <div className="flex-1">
              <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
                個人運営サイトです
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
                地方議員マップを応援する
              </h2>
              <p className="mt-1 text-sm text-slate-700 sm:text-base">
                サーバー費・管理費を個人で負担して運営しています
              </p>
              <span className="mt-3 inline-block rounded-md border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-900 sm:text-sm">
                任意の金額でサポートできます
              </span>
            </div>

            {/* 右：CTAボタン */}
            <div className="shrink-0 self-end sm:self-center">
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 text-sm font-bold text-white shadow-sm sm:text-base">
                応援ページへ
                <span aria-hidden>▶</span>
              </span>
            </div>
          </div>
        </Link>
      </section>

    </main>
  );
}
