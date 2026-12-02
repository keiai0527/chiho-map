// くらしの相談ナビ ── 分岐データ・都市データ・結果ビルダーの機械検査
//
// 実行方法: npx tsx scripts/test-soudan.mjs
//   （lib/soudan/*.ts を直接 import するため tsx 経由で実行する）
//
// 検査する内容:
//   1. 開始地点からすべての質問へ到達できること／到達できないノードがないこと
//   2. すべての選択肢に次の質問または結果があること（行き止まり・未定義参照なし）
//   3. 循環がないこと
//   4. RESULT_IDS と結果ビルダーが1対1で、すべて到達可能なこと
//   5. 11都市すべてに必須の窓口データが揃い、URL・電話の形式が正しいこと
//   6. 全都市×全回答経路で結果を生成し、必ず窓口（連絡先）と出典があること
//   7. 代表的な回答経路で、回答に応じて結果の中身が実際に変わること
//   8. 断定表現（「必ず受けられる」等）が結果に含まれないこと

import { QUESTION_MAP, RESULT_IDS, START_ID, maxRemainingQuestions } from "../lib/soudan/flow.ts";
import { RESULT_BUILDERS, buildResult } from "../lib/soudan/results.ts";
import { CITY_SOUDAN } from "../lib/soudan/cities/index.ts";
import { NATIONAL_SOURCES } from "../lib/soudan/national.ts";

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const EXPECTED_CITIES = [
  "sapporo", "sendai", "saitama", "yokohama", "kawasaki",
  "nagoya", "kyoto", "osaka", "kobe", "hiroshima", "fukuoka",
];
const REQUIRED_WINDOWS = [
  "cityTop", "jiritsu", "seikatsuhogo", "kokoro", "kodomo",
  "mentalMedical", "dv", "consumer", "kourei", "kokuho", "shogai", "nanbyo",
];

/* ── 1〜3. グラフ検査 ── */
{
  check("開始ノードが存在する", Boolean(QUESTION_MAP[START_ID]));

  const visited = new Set();
  const stack = [START_ID];
  let deadEnd = 0;
  while (stack.length) {
    const id = stack.pop();
    if (visited.has(id)) continue;
    visited.add(id);
    if (id.startsWith("r_")) continue;
    const q = QUESTION_MAP[id];
    if (!q) {
      deadEnd += 1;
      failures.push(`未定義の質問ノード: ${id}`);
      continue;
    }
    check(`質問に選択肢がある: ${id}`, q.choices.length >= 2, `${q.choices.length}件`);
    for (const c of q.choices) {
      const ok = c.to.startsWith("q_") ? true : c.to.startsWith("r_");
      check(`選択肢の行き先IDが正しい形式: ${id}/${c.id}`, ok, c.to);
      if (c.to.startsWith("q_") && !QUESTION_MAP[c.to]) {
        check(`行き先の質問が存在する: ${id}/${c.id}`, false, c.to);
      } else if (c.to.startsWith("r_") && !RESULT_BUILDERS[c.to]) {
        check(`行き先の結果が存在する: ${id}/${c.id}`, false, c.to);
      } else {
        stack.push(c.to);
      }
    }
  }
  check("行き止まり・未定義参照なし", deadEnd === 0, `${deadEnd}件`);

  // 到達できない質問がないこと
  for (const id of Object.keys(QUESTION_MAP)) {
    check(`到達可能な質問: ${id}`, visited.has(id));
  }
  // 到達できない結果がないこと・RESULT_IDS とビルダーの一致
  const builderKeys = Object.keys(RESULT_BUILDERS).sort();
  check(
    "RESULT_IDS とビルダーが一致",
    JSON.stringify([...RESULT_IDS].sort()) === JSON.stringify(builderKeys),
  );
  for (const rid of RESULT_IDS) {
    check(`到達可能な結果: ${rid}`, visited.has(rid));
  }

  // 循環がないこと（DFSで灰色ノード検出）
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map();
  let hasCycle = false;
  function dfs(id) {
    if (id.startsWith("r_")) return;
    const st = color.get(id) ?? WHITE;
    if (st === GRAY) { hasCycle = true; return; }
    if (st === BLACK) return;
    color.set(id, GRAY);
    for (const c of QUESTION_MAP[id]?.choices ?? []) dfs(c.to);
    color.set(id, BLACK);
  }
  dfs(START_ID);
  check("循環がない", !hasCycle);

  check("進捗の見積りが有限", maxRemainingQuestions(START_ID) > 0 && maxRemainingQuestions(START_ID) < 20);
}

