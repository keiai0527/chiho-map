"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  MIN_CONTENT_LENGTH,
  describeFlag,
  moderateContent,
} from "@/lib/moderation";
import { createReviewCheckout } from "@/app/actions/review-checkout";
import { CrayonPage } from "@/app/preview/machi-home/crayon";
import { COLORS } from "@/app/preview/machi-home/machi-data";

const REVIEW_FEE = 100;

const fieldLabel: React.CSSProperties = { display: "block", margin: "0 0 8px", fontSize: 14, fontWeight: 900, color: "#3A342B" };
const hint: React.CSSProperties = { margin: "0 0 12px", fontSize: 12, fontWeight: 500, color: "#8A7E68", lineHeight: 1.7 };
const infoBox: React.CSSProperties = { borderRadius: 14, padding: "14px 16px", background: "#E9F3EC", border: "2px solid #C7E1D1", color: "#2f6d47" };
const warnBox: React.CSSProperties = { borderRadius: 14, padding: "14px 16px", background: "#FDF5E1", border: "2px solid #E9D8AE", color: "#6b5a33" };
const boxHead: React.CSSProperties = { margin: "0 0 6px", fontWeight: 900 };
const boxText: React.CSSProperties = { margin: 0, fontSize: 12.5, fontWeight: 500, lineHeight: 1.85 };

const CASE_TYPES = [
  "本会議発言",
  "委員会質問",
  "政策・条例",
  "事務所対応",
  "陳情対応",
  "街頭・SNS発信",
  "選挙公約との整合性",
  "その他",
];

// 地方議員向け評価軸（diet-map から「国会活動」→「議会活動」に調整）
const EVAL_CRITERIA = [
  { key: "clarity", label: "発言・質問の分かりやすさ" },
  { key: "accountability", label: "説明責任" },
  { key: "consistency", label: "政策・公約への一貫性" },
  { key: "regional", label: "地域課題への対応" },
  { key: "transparency", label: "議会活動の透明性" },
  { key: "communication", label: "公式情報の発信頻度" },
] as const;

type CriterionKey = (typeof EVAL_CRITERIA)[number]["key"];

export type NewReviewFormMember = {
  id: string;
  name: string;
  cityName: string;
  electoralDistrict: string;
  partyName: string;
  partyColor: string;
};

