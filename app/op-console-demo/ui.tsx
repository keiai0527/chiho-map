import { getMemberById, getPartyMap, getCity } from "@/lib/data";
import {
  REVIEW_CATEGORY_META,
  type StoredReview,
  type ReviewCategory,
} from "@/lib/server-store";

// 運営コンソール共通のサーバー側UI部品（地方版）。装飾より「状態が一目で分かる」を優先。

const TONE_CLASS: Record<string, string> = {
  rose: "bg-rose-100 text-rose-800 border-rose-300",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-300",
  slate: "bg-slate-200 text-slate-700 border-slate-300",
  black: "bg-neutral-800 text-white border-neutral-700",
};

// 議員IDの並びから「name（党 / 市 / 選挙区）」のラベルMapを非同期に作る。
export async function buildMemberLabelMap(
  reviews: StoredReview[],
): Promise<Map<string, { name: string; party: string }>> {
  const partyMap = await getPartyMap();
  const map = new Map<string, { name: string; party: string }>();
  const ids = [...new Set(reviews.map((r) => r.memberId))];
  await Promise.all(
    ids.map(async (id) => {
      const m = await getMemberById(id);
      if (!m) {
        map.set(id, { name: id, party: "—" });
        return;
      }
      const party = partyMap.get(m.partyId);
      const city = await getCity(m.cityId);
      map.set(id, {
        name: `${m.name}`,
        party: `${party?.name ?? m.partyId} / ${city?.name ?? m.cityId}`,
      });
    }),
  );
  return map;
}

export function StatusBadge({ category }: { category: ReviewCategory }) {
  const meta = REVIEW_CATEGORY_META[category];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE_CLASS[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="whitespace-nowrap text-amber-500">
      {"★".repeat(rating)}
      <span className="text-slate-300">{"★".repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

export function fmtDate(s?: string): string {
  if (!s) return "—";
  const d = new Date(s);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