/* ── 4. 全国台帳のURL形式 ── */
for (const [key, s] of Object.entries(NATIONAL_SOURCES)) {
  check(`全国台帳URLがhttps: ${key}`, s.url.startsWith("https://"));
  check(`全国台帳に確認日: ${key}`, /^\d{4}-\d{2}-\d{2}$/.test(s.verifiedAt));
}

/* ── 5. 都市データ検査 ── */
{
  const ids = Object.keys(CITY_SOUDAN).sort();
  check("公開中の11都市すべてにデータがある",
    JSON.stringify(ids) === JSON.stringify([...EXPECTED_CITIES].sort()), ids.join(","));

  const TEL_RE = /^(0\d{1,3}-\d{1,4}-\d{3,4}|0120-\d{2,3}-\d{3,4}|0570-\d{2,3}-\d{3,4}|1\d{2})$/;
  const DOMAIN_RE = /^https:\/\/([a-z0-9.-]+\.(lg\.jp|go\.jp|or\.jp)|www\.city\.[a-z]+\.jp|[a-z0-9.-]+\.city\.[a-z]+\.(jp|lg\.jp)|www\.pref\.[a-z]+\.jp|faq\.city\.kobe\.lg\.jp|kigyo\.city\.kyoto\.lg\.jp|www\.seikatsu\.city\.nagoya\.jp)\//;

  for (const [cid, city] of Object.entries(CITY_SOUDAN)) {
    for (const key of REQUIRED_WINDOWS) {
      const w = city.windows[key];
      check(`${cid}: 窓口 ${key} がある`, Boolean(w));
      if (!w) continue;
      check(`${cid}/${key}: 名称がある`, Boolean(w.name && w.name.length >= 3));
      check(`${cid}/${key}: URLがある`, Boolean(w.url));
      check(`${cid}/${key}: URLがhttps`, w.url.startsWith("https://"), w.url);
      check(`${cid}/${key}: 公式ドメイン`, DOMAIN_RE.test(w.url), w.url);
      check(`${cid}/${key}: リンクラベルがある`, Boolean(w.urlLabel));
      if (w.tel) {
        check(`${cid}/${key}: 電話番号の形式`, TEL_RE.test(w.tel), w.tel);
      }
      // 電話が無い窓口は、どこへ問い合わせるかの補足が必要
      if (!w.tel) {
        check(`${cid}/${key}: 電話なしの場合は補足がある`, Boolean(w.note || w.telLabel), w.name);
      }
    }
    check(`${cid}: 確認日がある`, /^\d{4}-\d{2}-\d{2}$/.test(city.verifiedAt));
  }
}

