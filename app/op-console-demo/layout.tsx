import Link from "next/link";

export const metadata = {
  title: "運営コンソール | 地方議員マップ",
  robots: { index: false, follow: false, nocache: true },
};

const NAV = [
  { href: "/op-console-demo", label: "ダッシュボード" },
  { href: "/op-console-demo/reviews", label: "口コミ管理" },
  { href: "/op-console-demo/health", label: "システム診断" },
  { href: "/op-console-demo/takedowns", label: "削除依頼" },
  { href: "/op-console-demo/logs", label: "判断ログ" },
];

export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="bg-slate-900 text-slate-100 rounded-lg p-4 mb-6">
        {/* サイト切替（国会 ⇄ 地方）。両サイトはパスワード共通。 */}
        <div className="mb-3 flex items-center gap-1.5">
          <span className="text-[10px] tracking-widest text-slate-400 mr-1">SITE</span>
          <a
            href="https://kokkaimap.jp/op-console-demo"
            className="rounded bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            🏛️ 国会議員マップ →
          </a>
          <span className="rounded bg-white px-3 py-1.5 text-xs font-bold text-slate-900">
            🏙️ 地方議員マップ
          </span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <Link href="/op-console-demo">
            <p className="text-[10px] tracking-widest text-slate-400">ADMIN</p>
            <p className="font-bold">運営コンソール（地方議員マップ）</p>
          </Link>
          <nav className="flex flex-wrap gap-1 text-xs">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      {children}
    </div>
  );
}
