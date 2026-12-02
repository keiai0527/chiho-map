import Link from "next/link";
import { MACHI_TOP, TINT, COLORS } from "./machi-data";
import { zenMaru } from "./machi-font";
import HideGlobalChrome from "./HideGlobalChrome";

/**
 * まち型（クレヨン/クリーム）共有デザイン。機能ランディング [key] と、
 * クレヨン化する実ページ（themes/about/hajimete 等）で共用する。
 * 国会議員マップ島型サブページ（sp-*）と同一意匠を、地方版アクセント（緑 #3E8E5C）で。
 */

// 全面デザイン中はグローバルchromeを隠す + クレヨン共有スタイル（sp-*）
export const CRAYON_CSS = `
body.machi-fullpage > header, body.machi-fullpage > footer { display: none !important; }
body.machi-fullpage > main { margin: 0 !important; }

.sp-root{min-height:100vh; background:#F7F4E6; color:#3A342B; font-family:inherit;}
.sp-root *{box-sizing:border-box;}
.sp-root a{color:#3A342B; text-decoration:none; -webkit-tap-highlight-color:transparent;}

.sp-hdr{display:flex; align-items:center; justify-content:space-between; gap:16px; padding:14px 24px; background:#FFFDF7; border-bottom:2px solid #EFE6D2;}
.sp-brand{display:flex; align-items:center; gap:10px;}
.sp-brand-mark{display:flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:50%; background:#3E8E5C; color:#FFFDF7; font-weight:900; font-size:18px;}
.sp-brand-name{font-weight:900; font-size:19px; letter-spacing:0.04em;}
.sp-back{display:flex; align-items:center; min-height:44px; padding:8px 18px; border-radius:999px; background:#FFFDF7; border:2px solid #EFE3CB; color:#3A342B; font-size:14px; font-weight:900; transition:border-color 0.2s ease;}

.sp-hero{background:var(--pt); border-bottom:2px solid #EFE6D2; padding:40px 20px 36px; text-align:center;}
.sp-hero-glyph{display:inline-flex; align-items:center; justify-content:center; width:64px; height:64px; border-radius:50%; background:var(--pc); color:#FFFDF7; font-size:28px; font-weight:900; border:2px solid #3A342B; box-shadow:0 4px 0 rgba(58,52,43,0.18);}
.sp-h1{margin:16px 0 0; font-size:clamp(24px,4vw,34px); font-weight:900; letter-spacing:0.06em;}
.sp-lead{max-width:640px; margin:12px auto 0; font-size:15px; font-weight:700; color:#6B6050; line-height:1.9;}

.sp-main{max-width:900px; margin:0 auto; padding:32px 16px 24px; display:flex; flex-direction:column; gap:24px;}
.sp-card{background:#FFFDF7; border:2px solid #EFE3CB; border-radius:22px; padding:24px;}
.sp-form{display:flex; justify-content:center; gap:10px; flex-wrap:wrap;}
.sp-input{width:min(340px,100%); min-height:48px; padding:8px 16px; border-radius:14px; border:2px solid #D9CCAE; background:#FFFFFF; font-family:inherit; font-size:16px; font-weight:700; color:#3A342B;}
.sp-form-btn{min-height:48px; padding:8px 24px; border-radius:14px; border:2px solid #3A342B; background:var(--pc); color:#FFFDF7; font-family:inherit; font-size:15px; font-weight:900; cursor:pointer; box-shadow:0 4px 0 rgba(58,52,43,0.2); transition:transform 0.2s ease;}

.sp-chips{display:flex; flex-wrap:wrap; justify-content:center; gap:8px;}
.sp-chip{display:flex; align-items:center; min-height:44px; padding:8px 18px; border-radius:999px; background:#FFFDF7; border:2px solid #EFE3CB; color:#3A342B; font-size:14px; font-weight:700; transition:border-color 0.2s ease, transform 0.2s ease;}

.sp-items{display:flex; flex-direction:column; gap:12px;}
.sp-item{display:flex; flex-direction:column; gap:4px; padding:18px 20px; border-radius:18px; background:#FFFDF7; border:2px solid #EFE3CB; color:#3A342B; transition:transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;}
.sp-item-head{display:flex; align-items:baseline; gap:10px; flex-wrap:wrap;}
.sp-item-title{font-size:16px; font-weight:900;}
.sp-item-meta{font-size:12px; font-weight:700; color:var(--pc);}
.sp-item-desc{font-size:13px; font-weight:500; color:#8A7E68; line-height:1.7;}
.sp-note{margin:0; text-align:center; font-size:12px; font-weight:700; color:#A79A82; line-height:1.8;}

/* 郵便番号ウィジェット（PostalWidget） */
.sp-zip-mark{display:inline-flex; align-items:center; justify-content:center; width:30px; height:30px; border-radius:50%; background:#3E8E5C; color:#FFFDF7; font-size:14px; font-weight:900;}
.sp-zip-label{display:flex; align-items:center; justify-content:center; gap:8px; margin:0 0 12px; font-size:16px; font-weight:900; text-align:center;}
.sp-zip-result{margin-top:14px; text-align:center;}
.sp-zip-result:empty{display:none;}
.sp-zip-hit{display:inline-block; font-size:15px; font-weight:900; color:#3E8E5C; text-decoration:none; border-bottom:2px solid #3E8E5C; padding-bottom:1px;}
.sp-zip-soft{margin:0; font-size:13px; font-weight:700; color:#8A7E68; line-height:1.8;}
.sp-zip-samples{display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin-top:14px;}
.sp-zip-sample{display:inline-flex; align-items:center; min-height:38px; padding:6px 14px; border-radius:999px; background:#FBF6EC; border:2px solid #EFE3CB; color:#6B6050; font-size:12.5px; font-weight:700; cursor:pointer;}
.sp-zip-hint{margin:12px 0 0; text-align:center; font-size:11.5px; font-weight:500; color:#A79A82;}
@media (hover:hover){ .sp-zip-sample:hover{border-color:#3E8E5C;} }

/* 市カード（cities widget） */
.sp-cities{display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:12px;}
.sp-cityc{display:flex; flex-direction:column; align-items:center; gap:4px; padding:18px 14px; border-radius:18px; background:#FFFDF7; border:2px solid #EFE3CB; color:#3A342B; transition:transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;}
.sp-cityc-name{font-size:17px; font-weight:900;}
.sp-cityc-count{font-size:12px; font-weight:700; color:#3E8E5C;}

.sp-cta-band{background:#F4EAD3; border-radius:22px; padding:24px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:12px;}
.sp-cta-lead{margin:0; font-size:14px; font-weight:700; color:#6B6050;}
.sp-cta-row{display:flex; flex-wrap:wrap; justify-content:center; gap:10px;}
.sp-cta{display:inline-flex; align-items:center; min-height:48px; padding:10px 26px; border-radius:999px; font-size:15px; font-weight:900; border:2px solid #3A342B; transition:transform 0.2s ease;}
.sp-cta-primary{background:#3E8E5C; color:#FFFDF7; box-shadow:0 4px 0 rgba(58,52,43,0.2);}
.sp-cta-secondary{background:#FFFDF7; color:#3A342B;}
.sp-cta-tertiary{background:transparent; border-color:transparent; color:#2B5EA7; text-decoration:underline; min-height:40px; padding:6px 12px;}

.sp-related{text-align:center; padding-bottom:24px;}
.sp-rel-h{margin:0 0 12px; font-size:16px; font-weight:900; letter-spacing:0.08em; color:#7A6F5C;}
.sp-rels{display:flex; flex-wrap:wrap; justify-content:center; gap:8px;}
.sp-rel{display:flex; align-items:center; gap:8px; min-height:44px; padding:6px 16px; border-radius:999px; background:#FFFDF7; border:2px solid #EFE3CB; color:#3A342B; font-size:13px; font-weight:700; transition:border-color 0.2s ease;}
.sp-rel-ic{display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:50%; color:#FFFDF7; font-size:12px; font-weight:900;}

.sp-footer{background:#FFFDF7; border-top:2px solid #EFE6D2; padding:24px 20px 28px;}
.sp-footer-links{max-width:900px; margin:0 auto; display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:6px 4px;}
.sp-footer-links a{padding:6px 12px; border-radius:999px; color:#7A6F5C; font-size:13px; font-weight:700; transition:background 0.2s ease;}
.sp-footer-note{text-align:center; margin:14px 8px 0; font-size:12px; color:#B4A88F; line-height:1.8;}

@media (hover:hover){
  .sp-back:hover{border-color:#3A342B;}
  .sp-chip:hover{border-color:var(--pc); transform:translateY(-2px);}
  .sp-item:hover{transform:translateY(-3px); box-shadow:0 6px 0 rgba(58,52,43,0.1); border-color:#3A342B;}
  .sp-cityc:hover{transform:translateY(-3px); box-shadow:0 6px 0 rgba(58,52,43,0.1); border-color:#3E8E5C;}
  .sp-form-btn:hover, .sp-cta:hover{transform:translateY(-2px);}
  .sp-rel:hover{border-color:#3A342B;}
  .sp-footer-links a:hover{background:#F4EAD3;}
}
.sp-root a:focus-visible, .sp-root button:focus-visible{box-shadow:0 0 0 3px #2B5EA7; outline:none;}
.sp-input:focus-visible{border-color:#2B5EA7; outline:none; box-shadow:0 0 0 3px rgba(43,94,167,0.25);}
.sp-root a.sp-cta-primary{color:#FFFDF7;}
.sp-root a.sp-cta-tertiary{color:#2B5EA7;}
`;

