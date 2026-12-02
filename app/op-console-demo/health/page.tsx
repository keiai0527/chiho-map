import { getReviewSystemHealth } from "@/lib/server-store";
import { fmtDate } from "../ui";

export const dynamic = "force-dynamic";

type Check = { label: string; value: string; state: "ok" | "warn" | "bad"; hint?: string };

export default async function HealthPage() {
  const h = await getReviewSystemHealth();
  const now = Date.now();
  const hoursAgo = (s: string | null): number | null => (s ? (now - new Date(s).getTime()) / 36e5 : null);
  const env = (k: string) => Boolean(process.env[k]);

  const envChecks: Check[] = [
    { label: "メール送信キー（RESEND_API_KEY）", value: env("RESEND_API_KEY") ? "設定済み" : "未設定", state: env("RESEND_API_KEY") ? "ok" : "bad" },
    { label: "通知先（OPERATOR_EMAIL）", value: env("OPERATOR_EMAIL") ? "設定済み" : "未設定（既定値で送信）", state: env("OPERATOR_EMAIL") ? "ok" : "warn" },
    { label: "Webhook署名（STRIPE_WEBHOOK_SECRET）", value: env("STRIPE_WEBHOOK_SECRET") ? "設定済み" : "未設定", state: env("STRIPE_WEBHOOK_SECRET") ? "ok" : "bad" },
    { label: "cron認証（CRON_SECRET）", value: env("CRON_SECRET") ? "設定済み" : "未設定", state: env("CRON_SECRET") ? "ok" : "bad" },
  ];

  const lastNotifyH = hoursAgo(h.lastNotifiedAt);
  const lastWebhookH = hoursAgo(h.lastWebhookAt);
  const lastCronH = hoursAgo(h.lastCronOrNotifyAt);

  const runtimeChecks: Check[] = [
    { label: "審査待ち件数（under_review）", value: `${h.underReview} 件`, state: h.underReview === 0 ? "ok" : "warn", hint: "0なら未処理なし。多い場合は審査を。" },
    { label: "通知失敗（審査待ちなのに未通知）", value: `${h.neverNotified} 件`, state: h.neverNotified === 0 ? "ok" : "bad", hint: "1件でもあれば通知が届いていない異常。cronで自動再通知されます。" },
    { label: "24時間以上 未審査", value: `${h.stale24h} 件`, state: h.stale24h === 0 ? "ok" : "warn" },
    { label: "72時間以上 未審査", value: `${h.stale72h} 件`, state: h.stale72h === 0 ? "ok" : "bad", hint: "公開判断の目安72時間を超過。最優先で対応を。" },
    { label: "決済済み・未昇格（Webhook不発の疑い）", value: `${h.pendingPayment} 件`, state: h.pendingPayment === 0 ? "ok" : "warn", hint: "未払いの離脱も含む。決済済みなら強制公開を。" },
    { label: "最後に運営通知を送った時刻", value: h.lastNotifiedAt == null ? "記録なし" : `${fmtDate(h.lastNotifiedAt)}（約${Math.floor(lastNotifyH ?? 0)}h前）`, state: "ok" },
    { label: "Webhookが最後に動いた時刻", value: h.lastWebhookAt == null ? "記録なし" : `${fmtDate(h.lastWebhookAt)}（約${Math.floor(lastWebhookH ?? 0)}h前）`, state: "ok" },
    { label: "cron/通知が最後に動いた時刻", value: h.lastCronOrNotifyAt == null ? "記録なし" : `${fmtDate(h.lastCronOrNotifyAt)}（約${Math.floor(lastCronH ?? 0)}h前）`, state: lastCronH != null && lastCronH > 48 ? "warn" : "ok", hint: "cronは毎日実行。48時間以上動いていなければ要確認。" },
  ];

  const allChecks = [...envChecks, ...runtimeChecks];
  const bad = allChecks.filter((c) => c.state === "bad").length;
  const warn = allChecks.filter((c) => c.state === "warn").length;
  const overall: "ok" | "warn" | "bad" = bad > 0 ? "bad" : warn > 0 ? "warn" : "ok";

  return (
    <div className="space-y-5">
      <h1 className="text-base font-bold text-primary">システム診断（口コミ・地方）</h1>
      <div className={`rounded-lg border-2 p-5 ${overall === "bad" ? "border-rose-400 bg-rose-50" : overall === "warn" ? "border-amber-400 bg-amber-50" : "border-emerald-300 bg-emerald-50"}`}>
        <p className="flex items-center gap-2 text-lg font-bold">
          <span>{overall === "ok" ? "✅" : overall === "warn" ? "🟡" : "⚠️"}</span>
          <span className={overall === "bad" ? "text-rose-900" : overall === "warn" ? "text-amber-900" : "text-emerald-900"}>
            {overall === "ok" ? "口コミシステム正常" : overall === "warn" ? "注意項目があります" : "異常があります（要対応）"}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">異常 {bad} 件 ／ 注意 {warn} 件 ／ 全 {allChecks.length} 項目</p>
      </div>
      <Section title="設定（送信・認証の前提）">
        {envChecks.map((c) => <CheckRow key={c.label} c={c} />)}
      </Section>
      <Section title="稼働状況">
        {runtimeChecks.map((c) => <CheckRow key={c.label} c={c} />)}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold text-primary">{title}</h2>
      <div className="divide-y divide-border rounded-lg border border-border bg-surface">{children}</div>
    </section>
  );
}

function CheckRow({ c }: { c: Check }) {
  const dot = c.state === "ok" ? "bg-emerald-500" : c.state === "warn" ? "bg-amber-500" : "bg-rose-500";
  const valCls = c.state === "bad" ? "text-rose-700 font-bold" : c.state === "warn" ? "text-amber-700 font-bold" : "text-slate-700";
  return (
    <div className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="flex items-start gap-2">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
        <div>
          <p className="text-sm">{c.label}</p>
          {c.hint && <p className="text-[11px] text-muted-foreground">{c.hint}</p>}
        </div>
      </div>
      <span className={`shrink-0 text-sm ${valCls}`}>{c.value}</span>
    </div>
  );
}