/* ── 6. 全都市×全回答経路の結果生成 ── */
const allPaths = [];
{
  function walk(id, tags, labels) {
    if (id.startsWith("r_")) {
      allPaths.push({ resultId: id, tags: new Set(tags), labels: [...labels] });
      return;
    }
    const q = QUESTION_MAP[id];
    for (const c of q.choices) {
      walk(c.to, [...tags, ...(c.tags ?? [])], [...labels, c.label]);
    }
  }
  walk(START_ID, [], []);
  check("回答経路が十分にある（300以上）", allPaths.length >= 300, `${allPaths.length}経路`);

  const BANNED = [
    "必ず受けられ", "確実に受けられ", "絶対に", "100%",
    // 全国共通の公式案内として断定できない表現（保険者・自治体ごとに異なる）
    "勤務先経由が一般的", "勤務先経由の場合が多い", "多くは1〜数か月ごと", "給与のおおむね3分の2",
  ];
  let builds = 0;
  let contentFailures = 0;
  for (const city of Object.values(CITY_SOUDAN)) {
    for (const p of allPaths) {
      const r = buildResult(p.resultId, city, p.tags);
      builds += 1;
      const problems = [];
      if (!r) { problems.push("結果が生成できない"); }
      else {
        if (!r.title || !r.lead) problems.push("題名・説明が空");
        if (!r.firstSteps.length) problems.push("「まず行うこと」が0件");
        if (!r.supports.length) problems.push("制度が0件");
        if (!r.contacts.length) problems.push("連絡先が0件");
        if (!r.contacts.some((c) => c.tel || c.telLabel || c.note)) problems.push("連絡手段の情報がない");
        if (!r.sources.length) problems.push("出典が0件");
        for (const s of r.sources) {
          if (!s.url.startsWith("https://")) problems.push(`出典が非https: ${s.url}`);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(s.verifiedAt)) problems.push(`出典に確認日なし: ${s.label}`);
        }
        for (const n of r.next) {
          if (!QUESTION_MAP[n.to] && !RESULT_BUILDERS[n.to]) problems.push(`次の行き先が未定義: ${n.to}`);
        }
        const text = JSON.stringify(r);
        if (text.includes("undefined") || text.includes('"null"')) problems.push("未定義値が混入");
        for (const b of BANNED) {
          if (text.includes(b)) problems.push(`断定表現: ${b}`);
        }
      }
      if (problems.length) {
        contentFailures += 1;
        if (contentFailures <= 10) {
          failures.push(`${city.cityId}/${p.resultId}[${p.labels.join(">")}]: ${problems.join("、")}`);
        }
      }
    }
  }
  check(`全都市×全経路で結果を生成（${builds}件）`, contentFailures === 0, `${contentFailures}件の問題`);
}