export function NewReviewForm({ member }: { member: NewReviewFormMember }) {
  const [criteriaRatings, setCriteriaRatings] = useState<
    Record<CriterionKey, number>
  >(
    Object.fromEntries(EVAL_CRITERIA.map((c) => [c.key, 3])) as Record<
      CriterionKey,
      number
    >,
  );
  const rating = Math.round(
    EVAL_CRITERIA.reduce((s, c) => s + criteriaRatings[c.key], 0) /
      EVAL_CRITERIA.length,
  );
  const [caseType, setCaseType] = useState(CASE_TYPES[0]);
  const [content, setContent] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flags, setFlags] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFlags([]);

    if (!agreed) {
      setError("ガイドラインの確認にチェックを入れてください");
      return;
    }

    const result = moderateContent(content);
    if (result.status === "rejected") {
      setError(result.reason);
      setFlags(result.flags.map(describeFlag));
      return;
    }

    startTransition(async () => {
      try {
        const result = await createReviewCheckout({
          memberId: member.id,
          memberName: member.name,
          rating,
          caseType,
          content,
        });
        if (result && result.ok === false) {
          setError(result.error);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "決済セッションの作成に失敗しました");
      }
    });
  };

  return (
    <CrayonPage color={COLORS.green} backHref={`/giin/${member.id}`} backLabel={`← ${member.name} の議員ページに戻る`}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">口</span>
        <h1 className="sp-h1">口コミを投稿する</h1>
        <p className="sp-lead">
          <span style={{ fontWeight: 900, color: "#3A342B" }}>{member.name}</span>
          <span
            style={{ display: "inline-block", margin: "0 8px", borderRadius: 6, padding: "2px 8px", fontSize: 12, fontWeight: 700, color: "#FFFDF7", backgroundColor: member.partyColor }}
          >
            {member.partyName}
          </span>
          <span style={{ color: "#8A7E68" }}>{member.cityName}・{member.electoralDistrict}</span>
        </p>
      </section>

      <main className="sp-main">
        <div style={infoBox}>
          <p style={boxHead}>投稿手数料：¥{REVIEW_FEE}（税込・クレジットカード決済）</p>
          <p style={{ ...boxText, marginBottom: 8 }}>
            口コミ投稿には、荒らし・誹謗中傷・大量投稿を防ぎ、投稿内容を事前審査するため、<strong>1投稿 ¥{REVIEW_FEE} の審査・管理手数料</strong>が必要です。投稿の公開を保証するものではなく、ガイドライン違反の投稿は非公開または削除される場合があります。
          </p>
          <p style={boxText}>
            用途：投稿内容の事前審査、不正投稿防止、運営管理のため。決済は決済代行（Stripe）経由で行われ、当サイトでは <strong>カード番号は一切保持しません</strong>。詳細は<Link href="/guidelines#fee" style={{ color: "#2f6d47", fontWeight: 700, textDecoration: "underline" }}>投稿ガイドライン「投稿手数料について」</Link>をご覧ください。
          </p>
        </div>

        <div style={warnBox}>
          <p style={{ ...boxHead, color: "#8a6d2f" }}>投稿前にご確認ください</p>
          <p style={{ ...boxText, marginBottom: 8 }}>
            本サイトの口コミ投稿は、市議会議員の<strong>公務・政策・議会活動・地域活動</strong>に関する具体的な評価を投稿するための機能です。
          </p>
          <p style={{ ...boxText, marginBottom: 8 }}>
            <strong>人格攻撃、誹謗中傷、差別的表現、私生活・家族・住所等に関する記載、脅迫、嫌がらせを助長する投稿は禁止</strong>
            されています。詳細は
            <Link href="/guidelines" style={{ color: "#8a6d2f", fontWeight: 700, textDecoration: "underline" }}>投稿ガイドライン</Link>
            をご確認ください。
          </p>
          <p style={boxText}>
            β版運営期間中は、投稿は原則として全件、運営者による確認後に公開します（最大72時間程度かかる場合があります）。投稿ガイドラインに違反する内容は非公開または削除される場合があります。
          </p>
        </div>

        <form onSubmit={submit} className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label style={fieldLabel}>公務評価（6項目・各5段階）</label>
            <p style={hint}>市議会議員としての公務に関する評価を6項目で記入してください。</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {EVAL_CRITERIA.map((c) => (
                <div key={c.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "4px 0" }}>
                  <span style={{ fontSize: 14, fontWeight: 500, color: "#4a4437", flex: 1, minWidth: 0 }}>{c.label}</span>
                  <div style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() =>
                          setCriteriaRatings((prev) => ({
                            ...prev,
                            [c.key]: n,
                          }))
                        }
                        style={{ fontSize: 22, lineHeight: 1, background: "none", border: "none", cursor: "pointer", padding: 0, color: n <= criteriaRatings[c.key] ? "#3E8E5C" : "#D9CCAE" }}
                        aria-label={`${c.label}を${n}つ星`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p style={{ ...hint, margin: "10px 0 0" }}>
              総合評価（自動計算）：
              <span style={{ fontWeight: 900, color: "#3A342B" }}>{rating}/5</span>
            </p>
          </div>

          <div>
            <label style={fieldLabel}>ケース種別</label>
            <select
              value={caseType}
              onChange={(e) => setCaseType(e.target.value)}
              className="sp-input"
              style={{ width: "auto", minWidth: 200 }}
            >
              {CASE_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={fieldLabel}>自由記述（{MIN_CONTENT_LENGTH}文字以上）</label>
            <p style={hint}>
              <strong>公務に関する具体的事実に基づいて記載してください。</strong>
              人格攻撃、私生活、家族、出自、国籍、宗教、病歴、住所、容姿、侮辱表現は禁止です。
            </p>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={8}
              placeholder={`例：2026年6月の${member.cityName}本会議で、〇〇条例について△△と質問し、市長答弁を引き出した点が…`}
              className="sp-input"
              style={{ width: "100%", minHeight: 180, resize: "vertical", lineHeight: 1.7 }}
            />
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: content.length < MIN_CONTENT_LENGTH ? "#c0392b" : "#8A7E68" }}>
                {content.length} / {MIN_CONTENT_LENGTH}文字
              </span>
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, fontWeight: 700, color: "#4a4437", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ marginTop: 3, width: 16, height: 16, accentColor: "#3E8E5C" }}
            />
            <span>
              <Link href="/guidelines" style={{ color: "#2B5EA7", fontWeight: 700, textDecoration: "underline" }}>投稿ガイドライン</Link>
              、
              <Link href="/terms" style={{ color: "#2B5EA7", fontWeight: 700, textDecoration: "underline" }}>利用規約</Link>
              を確認し、これに同意します。
            </span>
          </label>

          {error && (
            <div style={{ borderRadius: 14, padding: "12px 16px", background: "#FBEDE9", border: "2px solid #E7C4BC" }}>
              <p style={{ margin: 0, fontSize: 13.5, fontWeight: 900, color: "#9a4436" }}>{error}</p>
              {flags.length > 0 && (
                <ul style={{ margin: "6px 0 0", paddingLeft: 18, listStyle: "disc", fontSize: 12.5, fontWeight: 500, color: "#9a4436" }}>
                  {flags.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div style={warnBox}>
            <p style={{ ...boxHead, color: "#8a6d2f" }}>決済前にご確認ください</p>
            <p style={boxText}>
              本手数料は、投稿内容の<strong>審査・管理および不正投稿防止のための費用</strong>です。投稿内容がガイドラインに違反する場合、公開されないことがあります。<strong>その場合でも、原則として返金は行いません</strong>。
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <button
              type="submit"
              disabled={isPending}
              className="sp-form-btn"
              style={{ opacity: isPending ? 0.6 : 1 }}
            >
              {isPending
                ? "決済画面に移動中…"
                : `審査・管理手数料 ¥${REVIEW_FEE} を支払って投稿する`}
            </button>
            <Link href={`/giin/${member.id}`} style={{ fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>
              キャンセル
            </Link>
          </div>
        </form>
      </main>
    </CrayonPage>
  );
}
