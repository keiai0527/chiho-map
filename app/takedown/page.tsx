"use client";

import { useState, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { submitTakedownRequest } from "@/app/actions/takedown";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

const fieldLabel: React.CSSProperties = { display: "block", margin: "0 0 6px", fontSize: 14, fontWeight: 900, color: "#3A342B" };
const req: React.CSSProperties = { color: "#c0392b" };
const hint: React.CSSProperties = { fontSize: 12, fontWeight: 500, color: "#8A7E68", marginLeft: 6 };
const radioRow: React.CSSProperties = { display: "flex", alignItems: "flex-start", gap: 8, fontSize: 14, fontWeight: 500, color: "#4a4437", cursor: "pointer" };

type RequesterType = "self" | "lawyer" | "secretary" | "other";

const VIOLATION_TYPES = [
  { value: "defamation", label: "名誉毀損・侮辱" },
  { value: "privacy", label: "プライバシー侵害（私生活・家族・住所等）" },
  { value: "copyright", label: "著作権侵害" },
  { value: "false_fact", label: "虚偽事実の摘示" },
  { value: "other", label: "その他" },
] as const;

const VIOLATION_OPTIONS = ["私生活への言及", "罵詈雑言", "虚偽事実", "その他"];

const REQUESTER_TYPES = [
  { value: "self", label: "議員本人" },
  { value: "lawyer", label: "弁護士" },
  { value: "secretary", label: "議員秘書" },
  { value: "other", label: "その他" },
] as const;

function TakedownForm() {
  const sp = useSearchParams();
  const presetReviewId = sp.get("reviewId") ?? "";
  const presetMemberId = sp.get("memberId") ?? "";

  const [name, setName] = useState("");
  const [requesterType, setRequesterType] = useState<RequesterType>("self");
  const [violationType, setViolationType] = useState<string>("defamation");
  const [email, setEmail] = useState("");
  const [reviewUrl, setReviewUrl] = useState(
    presetReviewId
      ? `${typeof window !== "undefined" ? window.location.origin : ""}/giin/${presetMemberId}#review-${presetReviewId}`
      : "",
  );
  const [violations, setViolations] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggleViolation = (v: string) => {
    setViolations((prev) =>
      prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v],
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await submitTakedownRequest({
          name,
          email,
          requesterType,
          violationType,
          reviewUrl,
          presetMemberId,
          presetReviewId,
          violations,
          reason,
          evidence,
        });
        if (result && result.ok === false) {
          setError(result.error);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "送信に失敗しました");
      }
    });
  };

  return (
    <form onSubmit={submit} className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <label style={fieldLabel}>
          氏名 <span style={req}>*</span>
          <span style={hint}>本人確認のため</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="sp-input"
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label style={fieldLabel}>
          本人または代理人の別 <span style={req}>*</span>
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
          {REQUESTER_TYPES.map((t) => (
            <label key={t.value} style={{ ...radioRow, alignItems: "center" }}>
              <input
                type="radio"
                name="requesterType"
                value={t.value}
                checked={requesterType === t.value}
                onChange={() => setRequesterType(t.value)}
                style={{ accentColor: "#3E8E5C" }}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label style={fieldLabel}>
          権利侵害の類型 <span style={req}>*</span>
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {VIOLATION_TYPES.map((t) => (
            <label key={t.value} style={radioRow}>
              <input
                type="radio"
                name="violationType"
                value={t.value}
                checked={violationType === t.value}
                onChange={() => setViolationType(t.value)}
                style={{ marginTop: 3, accentColor: "#3E8E5C" }}
              />
              <span>{t.label}</span>
            </label>
          ))}
        </div>
        <p style={{ ...hint, display: "block", margin: "6px 0 0", marginLeft: 0, lineHeight: 1.7 }}>
          類型により、確認に必要な追加資料（委任状、著作権の証明など）をお願いする場合があります。
        </p>
      </div>

      <div>
        <label style={fieldLabel}>
          連絡先メールアドレス <span style={req}>*</span>
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="sp-input"
          style={{ width: "100%" }}
        />
      </div>

      <div>
        <label style={fieldLabel}>
          削除を求める投稿のURL <span style={req}>*</span>
        </label>
        <input
          type="text"
          value={reviewUrl}
          onChange={(e) => setReviewUrl(e.target.value)}
          className="sp-input"
          style={{ width: "100%", fontFamily: "ui-monospace, monospace" }}
          placeholder="https://chihogiin.jp/giin/.../#review-..."
        />
      </div>

      <div>
        <label style={{ ...fieldLabel, marginBottom: 8 }}>
          ガイドライン違反の項目 <span style={req}>*</span>
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {VIOLATION_OPTIONS.map((v) => {
            const on = violations.includes(v);
            return (
              <label
                key={v}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 999,
                  border: `2px solid ${on ? "#3E8E5C" : "#EFE3CB"}`,
                  background: on ? "#E9F3EC" : "#FFFDF7",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#3A342B",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() => toggleViolation(v)}
                  style={{ accentColor: "#3E8E5C" }}
                />
                <span>{v}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <label style={fieldLabel}>
          削除を求める具体的理由 <span style={req}>*</span>
          <span style={hint}>200文字以上</span>
        </label>
        <textarea
          rows={6}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="sp-input"
          style={{ width: "100%", minHeight: 140, resize: "vertical", lineHeight: 1.7 }}
          placeholder="どの部分が、なぜガイドライン違反に該当するかを具体的にご記入ください。"
        />
        <p style={{ ...hint, display: "block", margin: "4px 0 0", marginLeft: 0 }}>
          {reason.length} / 200文字
        </p>
      </div>

      <div>
        <label style={fieldLabel}>
          真実でない場合、根拠資料の有無
          <span style={hint}>任意</span>
        </label>
        <textarea
          rows={3}
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          className="sp-input"
          style={{ width: "100%", minHeight: 80, resize: "vertical", lineHeight: 1.7 }}
          placeholder="例：当該日時の活動記録、市議会会議録のURL、新聞記事の見出しなど"
        />
      </div>

      {error && (
        <div style={{ borderRadius: 14, padding: "12px 16px", background: "#FBEDE9", border: "2px solid #E7C4BC", fontSize: 13.5, fontWeight: 700, color: "#9a4436" }}>
          {error}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <button
          type="submit"
          disabled={isPending}
          className="sp-form-btn"
          style={{ opacity: isPending ? 0.6 : 1 }}
        >
          {isPending ? "送信中…" : "削除依頼を送信"}
        </button>
        <Link href="/" style={{ fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>
          キャンセル
        </Link>
      </div>
    </form>
  );
}

export default function TakedownPage() {
  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">削</span>
        <h1 className="sp-h1">削除依頼</h1>
        <p className="sp-lead">
          本サイト上の投稿が
          <Link href="/guidelines" style={{ color: "#2B5EA7", fontWeight: 700, textDecoration: "underline", margin: "0 3px" }}>投稿ガイドライン</Link>
          に違反していると考える場合の受付窓口です。
        </p>
      </section>

      <main className="sp-main">
        <div style={{ borderRadius: 16, padding: "16px 18px", background: "#FDF5E1", border: "2px solid #E9D8AE" }}>
          <p style={{ margin: "0 0 8px", fontWeight: 900, color: "#8a6d2f" }}>削除依頼にあたって</p>
          <ul style={{ margin: 0, paddingLeft: 20, listStyle: "disc", display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            <li>ガイドラインに合致した正当な批判は、原則として削除しません。</li>
            <li>本サイトは個人で1人で運営しております。原則として5営業日以内に判断結果をお知らせしますが、業務状況により<strong>1〜2週間お時間をいただく場合があります</strong>。</li>
            <li>判断が困難な場合、投稿者に意見照会を行うことがあります（情報流通プラットフォーム対処法（旧プロバイダ責任制限法）の趣旨に基づく手続き）。</li>
            <li>削除依頼は<strong>原則として本フォームから受け付けます</strong>。ただし、フォームが表示されない・送信できない場合に限り、<strong>info@kokkaimap.jp</strong>へのメールでも受け付けます。電話、SNS、第三者経由での削除依頼には対応しません。</li>
          </ul>
        </div>

        <Suspense
          fallback={
            <div style={{ fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>読み込み中…</div>
          }
        >
          <TakedownForm />
        </Suspense>

        <noscript>
          <div style={{ borderRadius: 16, padding: "16px 18px", background: "#FDF5E1", border: "2px solid #E9D8AE", fontSize: 14, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            フォームの利用には JavaScript が必要です。フォームが表示されない場合は{" "}
            <strong>info@kokkaimap.jp</strong>{" "}
            まで、対象URL・理由・お名前・連絡先を記載してご連絡ください。
          </div>
        </noscript>
      </main>
    </CrayonPage>
  );
}
