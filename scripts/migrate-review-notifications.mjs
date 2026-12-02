// 地方議員マップ：reviews_chiho に通知追跡＆監査カラムを追加（追加のみ・冪等）。
// 国会版(diet-map)と同じ通知インフラに揃えるための土台。
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";

function loadDbUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const f of [".vercel/.env.production.local", ".env.local", ".env.production"]) {
    try {
      const txt = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
      const m = txt.match(/^DATABASE_URL\s*=\s*"?([^"\n]+)"?/m);
      if (m) return m[1];
    } catch {}
  }
  throw new Error("DATABASE_URL not found");
}

const sql = neon(loadDbUrl());
const COLUMNS = [
  ["payment_completed_at", "TIMESTAMPTZ"],
  ["webhook_processed_at", "TIMESTAMPTZ"],
  ["last_notified_at", "TIMESTAMPTZ"],
  ["notification_count", "INTEGER NOT NULL DEFAULT 0"],
  ["removed_at", "TIMESTAMPTZ"],
];
console.log("reviews_chiho 拡張開始");
for (const [name, type] of COLUMNS) {
  await sql.query(`ALTER TABLE reviews_chiho ADD COLUMN IF NOT EXISTS ${name} ${type}`);
  console.log(`  ✓ ${name} ${type}`);
}
await sql.query(
  `CREATE INDEX IF NOT EXISTS idx_reviews_chiho_status_notify ON reviews_chiho (status, last_notified_at)`,
);
console.log("  ✓ idx_reviews_chiho_status_notify");
const cols = await sql`SELECT column_name FROM information_schema.columns WHERE table_name='reviews_chiho' ORDER BY ordinal_position`;
console.log("reviews_chiho カラム:", cols.map((c) => c.column_name).join(", "));
console.log("✅ 完了");
