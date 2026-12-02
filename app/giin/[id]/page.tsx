import Link from "next/link";
import { notFound } from "next/navigation";
import { GiinViewModeToggle } from "@/components/GiinViewModeToggle";
import { CrayonPage } from "../../preview/machi-home/crayon";
import { COLORS } from "../../preview/machi-home/machi-data";
import { CORRECTION_EMAIL, CORRECTION_FORM_URL, TWITTER_URL } from "@/lib/config";
import {
  getAllMembers,
  getCity,
  getKaihaMap,
  getMemberById,
  getPartyMap,
} from "@/lib/data";
import {
  getPublishedReviewsForMember,
  type StoredReview,
} from "@/lib/server-store";

// ISR: 600秒（10分）ごとに再生成。口コミは事前審査制なので 60秒間隔は過剰、
// 公開後アクセス集中時の DB 負荷を 1/10 に削減（中島さん指示・負荷対策）。
export const revalidate = 600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const all = await getAllMembers();
  return all.map((m) => ({ id: m.id }));
}

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { id } = await params;
  const m = await getMemberById(id);
  if (!m) return {};
  const c = await getCity(m.cityId);
  return {
    title: `${m.name}（${c ? `${c.name}議` : "市議"}）`,
    description: `${c?.councilName ?? ""}議員 ${m.name}（${m.electoralDistrict}）のプロフィール`,
    alternates: { canonical: `/giin/${m.id}` },
  };
}

