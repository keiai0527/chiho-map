/**
 * 発言検索の動作・速度をローカル検証する使い捨てスクリプト（本番非使用）。
 *   npx tsx scripts/test-speech-search.ts
 * next dev は使わない（iCloud ロック回避）。検索ロジックと速度だけを確認する。
 */
import { searchSpeeches } from "@/lib/speech-search";

async function main() {
  const queries = ["保育所", "防災", "介護 認知症", "自転車", "ずぇったいに無い語xyz"];

  // 1回目＝ファイル読み込み込み（コールド）
  const cold0 = performance.now();
  const first = await searchSpeeches(queries[0]);
  const coldMs = performance.now() - cold0;
  console.log(`コールド（全発言読込込み）: ${coldMs.toFixed(0)}ms`);

  for (const q of queries) {
    const r = await searchSpeeches(q);
    console.log(
      `\n[${q}] 一致 ${r.total} 件 / 検索 ${r.tookMs.toFixed(1)}ms（キャッシュ後）`,
    );
    for (const h of r.hits.slice(0, 2)) {
      console.log(`  - ${h.memberName}（${h.cityName}・${h.date}）`);
      console.log(`    ${h.snippet.slice(0, 70)}…`);
      console.log(`    出典: ${h.source.slice(0, 40)} / ${h.sourceUrl ? "原文URL有" : "原文URL無"}`);
    }
  }
  console.log("\n（このスクリプトは読み取りのみ。データは変更していません）");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
