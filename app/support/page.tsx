"use client";

import { useState, useTransition } from "react";
import { createDonationCheckout } from "@/app/actions/donate";
import { CrayonPage } from "../preview/machi-home/crayon";
import { COLORS } from "../preview/machi-home/machi-data";
import { SUPPORT_POLICY, formatGoal } from "@/lib/support-policy";
import { SUPPORT_STATUS, combinedRaised, shortfall, pct, yen } from "@/lib/support-status";

const PRESET_AMOUNTS = [
  { value: 500, label: "¥500", desc: "お試し応援" },
  { value: 1000, label: "¥1,000", desc: "基本応援", recommended: true },
  { value: 3000, label: "¥3,000", desc: "中堅応援" },
  { value: 5000, label: "¥5,000", desc: "がっつり応援" },
];

const h2: React.CSSProperties = { margin: "0 0 12px", fontSize: 18, fontWeight: 900, letterSpacing: "0.04em" };
const body: React.CSSProperties = { margin: "0 0 10px", fontSize: 14, fontWeight: 500, color: "#4a4437", lineHeight: 1.95 };
const small: React.CSSProperties = { margin: 0, fontSize: 12.5, fontWeight: 500, color: "#8A7E68", lineHeight: 1.85 };
const label: React.CSSProperties = { display: "block", margin: "0 0 8px", fontSize: 14, fontWeight: 900, color: "#3A342B" };
const noteBox: React.CSSProperties = { borderRadius: 14, padding: "14px 16px", background: "#FDF5E1", border: "2px solid #E9D8AE" };
const noteHead: React.CSSProperties = { margin: "0 0 6px", fontWeight: 900, fontSize: 13, color: "#8a6d2f" };
const noteList: React.CSSProperties = { margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 500, color: "#6b5a33", lineHeight: 1.8 };