/** クレヨン共通ヘッダー（地ロゴ→まちトップ ＋ 戻る導線） */
export function CrayonHeader({
  backHref = MACHI_TOP,
  backLabel = "← まちトップにもどる",
  homeHref = MACHI_TOP,
}: {
  backHref?: string;
  backLabel?: string;
  /** 左上ロゴの行き先。実公開ルートで使うページは "/" を渡す（プレビューへ誘導しない） */
  homeHref?: string;
}) {
  return (
    <header className="sp-hdr">
      <Link className="sp-brand" href={homeHref} aria-label="地方議員マップ トップへ">
        <span className="sp-brand-mark" aria-hidden="true">地</span>
        <span className="sp-brand-name">地方議員マップ</span>
      </Link>
      <Link className="sp-back" href={backHref}>{backLabel}</Link>
    </header>
  );
}

/**
 * クレヨンページ枠（まちルート外の実ページ＝/themes /about /hajimete /[city] /giin を
 * クレヨンUI化するときに全体を包む）。フォント・グローバルchrome非表示・CSS注入・
 * ヘッダー/フッターを1つにまとめる。ヒーロー帯は各ページ側で <section className="sp-hero"> を置く。
 */
export function CrayonPage({
  color = COLORS.green,
  backHref = MACHI_TOP,
  backLabel,
  homeHref,
  children,
}: {
  color?: string;
  backHref?: string;
  backLabel?: string;
  /** 左上ロゴの行き先。実公開ルートで使うページは "/" を渡す（プレビューへ誘導しない） */
  homeHref?: string;
  children: React.ReactNode;
}) {
  const tint = TINT[color] || "#F4EAD3";
  return (
    <div className={zenMaru.className}>
      <HideGlobalChrome />
      <style dangerouslySetInnerHTML={{ __html: CRAYON_CSS }} />
      <div className="sp-root" style={{ "--pc": color, "--pt": tint } as React.CSSProperties}>
        <CrayonHeader backHref={backHref} backLabel={backLabel} homeHref={homeHref} />
        {children}
        <CrayonFooter />
      </div>
    </div>
  );
}

/** クレヨン共通フッター（法令リンク＋免責） */
export function CrayonFooter() {
  return (
    <footer className="sp-footer">
      <div className="sp-footer-links">
        <Link href="/soudan">くらしの相談ナビ</Link>
        <Link href="/about">運営方針</Link>
        <Link href="/guidelines">投稿ガイドライン</Link>
        <Link href="/terms">利用規約</Link>
        <Link href="/privacy">プライバシー</Link>
        <Link href="/tokushoho">特定商取引法</Link>
        <Link href="/takedown">削除依頼</Link>
        <Link href="/correction">訂正依頼</Link>
        <a href="https://kokkaimap.jp">国会議員マップ</a>
      </div>
      <p className="sp-footer-note">
        地方議員マップ — 広告なし・政党マネーなしで運営／β版のため暫定的な情報を含みます。
      </p>
    </footer>
  );
}
