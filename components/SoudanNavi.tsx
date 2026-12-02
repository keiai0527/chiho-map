"use client";

/* ─────────────────────────────────────────────────────────────────────────
   くらしの相談ナビ ── 画面（全都市共通・クレヨンデザイン）

   ・質問を1問ずつ出し、答え（タグ）を集めて結果画面を組み立てる。
   ・分岐の知識はこのファイルに持たせない（lib/soudan/* のデータに従うだけ）。
   ・DV・虐待・自殺など緊急の相談先は、診断とは別に画面上部へ常時表示する。
   ・回答は保存も送信もしない（このページ内だけで完結する）。
   ───────────────────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { EMERGENCY_CONTACTS } from "@/lib/soudan/national";
import { QUESTION_MAP, START_ID, maxRemainingQuestions } from "@/lib/soudan/flow";
import { buildResult } from "@/lib/soudan/results";
import { DISCLAIMER, isResultId, type CitySoudanData, type Contact, type NodeId } from "@/lib/soudan/types";

type Entry = {
  nodeId: NodeId;
  tags: string[];
  answered?: { questionTitle: string; choiceLabel: string };
};

const CARD_STYLE: React.CSSProperties = {
  display: "block",
  width: "100%",
  textAlign: "left",
  background: "#FFFDF7",
  border: "2px solid #EFE3CB",
  borderRadius: 18,
  padding: "16px 18px",
  fontFamily: "inherit",
  cursor: "pointer",
};

function TelLine({ c }: { c: Contact }) {
  return (
    <div style={{ padding: "10px 0" }}>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>{c.name}</p>
      {(c.telLabel || c.tel) && (
        <p style={{ margin: "2px 0 0" }}>
          {c.tel ? (
            <a
              href={`tel:${c.tel.replace(/[^0-9+#*]/g, "")}`}
              style={{ color: "#2B5EA7", fontSize: 18, fontWeight: 900, textDecoration: "underline" }}
            >
              {c.telLabel ?? c.tel}
            </a>
          ) : (
            <span style={{ fontSize: 17, fontWeight: 900 }}>{c.telLabel}</span>
          )}
        </p>
      )}
      {c.hours && (
        <p style={{ margin: "2px 0 0", fontSize: 12.5, fontWeight: 700, color: "#8A7E68" }}>受付：{c.hours}</p>
      )}
      {c.note && (
        <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#8A7E68", lineHeight: 1.7 }}>{c.note}</p>
      )}
    </div>
  );
}

/** 緊急のとき（常時表示・折りたたみ） */
function EmergencyBand({ dvContact }: { dvContact: Contact }) {
  return (
    <details
      style={{
        background: "#FFF1F0",
        border: "2px solid #F3C2BC",
        borderRadius: 14,
        padding: "10px 14px",
      }}
    >
      <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 900, color: "#A4322A" }}>
        🚨 緊急のとき（暴力・虐待・死にたいほどつらい）— タップして連絡先を開く
      </summary>
      <div style={{ marginTop: 6 }}>
        {EMERGENCY_CONTACTS.map((c) => (
          <TelLine key={c.name} c={c} />
        ))}
        <TelLine c={{ ...dvContact, name: `お住まいの地域のDV相談（${dvContact.name}）` }} />
      </div>
    </details>
  );
}