export default function SupportPage() {
  const [selected, setSelected] = useState<number | null>(1000);
  const [customAmount, setCustomAmount] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const finalAmount = customAmount.trim()
    ? parseInt(customAmount, 10) || 0
    : selected ?? 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (finalAmount < 100) {
      setError("最低100円から応援いただけます");
      return;
    }
    if (finalAmount > 100000) {
      setError("一度の応援は10万円までとさせていただいています");
      return;
    }
    if (!agreed) {
      setError("ご注意事項の確認にチェックを入れてください");
      return;
    }
    startTransition(async () => {
      try {
        await createDonationCheckout({
          amount: finalAmount,
          donorName: name,
          message,
        });
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "決済セッションの作成に失敗しました",
        );
      }
    });
  };

  return (
    <CrayonPage color={COLORS.green}>
      <section className="sp-hero">
        <span className="sp-hero-glyph" aria-hidden="true">応</span>
        <h1 className="sp-h1">サイトを応援する</h1>
        <p className="sp-lead">
          地方議員マップの開発を応援してください。
          <br />
          ※これは「地方議員マップ」というサービス全体の運営・データ整備への応援です。
          <strong>特定の議員・政党・候補者への寄付ではありません。</strong>
        </p>
      </section>

      <main className="sp-main">
        <section className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={h2}>{SUPPORT_STATUS.monthShort}の運営状況（両マップ合計）</h2>
          <p style={{ ...small, marginBottom: 2 }}>{SUPPORT_STATUS.asOf}・更新は不定期</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
            {[
              ["集まった応援金", yen(combinedRaised)],
              ["目標まであと", yen(shortfall)],
              ["継続サポーター", `${SUPPORT_STATUS.subscribers}名`],
              ["達成率", `${pct}%`],
            ].map(([statusLabel, value]) => (
              <div key={statusLabel} style={{ padding: "14px 10px", borderRadius: 16, border: "2px solid #EFE3CB", background: "#FBF6EC", textAlign: "center" }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#8A7E68" }}>{statusLabel}</p>
                <p style={{ margin: "4px 0 0", fontSize: 21, fontWeight: 900, color: "#3A342B" }}>{value}</p>
              </div>
            ))}
          </div>
          <div role="progressbar" aria-label="合計目標80万円に対する達成率" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} style={{ height: 12, overflow: "hidden", borderRadius: 999, background: "#EFE3CB" }}>
            <div style={{ width: `${pct}%`, height: "100%", borderRadius: 999, background: "#3E8E5C" }} />
          </div>
          <p style={{ ...small, textAlign: "right" }}>合計目標 {yen(SUPPORT_STATUS.combinedGoal)}</p>
        </section>

        <section className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={h2}>地方議員マップを継続的に整備しています</h2>
          <p style={body}>{SUPPORT_POLICY.localScale}</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }} aria-label="2026年8月からの月間運営目標">
            {[
              ["国会議員マップ", SUPPORT_POLICY.nationalMonthlyGoal],
              ["地方議員マップ", SUPPORT_POLICY.localMonthlyGoal],
              ["両マップ合計", SUPPORT_POLICY.combinedMonthlyGoal],
            ].map(([goalLabel, amount]) => (
              <div key={String(goalLabel)} style={{ padding: "14px 10px", borderRadius: 16, border: "2px solid #EFE3CB", background: "#FBF6EC", textAlign: "center" }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#8A7E68" }}>{String(goalLabel)}</p>
                <p style={{ margin: "4px 0 0", fontSize: 21, fontWeight: 900, color: "#3A342B" }}>{formatGoal(Number(amount))}</p>
              </div>
            ))}
          </div>
          <p style={body}><strong>{SUPPORT_POLICY.effectiveMonth}からの目標です。{SUPPORT_POLICY.goalMeaning}</strong></p>
          <p style={body}>{SUPPORT_POLICY.sharedFunding}</p>
        </section>

        <section className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h2 style={h2}>目標超過分の使い道</h2>
          <p style={body}>{SUPPORT_POLICY.overTargetExplanation}</p>
          <ul style={{ ...noteList, color: "#4a4437" }}>
            {SUPPORT_POLICY.overTargetUses.map((use) => <li key={use}>{use}</li>)}
          </ul>
        </section>

        {/* 運営者メッセージ */}
        <section className="sp-card">
          <h2 style={h2}>運営者からのメッセージ</h2>
          <p style={body}>こんにちは。本サイトの運営者です。</p>
          <p style={body}>
            「地方議員マップ」は、私（中島 真之助）が<strong>個人で1人</strong>開発・運営しています。
            国会議員マップ（kokkaimap.jp）の地方版として、
            政令指定都市の市議会議員を会派・選挙区・政党横断で検索できるデータベースを目指しています。
          </p>
          <p style={body}>
            中立性を保つため、特定の政党・団体・候補者・関連企業・宗教団体・労働組合からの資金提供は一切受けていません。
          </p>

          <div style={{ ...noteBox, margin: "6px 0 14px" }}>
            <p style={noteHead}>応援金の独立性に関する宣言</p>
            <ul style={noteList}>
              <li>
                <strong>応援金の有無や金額</strong>が、議員プロフィール・政策・賛否・口コミ表示・表示順位・検索順位、
                <strong>口コミ審査・訂正対応・編集方針</strong>などに
                <strong>優遇・変更が生じることは一切ありません</strong>。
              </li>
              <li>
                <strong>広告は現時点で一切掲載していません</strong>。
                将来的に必要が生じた場合も、特定政党・候補者・関連企業の広告は掲載せず、導入する際は事前にお知らせします。
              </li>
              <li>
                応援者の方の氏名やメッセージは、ご希望があった場合を除き、公開・第三者提供を行いません。
              </li>
              <li>
                <strong>特定の議員ページや市単位への応援は受け付けていません</strong>。
                サービス全体への応援としてのみ受け付けています（公職選挙法・政治資金規正法上の誤解を避けるため）。
              </li>
            </ul>
          </div>

          <div style={{ borderRadius: 14, padding: "14px 16px", background: "#FBEDE9", border: "2px solid #E7C4BC" }}>
            <p style={{ ...noteHead, color: "#9a4436" }}>運営にかかる主なコスト</p>
            <p style={{ ...body, margin: 0, color: "#7d4034" }}>{SUPPORT_POLICY.variableCosts}</p>
          </div>

          <div style={{ ...noteBox, marginTop: 14 }}>
            <p style={noteHead}>運営者本人の作業対価について</p>
            <p style={{ ...small, color: "#6b5a33" }}>{SUPPORT_POLICY.currentLabor}</p>
            <p style={{ ...small, color: "#6b5a33", marginTop: 6 }}>{SUPPORT_POLICY.futureLabor}</p>
          </div>

          <p style={{ ...body, margin: "14px 0 0" }}>
            このサイトを使ってよかった、続いてほしい・自治体を増やしてほしいと思っていただけたら、
            無理のない範囲で応援していただけると嬉しいです。
          </p>
        </section>

        {/* 応援フォーム */}
        <form onSubmit={submit} className="sp-card" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label style={label}>応援金額を選んでください</label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10 }}>
              {PRESET_AMOUNTS.map((p) => {
                const active = selected === p.value && !customAmount;
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => {
                      setSelected(p.value);
                      setCustomAmount("");
                    }}
                    style={{
                      position: "relative",
                      padding: "14px 8px",
                      borderRadius: 16,
                      border: `2px solid ${active ? "#3E8E5C" : "#EFE3CB"}`,
                      background: active ? "#E9F3EC" : "#FFFDF7",
                      textAlign: "center",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      transition: "border-color 0.2s ease, background 0.2s ease",
                    }}
                  >
                    {p.recommended && (
                      <span style={{ position: "absolute", top: -9, right: 8, background: "#3E8E5C", color: "#FFFDF7", fontSize: 9.5, fontWeight: 900, padding: "2px 8px", borderRadius: 999 }}>
                        おすすめ
                      </span>
                    )}
                    <p style={{ margin: 0, fontWeight: 900, fontSize: 16, color: "#3A342B" }}>{p.label}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 10.5, fontWeight: 700, color: "#8A7E68" }}>{p.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={label}>自由金額（100円〜100,000円）</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 900, color: "#6B6050" }}>¥</span>
              <input
                type="number"
                min={100}
                max={100000}
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  if (e.target.value) setSelected(null);
                }}
                placeholder="任意の金額を入力"
                className="sp-input"
                style={{ flex: 1, width: "auto" }}
              />
            </div>
          </div>

          <div style={{ borderRadius: 16, padding: "16px", textAlign: "center", background: "#E9F3EC", border: "2px solid #C7E1D1" }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#6B6050" }}>応援金額</p>
            <p style={{ margin: "4px 0 0", fontSize: 30, fontWeight: 900, color: "#3E8E5C" }}>
              ¥{finalAmount.toLocaleString()}
            </p>
          </div>

          <div>
            <label style={label}>お名前（任意・匿名可）</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="（匿名で応援する場合は空欄でOK）"
              className="sp-input"
              style={{ width: "100%" }}
            />
          </div>

          <div>
            <label style={label}>運営者へのメッセージ（任意）</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="励まし・要望・追加してほしい自治体・改善提案など、自由にどうぞ"
              className="sp-input"
              style={{ width: "100%", minHeight: 80, resize: "vertical", lineHeight: 1.7 }}
            />
          </div>

          <div style={noteBox}>
            <p style={noteHead}>ご注意</p>
            <ul style={noteList}>
              <li>
                これは寄付ではなく、地方議員マップというサービス運営への「応援」として受け付けています。
                何らかの返礼や対価をお約束するものではありません。
              </li>
              <li>
                いただいた応援金は<strong>サイト全体の運営費</strong>（サーバー・データ整備・法務等）に充てます。
                <strong>特定の政党・候補者・議員への支援には一切使用しません</strong>。
              </li>
              <li>
                決済はクレジットカードで、Stripe（決済代行）経由となります。当サイトはカード番号を一切保持しません。
              </li>
              <li>原則として返金はいたしません。慎重にご判断ください。</li>
            </ul>
          </div>

          <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 13, fontWeight: 700, color: "#4a4437", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ marginTop: 3, width: 16, height: 16, accentColor: "#3E8E5C" }}
            />
            <span>上記のご注意事項を確認しました。</span>
          </label>

          {error && (
            <div style={{ borderRadius: 14, padding: "12px 16px", background: "#FBEDE9", border: "2px solid #E7C4BC", fontSize: 13.5, fontWeight: 700, color: "#9a4436" }}>
              {error}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button
              type="submit"
              disabled={isPending}
              className="sp-form-btn"
              style={{ width: "100%", minHeight: 52, fontSize: 16, opacity: isPending ? 0.6 : 1 }}
            >
              {isPending
                ? "決済画面に移動中…"
                : `¥${finalAmount.toLocaleString()} で応援する`}
            </button>
            <p style={{ ...small, textAlign: "center", fontSize: 11.5 }}>
              決済画面（Stripe）に移動します。Stripe決済のあと、応援完了画面に戻ります。
            </p>
          </div>
        </form>

        {/* 銀行振込での応援 */}
        <section className="sp-card">
          <h2 style={h2}>銀行振込で応援する</h2>
          <p style={{ ...body, marginBottom: 14 }}>
            クレジットカード情報の登録に抵抗がある方は、こちらの口座への直接振込でも応援を受け付けています。
            口座名義人は、特定商取引法ページにも記載している運営者本人（中島 真之助）です。
            国会議員マップ（kokkaimap.jp）と運営者・口座は同一です。
          </p>

          <dl style={{ margin: 0, borderRadius: 14, padding: "6px 16px", background: "#FBF6EC", border: "2px solid #EFE3CB" }}>
            {[
              ["銀行名", "PayPay銀行"],
              ["支店名", "はやぶさ支店"],
              ["口座種別", "普通預金"],
              ["口座番号", "3285614"],
            ].map(([k, v], i) => (
              <div key={k} style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, padding: "10px 0", borderTop: i === 0 ? "none" : "1px solid #EFE3CB" }}>
                <dt style={{ fontWeight: 900, fontSize: 13, color: "#8A7E68" }}>{k}</dt>
                <dd style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#3A342B" }}>{v}</dd>
              </div>
            ))}
            <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, padding: "10px 0", borderTop: "1px solid #EFE3CB" }}>
              <dt style={{ fontWeight: 900, fontSize: 13, color: "#8A7E68" }}>口座名義</dt>
              <dd style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#3A342B" }}>
                ナカジマシンノスケ
                <span style={{ fontSize: 12, fontWeight: 500, color: "#8A7E68", marginLeft: 8 }}>（中島 真之助）</span>
              </dd>
            </div>
          </dl>

          <ul style={{ margin: "14px 0 0", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 500, color: "#6B6050", lineHeight: 1.85 }}>
            <li>振込金額は任意です。無理のない範囲でお願いいたします。</li>
            <li>振込手数料はお客様のご負担となります。</li>
            <li>
              お名前・メッセージを残したい場合は、振込後に
              <a href="mailto:info@kokkaimap.jp" style={{ color: "#2B5EA7", fontWeight: 700, textDecoration: "underline", margin: "0 2px" }}>info@kokkaimap.jp</a>
              までご一報いただけると励みになります（任意）。
            </li>
            <li>領収書の発行はしておりません。振込明細をご保管ください。</li>
            <li>
              いただいた応援金はサイト全体の運営費に充てます。
              <strong>特定の政党・候補者・議員への支援には一切使用しません</strong>。
            </li>
            <li>性質上、原則として返金はいたしません。慎重にご判断ください。</li>
          </ul>
        </section>

        {/* よくある質問 */}
        <section className="sp-card">
          <h2 style={h2}>よくある質問</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[
              ["Q. 応援したら何かもらえますか？", "A. いいえ、対価や返礼はありません。「サイトに価値を感じて続いてほしい」という気持ちのみで受け付けています。"],
              ["Q. 特定の議員を応援することはできますか？", "A. できません。公職選挙法・政治資金規正法上の誤解を避けるため、応援はサービス全体への応援としてのみ受け付けています。特定議員への寄付をお考えの場合は、その議員の事務所・政党に直接お問い合わせください。"],
              ["Q. 私の名前や応援額が公表されますか？", "A. いいえ、名前・金額・メッセージは外部に公開しません。運営者のみが拝見します。"],
              ["Q. 政治団体への寄付になりますか？", "A. なりません。本サイトは政治団体ではなく、特定の政党・議員への支援を目的としていません。応援金は全額がサイト運営費に充てられます。"],
              ["Q. 国会議員マップでも応援していますが、両方必要ですか？", `A. どちらか一方からの応援で構いません。${SUPPORT_POLICY.sharedFunding}`],
            ].map(([q, a]) => (
              <div key={q}>
                <p style={{ margin: "0 0 4px", fontSize: 13.5, fontWeight: 900, color: "#3A342B" }}>{q}</p>
                <p style={{ ...small, fontSize: 13 }}>{a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="sp-note">本サイトは個人が運営する非公式情報サイトです。</p>
      </main>
    </CrayonPage>
  );
}
