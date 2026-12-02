# 引き継ぎ：京都市だけを隔離したクリーン公開候補の作成（2026-07-17）

## 0. これは何か / 現在地
社長承認済みで京都市（11市目・67名）の名簿を追加した。データは**公開水準**（audit error0・build成功・ブラウザ実証済み）。
だが**現在の作業ツリー `~/Desktop/chiho-map` には未承認の別作業が多量に混在**しているため、丸ごとrsync/deploy は**厳禁**。
社長の指示：**現本番を土台に「京都差分だけ」を載せたクリーンな作業ディレクトリ/worktreeを作り、Preview Deployment（本番反映なし）を作って検証・報告し、外部ChatGPT監査を待つ。**

**まだやっていない＝次セッションのタスク**：クリーン隔離ディレクトリ作成 → 京都差分だけ適用 → build → **Preview Deploy（`vercel deploy` プレビュー。--prod/promote/alias変更は禁止）** → 12項目検証 → 報告 → 停止して ChatGPT監査待ち。

## 1. 最重要ルール（社長指示・厳守）
- 現作業ツリーを丸ごとコピー/rsync/deploy しない。
- **共有ファイルはファイル単位でコピーせず、京都に必要な「行」だけを手動適用**（同一ファイルに絵文字除去/バナー/発言検索が同居しているため）。
- 本番alias変更・promote・production deploy は**しない**。Preview のみ。
- 迷ったら止めて社長に確認。

## 2. 公開候補に「含めてよい」＝京都差分（これだけ）
### 新規ファイル（Kyoto専用・そのままコピー可）
- `data/members/kyoto.json`（67名）… 現作業ツリーに既に存在。中身は公式五十音名簿ベース（下記4章）。
- `data/kaiha/kyoto.json`（5会派）… 同上。

### 既存ファイルへ「京都の行だけ」手動適用（⚠️現ツリー版は書式変更や別作業が混入。値だけ移植）
| ファイル | 適用する京都の変更（これだけ） |
|---|---|
| `data/parties.json` | 配列末尾に1件追加：`{ "id": "unknown", "name": "公式資料に記載なし", "shortName": "記載なし", "color": "#9ca3af" }`（※既存の書式は変えない。現ツリー版はindent再整形済なので流用せず追加だけ） |
| `data/sources.json` | `cities[]` に京都1件追加（5章に全文） |
| `data/audit/expected-party-counts.json` | `expectations[]` に京都追加：`{ "cityId":"kyoto", "totalApprox":67, "byParty":{ "ldp":19,"jcp":14,"komei":11,"independent":7,"unknown":16 } }` |
| `lib/types.ts` | `CityId` union に `\| "kyoto"`（osakaの次）。`PartyId` union に `\| "unknown" // 政党未確認(会派名から断定不可)`（coalitionの次） |
| `components/JapanMap.tsx` | 内部の `id` union に `\| "kyoto"`（osakaの次）。`cities[]` に京都ピン追加：`{ id:"kyoto", name:"京都", count:67, left:"37.7%", top:"69.2%", regionColor:"#ef4444", region:"近畿", labelPosition:"left" as const }`（大阪の直後） |
| `components/PostalCodeSearch.tsx` | `CityMatch.cityId` union に `\| "kyoto"`（osakaの次）。`cityMap` に `"京都市": "kyoto",`（大阪市の次）。文言「11市」＋都市列挙に京都（6章表参照） |
| `app/preview/machi-home/PostalWidget.tsx` | `CITY_MAP` に `"京都市": "kyoto",`（大阪市の次）。文言「11市」 |
| `app/preview/machi-home/machi-data.ts` | `GEO_ORDER` に `"kyoto"` を `"nagoya"` の次に挿入。文言「11市」 |
| 固定表記ファイル群 | `app/layout.tsx` `app/page.tsx` `app/about/page.tsx` `app/opengraph-image.tsx` `app/preview/new/page.tsx` `app/preview/new/ChihoDrawer.tsx` `app/preview/machi-home/page.tsx` `app/preview/machi-home/MachiHome.tsx` … 6章の「変更前→後」を1行ずつ適用 |

## 3. 「絶対に含めない」（現ツリーに混在・除外必須）
chiho絵文字除去（[city]/hajimete/giin/[id]/themes/MobileNav/GiinViewModeToggle/NewReviewForm/各received・support/thanks・review/sent/lib/themes.ts）／応援バナー整理（app/page.tsx のバナー削除）／発言検索試作（lib/speech-search.ts, app/hatsugen/, scripts/test-speech-search.ts）／会議録・発言・採決／千葉市／先行5市のoverrides変更（data/member-overrides.json, data/members/{osaka,nagoya,yokohama,sapporo,fukuoka}.json）／hikaku・detail・preview等の未承認WIP／globals.css・next.config.ts・package.json・AGENTS.md・.gitignore・server-store.ts・scripts/audit/index.ts・app/api/cron・op-console health/reviews 等／diet側の全変更。

