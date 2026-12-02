# デプロイ実行手順書（地方議員マップ・まち型クレヨン版トップ公開）

作成: 2026-07-12 / 対象: chiho-map（chihogiin.jp）/ 目的: 社長が外出先（スマホ）から**合図одной言**でこの手順を実行できるようにする。

## トリガー（合図）
社長が **「地方議員マップを本番反映して」**（または「chiho 本番反映して」）と送ったら、このファイルの手順を上から実行する。
- ⚠️ 国会議員マップ(kokkaimap.jp)とは別。**必ず「地方議員マップ / chiho」と明示された合図のときだけ**このリポ(chiho-map)を反映する。単に「本番反映して」だけなら、どちらのサイトか確認してから進める。
- これは**合図で私(Claude)が手順を実行する**方式であり、無人の完全自動デプロイではない。各回、下記の安全確認を必ず行い、問題があれば止めて報告する。

## 反映する内容（2026-07-12 検証済みの確定状態）
- next.config.ts の rewrite を `/`→`/preview/machi-home`（クレヨン版トップ）に変更済み。旧やさしい版は `/preview/new`(noindex)、くわしい版は `/detail` で継続到達。
- 公開前監査(11次元)＋社長指示6項目修正を適用済み：①削除依頼フォームのviolationType配線 ②③福岡議案216号の重複発言を両方削除 ④about/privacyのCookie文言統一 ⑤議員詳細口コミ欄の青→緑 ⑥トップをクレヨン版へ接続。
- 検証結果：`npm run audit`=error0(650名)・`npm run typecheck`=error0・iCloud外で本番相当build成功・主要25ルート200/不正4件404・`/`のtitle「あなたの街を、もっと身近に。」＝クレヨン版配信を実測確認。
- **変更はローカル作業ツリー（~/Desktop/chiho-map）にあり未デプロイ。** chiho-map は作業ツリーをrsyncしてデプロイする方式（未追跡ファイルが多いため。git archive不可）。

## 認証状態（2026-07-12 確認）
- Vercel CLI ログイン済み：`npx vercel whoami` → `keiai0527`。対話ログイン不要。
- プロジェクトlink済み：`.vercel/project.json`（projectName: chiho-map / projectId: prj_epMp4x67Qw1LvhVDDdSmI6pvk4Kt）。
- git push 自動デプロイは COMMIT_AUTHOR_REQUIRED でBLOCK＝**prebuilt が正式手順**。

---

## 実行手順（この順・例外なし）

### 0) DEPLOY LOCK 宣言
日次ログ `logs/YYYY-MM-DD.md` に1行：
`【DEPLOY LOCK】chiho-map / このセッション / まち型トップ公開 / 開始HH:MM / Status:LOCKED`

### 1) 他セッションのデプロイが動いていないか確認
```
cd /Users/keiai/Desktop/chiho-map && npx vercel ls chiho-map | head -20
```
- 直近に `Building`（●）が無いことを確認。動いていたら**待つ or 中止**。

### 2) 現本番Deployment IDと戻し先を記録（ロールバック先）
```
npx vercel inspect chihogiin.jp 2>&1 | grep -iE "id|url|age" | head
npx vercel ls chiho-map | head -5
```
- 現在のProduction Deployment ID を日次ログに記録（これが問題時の `vercel rollback` 先）。
- **Deployment Base Rule**：もし別セッションが直近で新しい本番を出していたら、それが最新土台。source(~/Desktop/chiho-map)を土台に再ビルドするので通常はそのまま進めてよいが、想定外の本番差分があれば止めて確認。

### 3) 検証済みの変更だけが含まれるか確認（未承認WIP非混入）
```
cd /Users/keiai/Desktop/chiho-map && git status --short
```
- 変更ファイルが**今回の想定範囲**（app/takedown/*, app/actions/takedown.ts, app/privacy/page.tsx, app/giin/[id]/page.tsx, next.config.ts, app/preview/new/page.tsx, data/members/fukuoka.json, docs/・logs/ 等）に収まっているか。
- ⚠️ chiho作業ツリーは**他セッションのWIPが混ざることがある**。見覚えのない大きな変更（他市membersの大量改変・別機能）が混じっていたら**止めて社長に確認**。

### 4) iCloud外で prebuilt build（iCloud配下では固まるので厳禁）
```
rsync -a --delete --exclude 'node_modules/' --exclude '.next*' --exclude '.vercel/output' --exclude '.git/' --exclude 'logs/' ~/Desktop/chiho-map/ ~/chiho-map-machi-deploy/
cd ~/chiho-map-machi-deploy
npm ci
npx vercel pull --yes --environment=production
npx vercel build --prod
```
- build がエラーなく完了（.vercel/output 生成）することを確認。エラーが出たら**止めて報告**（デプロイしない）。

### 5) 本番デプロイ
```
npx vercel deploy --prebuilt --prod --archive=tgz --yes
```
- `--archive=tgz` 必須（ファイル数上限対策）。出力の Production URL / alias を控える。

### 6) 主要ルート＋クレヨン版トップを実測
```
for r in / /osaka /hikaku/osaka /support /guidelines /terms /privacy /takedown /correction /hajimete /themes; do
  echo -n "$r -> "; curl -s -o /dev/null -w "%{http_code}\n" "https://chihogiin.jp$r"
done
curl -s https://chihogiin.jp/ | grep -o "<title>[^<]*</title>" | head -1   # 「あなたの街を、もっと身近に。」ならクレヨン版でOK
curl -s -o /dev/null -w "存在しないID: %{http_code}\n" "https://chihogiin.jp/giin/does-not-exist-xyz"  # 404期待
```
- 主要ルートが200、`/`のtitleがクレヨン版、404が404であることを確認。

### 7) 完了処理
- 問題なし → 日次ログに「本日デプロイ済み」＋新Production Deployment ID・実測結果を記録。DEPLOY UNLOCK 宣言：
  `【DEPLOY UNLOCK】chiho-map / このセッション / 完了HH:MM / Status:RELEASED`
- 問題あり → `npx vercel rollback <手順2で記録した旧本番URL/ID>` で即戻す。UNLOCK して報告。

## 止める条件（これ以外は進めてよい）
- 他セッションがデプロイ中 / 想定外の本番差分 / 未承認の大きなWIP混入 / build エラー / 実測で主要ルートが200でない・トップがクレヨン版でない。
→ いずれも**デプロイせず（またはrollbackして）社長に報告**。