export default async function MemberPage({ params }: { params: Params }) {
  const { id } = await params;
  const m = await getMemberById(id);
  if (!m) notFound();

  const c = await getCity(m.cityId);
  const partyMap = await getPartyMap();
  const party = partyMap.get(m.partyId);
  const kaihaMap = await getKaihaMap(m.cityId);
  const kaiha = kaihaMap.get(m.parliamentaryGroupId);

  const hasAnyOfficialLink = Boolean(
    m.officialProfileUrl ||
      m.websiteUrl ||
      m.twitterUrl ||
      m.facebookUrl ||
      m.instagramUrl ||
      m.youtubeUrl,
  );
  const hasAnyPolicyTag = Boolean(m.policyTags && m.policyTags.length > 0);
  const hasProfile = Boolean(
    m.birthDate ||
      m.birthPlace ||
      m.biography ||
      (m.education && m.education.length > 0) ||
      (m.career && m.career.length > 0),
  );
  // keyPolicies を「本人公式情報ベース」と「会議録(議会質疑)ベース」に分離する。
  // 会議録ベースは本人の公式政策スタンスではなく、議会で取り上げた質疑テーマなので別セクションで中立に表示する。
  // 会議録ソース判定。"kaigiroku" 文字列だけだと横浜の会議録（giji.city.yokohama.lg.jp）等を
  // 取りこぼし、本人公式テーマに混ざってしまうため、URL種別判定で会議録を確実に拾う。
  const isCouncilSourced = (p: { sourceUrl?: string; outcomeSourceUrl?: string }) =>
    Boolean(
      (p.sourceUrl && classifyOfficialUrl(p.sourceUrl) === "council_minutes") ||
        (p.outcomeSourceUrl &&
          classifyOfficialUrl(p.outcomeSourceUrl) === "council_minutes"),
    );
  const officialPolicies = (m.keyPolicies ?? []).filter((p) => !isCouncilSourced(p));
  const councilThemes = (m.keyPolicies ?? []).filter((p) => isCouncilSourced(p));
  const policyStatusLabel: Record<string, string> = {
    questioned: "質疑",
    requested: "要望",
    raised: "意見表明",
    proposed: "提案",
    under_review: "審議中",
    passed: "可決",
    implemented: "実行",
    rejected: "否決",
    not_implemented: "未実行",
    unknown: "未確認",
  };
  // 初心者向けに「何をしたか」をやさしい一文で表す（議事録の事実の範囲内）
  const policyStatusPhrase: Record<string, string> = {
    questioned: "議会で質問しました",
    requested: "議会で要望しました",
    raised: "議会で問題を取り上げました",
    proposed: "議会に提案しました",
    under_review: "議会で審議されています",
    passed: "議会で可決されました",
    implemented: "実現しました",
    rejected: "議会で否決されました",
    not_implemented: "まだ実現していません",
    unknown: "議会で取り上げました",
  };
  const hasKeyPolicies = officialPolicies.length > 0;
  const hasCouncilThemes = councilThemes.length > 0;
  const hasNotableQuotes = Boolean(m.notableQuotes && m.notableQuotes.length > 0);
  const hasCareerMilestones = Boolean(
    m.careerMilestones && m.careerMilestones.length > 0,
  );
  const hasOfficialSources = Boolean(
    m.officialSources && m.officialSources.length > 0,
  );

  // ===== 口コミ取得（DB 未設定環境では空配列にフォールバック）=====
  let reviews: StoredReview[] = [];
  try {
    reviews = await getPublishedReviewsForMember(m.id);
  } catch (err) {
    // DATABASE_URL 未設定 or DB 未マイグレーション時は静かに空にする
    console.warn("[member-page] reviews fetch failed:", err);
  }
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0;

  // 混合会派 partyId 暫定処理に該当する会派ID（types.ts 拡張前の既存データに合わせる）
  const mixedKaihaIds = new Set([
    "osaka-ldp-shimin",
    "osaka-ldp-dpp-tsunagaru",
    "sapporo-minshu",
    "nagoya-minshu",
    "fukuoka-shimin",
  ]);
  const isProvisional =
    m.hasProvisionalData === true || mixedKaihaIds.has(m.parliamentaryGroupId);

  // 推定ふりがなかどうか（簡易判定: kana が name と同一の場合、推定の可能性が高い）
  const kanaSameAsName = m.nameKana && m.nameKana.replace(/\s+/g, "") === m.name.replace(/\s+/g, "");

  const confidence = m.dataConfidence ?? (isProvisional ? "partial" : "estimated");

  // ===== 「30秒で見る」要約カード用のやさしい表示データ =====
  // 最近取り上げたテーマ：会議録ベースのテーマを優先し、なければ本人公式テーマ。最大4件・重複除去。
  const summaryThemes = [
    ...councilThemes.map((p) => p.title),
    ...officialPolicies.map((p) => p.title),
  ]
    .filter((t, i, arr) => t && arr.indexOf(t) === i)
    .slice(0, 4);
  const confidenceText: Record<string, string> = {
    verified: "公式情報で確認済み",
    partial: "公式情報で確認済み（一部に暫定あり）",
    estimated: "整備中（公式名簿をもとに作成）",
  };

  return (
    <CrayonPage color={COLORS.green} backHref={`/${m.cityId}`} backLabel={`← ${c?.name ?? ""}の議員一覧`}>
      {/* 描画前に表示モードを反映してチラつきを防ぐ（既定=やさしく見る） */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{if(localStorage.getItem('giinViewMode')==='detail')document.documentElement.setAttribute('data-giin-mode','detail')}catch(e){}",
        }}
      />
      <section className="sp-hero">
        <div style={{ height: 8, width: 84, margin: "0 auto 14px", borderRadius: 999, backgroundColor: party?.color ?? "#94a3b8" }} />
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 12 }}>
          <span style={{ borderRadius: 6, background: "#E2A93B", color: "#FFFDF7", padding: "1px 8px", fontWeight: 900 }}>β版</span>
          <span style={{ color: "#8A7E68", fontWeight: 700 }}>データ整備中 ／ 多くの項目を順次追加予定</span>
        </div>
        <h1 className="sp-h1">{m.name}</h1>
        {m.nameKana && <p style={{ margin: "6px 0 0", fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>{m.nameKana}</p>}
      </section>

      <main className="sp-main" style={{ maxWidth: 720 }}>
        {/* ── この議員を30秒で見る（初心者向け要約カード）── */}
        <section className="sp-card" style={{ marginBottom: 12 }}>
          <h2 className="mb-3 text-base font-bold" style={{ color: "#3E8E5C" }}>
            この議員を30秒で見る
          </h2>
        <dl className="space-y-2.5 text-sm">
          <SummaryRow label="どこの議員？">
            {c?.councilName ?? ""}
            {m.electoralDistrict ? `・${m.electoralDistrict}` : ""}
          </SummaryRow>
          <SummaryRow label="所属">
            {party?.name ?? "政党不明"}
            {kaiha?.name ? `／${kaiha.name}` : ""}
          </SummaryRow>
          <SummaryRow label={<>何期目？<HelpLink anchor="ki" /></>}>
            {m.termsServed != null ? `${m.termsServed}期` : "収集中"}
          </SummaryRow>
          {m.committees && m.committees.length > 0 && (
            <SummaryRow label="おもな所属">
              {m.committees.join("、")}
            </SummaryRow>
          )}
          <SummaryRow label="議会で取り上げたこと">
            {summaryThemes.length > 0 ? (
              <span className="flex flex-wrap gap-1">
                {summaryThemes.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-white px-2 py-0.5 text-[12px] text-sky-700 ring-1 ring-sky-200"
                  >
                    {t}
                  </span>
                ))}
              </span>
            ) : (
              <span className="text-slate-500">整備中（会議録から順次追加）</span>
            )}
          </SummaryRow>
          <SummaryRow label="情報の確かさ">
            <span
              className={
                confidence === "verified"
                  ? "rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800"
                  : "rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
              }
            >
              {confidenceText[confidence] ?? "整備中"}
            </span>
          </SummaryRow>
        </dl>
        <p className="mt-3 text-[11px] leading-relaxed text-sky-800/70">
          ※ かんたんな早わかり版です。くわしい中身と出典は、このページの下に続きます。
          地方議員は、保育・学校・ゴミ・道路・防災など
          <strong>あなたの生活に近いこと</strong>を市議会で決めています。
        </p>
      </section>

      {/* ── 表示モード切り替え（やさしく見る／くわしく見る）── */}
      <GiinViewModeToggle />

      {/* ── 掲載中の情報 ── */}
      <section className="mb-8">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          掲載中の情報
        </h2>
        <dl className="divide-y divide-slate-200 border-y border-slate-200">
          <Row label="議会" value={c?.councilName ?? ""} />
          <Row label="政党" value={party?.name ?? "不明"} />
          <Row
            label={<>会派<HelpLink anchor="kaiha" /></>}
            value={kaiha?.name ?? m.parliamentaryGroupId}
          />
          <Row label="選挙区" value={m.electoralDistrict} />
          {m.termsServed != null ? (
            <Row
              label={<>当選回数<HelpLink anchor="ki" /></>}
              value={`${m.termsServed}期`}
            />
          ) : (
            <Row
              label={<>当選回数<HelpLink anchor="ki" /></>}
              value="未取得（収集中）"
              muted
            />
          )}
        </dl>
      </section>

      {/* ── プロフィール・経歴 ── */}
      {hasProfile && (
        <section className="mb-8 giin-detail-only">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
            プロフィール・経歴
          </h2>
          <dl className="divide-y divide-slate-200 border-y border-slate-200">
            {m.birthDate && <Row label="生年月日" value={m.birthDate} />}
            {m.birthPlace && <Row label="出身地" value={m.birthPlace} />}
            {m.education && m.education.length > 0 && (
              <Row
                label="学歴"
                value={
                  <ul className="space-y-0.5">
                    {m.education.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                }
              />
            )}
            {m.career && m.career.length > 0 && (
              <Row
                label="職歴"
                value={
                  <ul className="space-y-0.5">
                    {m.career.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                }
              />
            )}
          </dl>
          {m.biography && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {m.biography}
            </p>
          )}
        </section>
      )}

      {/* ── 公式リンク・SNS ── */}
      <section className="mb-8">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          公式リンク・SNS
        </h2>
        {hasAnyOfficialLink ? (
          <ul className="space-y-2 text-sm">
            {m.officialProfileUrl && (
              <LinkRow
                href={m.officialProfileUrl}
                label={officialLinkLabel(m.officialProfileUrl, c?.councilName)}
              />
            )}
            {m.websiteUrl && <LinkRow href={m.websiteUrl} label="個人サイト" />}
            {m.twitterUrl && <LinkRow href={m.twitterUrl} label="X (Twitter)" />}
            {m.facebookUrl && <LinkRow href={m.facebookUrl} label="Facebook" />}
            {m.instagramUrl && <LinkRow href={m.instagramUrl} label="Instagram" />}
            {m.youtubeUrl && <LinkRow href={m.youtubeUrl} label="YouTube" />}
          </ul>
        ) : (
          <PendingBlock
            title="公式リンクは収集中です"
            items={[
              `${c?.councilName ?? "市議会"} 公式プロフィール`,
              "個人サイト・事務所サイト",
              "X (Twitter) / Facebook / Instagram / YouTube",
            ]}
          />
        )}
      </section>

      {/* ── 経歴・役職（careerMilestones）── */}
      {hasCareerMilestones && (
        <section className="mb-8 giin-detail-only">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
            経歴・役職
          </h2>
          <ul className="space-y-3 text-sm">
            {m.careerMilestones!.map((cm, i) => (
              <li
                key={`${cm.label ?? "milestone"}-${i}`}
                className="rounded-lg border border-slate-200 bg-white p-3"
              >
                {cm.label && (
                  <div className="mb-1 font-semibold text-slate-900">
                    {cm.label}
                  </div>
                )}
                <p className="text-slate-700">{cm.content}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span>{cm.source}</span>
                  <span>·</span>
                  <a
                    href={cm.sourceUrl}
                    target="_blank"
                    rel="noopener"
                    className="underline-offset-2 hover:underline"
                  >
                    出典リンク →
                  </a>
                  <span>·</span>
                  <span>確認日 {cm.verifiedAt}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-slate-500">
            議会公式・政党公式・自治体公式など、一次資料で確認できる事実のみを掲載しています。
          </p>
        </section>
      )}

      {/* ── 委員会・所属 ── */}
      <section className="mb-8 giin-detail-only">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          所属委員会
          <HelpLink anchor="iinkai" />
        </h2>
        {m.committees && m.committees.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {m.committees.map((cm) => (
              <li
                key={cm}
                className="rounded bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
              >
                {cm}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">
            所属委員会の情報は収集中です。
          </p>
        )}
      </section>


      {/* ── 公式情報・会議録に基づく主な掲載テーマ（深掘り） ── */}
      {hasKeyPolicies && (
        <section className="mb-8 giin-detail-only">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
            公式情報・会議録に基づく主な掲載テーマ
          </h2>
          <p className="mb-2 text-[11px] text-slate-500">
            以下は本人公式サイト・本人公式SNS・党公式での記載内容を運営者が要約したものです。本人公式での主張・記載であり、運営者による実績認定ではありません。
          </p>
          <ul className="space-y-3 text-sm">
            {officialPolicies.map((p, i) => (
              <li
                key={`${p.category}-${p.title}-${i}`}
                className="rounded-lg border-l-2 border-slate-300 bg-slate-50 p-3"
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-900">
                    {p.category}
                  </span>
                  <span className="font-semibold text-slate-900">{p.title}</span>
                </div>
                <p className="text-[10px] text-slate-500 mb-1">
                  本人公式での記載（要約）:
                </p>
                <p className="text-slate-700 italic">「{p.description}」</p>
                {p.sourceUrl && (
                  <a
                    href={p.sourceUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-2 inline-block text-xs text-slate-500 underline-offset-2 hover:underline"
                  >
                    出典（{officialSourceShortLabel(p.sourceUrl)}） →
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── この議員が議会で取り上げたこと（会議録ソース）── */}
      {hasCouncilThemes && (
        <section className="mb-8">
          <h2 className="mb-1 text-lg font-bold text-slate-900">
            この議員が議会で取り上げたこと
          </h2>
          <p className="mb-3 text-xs leading-relaxed text-slate-500">
            市議会の公式記録（会議録）をもとに、この議員が委員会や本会議で
            <strong>実際に取り上げた話題</strong>をまとめています。
            議員ご本人の発言であり、市役所側の回答や、本人が公約として掲げていることとは別です。
          </p>
          <ul className="space-y-3 text-sm">
            {councilThemes.map((p, i) => {
              const phrase =
                (p.status && policyStatusPhrase[p.status]) ||
                "議会で取り上げました";
              return (
                <li
                  key={`council-${p.category}-${p.title}-${i}`}
                  className="rounded-lg border border-slate-200 bg-white p-3.5"
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{p.title}</span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                      {phrase}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                      {p.category}
                    </span>
                  </div>
                  <p className="leading-relaxed text-slate-700">{p.description}</p>
                  {p.plainSummary && (
                    <p className="mt-2 rounded bg-sky-50 p-2 text-[12.5px] leading-relaxed text-sky-900">
                      <span className="font-bold">この発言をざっくり言うと：</span>
                      {p.plainSummary}
                    </p>
                  )}
                  {p.lifeRelevance && (
                    <p className="mt-1.5 rounded bg-emerald-50 p-2 text-[12.5px] leading-relaxed text-emerald-900">
                      <span className="font-bold">このテーマが生活に関係する理由：</span>
                      {p.lifeRelevance}
                    </p>
                  )}
                  {p.outcome && (
                    <p className="mt-1.5 text-[12px] text-slate-600">
                      <span className="text-slate-400">その後（会議録で確認できた事実）:</span>{" "}
                      {p.outcome}
                    </p>
                  )}
                  {(p.outcomeSourceUrl || p.sourceUrl) && (
                    <a
                      href={p.outcomeSourceUrl || p.sourceUrl}
                      target="_blank"
                      rel="noopener"
                      className="mt-2 inline-block text-xs text-slate-500 underline-offset-2 hover:underline"
                    >
                      出典：{c?.councilName ?? "市議会"} 会議録 →
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ── 本人発言・議会質問（旧 注目発言・実績）── */}
      <section className="mb-8 giin-detail-only">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          本人発言・議会質問
        </h2>
        {hasNotableQuotes ? (
          <>
            <ul className="space-y-3 text-sm">
              {m.notableQuotes!.map((q, i) => (
                <li
                  key={`${q.date}-${i}`}
                  className="rounded-lg border-l-2 border-slate-300 bg-slate-50 p-3"
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{q.date}</span>
                    <span>·</span>
                    <span>{q.source}</span>
                  </div>
                  <p className="text-slate-800">{q.content}</p>
                  {q.context && (
                    <p className="mt-1 text-xs text-slate-500">{q.context}</p>
                  )}
                  {q.sourceUrl && (
                    <a
                      href={q.sourceUrl}
                      target="_blank"
                      rel="noopener"
                      className="mt-2 inline-block text-xs text-slate-500 underline-offset-2 hover:underline"
                    >
                      出典リンク →
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-2 text-[11px] text-slate-500 space-y-1">
              <p>
                <strong>要約</strong>：本人の議会質問・本会議発言・本人公式SNS投稿・本人ブログ等をもとに、運営者が出典付きで要約した内容を掲載しています。運営者の評価ではありません。
              </p>
              <p>
                <strong>直接引用</strong>：原文をそのまま引用する場合は「」（カギ括弧）で囲み、引用であることを明示します。
              </p>
              <p>実績・役職は「経歴・役職」セクションに分けています。</p>
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500">
            本人発言・議会質問は現在収集中です。下記の会議録検索リンクから本人の発言を一覧で確認できます。
          </p>
        )}

        {/* 会議録検索リンク（常に表示）*/}
        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
          <p className="mb-2 text-[11px] font-semibold text-slate-600">
            ▼ 議会公式の会議録・採決結果から本人発言を探す
          </p>
          <ul className="space-y-2 text-sm">
            {c?.kaigirokuSearchUrl && (
              <LinkRow
                href={c.kaigirokuSearchUrl}
                label={`${c.councilName} 会議録検索（「${m.name}」で検索）`}
              />
            )}
            {c?.kaigirokuLandingUrl && (
              <LinkRow
                href={c.kaigirokuLandingUrl}
                label={`${c.councilName} 本会議録 一覧`}
              />
            )}
            {c?.voteRecordUrl && (
              <LinkRow
                href={c.voteRecordUrl}
                label={`${c.councilName} 議案・採決結果`}
              />
            )}
            {m.speechRecordUrl && (
              <LinkRow href={m.speechRecordUrl} label="本人の発言・質問記録（個別）" />
            )}
            {m.voteRecordUrl && (
              <LinkRow href={m.voteRecordUrl} label="本人の議案賛否記録（個別）" />
            )}
          </ul>
        </div>
      </section>

      {/* ── 生活テーマ分類 ── */}
      <section className="mb-8 giin-detail-only">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          生活テーマ分類
        </h2>
        {hasAnyPolicyTag ? (
          <div>
            <ul className="flex flex-wrap gap-1.5">
              {m.policyTags!.map((t) => (
                <li
                  key={t}
                  className="rounded bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900"
                >
                  #{t}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-slate-500">
              本人の公式ページ・発言・公約に基づくタグです。出典は議員ご本人の公式情報に依拠しています。
              （運営者が自動推定で付与したタグは「暫定」と明示します）
            </p>
          </div>
        ) : (
          <PendingBlock
            title="生活テーマ分類は整備中です（出典が確認できたテーマから順次追加しています）"
            items={[
              "本人の公式ページ・発言・公約に出典がある内容のみをタグ化",
              "出典URLを各タグに併記",
              "運営者が自動推定したものは「暫定」と明示",
              "（偏向・評価付けを避けるため慎重に運用します）",
            ]}
          />
        )}
      </section>

      {/* ── 口コミ ── */}
      <section className="mb-8">
        <div className="mb-3 flex items-end justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            口コミ
            {reviews.length > 0 && (
              <span className="ml-2 text-[11px] font-normal text-slate-400">
                {reviews.length}件 ／ 平均{" "}
                <span className="font-bold" style={{ color: "#3E8E5C" }}>
                  {avgRating.toFixed(1)}
                </span>
                ★
              </span>
            )}
          </h2>
          <Link
            href={`/giin/${m.id}/review/new`}
            className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "#3E8E5C", color: "#FFFDF7" }}
          >
            + 口コミを書く
          </Link>
        </div>

        <p className="mb-3 text-[11px] leading-relaxed text-slate-500">
          市議会議員の<strong>公務・政策・議会活動</strong>に関する評価を投稿できます。
          投稿には事前審査・運営手数料 ¥100 が必要です。
          <strong>
            これは投稿内容の確認・荒らし防止のための少額の手数料で、投稿内容の掲載を保証するものではありません。
          </strong>
          誹謗中傷・人格攻撃・私生活への言及は
          <Link href="/guidelines" className="underline mx-1">
            ガイドライン
          </Link>
          に反するため受け付けません。
        </p>

        {reviews.length > 0 ? (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li
                key={r.id}
                id={`review-${r.id}`}
                className="rounded-lg border border-slate-200 bg-white p-3"
              >
                <div className="mb-1 flex items-center gap-2 text-xs">
                  <span className="font-bold" style={{ color: "#3E8E5C" }}>
                    {"★".repeat(r.rating)}
                    <span className="text-slate-300">
                      {"★".repeat(5 - r.rating)}
                    </span>
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">
                    {r.caseType}
                  </span>
                  <span className="text-slate-400">
                    {new Date(r.publishedAt ?? r.createdAt).toLocaleDateString(
                      "ja-JP",
                    )}
                  </span>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {r.content}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
            <p className="font-medium text-slate-700">まだ口コミは投稿されていません</p>
            <p className="mt-1 text-slate-500">
              この議員の公務・政策・議会活動について、最初の口コミを書いてみませんか？
            </p>
          </div>
        )}
      </section>

      {/* ── データ品質 ── */}
      <section className="mb-8 giin-detail-only">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          データ品質
        </h2>
        <dl className="divide-y divide-slate-200 border-y border-slate-200">
          <Row
            label="信頼度"
            value={
              <ConfidenceBadge value={confidence} />
            }
          />
          <Row
            label="暫定情報"
            value={
              isProvisional ? (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                  あり（{mixedKaihaIds.has(m.parliamentaryGroupId)
                    ? "合同会派所属、政党は暫定"
                    : kanaSameAsName
                      ? "ふりがな推定"
                      : "暫定要素あり"}
                  ）
                </span>
              ) : (
                <span className="text-slate-500">なし</span>
              )
            }
          />
          <Row
            label="最終確認日"
            value={m.lastVerifiedAt ?? `公式名簿取得日: ${m.source.fetchedAt}`}
          />
        </dl>
      </section>

      {/* ── 出典・確認情報 ── */}
      <section className="mb-8 giin-detail-only">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
          出典・確認情報
        </h2>
        <p className="mb-2 text-xs text-slate-500">
          基礎データ:{" "}
          <a
            href={m.source.url}
            target="_blank"
            rel="noopener"
            className="break-all text-slate-700 underline-offset-2 hover:underline"
          >
            {m.source.url}
          </a>
          {" "}（取得日: {m.source.fetchedAt}）
        </p>
        {hasOfficialSources && (
          <>
            <p className="mt-3 mb-1 text-[11px] font-semibold text-slate-600">
              ▼ 一次情報の出典リンク
            </p>
            <ul className="space-y-1.5 text-xs">
              {m.officialSources!.map((os, i) => (
                <li key={`${os.kind}-${i}`} className="flex flex-wrap gap-2">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">
                    {sourceKindLabel(os.kind)}
                  </span>
                  <a
                    href={os.url}
                    target="_blank"
                    rel="noopener"
                    className="break-all text-slate-700 underline-offset-2 hover:underline"
                  >
                    {os.label}
                  </a>
                  <span className="text-[10px] text-slate-400">
                    （確認日 {os.verifiedAt}）
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-slate-500">
              議会公式・政党公式・選管・本人公式・自治体公式の一次情報のみを掲載しています（報道・第三者記事は含めません）。
            </p>
          </>
        )}
      </section>

      {/* ── やさしく見るモードのヒント ── */}
      <div className="giin-easy-hint mb-8 rounded-lg border border-dashed border-sky-300 bg-sky-50 p-4 text-center text-xs text-sky-800">
        会議録の詳細・委員会・役職・採決・出典・データの確かさなど、
        <strong>もっとくわしい情報</strong>もあります。
        <br />
        ページ上部の <strong>「くわしく見る」</strong> を押すと表示されます。
      </div>

      {/* ── 訂正窓口 ── */}
      <aside className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <p className="font-medium">この議員の情報に誤り・追加情報があれば</p>
        <ul className="mt-2 space-y-1">
          {CORRECTION_FORM_URL ? (
            <li>
              ・
              <a
                href={CORRECTION_FORM_URL}
                target="_blank"
                rel="noopener"
                className="underline-offset-2 hover:underline"
              >
                訂正依頼フォーム
              </a>
            </li>
          ) : (
            <li>・訂正依頼フォーム（準備中）</li>
          )}
          <li>
            ・
            <a
              href={`mailto:${CORRECTION_EMAIL}?subject=${encodeURIComponent(`【訂正依頼】${m.name}（${c?.name ?? ""}）`)}`}
              className="underline-offset-2 hover:underline"
            >
              {CORRECTION_EMAIL}
            </a>{" "}
            にメール
          </li>
          <li>
            ・X{" "}
            <a
              href={TWITTER_URL}
              target="_blank"
              rel="noopener"
              className="underline-offset-2 hover:underline"
            >
              @kokkai_map
            </a>{" "}
            にDM
          </li>
        </ul>
        <p className="mt-2 text-amber-800">
          一次情報源（公式ページのURL等）を併せてお送りいただけると確認がスムーズです。
        </p>
      </aside>
      </main>
    </CrayonPage>
  );
}

// ──── 内部ヘルパー ────

// 初心者向け：用語の横に置く「○○とは？」ミニ説明リンク（はじめてページの該当箇所へ）
function HelpLink({ anchor, text = "とは？" }: { anchor: string; text?: string }) {
  return (
    <Link
      href={`/hajimete#${anchor}`}
      className="ml-1 align-middle text-[10px] font-normal text-sky-600 underline-offset-2 hover:underline"
      title="「はじめての地方議会」で説明を見る"
    >
      {text}
    </Link>
  );
}

function Row({
  label,
  value,
  muted = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2 py-3 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className={muted ? "col-span-2 text-slate-400" : "col-span-2 text-slate-900"}>
        {value}
      </dd>
    </div>
  );
}

function SummaryRow({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-2">
      <dt className="text-xs font-semibold text-sky-900/70">{label}</dt>
      <dd className="text-slate-800">{children}</dd>
    </div>
  );
}

function sourceKindLabel(kind: string): string {
  switch (kind) {
    case "council_official":
      return "議会公式";
    case "party_official":
      return "政党公式";
    case "election_committee":
      return "選挙管理委員会";
    case "personal_official":
      return "本人公式";
    case "government_official":
      return "自治体公式";
    default:
      return "公式";
  }
}

// 出典URLのドメイン・パスから、リンクの種別を判定する。
// 固定ラベルで「公式プロフィール」等と表示すると、実際の遷移先が政党ページや
// 会議録システムだった場合に誤表示になるため、URLに応じてラベルを出し分ける。
function classifyOfficialUrl(
  url: string,
): "council_minutes" | "council_profile" | "party" | "personal" {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    host = (url || "").toLowerCase();
  }
  const u = (url || "").toLowerCase();
  // 議会会議録システム（例: giji.city.yokohama.lg.jp, *.kaigiroku.net, 札幌VOICES *.gijiroku.com,
  //                        福岡 大和速記DB-Search *.dbsr.jp）
  if (
    host.startsWith("giji.") ||
    host.includes(".giji.") ||
    host.includes("kaigiroku") ||
    host.includes("gijiroku") ||
    host.includes("dbsr") ||
    u.includes("/giji") ||
    u.includes("kaigiroku")
  ) {
    return "council_minutes";
  }
  // 議会・自治体公式（lg.jp / 政令市の city.*.jp / 議会サイト）
  if (
    host.endsWith(".lg.jp") ||
    host.includes("gikai") ||
    /(^|\.)city\.[a-z-]+\.jp$/.test(host)
  ) {
    return "council_profile";
  }
  // 政党・会派・党支部（.gr.jp 会派や主要政党ドメイン）
  const partyHosts = [
    "komei",
    "jcp",
    "cdp-japan",
    "jimin",
    "ishin",
    "oneosaka",
    "o-ishin",
    "kokumin",
    "genzei",
    "reiwa",
    "shinsei",
    "new-kokumin",
    "sansei",
    "snet21",
  ];
  if (host.endsWith(".gr.jp") || partyHosts.some((p) => host.includes(p))) {
    return "party";
  }
  // それ以外は本人個人サイト・事務所サイト
  return "personal";
}

// 「公式リンク・SNS」欄のリンクラベル（遷移先の実態に合わせる）
function officialLinkLabel(url: string, councilName?: string): string {
  const council = councilName ?? "議会";
  switch (classifyOfficialUrl(url)) {
    case "council_minutes":
      return "議会公式会議録";
    case "council_profile":
      return `${council} 公式プロフィール`;
    case "party":
      return "政党公式";
    case "personal":
      return "本人公式サイト";
  }
}

// 「出典（…）」の短縮ラベル。会議録URLに「本人公式」と付けないようにする。
function officialSourceShortLabel(url: string): string {
  switch (classifyOfficialUrl(url)) {
    case "council_minutes":
      return "公式会議録";
    case "council_profile":
      return "議会公式";
    case "party":
      return "政党公式";
    case "personal":
      return "本人公式";
  }
}

function LinkRow({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="text-slate-700 underline-offset-2 hover:underline"
      >
        {label} →
      </a>
    </li>
  );
}

function PendingBlock({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
      <p className="font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-slate-500">追加予定の項目:</p>
      <ul className="mt-1 list-inside list-disc space-y-0.5">
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    </div>
  );
}

function ConfidenceBadge({ value }: { value: "verified" | "partial" | "estimated" }) {
  const conf = {
    verified: {
      label: "確認済",
      cls: "bg-emerald-100 text-emerald-900",
      desc: "公式情報と照合済",
    },
    partial: {
      label: "一部暫定",
      cls: "bg-amber-100 text-amber-900",
      desc: "一部のフィールドが暫定（合同会派の政党表示・推定ふりがな等）",
    },
    estimated: {
      label: "初版推定",
      cls: "bg-slate-200 text-slate-700",
      desc: "β初版段階。今後の更新で精度を上げます",
    },
  }[value];
  return (
    <span>
      <span className={`rounded px-2 py-0.5 text-xs ${conf.cls}`}>
        {conf.label}
      </span>
      <span className="ml-2 text-xs text-slate-500">{conf.desc}</span>
    </span>
  );
}