## 4. 京都データの中身（再現可能にするため）
- 出典：京都市会 公式「五十音順」名簿 https://www2.city.kyoto.lg.jp/shikai/meibo/gojuon.html （最終更新 令和8年2月18日）を実取得し**現員67名を実カウント**（定数67・欠員なし）。
- 会派内訳（合計67）：自民19／**維新・京都・国民16（＝partyId=unknown「公式資料に記載なし」）**／共産14／公明11／無所属7。
- 議員ID：`kyoto-{公式スラッグ}`。スラッグは選挙区別ページのアンカー（例 senkyoku/nakagyoku.html#aono → `kyoto-aono`）。**スラッグ衝突2組**（平山たかお/よしかず=hirayama、森田守/ゆみ子=morita）は `kyoto-hirayama-higashiyamaku` / `kyoto-hirayama-nishikyoku`、`kyoto-morita-ukyoku` / `kyoto-morita-minamiku` で区別済。
- 各議員フィールド：`id, cityId:"kyoto", name(全角スペース), partyId, parliamentaryGroupId, electoralDistrict(区名), officialProfileUrl(=senkyoku/{ku}.html#{slug}), dataConfidence:"partial", (coalition会派のみ hasProvisionalData:true), source:{url:gojuon.html, fetchedAt:"2026-07-17"}`。
- `data/kaiha/kyoto.json` の5会派：`kyoto-ldp`(自由民主党京都市会議員団/自民/[ldp])、`kyoto-ishin-kyoto-kokumin`(維新・京都・国民市会議員団/維新京都国民/**partyIds:[]**)、`kyoto-jcp`(日本共産党京都市会議員団/共産/[jcp])、`kyoto-komei`(公明党京都市会議員団/公明/[komei])、`kyoto-independent`(無所属/無所属/[independent])。
- ⚠️ **未取得の不足項目**（公開時は「収集中/整備中」表示のまま）：ふりがな（※実は個別プロフィール頁に掲載あり・今回未取得）、当選回数、委員会、役職、SNS、会議録・発言。tenant_id=355流用は**未実測**。

## 5. sources.json に追加する京都エントリ（全文）
```json
{
  "id": "kyoto", "name": "京都市", "councilName": "京都市会", "approxMemberCount": 67,
  "$verifiedAt": "2026-07-17: 公式五十音名簿(gojuon.html 最終更新 令和8年2月18日)の氏名を実カウントし現員67名を確認(定数67)。会派内訳=自民19/維新・京都・国民16/共産14/公明11/無所属7。会議録はssp.kaigiroku.net/tenant/kyoto(kaigiroku.net系・tenant_id未実測)。名簿にふりがな・当選回数・委員会は非掲載。",
  "sources": {
    "byKaiha": "https://www2.city.kyoto.lg.jp/shikai/meibo/kaiha/index.html",
    "byDistrict": "https://www2.city.kyoto.lg.jp/shikai/meibo/senkyoku/index.html",
    "index": "https://www2.city.kyoto.lg.jp/shikai/meibo/index.html"
  },
  "kaigirokuSearchUrl": "https://ssp.kaigiroku.net/tenant/kyoto/MinuteSearch.html",
  "kaigirokuLandingUrl": "https://www2.city.kyoto.lg.jp/shikai/kaigiroku/index.html",
  "voteRecordUrl": "https://www2.city.kyoto.lg.jp/shikai/honkaigi/index.html",
  "majorKaihaSeen": ["自由民主党京都市会議員団","維新・京都・国民市会議員団","日本共産党京都市会議員団","公明党京都市会議員団","無所属"]
}
```

## 6. 固定表記の変更前後（文脈確認済み・そのまま採用可）
「11市」＝**現在の対応都市総数**（10市＋京都＝11）。「717名」＝**掲載議員総数**（650＋67）。「追加6市」＝**基礎情報のみの都市数（先行5市の後に追加された都市の総数）**で、京都もこの基礎情報ティアに属するため 5→6 は正しい（＝先行5市＋基礎情報6市＝11市。過去の単一追加イベント数ではなくティア人数を指す。京都を「2026年7月追加」と誤記しないよう about は日付表現を外して調整済）。

| 場所 | 変更前 | 変更後 | 数字の意味 |
|---|---|---|---|
| layout.tsx ヘッダーバッジ | `β / 10市` | `β / 11市` | 対応都市総数 |
| opengraph-image.tsx | `政令指定都市10市 — 650名 掲載中` | `…11市 — 717名 掲載中` | 都市総数/議員総数 |
| page.tsx L100 | `…10市（札幌・…・仙台）…追加5市はまず基礎情報…` | `…11市（札幌・横浜・名古屋・大阪・京都・福岡・…・仙台）…追加6市…` | 総数/基礎情報ティア数 |
| page.tsx L127/145 | `10市対応` / `10市（大阪・…・仙台）` | `11市対応` / `11市（大阪・京都・名古屋・…）` | 総数 |
| about.tsx L44-48 | 「先行5市＋2026年7月に5市を追加」 | 「先行5市＋神戸・川崎・さいたま・広島・仙台・**京都市**の基礎情報6市」 | 先行/基礎情報ティア |
| about.tsx L64 | `先行5市＋基礎情報の追加5市` | `先行5市＋基礎情報の追加6市` | ティア breakdown（5+6=11） |
| about.tsx L118 | `（全10市共通）`＋末尾 | `（全11市共通）`＋京都「公式資料に記載なし」の注記1文 | 総数＋京都注記 |
| PostalCodeSearch.tsx L123/180 | `10市（大阪・…）`/`10市（大阪市・…）` | `11市（大阪・京都・…）`/`11市（大阪市・京都市・…）` | 総数 |
| PostalWidget/machi-data/MachiHome/machi-home page/ChihoDrawer/preview new | `10市`/`10の市`/`10市に対応` | `11市`/`11の市`/`11市に対応`（preview/new:382 と page:100/145 は都市列挙に京都追加） | 総数 |

※コメント内の「10市」（JapanMap.tsx:33/154/184、machi-data:85、PostalWidget:7/26、MachiHome:50、PostalCodeSearch:30/31）は表示に出ないので必須ではない（整合のため11でも可）。

## 7. 政党表示の最終形（確認済み）
- 内部 `partyId="unknown"`（京都16名のみ）。表示＝議員詳細「所属」`公式資料に記載なし ／ 維新・京都・国民市会議員団`、一覧バッジ`記載なし`、政党フィルタ選択肢`公式資料に記載なし`。
- **他都市への影響なし**（unknown は京都16名だけが使用。coalition等は不変）。**会派 `partyIds` は全コードで未使用**（政党表示/集計/検索は `member.partyId` のみ）→ kyoto会派の `partyIds:[]` で会派名由来の推定政党が混入する経路なし。

## 8. クリーン候補での検証チェックリスト（社長指定・全部やる）
git diff / typecheck(`npx tsc --noEmit`) / audit(`npm run audit`＝error0/717名11市) / production build(iCloud外で`next build`) / 京都一覧(/kyoto=67名) / 京都67詳細URL全HTTP200 / 京都11区の郵便番号(各1件で正区判定＋京都府の京都市外は対象外＋無効=エラー＋ハイフン有無同一) / **既存10都市トップHTTP200** / **既存10都市 各1名詳細HTTP200** / トップ / ハンバーガー / 郵便番号検索 / スマホ表示 / **既存の応援バナー・絵文字が現本番と意図せず変化していないこと**（＝クリーン土台なので変化しないはず）。

### 郵便番号 実証に使える有効な住宅郵便番号（各区1件・zipcloud実在確認済）
北603-8151／上京602-8322／左京606-8225／中京604-8134／東山605-0073／山科607-8115／下京600-8216／南601-8003／右京616-8156／西京615-8074／伏見612-8083。京都府の京都市外（対象外になるべき）：宇治611-0021・亀岡621-0805・長岡京617-0833・向日617-0006。無効：000-0000/999-9999。

## 9. デプロイ土台・手順・ロールバック
- **土台**：公開直前に `vercel inspect chihogiin.jp` で**現Production Deployment IDを再確認**（メモリ記録では `chiho-77be3dfaf`＝2026-07-14 まち型公開／ロールバック先 `chiho-1fw3gzj8d`。要再確認）。これを土台にする。
- iCloud外でビルド（rsync除外 node_modules/.next/.git/logs → `npm ci` or node_modules流用 → `npx vercel pull` → `npx vercel build` → **`npx vercel deploy --prebuilt --archive=tgz`（--prod を付けない＝Preview）**）。※ローカル検証は `~/chiho-map-build/node_modules` を実コピーして `next dev/build`（symlinkはTurbopackが拒否）。
- **本番反映コマンド（社長の明示指示が出てから）**：`npx vercel deploy --prebuilt --prod --archive=tgz` もしくは `vercel promote <preview-id>`。ロールバックは現Production IDへ `vercel promote`。
- **禁止**：alias変更/promote/prod deploy を指示前に行うこと。

## 10. 検証で使える小技（前セッションの学び）
- ブラウザpaneは**一覧をスクロールした画面のスクショが空白**になる事象あり。一覧全件は `get_page_text` とフィルタ実測（form_inputは効くがsetNativeValueは効かない）で確認する。詳細/トップ/モバイルのスクショは取れる。
- 67URL一括200・郵便番号は**bash+curl / 実zipcloud+parseAddress同一ロジック**で実測するのが確実。

## 11. 現状の記録
- audit error0(717名11市)・tsc error0・next build 成功(exit0・783ページ)は**現作業ツリー（混在版）で確認済**。クリーン候補では再実行して確認すること。
- ローカルのみ・**本番未反映**。生成スクリプト等は本セッションscratchpad（揮発）にあったが、京都データは上記4-5章から再現可能。