export default function SoudanNavi({ city }: { city: CitySoudanData }) {
  const [stack, setStack] = useState<Entry[]>([{ nodeId: START_ID, tags: [] }]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const current = stack[stack.length - 1].nodeId;
  const tags = new Set(stack.flatMap((e) => e.tags));
  const showResult = isResultId(current);
  const question = showResult ? undefined : QUESTION_MAP[current];
  const result = showResult ? buildResult(current, city, tags) : undefined;

  // 画面が変わったら見出しへフォーカス（読み上げ・キーボード操作のため）
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }, [current]);

  function choose(to: NodeId, newTags: string[] | undefined, questionTitle: string, choiceLabel: string) {
    setStack((s) => [...s, { nodeId: to, tags: newTags ?? [], answered: { questionTitle, choiceLabel } }]);
  }

  function goBack() {
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  }

  function restart() {
    setStack([{ nodeId: START_ID, tags: [] }]);
  }

  const answeredCount = stack.length - 1;
  const remaining = showResult ? 0 : maxRemainingQuestions(current);
  const totalGuess = answeredCount + remaining;
  const percent = totalGuess > 0 ? Math.round((answeredCount / totalGuess) * 100) : 100;
  const answers = stack.map((e) => e.answered).filter(Boolean) as {
    questionTitle: string;
    choiceLabel: string;
  }[];

  const linkBtn: React.CSSProperties = {
    background: "none",
    border: "none",
    padding: 0,
    fontFamily: "inherit",
    fontSize: 13,
    fontWeight: 700,
    color: "#2B5EA7",
    textDecoration: "underline",
    cursor: "pointer",
  };

  /* ── 結果画面 ── */
  if (showResult && result) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <EmergencyBand dvContact={city.windows.dv} />

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {stack.length > 1 && (
            <button type="button" onClick={goBack} style={linkBtn}>
              ← 一つ前にもどる
            </button>
          )}
          <button type="button" onClick={restart} style={linkBtn}>
            最初からやり直す
          </button>
        </div>

        <div>
          <h2
            ref={headingRef}
            tabIndex={-1}
            style={{ margin: 0, fontSize: "clamp(20px,3.5vw,26px)", fontWeight: 900, lineHeight: 1.4, outline: "none" }}
          >
            {result.title}
          </h2>
          <p style={{ margin: "8px 0 0", fontSize: 15, fontWeight: 700, lineHeight: 1.9, color: "#6B6050" }}>
            {result.lead}
          </p>
        </div>

        <div
          style={{
            background: "#FDF6E3",
            border: "2px solid #EBDDB8",
            borderRadius: 14,
            padding: "10px 14px",
            fontSize: 13,
            lineHeight: 1.8,
            color: "#7A6032",
            fontWeight: 700,
          }}
        >
          {DISCLAIMER}
        </div>

        {answers.length > 0 && (
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 900 }}>あなたの答え</p>
            <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 6 }}>
              {answers.map((a, i) => (
                <li
                  key={`${a.choiceLabel}-${i}`}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    background: "#FBF6EC",
                    border: "2px solid #EFE3CB",
                    borderRadius: 999,
                    padding: "4px 12px",
                    color: "#6B6050",
                  }}
                >
                  {a.choiceLabel}
                </li>
              ))}
            </ul>
          </div>
        )}

        <section className="sp-card" aria-labelledby="res-steps">
          <h3 id="res-steps" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
            まず行うこと
          </h3>
          <ol style={{ margin: "10px 0 0", paddingLeft: 22, fontSize: 15, lineHeight: 1.9, fontWeight: 700 }}>
            {result.firstSteps.map((s, i) => (
              <li key={i} style={{ marginTop: 4 }}>
                {s}
              </li>
            ))}
          </ol>
        </section>

        <section className="sp-card" aria-labelledby="res-supports">
          <h3 id="res-supports" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
            利用できる可能性がある制度・支援
          </h3>
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
            {result.supports.map((s) => (
              <div key={s.name} style={{ border: "2px solid #EFE3CB", borderRadius: 14, padding: "12px 14px", background: "#FFFDF7" }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>{s.name}</p>
                <p style={{ margin: "4px 0 0", fontSize: 13.5, lineHeight: 1.8, color: "#6B6050", fontWeight: 500 }}>{s.summary}</p>
                {s.guide && (
                  <details style={{ marginTop: 10, borderTop: "1px solid #EFE3CB", paddingTop: 9 }}>
                    <summary style={{ cursor: "pointer", color: "#2B5EA7", fontSize: 13.5, fontWeight: 900 }}>
                      この制度の使い方を見る
                    </summary>
                    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 12, fontSize: 13, lineHeight: 1.75, color: "#51483C" }}>
                      {s.guide.currentStatus && (
                        <div style={{ borderRadius: 10, background: "#EEF5FF", padding: "10px 12px" }}>
                          <p style={{ margin: 0, fontWeight: 900 }}>{s.guide.currentStatus.label}</p>
                          <ul style={{ margin: "5px 0 0", paddingLeft: 20 }}>
                            {s.guide.currentStatus.actions.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </div>
                      )}
                      <div>
                        <p style={{ margin: 0, fontWeight: 900 }}>申請・利用すると</p>
                        <p style={{ margin: "3px 0 0" }}>{s.guide.effect}</p>
                      </div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 900 }}>申請先</p>
                        <p style={{ margin: "3px 0 0" }}>{s.guide.applicationWindow}</p>
                      </div>
                      <GuideList title="申請の流れ" items={s.guide.steps} ordered />
                      <GuideList title="主な必要書類" items={s.guide.documents} />
                      <GuideList title="申請後" items={s.guide.afterApplying} />
                      {s.guide.cautions && <GuideList title="確認しておくこと" items={s.guide.cautions} />}
                    </div>
                  </details>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="sp-card" aria-labelledby="res-contacts">
          <h3 id="res-contacts" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
            電話・相談窓口
          </h3>
          <div style={{ marginTop: 4 }}>
            {result.contacts.map((c, i) => (
              <div key={`${c.name}-${i}`} style={{ borderTop: i > 0 ? "1px solid #EFE3CB" : "none" }}>
                <TelLine c={c} />
              </div>
            ))}
          </div>
        </section>

        <section className="sp-card" aria-labelledby="res-cautions">
          <h3 id="res-cautions" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
            注意点
          </h3>
          <ul style={{ margin: "10px 0 0", paddingLeft: 22, fontSize: 13.5, lineHeight: 1.9, color: "#A4322A", fontWeight: 700 }}>
            {result.cautions.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </section>

        <section className="sp-card" aria-labelledby="res-sources">
          <h3 id="res-sources" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
            公式ページ（出典）
          </h3>
          <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none" }}>
            {result.sources.map((s) => (
              <li key={s.url} style={{ borderTop: "1px solid #F4EAD3" }}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "block", padding: "10px 2px", color: "#2B5EA7", fontSize: 14, fontWeight: 700 }}
                >
                  <span style={{ textDecoration: "underline" }}>{s.label}</span> ↗
                  <span style={{ display: "block", fontSize: 11.5, color: "#A79A82", marginTop: 2 }}>
                    リンク確認日 {s.verifiedAt}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        {result.next.length > 0 && (
          <section aria-labelledby="res-next">
            <h3 id="res-next" style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
              あわせて確認する
            </h3>
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 10 }}>
              {result.next.map((n) => (
                <button
                  key={n.to}
                  type="button"
                  style={CARD_STYLE}
                  onClick={() => choose(n.to, [], result.title, n.label)}
                >
                  <span style={{ fontSize: 15, fontWeight: 900 }}>{n.label}</span>
                  <span aria-hidden style={{ float: "right", color: "#A79A82" }}>
                    →
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <div>
          <button
            type="button"
            onClick={restart}
            className="sp-form-btn"
            style={{ fontFamily: "inherit" }}
          >
            最初からやり直す
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.8, color: "#A79A82" }}>
          掲載情報の最終確認日：{city.verifiedAt}／窓口・電話番号・受付時間は変わることがあります。おかけ間違いにご注意ください。
        </p>
      </div>
    );
  }

  /* ── データ不整合（行き止まりにしない） ── */
  if (!question) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, lineHeight: 1.9 }}>
          申し訳ありません。この先の案内を表示できませんでした。最初からやり直すか、下の窓口へご相談ください。
        </p>
        <button type="button" style={CARD_STYLE} onClick={restart}>
          <span style={{ fontSize: 15, fontWeight: 900 }}>最初からやり直す</span>
        </button>
        <div className="sp-card">
          <TelLine c={city.windows.cityTop} />
        </div>
      </div>
    );
  }

  /* ── 質問画面 ── */
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <EmergencyBand dvContact={city.windows.dv} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        {stack.length > 1 ? (
          <button type="button" onClick={goBack} style={linkBtn}>
            ← 前の質問にもどる
          </button>
        ) : (
          <span />
        )}
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#8A7E68" }}>
          質問 {answeredCount + 1}
          {remaining > 1 ? `／あと最大${remaining - 1}問` : "／これが最後の質問です"}
        </span>
      </div>

      <div
        style={{ height: 8, background: "#F4EAD3", borderRadius: 999, overflow: "hidden" }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="診断の進み具合"
      >
        <div style={{ height: "100%", width: `${Math.max(percent, 6)}%`, background: "#3E8E5C" }} />
      </div>

      <h2
        ref={headingRef}
        tabIndex={-1}
        style={{ margin: 0, fontSize: "clamp(19px,3.2vw,24px)", fontWeight: 900, lineHeight: 1.5, outline: "none" }}
      >
        {question.title}
      </h2>
      {question.hint && (
        <p style={{ margin: "-6px 0 0", fontSize: 13, fontWeight: 700, lineHeight: 1.8, color: "#8A7E68" }}>
          {question.hint}
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {question.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            style={CARD_STYLE}
            onClick={() => choose(c.to, c.tags, question.title, c.label)}
          >
            <span style={{ fontSize: 15.5, fontWeight: 900 }}>{c.label}</span>
            {c.sub && (
              <span style={{ display: "block", marginTop: 3, fontSize: 12.5, fontWeight: 700, color: "#8A7E68" }}>
                {c.sub}
              </span>
            )}
          </button>
        ))}
      </div>

      {stack.length > 1 && (
        <button type="button" onClick={restart} style={{ ...linkBtn, alignSelf: "flex-start" }}>
          最初からやり直す
        </button>
      )}

      <p style={{ margin: "8px 0 0", fontSize: 11.5, lineHeight: 1.8, color: "#A79A82" }}>
        回答は保存されません／{DISCLAIMER}
      </p>
    </div>
  );
}

function GuideList({ title, items, ordered = false }: { title: string; items: string[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <div>
      <p style={{ margin: 0, fontWeight: 900 }}>{title}</p>
      <List style={{ margin: "3px 0 0", paddingLeft: 20 }}>
        {items.map((item) => <li key={item}>{item}</li>)}
      </List>
    </div>
  );
}
