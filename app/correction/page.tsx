"use client";

import { useState, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { submitCorrectionRequest } from "@/app/actions/correction";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";

const fieldLabel: React.CSSProperties = { display: "block", margin: "0 0 6px", fontSize: 14, fontWeight: 900, color: "#3A342B" };
const req: React.CSSProperties = { color: "#c0392b" };
const hint: React.CSSProperties = { fontSize: 12, fontWeight: 500, color: "#8A7E68", marginLeft: 6 };
const radioRow: React.CSSProperties = { display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500, color: "#4a4437", cursor: "pointer" };

const CORRECTION_TARGETS = [
  "議員プロフィール（生年月日・学歴・職歴・経歴等）に誤りがある",
  "議員プロフィール（所属政党・選挙区・期数等）に誤りがある",
  "主張・政策の記載に誤りがある",
  "公式リンク・SNS のURLが正しくない",
  "その他の事実誤り",
];

function CorrectionForm() {
  const sp = useSearchParams();
  const presetMember = sp.get("memberId") ?? "";
  const presetSpeech = sp.get("speechId") ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [target, setTarget] = useState(CORRECTION_TARGETS[0]);
  const [memberRef, setMemberRef] = useState(presetMember);
  const [speechRef, setSpeechRef] = useState(presetSpeech);
  const [whatIsWrong, setWhatIsWrong] = useState("");
  const [shouldBe, setShouldBe] = useState("");
  const [evidenceURL, setEvidenceURL] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const result = await submitCorrectionRequest({
          name,
          email,
          target,
          memberRef,
          speechRef,
          whatIsWrong,
          shouldBe,
          evidenceURL,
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
      <div style={{ borderRadius: 14, padding: "14px 16px", background: "#E9F3EC", border: "2px solid #C7E1D1", fontSize: 12.5, fontWeight: 500, color: "#2f6d47", lineHeight: 1.85 }}>
        <p style={{ margin: "0 0 4px", fontWeight: 900 }}>訂正依頼について</p>
        <p style={{ margin: 0 }}>
          このフォームは、議員プロフィール・経歴・主張・公式リンク等に
          <strong>事実上の誤り</strong>がある場合の訂正依頼用です。
          投稿の削除を希望される場合は、
          <Link href="/takedown" style={{ color: "#2f6d47", fontWeight: 700, textDecoration: "underline" }}>削除依頼フォーム</Link>
          をご利用ください。
        </p>
        <p style={{ margin: "8px 0 0" }}>
          ※ 本サイトは個人で1人で運営しております。原則として5営業日以内にご返信しますが、業務状況により
          <strong>1〜2週間お時間をいただく場合があります</strong>。
        </p>
      </div>

      <div>
        <label style={fieldLabel}>
          お名前 <span style={req}>*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="sp-input"
          style={{ width: "100%" }}
          placeholder="所属・肩書があれば併記してください（所属は任意）"
        />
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
        <label style={{ ...fieldLabel, marginBottom: 8 }}>
          訂正をお願いしたい項目 <span style={req}>*</span>
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {CORRECTION_TARGETS.map((t) => (
            <label key={t} style={radioRow}>
              <input
                type="radio"
                name="target"
                value={t}
                checked={target === t}
                onChange={() => setTarget(t)}
                style={{ accentColor: "#3E8E5C" }}
              />
              <span>{t}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        <div>
          <label style={fieldLabel}>対象議員ID（任意）</label>
          <input
            type="text"
            value={memberRef}
            onChange={(e) => setMemberRef(e.target.value)}
            className="sp-input"
            style={{ width: "100%", fontFamily: "ui-monospace, monospace" }}
            placeholder="例: osaka-fujita-akira"
          />
        </div>
        <div>
          <label style={fieldLabel}>対象発言ID（任意）</label>
          <input
            type="text"
            value={speechRef}
            onChange={(e) => setSpeechRef(e.target.value)}
            className="sp-input"
            style={{ width: "100%", fontFamily: "ui-monospace, monospace" }}
          />
        </div>
      </div>

      <div>
        <label style={fieldLabel}>
          誤っている内容 <span style={req}>*</span>
        </label>
        <textarea
          rows={4}
          value={whatIsWrong}
          onChange={(e) => setWhatIsWrong(e.target.value)}
          className="sp-input"
          style={{ width: "100%", minHeight: 100, resize: "vertical", lineHeight: 1.7 }}
          placeholder="現在表示されている内容のうち、どの部分が事実と異なるかを具体的にご記入ください。"
        />
      </div>

      <div>
        <label style={fieldLabel}>正しい内容（分かる範囲で）</label>
        <textarea
          rows={3}
          value={shouldBe}
          onChange={(e) => setShouldBe(e.target.value)}
          className="sp-input"
          style={{ width: "100%", minHeight: 80, resize: "vertical", lineHeight: 1.7 }}
        />
      </div>

      <div>
        <label style={fieldLabel}>根拠資料のURL（任意）</label>
        <input
          type="url"
          value={evidenceURL}
          onChange={(e) => setEvidenceURL(e.target.value)}
          className="sp-input"
          style={{ width: "100%", fontFamily: "ui-monospace, monospace" }}
          placeholder="https://..."
        />
        <p style={{ ...hint, display: "block", margin: "4px 0 0", marginLeft: 0, lineHeight: 1.7 }}>
          市議会公式サイト、議員本人サイト、政党公式サイト、報道記事等の確認可能なURL
        </p>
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
          {isPending ? "送信中…" : "訂正依頼を送信"}
        </button>
        <Link href="/" style={{ fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>
          キャンセル
        </Link>
      </div>
    </form>
  );
}

export default function CorrectionPage() {
  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">訂</span>
        <h1 className="sp-h1">訂正依頼</h1>
        <p className="sp-lead">
          本サイトに掲載されている情報に
          <strong>事実上の誤り</strong>
          がある場合に、訂正をご依頼いただけます。
        </p>
      </section>

      <main className="sp-main">
        <div style={{ borderRadius: 16, padding: "16px 18px", background: "#FDF5E1", border: "2px solid #E9D8AE" }}>
          <p style={{ margin: "0 0 8px", fontWeight: 900, color: "#8a6d2f" }}>訂正依頼について</p>
          <ul style={{ margin: 0, paddingLeft: 20, listStyle: "disc", display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            <li>本フォームは事実誤りの訂正用です。投稿削除依頼ではありません。</li>
            <li>原則として5営業日以内に確認・対応します。確認が取れた誤りは速やかに修正します。</li>
            <li>訂正対応の判断記録は不可逆ログとして保存します。</li>
          </ul>
        </div>

        <Suspense
          fallback={
            <div style={{ fontSize: 14, fontWeight: 700, color: "#8A7E68" }}>読み込み中…</div>
          }
        >
          <CorrectionForm />
        </Suspense>

        <noscript>
          <div style={{ borderRadius: 16, padding: "16px 18px", background: "#FDF5E1", border: "2px solid #E9D8AE", fontSize: 14, fontWeight: 500, color: "#6b5a33", lineHeight: 1.85 }}>
            フォームの利用には JavaScript が必要です。フォームが表示されない場合は{" "}
            <strong>info@kokkaimap.jp</strong>{" "}
            まで、対象ページURL・誤りの箇所・正しい内容・出典・お名前・連絡先を記載してご連絡ください。
          </div>
        </noscript>
      </main>
    </CrayonPage>
  );
}