/* ── 7. 回答によって結果が変わることの代表検査 ── */
{
  const osaka = CITY_SOUDAN.osaka;
  const sapporo = CITY_SOUDAN.sapporo;
  const has = (r, word) => JSON.stringify(r).includes(word);

  // 子育て：ひとり親なら児童扶養手当が出る／ひとり親でなければ出ない
  const kosodateHitori = buildResult("r_kosodate", osaka, new Set(["hitorioya", "age_sch", "kakei_mid", "work_yes", "fu_gakuhi"]));
  const kosodateFutari = buildResult("r_kosodate", osaka, new Set(["age_sch", "kakei_mid", "work_yes", "fu_gakuhi"]));
  check("子育て: ひとり親→児童扶養手当あり", has(kosodateHitori, "児童扶養手当"));
  check("子育て: ひとり親でない→児童扶養手当なし", !has(kosodateFutari, "児童扶養手当"));
  check("子育て: 小中学生→就学援助あり", has(kosodateHitori, "就学援助"));
  check("子育て: 家計ふつう→生活保護なし", !has(kosodateFutari, "生活保護"));

  // 失業：雇用保険あり→基本手当／なし→求職者支援
  const lostYes = buildResult("r_shigoto_shitsugyo", osaka, new Set(["job_lost", "koyo_yes", "kinkyu_now"]));
  const lostNo = buildResult("r_shigoto_shitsugyo", osaka, new Set(["job_lost", "koyo_no"]));
  check("失業: 雇用保険あり→基本手当", has(lostYes, "基本手当"));
  check("失業: 雇用保険なし→求職者支援制度", has(lostNo, "求職者支援制度"));
  check("失業: 今すぐ困窮→生活保護・住居確保給付金", has(lostYes, "生活保護") && has(lostYes, "住居確保給付金"));
  check("失業: 当面大丈夫→生活保護なし", !has(lostNo, "生活保護"));

  // 医療：入院予定＋社保→限度額適用認定証・傷病手当金／国保→国保窓口
  const iryoShaho = buildResult("r_iryo_body", osaka, new Set(["md_body", "st_nyuin", "ins_shaho"]));
  const iryoKokuho = buildResult("r_iryo_body", osaka, new Set(["md_body", "st_kayoi", "ins_kokuho"]));
  check("医療: 入院予定→限度額適用認定証", has(iryoShaho, "限度額適用認定証"));
  check("医療: 社保→傷病手当金", has(iryoShaho, "傷病手当金"));
  check("医療: 国保→国保窓口の連絡先", iryoKokuho.contacts.some((c) => c.name === osaka.windows.kokuho.name));
  check("医療: 社保→国保窓口は出さない", !iryoShaho.contacts.some((c) => c.name === osaka.windows.kokuho.name));

  // 年金：現役×払えない→免除／遺族→遺族年金
  const nenkinPay = buildResult("r_nenkin", osaka, new Set(["nk_pay", "age_active"]));
  const nenkinIzoku = buildResult("r_nenkin", osaka, new Set(["nk_izoku", "age65"]));
  check("年金: 払えない→免除・納付猶予", has(nenkinPay, "免除"));
  check("年金: 遺族→遺族年金", has(nenkinIzoku, "遺族年金"));
  check("年金: 払えない→遺族年金の制度カードは出さない", !nenkinPay.supports.some((s) => s.name.includes("遺族年金")));

  // 障害・難病：難病→都市の難病窓口＋難病情報センター（手帳タグなしでも成立）
  const nanbyo = buildResult("r_shogai", osaka, new Set(["sg_self", "sg_nanbyo"]));
  check("難病: 都市の難病窓口が出る", nanbyo.contacts.some((c) => c.name === osaka.windows.nanbyo.name));
  check("難病: 難病情報センターが出典に出る", nanbyo.sources.some((s) => s.label.includes("難病情報センター")));
  check("難病: 手帳の回答なしでも医療費助成を案内", has(nanbyo, "医療費助成"));
  check("難病: 最初の一歩が医療費助成・保健所（手帳系に寄せない）",
    nanbyo.firstSteps[0].includes("医療費助成") && nanbyo.firstSteps[0].includes("保健所"));
  const techoYes = buildResult("r_shogai", osaka, new Set(["sg_self", "sg_shisho", "techo_yes"]));
  check("障害: 手帳ありでも「まず行うこと」が1件以上", techoYes.firstSteps.length > 0);
  check("障害: 手帳ありの最初の一歩は窓口相談", techoYes.firstSteps[0].includes("困りごと"));

  // こころ：傷病手当金・自立支援医療は回答した「いまの段階」で案内が変わる
  const kokoroNotApplied = buildResult("r_kokoro", osaka, new Set(["md_mind", "mind_rest", "shoubyou_not_applied", "jiritsu_unknown"]));
  const kokoroReceiving = buildResult("r_kokoro", osaka, new Set(["md_mind", "mind_rest", "shoubyou_receiving", "jiritsu_receiving"]));
  const kokoroWorking = buildResult("r_kokoro", osaka, new Set(["md_mind", "mind_ok", "jiritsu_not_applied"]));
  const shoubyouCard = (r) => r.supports.find((s) => s.name.includes("傷病手当金"));
  const jiritsuCard = (r) => r.supports.find((s) => s.name.includes("自立支援医療"));
  check("こころ: 休職中→傷病手当金に手順ガイドあり", Boolean(shoubyouCard(kokoroNotApplied)?.guide));
  check("こころ: 未申請→「まだ申請していない」の段階案内",
    shoubyouCard(kokoroNotApplied)?.guide?.currentStatus?.label.includes("まだ申請していない") === true);
  check("こころ: 受給中→「受給している」の段階案内",
    shoubyouCard(kokoroReceiving)?.guide?.currentStatus?.label.includes("受給している") === true);
  check("こころ: 働けている→傷病手当金カードは出さない", !shoubyouCard(kokoroWorking));
  check("こころ: 自立支援医療の申請窓口が都市の窓口",
    jiritsuCard(kokoroNotApplied)?.guide?.applicationWindow.includes(osaka.windows.mentalMedical.name) === true);
  check("こころ: 自立支援医療の出典に都市の公式ページ",
    kokoroNotApplied.sources.some((s) => s.url === osaka.windows.mentalMedical.url));
  check("こころ: 利用中→更新時期の案内",
    jiritsuCard(kokoroReceiving)?.guide?.currentStatus?.actions.some((a) => a.includes("更新")) === true);
  // 傷病手当金カードを出す結果には協会けんぽの公式出典2件を必ず載せる
  const kenpoUrls = [
    "https://www.kyoukaikenpo.or.jp/benefit/injury_and_sickness_allowance/",
    "https://www.kyoukaikenpo.or.jp/application_form/benefit/001/",
  ];
  check("こころ: 傷病手当金カードに協会けんぽの出典2件",
    kenpoUrls.every((u) => kokoroNotApplied.sources.some((s) => s.url === u)));
  check("こころ: 傷病手当金カードなしなら協会けんぽ出典も載せない",
    !kokoroWorking.sources.some((s) => s.url.includes("kyoukaikenpo.or.jp")));
  check("こころ: 協会けんぽ以外は様式等が異なる旨の注意",
    shoubyouCard(kokoroNotApplied)?.guide?.cautions?.some((c) => c.includes("協会けんぽ以外")) === true);
  // 申請中は「待つ」より先に、保険者への受付状況・不足書類の確認を最優先で案内する
  const applyingCard = shoubyouCard(buildResult("r_kokoro", osaka, new Set(["md_mind", "mind_rest", "shoubyou_applying", "jiritsu_receiving"])));
  check("こころ: 申請中→最優先は保険者への受付状況・不足書類の確認",
    applyingCard?.guide?.currentStatus?.actions[0]?.includes("受付状況") === true &&
    applyingCard?.guide?.currentStatus?.actions[0]?.includes("不足書類") === true);

  // ── 11都市×全8状況の網羅検査（傷病手当金4状況・自立支援医療4状況） ──
  {
    const SHOUBYOU_CASES = [
      ["shoubyou_receiving", "受給している"],
      ["shoubyou_applying", "申請している途中"],
      ["shoubyou_not_applied", "まだ申請していない"],
      ["shoubyou_unknown", "制度を確認する段階"],
    ];
    const JIRITSU_CASES = [
      ["jiritsu_receiving", "利用している"],
      ["jiritsu_applying", "申請している途中"],
      ["jiritsu_not_applied", "まだ申請していない"],
      ["jiritsu_unknown", "制度を確認する段階"],
    ];
    const allMentalUrls = Object.values(CITY_SOUDAN).map((c) => c.windows.mentalMedical.url);
    let matrixFailures = [];

    for (const city of Object.values(CITY_SOUDAN)) {
      const cid = city.cityId;
      const own = city.windows.mentalMedical;

      // 傷病手当金：4状況すべてで、段階に合った案内が生成されること
      for (const [tag, expectedLabel] of SHOUBYOU_CASES) {
        const r = buildResult("r_kokoro", city, new Set(["md_mind", "mind_rest", tag, "jiritsu_unknown"]));
        const card = r.supports.find((s) => s.name.includes("傷病手当金"));
        if (!card?.guide?.currentStatus?.label.includes(expectedLabel)) {
          matrixFailures.push(`${cid}/傷病手当金/${tag}: 段階案内が「${expectedLabel}」でない`);
        }
        // 傷病手当金は保険者の制度（全国共通）。申請先に市の窓口を混同しないこと
        if (card?.guide?.applicationWindow.includes(city.cityName)) {
          matrixFailures.push(`${cid}/傷病手当金/${tag}: 申請先に市名が混入`);
        }
        if (!card?.guide?.applicationWindow.includes("保険者")) {
          matrixFailures.push(`${cid}/傷病手当金/${tag}: 申請先が保険者になっていない`);
        }
      }

      // 自立支援医療：4状況すべてで、その都市の正式窓口・公式ページが出ること
      for (const [tag, expectedLabel] of JIRITSU_CASES) {
        const r = buildResult("r_kokoro", city, new Set(["md_mind", "mind_ok", tag]));
        const card = r.supports.find((s) => s.name.includes("自立支援医療"));
        if (!card?.guide?.currentStatus?.label.includes(expectedLabel)) {
          matrixFailures.push(`${cid}/自立支援医療/${tag}: 段階案内が「${expectedLabel}」でない`);
        }
        if (!card?.guide?.applicationWindow.includes(own.name)) {
          matrixFailures.push(`${cid}/自立支援医療/${tag}: 申請窓口がこの市の正式名称でない`);
        }
        if (own.note && !card?.guide?.applicationWindow.includes(own.note)) {
          matrixFailures.push(`${cid}/自立支援医療/${tag}: 市固有の受付方法（note）が未表示`);
        }
        if (!r.sources.some((s) => s.url === own.url)) {
          matrixFailures.push(`${cid}/自立支援医療/${tag}: この市の公式ページが出典にない`);
        }
        // 取り違え検査：他都市の自立支援医療URL・他都市名が混入しないこと
        const text = JSON.stringify(r);
        for (const otherUrl of allMentalUrls) {
          if (otherUrl !== own.url && text.includes(otherUrl)) {
            matrixFailures.push(`${cid}/自立支援医療/${tag}: 他都市のURLが混入（${otherUrl}）`);
          }
        }
        for (const other of Object.values(CITY_SOUDAN)) {
          if (other.cityId !== cid && text.includes(other.cityName)) {
            matrixFailures.push(`${cid}/自立支援医療/${tag}: 他都市名「${other.cityName}」が混入`);
          }
        }
        // 「働けている」経路では傷病手当金カードを出さない
        if (r.supports.some((s) => s.name.includes("傷病手当金"))) {
          matrixFailures.push(`${cid}/自立支援医療/${tag}: 働けている経路に傷病手当金カードが混入`);
        }
      }
    }
    check(`網羅検査: 11都市×傷病手当金4状況×自立支援医療4状況（${11 * 8}ケース）`, matrixFailures.length === 0);
    for (const f of matrixFailures.slice(0, 15)) failures.push(f);
  }

  // 住まい：今週にも失う→一時生活支援＋生活保護窓口
  const sumaiNow = buildResult("r_sumai", osaka, new Set(["sm_lost", "dec_yes", "sm_now"]));
  const sumaiOk = buildResult("r_sumai", osaka, new Set(["sm_search"]));
  check("住まい: 緊急→一時生活支援", has(sumaiNow, "一時生活支援"));
  check("住まい: 緊急→生活保護窓口の連絡先", sumaiNow.contacts.some((c) => c.name === osaka.windows.seikatsuhogo.name));
  check("住まい: 住まい探し→市営住宅", has(sumaiOk, "市営住宅"));
  check("住まい: 住まい探し→一時生活支援は出さない", !has(sumaiOk, "一時生活支援"));

  // 都市が変われば連絡先も変わる（同じ回答で大阪と札幌を比較）
  const seikatsuOsaka = buildResult("r_seikatsuhi", osaka, new Set(["hh_alone", "mk_low", "work_no", "urgent_now"]));
  const seikatsuSapporo = buildResult("r_seikatsuhi", sapporo, new Set(["hh_alone", "mk_low", "work_no", "urgent_now"]));
  check("都市差: 大阪と札幌で窓口名が異なる",
    seikatsuOsaka.contacts[0].name !== seikatsuSapporo.contacts[0].name,
    `${seikatsuOsaka.contacts[0].name} / ${seikatsuSapporo.contacts[0].name}`);
  check("都市差: 札幌の結果に札幌の出典URL",
    seikatsuSapporo.sources.some((s) => s.url.includes("city.sapporo.jp")));
  check("都市差: 札幌の結果に大阪のURLが混ざらない",
    !seikatsuSapporo.sources.some((s) => s.url.includes("city.osaka.lg.jp")));
}

/* ── 結果表示 ── */
console.log(`\n検査完了: ${passed} 件 pass / ${failed} 件 fail`);
if (failures.length) {
  console.log("\n失敗の内訳:");
  for (const f of failures) console.log(`  ✗ ${f}`);
  process.exit(1);
}
console.log("すべての検査に合格しました。");
