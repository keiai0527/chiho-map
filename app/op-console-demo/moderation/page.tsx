import { redirect } from "next/navigation";

// 旧「事前審査キュー」画面は新しい「口コミ管理」へ統合された。
// 既存の通知メール等のリンク互換のため、ここはリダイレクトのみ残す。
export default function ModerationRedirect() {
  redirect("/op-console-demo/reviews");
}
