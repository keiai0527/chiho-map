"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

interface PartyView {
  id: string;
  name: string;
  shortName: string;
  color: string;
}

interface KaihaView {
  id: string;
  name: string;
  shortName: string;
}

interface MemberView {
  id: string;
  name: string;
  nameKana?: string;
  partyId: string;
  parliamentaryGroupId: string;
  electoralDistrict: string;
  termsServed?: number;
  hasOfficialLink: boolean;
  hasSnsLink: boolean;
  hasCareerMilestones?: boolean;
  hasSpeech?: boolean;
  hasSource?: boolean;
}

// クレヨンUI用スタイル（この部品を単体でクレヨン化。city ページ内で使用）
const MS_CSS = `
.ms-card{background:#FFFDF7; border:2px solid #EFE3CB; border-radius:22px; padding:20px;}
.ms-label{display:block; margin-bottom:5px; font-size:12px; font-weight:900; color:#8A7E68;}
.ms-input, .ms-select{width:100%; min-height:44px; padding:8px 14px; border-radius:14px; border:2px solid #D9CCAE; background:#FBF6EC; font-family:inherit; font-size:14px; font-weight:700; color:#3A342B; outline:none;}
.ms-input:focus, .ms-select:focus{border-color:#2B5EA7;}
.ms-check{display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; color:#4a4437; cursor:pointer;}
.ms-reset{margin-left:auto; border-radius:999px; border:2px solid #D9CCAE; background:#FFFDF7; padding:6px 14px; font-family:inherit; font-size:13px; font-weight:900; color:#6B6050; cursor:pointer;}
.ms-count{margin:14px 0 0; font-size:13px; font-weight:700; color:#8A7E68;}
.ms-empty{border-radius:18px; border:2px dashed #D9CCAE; background:#FBF6EC; padding:32px; text-align:center; font-size:14px; font-weight:700; color:#8A7E68;}
.ms-grid{display:grid; gap:12px; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); list-style:none; margin:0; padding:0;}
.ms-mcard{display:flex; align-items:center; gap:12px; border-radius:18px; border:2px solid #EFE3CB; background:#FFFDF7; padding:14px; text-decoration:none; color:#3A342B; transition:border-color .2s ease, transform .2s ease, box-shadow .2s ease;}
.ms-mname{font-size:15px; font-weight:900;}
.ms-mmeta{font-size:12.5px; font-weight:700; color:#8A7E68;}
.ms-mkaiha{font-size:11px; font-weight:700; color:#A79A82;}
.ms-tag{flex:none; border-radius:999px; padding:2px 8px; font-size:10px; font-weight:900;}
@media (hover:hover){ .ms-mcard:hover{border-color:#3E8E5C; transform:translateY(-2px); box-shadow:0 5px 0 rgba(58,52,43,0.08);} .ms-reset:hover{border-color:#3A342B;} }
`;

// 「何が整備済みか」をひと目で示す小バッジ
function StatusTags({ m }: { m: MemberView }) {
  return (
    <>
      {m.hasSpeech && (
        <span className="ms-tag" style={{ background: "#E1EAF6", color: "#2B5EA7" }} title="議会での本人発言・質疑を出典付きで掲載済み">発言あり</span>
      )}
      {m.hasCareerMilestones && (
        <span className="ms-tag" style={{ background: "#E3F0E8", color: "#3E8E5C" }} title="経歴・役職を一次情報で整備済み">経歴あり</span>
      )}
      {m.hasSnsLink && (
        <span className="ms-tag" style={{ background: "#F0E8F6", color: "#7b4fa0" }} title="公式SNS（X / Facebook / Instagram / YouTube）あり">SNSあり</span>
      )}
      {m.hasSource && (
        <span className="ms-tag" style={{ background: "#FAEFD2", color: "#a5751a" }} title="議会公式・政党公式・本人公式などの一次情報リンクあり">公式出典あり</span>
      )}
    </>
  );
}

interface Props {
  members: MemberView[];
  parties: PartyView[];
  kaihaList: KaihaView[];
  districts: string[];
}

/**
 * 名前/政党/会派/選挙区/SNSあり/プロフィールあり で議員を絞り込む。
 * 完全クライアントサイドのフィルタ。データ件数 < 100 なので十分に高速。
 */
