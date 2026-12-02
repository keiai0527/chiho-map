import Link from "next/link";

interface CityInfo {
  id:
    | "sapporo"
    | "yokohama"
    | "nagoya"
    | "osaka"
    | "kyoto"
    | "fukuoka"
    | "kobe"
    | "kawasaki"
    | "saitama"
    | "hiroshima"
    | "sendai";
  name: string;
  count: number;
  /** SVG 上の位置（%）。viewBox 0 0 1000 1000 の japan-map.svg に合わせる */
  left: string;
  top: string;
  /** 地方別カラー（kokkaimap.jp と同系統） */
  regionColor: string;
  region: string;
  /** ラベル表示位置（密集回避用、デフォルト right）
   *  - "right": ドットの右下に展開
   *  - "left":  ドットの左下に展開
   *  - "top":   ドットの真上に表示（左右の隣接ピンと干渉しない）
   */
  labelPosition?: "right" | "left" | "top";
}

/**
 * 11市の地図上の位置（%）。
 * geolonia/japanese-prefectures の SVG（viewBox 0 0 1000 1000）に合わせて補正。
 */
// 位置はSVG（geolonia/japanese-prefectures）から、各県のpolygon bbox 中心を計算抽出。
// 計算スクリプト: scripts/compute-pin-positions.mjs
const cities: CityInfo[] = [
  {
    id: "sapporo",
    name: "札幌",
    count: 67,
    left: "70%",
    top: "18%",
    regionColor: "#0ea5e9",
    region: "北海道",
  },
  {
    id: "yokohama",
    name: "横浜",
    count: 86,
    left: "60%",
    top: "68%",
    regionColor: "#10b981",
    region: "関東",
    labelPosition: "right" as const,
  },
  {
    id: "nagoya",
    name: "名古屋",
    count: 68,
    left: "48%",
    top: "70.9%",
    regionColor: "#f59e0b",
    region: "中部",
    // 上に表示することで左右の大阪・横浜と干渉しない（地理的順序も保持）
    labelPosition: "top" as const,
  },
  {
    id: "osaka",
    name: "大阪",
    count: 81,
    left: "37.4%",
    top: "72.9%",
    regionColor: "#ef4444",
    region: "近畿",
  },
  {
    id: "kyoto",
    name: "京都",
    count: 67,
    left: "37.7%",
    top: "69.2%",
    regionColor: "#ef4444",
    region: "近畿",
    // 大阪の真上に来るため、ラベルは左に展開して大阪と干渉しないようにする
    labelPosition: "left" as const,
  },
  {
    id: "fukuoka",
    name: "福岡",
    count: 60,
    left: "11.6%",
    top: "79.3%",
    regionColor: "#f97316",
    region: "九州",
  },
  {
    id: "sendai",
    name: "仙台",
    count: 55,
    left: "66%",
    top: "48.8%",
    regionColor: "#6366f1",
    region: "東北",
    labelPosition: "right" as const,
  },
  {
    id: "saitama",
    name: "さいたま",
    count: 59,
    left: "57.9%",
    top: "63.2%",
    regionColor: "#10b981",
    region: "関東",
    // 横浜・川崎と縦に並ぶため上ラベルで干渉回避
    labelPosition: "top" as const,
  },
  {
    id: "kawasaki",
    name: "川崎",
    count: 59,
    left: "57.5%",
    top: "67%",
    regionColor: "#10b981",
    region: "関東",
    // 横浜（右）のすぐ隣。左ラベルで横浜と干渉回避
    labelPosition: "left" as const,
  },
  {
    id: "kobe",
    name: "神戸",
    count: 64,
    left: "34.5%",
    top: "71.1%",
    regionColor: "#ef4444",
    region: "近畿",
    // 大阪（右）と広島（左）に挟まれるため上ラベルで左右の干渉を回避
    labelPosition: "top" as const,
  },
  {
    id: "hiroshima",
    name: "広島",
    count: 51,
    left: "23.3%",
    top: "72.9%",
    regionColor: "#a855f7",
    region: "中国",
    labelPosition: "left" as const,
  },
];

/**
 * 11市を可視化する日本地図コンポーネント。
 *
 * 地図 SVG: geolonia/japanese-prefectures (GFDL)
 *   https://github.com/geolonia/japanese-prefectures
 *
 * 国会議員マップ（kokkaimap.jp）の地図セクションを参考にしたレイアウト。
 */
export function JapanMap() {
  return (
    <section
      aria-label="日本地図から市を選ぶ"
      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6"
    >
      <h2 className="mb-1 text-lg font-bold text-slate-900 sm:text-xl">
        日本地図から市を選ぶ
      </h2>
      <p className="mb-4 text-xs text-slate-500">
        地図上のピンをクリックすると、その市の議員一覧を表示します。
        対応は政令指定都市11市。
      </p>

      <div className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-lg bg-slate-50">
        {/* 日本地図 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/japan-map.svg"
          alt="日本地図（47都道府県）"
          className="block h-auto w-full"
        />

        {/* 11市のピン（absolute overlay）。dot を (left, top) % 位置の中心に置く */}
        {cities.map((c) => (
          <Link
            key={c.id}
            href={`/${c.id}`}
            aria-label={`${c.name}市の議員一覧へ（${c.count}名）`}
            className="group absolute z-10"
            style={{ left: c.left, top: c.top }}
          >
            {/* dot を中心に、バッジは右下に流す */}
            <div className="relative">
              <span
                className="block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md transition-transform group-hover:scale-150"
                style={{ backgroundColor: c.regionColor }}
                aria-hidden
              />
              <span
                className={`absolute flex items-center gap-1 whitespace-nowrap rounded border border-slate-200 bg-white/95 px-1.5 py-0.5 text-xs shadow-sm ${
                  c.labelPosition === "top"
                    ? "-top-6 left-1/2 -translate-x-1/2"
                    : c.labelPosition === "left"
                      ? "right-2 top-1"
                      : "left-2 top-1"
                }`}
              >
                <span className="font-bold text-slate-900">{c.name}</span>
                <span
                  className="rounded px-1 py-0.5 text-[9px] font-bold text-white"
                  style={{ backgroundColor: c.regionColor }}
                >
                  {c.count}
                </span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* 凡例 */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
        <span>地方別カラー</span>
        {Array.from(
          new Map(cities.map((c) => [c.region, c.regionColor])).entries(),
        ).map(([region, color]) => (
          <span key={region} className="inline-flex items-center gap-1">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            {region}
          </span>
        ))}
      </div>

      {/* テキストリンク（地図が見づらい時の代替動線） */}
      <div className="mt-4 grid gap-2 sm:grid-cols-5">
        {cities.map((c) => (
          <Link
            key={c.id}
            href={`/${c.id}`}
            className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            <span className="font-medium text-slate-900">{c.name}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: c.regionColor }}
            >
              {c.count}名
            </span>
          </Link>
        ))}
      </div>

      {/* GFDL ライセンス表記 */}
      <p className="mt-3 text-[10px] text-slate-400">
        地図SVG:{" "}
        <a
          href="https://github.com/geolonia/japanese-prefectures"
          target="_blank"
          rel="noopener"
          className="underline-offset-2 hover:underline"
        >
          geolonia/japanese-prefectures
        </a>{" "}
        （
        <a
          href="https://www.gnu.org/licenses/fdl-1.3.html"
          target="_blank"
          rel="noopener"
          className="underline-offset-2 hover:underline"
        >
          GFDL
        </a>
        ）
      </p>
    </section>
  );
}
