"use client";

import { useState } from "react";

/**
 * クレヨンUIの郵便番号検索ウィジェット（まち機能ランディング /postal に埋め込み）。
 * ロジックは既存 components/PostalCodeSearch.tsx と同一（zipcloud→対応11市判定）。
 * 結果は入力直下に aria-live で表示：成功=緑リンク「◯◯市△△区ですね → 議員一覧」／
 * 未対応・エラー=やわらかい灰色メッセージ（叱らない）。
 */

const CITY_MAP: Record<string, string> = {
  "大阪市": "osaka", "京都市": "kyoto", "名古屋市": "nagoya", "横浜市": "yokohama", "福岡市": "fukuoka", "札幌市": "sapporo",
  "神戸市": "kobe", "川崎市": "kawasaki", "さいたま市": "saitama", "広島市": "hiroshima", "仙台市": "sendai",
};
function parseAddress(address2: string): { cityId: string; cityName: string; district: string } | null {
  for (const [prefix, cityId] of Object.entries(CITY_MAP)) {
    if (address2.startsWith(prefix)) {
      const district = address2.replace(prefix, "").replace("ヶ", "ケ");
      return { cityId, cityName: prefix, district };
    }
  }
  return null;
}

// 対応11市の代表的なサンプル郵便番号（未入力時のヒント）
const SAMPLES = [
  { zip: "060-0001", label: "札幌市中央区" },
  { zip: "231-0005", label: "横浜市中区" },
  { zip: "460-0001", label: "名古屋市中区" },
  { zip: "530-0001", label: "大阪市北区" },
  { zip: "980-0021", label: "仙台市青葉区" },
];

type ZipState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "match"; cityId: string; cityName: string; district: string }
  | { kind: "soft"; message: string };

export default function PostalWidget() {
  const [zip, setZip] = useState("");
  const [state, setState] = useState<ZipState>({ kind: "idle" });

  async function lookup(value: string) {
    const digits = value.replace(/[^0-9]/g, "");
    if (digits.length !== 7) {
      setState({ kind: "soft", message: "郵便番号は7桁の数字で入力してください（例: 060-0001）。" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${digits}`, {
        cache: "force-cache",
      });
      const json = (await res.json()) as {
        status: number;
        results: { address1: string; address2: string; address3: string }[] | null;
      };
      if (json.status !== 200 || !json.results || json.results.length === 0) {
        setState({ kind: "soft", message: "この番号の住所が見つかりませんでした。もう一度お確かめください。" });
        return;
      }
      const m = parseAddress(json.results[0].address2);
      if (m) {
        setState({ kind: "match", cityId: m.cityId, cityName: m.cityName, district: m.district });
      } else {
        setState({ kind: "soft", message: "この地域はまだ対応していません。順次ひろげていきます。" });
      }
    } catch {
      setState({ kind: "soft", message: "通信に失敗しました。時間をおいて試してください。" });
    }
  }

  return (
    <section className="sp-card">
      <p className="sp-zip-label">
        <span aria-hidden className="sp-zip-mark">〒</span>
        郵便番号で、あなたの街の議員が分かります
      </p>
      <form
        className="sp-form"
        onSubmit={(e) => {
          e.preventDefault();
          lookup(zip);
        }}
      >
        <input
          className="sp-input"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="例: 060-0001"
          aria-label="郵便番号"
          value={zip}
          onChange={(e) => setZip(e.target.value)}
        />
        <button className="sp-form-btn" type="submit" disabled={state.kind === "loading"}>
          {state.kind === "loading" ? "検索中" : "探す"}
        </button>
      </form>

      <div aria-live="polite" className="sp-zip-result">
        {state.kind === "match" && (
          <a
            className="sp-zip-hit"
            href={`/${state.cityId}?district=${encodeURIComponent(state.district)}`}
          >
            {state.cityName}{state.district}ですね → 議員一覧を見る
          </a>
        )}
        {state.kind === "soft" && <p className="sp-zip-soft">{state.message}</p>}
      </div>

      {state.kind === "idle" && (
        <div className="sp-zip-samples">
          {SAMPLES.map((s) => (
            <button
              key={s.zip}
              type="button"
              className="sp-zip-sample"
              onClick={() => {
                setZip(s.zip);
                lookup(s.zip);
              }}
            >
              {s.zip}（{s.label}）
            </button>
          ))}
        </div>
      )}

      <p className="sp-zip-hint">
        対応地域: 札幌・仙台から福岡まで、全国11市（順次拡大中）。郵便番号のみ送信し、個人情報は送信しません。
      </p>
    </section>
  );
}