export function MemberSearch({ members, parties, kaihaList, districts }: Props) {
  const searchParams = useSearchParams();
  const [q, setQ] = useState("");
  const [partyId, setPartyId] = useState<string>("");
  const [kaihaId, setKaihaId] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [snsOnly, setSnsOnly] = useState(false);
  const [profileOnly, setProfileOnly] = useState(false);
  const [careerOnly, setCareerOnly] = useState(false);

  // URL クエリパラメータから初期値を読み込む（郵便番号検索からの遷移用）
  useEffect(() => {
    const d = searchParams.get("district");
    const p = searchParams.get("party");
    const k = searchParams.get("kaiha");
    const qq = searchParams.get("q");
    if (d && districts.includes(d)) setDistrict(d);
    if (p && parties.some((x) => x.id === p)) setPartyId(p);
    if (k && kaihaList.some((x) => x.id === k)) setKaihaId(k);
    if (qq) setQ(qq);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const partyMap = useMemo(
    () => new Map(parties.map((p) => [p.id, p])),
    [parties],
  );
  const kaihaMap = useMemo(
    () => new Map(kaihaList.map((k) => [k.id, k])),
    [kaihaList],
  );

  const filtered = useMemo(() => {
    const qq = q.trim();
    return members.filter((m) => {
      if (qq) {
        const hay = `${m.name} ${m.nameKana ?? ""}`.toLowerCase();
        if (!hay.includes(qq.toLowerCase())) return false;
      }
      if (partyId && m.partyId !== partyId) return false;
      if (kaihaId && m.parliamentaryGroupId !== kaihaId) return false;
      if (district && m.electoralDistrict !== district) return false;
      if (snsOnly && !m.hasSnsLink) return false;
      if (profileOnly && !m.hasOfficialLink) return false;
      if (careerOnly && !m.hasCareerMilestones) return false;
      return true;
    });
  }, [members, q, partyId, kaihaId, district, snsOnly, profileOnly, careerOnly]);

  const reset = () => {
    setQ("");
    setPartyId("");
    setKaihaId("");
    setDistrict("");
    setSnsOnly(false);
    setProfileOnly(false);
    setCareerOnly(false);
  };

  const hasAnyFilter =
    q || partyId || kaihaId || district || snsOnly || profileOnly || careerOnly;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: MS_CSS }} />
      <div className="ms-card" style={{ marginBottom: 24 }}>
        <div style={{ marginBottom: 12 }}>
          <label>
            <span className="ms-label">氏名・ふりがな</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="例: 山田 / やまだ"
              className="ms-input"
            />
          </label>
        </div>

        <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
          <label>
            <span className="ms-label">政党</span>
            <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="ms-select">
              <option value="">すべて</option>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>

          <label>
            <span className="ms-label">会派</span>
            <select value={kaihaId} onChange={(e) => setKaihaId(e.target.value)} className="ms-select">
              <option value="">すべて</option>
              {kaihaList.map((k) => (
                <option key={k.id} value={k.id}>{k.shortName}</option>
              ))}
            </select>
          </label>

          <label>
            <span className="ms-label">選挙区</span>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="ms-select">
              <option value="">すべて</option>
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ marginTop: 14, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
          <label className="ms-check">
            <input type="checkbox" checked={profileOnly} onChange={(e) => setProfileOnly(e.target.checked)} />
            <span>公式プロフィールあり</span>
          </label>
          <label className="ms-check">
            <input type="checkbox" checked={snsOnly} onChange={(e) => setSnsOnly(e.target.checked)} />
            <span>SNSあり</span>
          </label>
          <label className="ms-check">
            <input type="checkbox" checked={careerOnly} onChange={(e) => setCareerOnly(e.target.checked)} />
            <span>経歴・役職 整備済み</span>
          </label>
          {hasAnyFilter && (
            <button type="button" onClick={reset} className="ms-reset">条件をリセット</button>
          )}
        </div>

        <p className="ms-count">{filtered.length}名 該当 / 全{members.length}名</p>
      </div>

      {filtered.length === 0 ? (
        <div className="ms-empty">該当する議員が見つかりませんでした。</div>
      ) : (
        <ul className="ms-grid">
          {filtered.map((m) => {
            const party = partyMap.get(m.partyId);
            const kaiha = kaihaMap.get(m.parliamentaryGroupId);
            return (
              <li key={m.id}>
                <Link href={`/giin/${m.id}`} className="ms-mcard">
                  <div style={{ height: 8, width: 30, flex: "none", borderRadius: 999, backgroundColor: party?.color ?? "#94a3b8" }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
                      <span className="ms-mname">{m.name}</span>
                      <StatusTags m={m} />
                    </div>
                    <p className="ms-mmeta" style={{ margin: "3px 0 0" }}>{party?.shortName ?? "不明"} ／ {m.electoralDistrict}</p>
                    <p className="ms-mkaiha" style={{ margin: "2px 0 0" }}>{kaiha?.shortName ?? ""}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
