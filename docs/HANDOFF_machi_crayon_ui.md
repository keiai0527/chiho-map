# 引き継ぎ：まち型トップ＋全ページ クレヨンUI統一（chiho-map）

作成: 2026-07-12 / 対象: 地方議員マップ（chihogiin.jp）/ ブランチ: wip-desktop-2026-07-10

## いまの状態（要約）
- **全部プレビューのみ・本番未反映。** chiho-map は「当面1セッションのみ・Git↔本番一致確認まで凍結」。
  **別セッションが今デプロイ作業中。このセッションはデプロイ・破棄系git・worktree操作を一切していない。**
- 最新プレビュー（オーナー限定・本番非影響）:
  `https://chiho-2ebp2gs4k-keiai0527s-projects.vercel.app/preview/machi-home`
- `npm run audit` = **error 0（650名・データ不変）**、iCloud外ビルド成功。

## このセッションでやったこと
1. **5市拡充は完了済み**（神戸・川崎・さいたま・広島・仙台＝288名、合計650名。名簿・会派・選挙区・当選回数。合同/地域会派の政党分類も）。
   ※ 追加5市は**発言データ未整備**（notableQuotes/委員会/経歴が空）。
2. **まち型トップ**（`app/preview/machi-home/`）を実装し、国会議員マップ（島型）と同じ**3層ナビ**に。
   まち建物 → `/preview/machi-home/{key}`（クレヨン解説ランディング）→ 実機能ページ。
3. **リンク先の実ページを全てクレヨンUIに統一**（情報・ロジックは全保持、レイアウトのみ変更）。

## アーキテクチャ / 主要ファイル
- 共有デザイン: `app/preview/machi-home/crayon.tsx`
  - `CRAYON_CSS`（sp-* クラス）＋ `CrayonHeader/CrayonFooter` ＋ **`CrayonPage`**（フォント+グローバルchrome非表示+CSS+ヘッダー/フッターを1つに包む枠。まちルート外の実ページはこれで包む）。`backLabel` 対応。
  - トークン: 地色 `#F7F4E6` / カード `#FFFDF7` / インク `#3A342B` / 緑 `#3E8E5C` / 帯 `#F4EAD3` / 枠 `#EFE3CB` / フォント Zen Maru Gothic。
- `machi-data.ts`: SPOTS(10建物・key付)・REAL(実ルート)・COLORS・TINT・PAGES(ランディング定義)・GEO_ORDER。
- `machi-font.ts`(Zen Maru Gothic 自己ホスト)・`layout.tsx`(まちルート配下にfont+chrome非表示+CSS)・`HideGlobalChrome.tsx`・`PostalWidget.tsx`(クレヨン郵便番号検索)・`[key]/page.tsx`(ランディング)。
- `MachiHome.tsx`: ホットスポット/カードは `sub(key)` で `/preview/machi-home/{key}` へ。fontは共有layout。
- クレヨン化した実ページ: `app/hajimete`・`app/themes`・`app/themes/[theme]`・`app/about`（運営者情報/データ方針/免責/訂正窓口は文言そのまま）・`app/[city]`＋`components/MemberSearch.tsx`（絞り込み/URLクエリ連携ロジック全保持でスタイルのみ）＋SSRフォールバック・`app/giin/[id]`（表示モード切替/口コミ等ロジック全保持でシェルをクレヨン化）・`app/page.tsx`(=/detail)。
- 参考にした本家: `~/Desktop/diet-map/app/preview/island-home/`（island-data.ts / [key]/page.tsx）。

## 残りページのクレヨン化（2026-07-12 完了）
下記はすべて `CrayonPage` で包み、クレヨンUIに統一済み（情報・ロジック不変・レイアウトのみ）。`npm run typecheck`=エラー0。プレビュー含め本番未反映。
- ✅ **/support**（応援フォーム全機能）＋ **/support/thanks**
- ✅ **/hikaku/[city]**（10市）
- ✅ 法務: **/guidelines /terms /privacy /tokushoho /takedown /correction**（+ /takedown/received・/correction/received）
  - フォーム系（support/takedown/correction）は state・Stripe決済・送信アクションを全保持し、フォーム見た目だけ sp-input 等に置換。
  - 法務プロース系は各ファイル冒頭に scoped `<style>`（gl-body / pv-body / tk-body）を注入。Tailwind preflight が ul の bullet を消すため `list-style:disc` を明示している点に注意。

## 旧UIは全滅（2026-07-12 追加完了）
- ✅ **/giin/[id]/review/new**（実体 `components/NewReviewForm.tsx`）＝星評価/ケース種別/自由記述/同意/Stripe決済ロジック全保持、見た目のみ統一。
- ✅ **/giin/[id]/review/sent**（決済検証・審査キュー・運営者通知メールのサーバー処理は不変、成功/エラー両画面をクレヨン化）。
→ **クレヨンページから飛べる旧UIページはもう無い（断絶ゼロ達成）。** `npm run typecheck`=エラー0。

## 次にやること（社長提示・おすすめ①）
1. **残りの旧UIページをクレヨン化**（この作業の仕上げ。/support→/hikaku→法務の順が良い）
2. 追加5市の**発言データ整備**（既存スクレイパー流用）
3. **本番公開準備**（凍結解除・Git↔本番整合。社長判断が必要な大項目）

## 反映方法（プレビューのみ・--prod禁止・別セッションと同時デプロイ禁止）
```
rsync -a --delete --exclude 'node_modules/' --exclude '.next*' --exclude '.git/' --exclude 'logs/' --exclude '.vercel/output/' ~/Desktop/chiho-map/ ~/chiho-map-build/
cd ~/chiho-map-build && npx vercel build && npx vercel deploy --prebuilt --archive=tgz --yes
```
- `/preview/machi-home` はまだ `/` に未接続（next.config rewrite は現状 `/`→`/preview/new`）。`/` 切替は公開承認後。
- 破棄系git（checkout/reset/clean）厳禁＝作業ツリーに未コミットWIP多数。復元元 `~/chiho-map-build`(rsync)。
