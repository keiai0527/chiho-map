/* ─────────────────────────────────────────────────────────────────────────
   くらしの相談ナビ ── 結果ビルダー

   結果画面は「都市データ（cities/*.ts）＋回答タグ（flow.ts）」から
   その場で組み立てる。同じ結果ノードでも回答によって
   優先手順・制度・窓口が実質的に変わる（通常版 /soudan と同じ考え方）。

   絶対ルール：
   - 金額・受給可否を断定しない。「〜の可能性があります」「窓口でご確認ください」。
   - リンクは national.ts の台帳と都市データ（実測確認済み）のURLのみ。
   - どの結果にも必ず1件以上の連絡先（contacts）を置き、行き止まりを作らない。
   ───────────────────────────────────────────────────────────────────────── */

import { NATIONAL_CONTACTS, NATIONAL_SOURCES, type NationalSourceKey } from "./national";
import type {
  CitySoudanData,
  CityWindow,
  Contact,
  NodeId,
  Result,
  SourceLinkItem,
  SupportItem,
} from "./types";

/** 回答タグの集合（Set だと builder 側の条件が書きやすい） */
export type Tags = ReadonlySet<string>;

function contact(w: CityWindow): Contact {
  return { name: w.name, tel: w.tel, telLabel: w.telLabel, hours: w.hours, note: w.note };
}

function citySource(w: CityWindow, city: CitySoudanData): SourceLinkItem {
  return { label: `${city.cityName}：${w.urlLabel}`, url: w.url, verifiedAt: city.verifiedAt };
}

function ns(key: NationalSourceKey): SourceLinkItem {
  const s = NATIONAL_SOURCES[key];
  return { label: s.label, url: s.url, verifiedAt: s.verifiedAt };
}

/** URLの重複を除いて sources をまとめる */
function dedupeSources(items: SourceLinkItem[]): SourceLinkItem[] {
  const seen = new Set<string>();
  return items.filter((s) => (seen.has(s.url) ? false : (seen.add(s.url), true)));
}

type Builder = (city: CitySoudanData, tags: Tags) => Result;

/* ── 子育て・教育費 ── */
const buildKosodate: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [];
  const contacts: Contact[] = [];

  if (t.has("hitorioya")) {
    supports.push({
      name: "児童扶養手当",
      summary: "ひとり親家庭に支給される手当です。所得などの条件により対象になる可能性があります。",
    });
    sources.push(ns("fuyoteate"));
    firstSteps.push("児童扶養手当を受け取っているか確認する（まだなら区役所の子ども担当窓口で相談）");
    if (t.has("work_shikaku")) {
      supports.push({
        name: "ひとり親の資格取得支援（自立支援教育訓練給付金・高等職業訓練促進給付金）",
        summary: "資格を取って安定した仕事に就きたいひとり親向けの給付があります。対象講座や条件は市の窓口でご確認ください。",
      });
    }
  }
  supports.push({
    name: "児童手当",
    summary: "高校生年代までの子どもを育てる世帯に支給される手当です。手続きもれがないか確認しましょう。",
  });
  sources.push(ns("jidoteate"));

  if (t.has("fu_hoiku") || t.has("age_pre")) {
    supports.push({
      name: "保育料の軽減・幼児教育の負担軽減",
      summary: "世帯の状況により保育料が軽くなる可能性があります。お住まいの区の子ども担当窓口でご確認ください。",
    });
  }
  if (t.has("fu_gakuhi") || t.has("age_sch")) {
    supports.push({
      name: "就学援助（学用品費・給食費など）",
      summary: "小・中学生の学用品費や給食費を援助する制度です。所得などの条件により対象になる可能性があります。",
    });
    sources.push(ns("shugaku"));
  }
  if (t.has("fu_shingaku") || t.has("age_high")) {
    supports.push({
      name: "高校の授業料支援（高等学校等就学支援金など）",
      summary: "高校の授業料への支援があります。進学費用は奨学金（給付型・貸与型）も確認しましょう。",
    });
    sources.push(ns("mushoka"), ns("jasso"));
  }
  if (t.has("fu_sumai")) {
    supports.push({
      name: "住居確保給付金（家賃の支援）",
      summary: "離職や収入減少で家賃が払えないとき、一定期間の家賃相当額が支給される可能性があります。",
    });
    sources.push(ns("jukyo"));
  }
  if (t.has("kakei_hard") || t.has("fu_seikatsu") || t.has("fu_sumai")) {
    supports.push({
      name: `生活にお困りのときの総合相談（${w.jiritsu.name}）`,
      summary: "家計・仕事・住まいの困りごとをまとめて相談できる公的窓口です。無料で利用できます。",
    });
    sources.push(ns("konkyu"), citySource(w.jiritsu, city));
    contacts.push(contact(w.jiritsu));
    firstSteps.push("生活全体が苦しいときは、生活困窮の総合相談窓口にまとめて相談する");
  }
  if (t.has("kakei_hard")) {
    supports.push({
      name: "生活保護",
      summary: "収入や資産が国の基準を下回るときに生活を支える制度です。ためらわず相談してください（申請は権利です）。",
    });
    sources.push(ns("hogo"), citySource(w.seikatsuhogo, city));
  }
  if (t.has("work_hard") || t.has("work_shikaku")) {
    const shuro = w.shurou;
    supports.push({
      name: shuro ? `就労のサポート（${shuro.name}）` : "就労のサポート（ハローワークなど）",
      summary: "仕事探しや職業訓練の相談ができます。ひとり親向けの支援メニューがある場合もあります。",
    });
    sources.push(ns("hw"));
    if (shuro) sources.push(citySource(shuro, city));
  }

  firstSteps.push(`子育ての相談はまず「${w.kodomo.name}」へ（内容に応じて適切な窓口につないでくれます）`);
  contacts.push(contact(w.kodomo), contact(w.cityTop));

  return {
    id: "r_kosodate",
    title: "子育て・教育費のためのご案内",
    lead: t.has("hitorioya")
      ? "ひとり親家庭向けの手当や、教育費・生活費の支援で対象になる可能性があるものをまとめました。"
      : "子育て世帯向けの手当や教育費の支援で、対象になる可能性があるものをまとめました。",
    firstSteps,
    supports,
    cautions: [
      "手当や援助の多くに所得の条件があります。対象になるかどうかの判断は窓口で行われます。",
      "申請しないと受け取れない制度がほとんどです。「対象かも」と思ったら早めに窓口へ。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費ぜんぶが苦しいとき", to: "q_seikatsuhi1" },
      { label: "家賃・住まいに困っているとき", to: "q_sumai1" },
    ],
  };
};

/* ── 仕事：失業・収入減 ── */
const buildShitsugyo: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("hw")];
  const contacts: Contact[] = [];

  if (t.has("koyo_yes")) {
    supports.push({
      name: "雇用保険の基本手当（いわゆる失業手当）",
      summary: "離職前に雇用保険に入っていた場合、求職中の生活費を支える手当を受けられる可能性があります。",
    });
    sources.push(ns("koyou"));
    firstSteps.push("ハローワークで雇用保険（基本手当）の手続きをする（離職票が必要です）");
  } else {
    supports.push({
      name: "雇用保険の加入状況の確認",
      summary: "「引かれていなかった・わからない」場合も、まずハローワークで加入記録を確認しましょう。受けられる給付が見つかる可能性があります。",
    });
    sources.push(ns("koyou"));
    firstSteps.push("ハローワークで利用できる給付・職業訓練を確認する（窓口で加入記録を調べてもらえます）");
    supports.push({
      name: "職業訓練と訓練中の生活支援（求職者支援制度）",
      summary: "雇用保険を受けられない方向けに、無料の職業訓練と、条件を満たす場合の給付金があります。",
    });
  }

  if (t.has("kinkyu_now")) {
    firstSteps.unshift(`生活費が今すぐ足りないときは、先に「${w.jiritsu.name}」へ相談する（家賃の支援や当面の生活の相談ができます）`);
    supports.push(
      {
        name: "住居確保給付金（家賃の支援）",
        summary: "離職・収入減少で家賃が払えないとき、一定期間の家賃相当額が支給される可能性があります。",
      },
      {
        name: "生活保護",
        summary: "収入や資産が国の基準を下回るときに生活を支える制度です。ためらわず相談してください（申請は権利です）。",
      },
    );
    sources.push(ns("jukyo"), ns("hogo"), citySource(w.seikatsuhogo, city));
    contacts.push(contact(w.jiritsu));
  } else if (t.has("kinkyu_few")) {
    supports.push({
      name: `生活にお困りのときの総合相談（${w.jiritsu.name}）`,
      summary: "貯えが尽きる前に相談するほど選択肢が増えます。家計の立て直しもいっしょに考えてくれます。",
    });
    contacts.push(contact(w.jiritsu));
  }
  sources.push(ns("konkyu"), citySource(w.jiritsu, city));

  if (w.shurou) {
    contacts.push(contact(w.shurou));
    sources.push(citySource(w.shurou, city));
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_shigoto_shitsugyo",
    title: "失業・収入減のときのご案内",
    lead: t.has("kinkyu_now")
      ? "生活費が今すぐ苦しい状況とのことなので、「当面の生活を支える相談」を最優先に、仕事探しの支援もあわせてまとめました。"
      : "仕事を失ったとき・収入が大きく減ったときに使える可能性がある支援をまとめました。",
    firstSteps,
    supports,
    cautions: [
      "雇用保険の手当には申請期限・受給条件があります。離職票が届いたら早めにハローワークへ。",
      "自己都合か会社都合かで給付の内容が変わる場合があります。納得できない離職理由は窓口で相談を。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "家賃・住まいが心配なとき", to: "q_sumai1" },
      { label: "生活費ぜんぶが苦しいとき", to: "q_seikatsuhi1" },
    ],
  };
};

/* ── 仕事：職場トラブル ── */
const buildRoudou: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("rodo")];
  const contacts: Contact[] = [
    {
      name: "総合労働相談コーナー（国・無料）",
      note: "解雇・パワハラ・賃金など職場のあらゆるトラブルを予約不要・無料で相談できます。最寄りの窓口は下の公式ページから探せます。",
    },
  ];

  supports.push({
    name: "総合労働相談コーナー（都道府県労働局・労働基準監督署内）",
    summary: "職場のトラブル全般の公的な相談窓口です。状況に応じて助言や、労働局によるあっせん手続きの案内を受けられます。",
  });

  if (t.has("tbl_unpaid")) {
    firstSteps.push("給与明細・タイムカード・シフト表など「働いた記録」と「支払われていない記録」を手元に集める");
    supports.push({
      name: "労働基準監督署への申告（賃金・残業代の未払い）",
      summary: "賃金や残業代が支払われないことは法律違反となる場合があります。証拠を持って労働基準監督署に相談・申告できます。",
    });
    if (t.has("zai_out")) {
      supports.push({
        name: "未払賃金立替払制度",
        summary: "会社が倒産して賃金が支払われない場合、国が一部を立て替える制度があります。労働基準監督署でご確認ください。",
      });
    }
  }
  if (t.has("tbl_hara")) {
    firstSteps.push("いつ・どこで・誰に・何をされたかのメモや録音など、記録を残す");
    supports.push({
      name: "パワハラの相談（社内窓口・総合労働相談コーナー）",
      summary: "会社にはパワハラ防止の相談体制を作る義務があります。社内で言えないときは外部の総合労働相談コーナーへ。",
    });
    contacts.push({ ...NATIONAL_CONTACTS.kokorodial });
  }
  if (t.has("tbl_kaiko")) {
    firstSteps.push("解雇・雇い止めの理由を書面でもらう（解雇理由証明書を請求できます）");
    supports.push({
      name: "解雇・雇い止めの相談",
      summary: "解雇には法律上のルールがあります。納得できないときは、総合労働相談コーナーや法テラスに相談できます。",
    });
  }
  supports.push({
    name: "法テラス（法的トラブルの案内所）",
    summary: "法的な解決が必要なとき、無料の法制度案内や、収入等の条件を満たす場合の無料法律相談があります。",
  });
  sources.push(ns("hou"));
  firstSteps.push("ひとりで抱えず、総合労働相談コーナー（予約不要・無料）に電話または来所で相談する");

  contacts.push(contact(w.cityTop));

  return {
    id: "r_roudou",
    title: "職場のトラブルのご案内",
    lead: "パワハラ・賃金未払い・解雇などの職場トラブルは、無料で使える公的な相談窓口があります。ひとりで我慢する必要はありません。",
    firstSteps,
    supports,
    cautions: [
      "記録（メモ・メール・録音・給与明細など）が解決の力になります。捨てずに残しておきましょう。",
      "心や体に不調が出ているときは、労働相談とあわせて、こころの相談窓口も利用してください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "心や体がつらいとき", to: "q_iryo_mind1" },
      { label: "仕事を辞めた・収入が減ったとき", to: "q_shigoto_koyo" },
    ],
  };
};

/* ── 仕事：仕事が見つからない ── */
const buildShushoku: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("hw")];
  const contacts: Contact[] = [];

  if (w.shurou) {
    supports.push({
      name: `${city.cityName}の就労サポート（${w.shurou.name}）`,
      summary: "市の就労相談窓口です。求人紹介や応募書類・面接の相談を無料で受けられます。",
    });
    sources.push(citySource(w.shurou, city));
    contacts.push(contact(w.shurou));
    firstSteps.push(`市の就労相談窓口（${w.shurou.name}）に相談を予約する`);
  }
  supports.push(
    {
      name: "ハローワークの職業相談・職業紹介",
      summary: "求人紹介だけでなく、応募書類の添削や職業訓練の案内も無料で受けられます。",
    },
    {
      name: "職業訓練と訓練中の生活支援（求職者支援制度など）",
      summary: "スキルを身につけながら、条件を満たす場合は訓練期間中の給付金を受けられる可能性があります。",
    },
  );
  firstSteps.push("ハローワークで職業相談を受け、合いそうな職業訓練がないか確認する");

  if (t.has("kinkyu_now")) {
    firstSteps.unshift(`生活費が今すぐ足りないときは、先に「${w.jiritsu.name}」へ相談する`);
    supports.push({
      name: `生活と仕事の一体的な支援（${w.jiritsu.name}）`,
      summary: "生活費の心配がある方の就労支援は、生活困窮の総合相談窓口がまとめて伴走してくれます。",
    });
    sources.push(ns("konkyu"), citySource(w.jiritsu, city));
    contacts.push(contact(w.jiritsu));
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_shushoku",
    title: "仕事探しのご案内",
    lead: "仕事探しは、無料で使える公的なサポートがあります。生活費の不安がある場合は、生活の相談もあわせてできます。",
    firstSteps,
    supports,
    cautions: [
      "「なかなか決まらない」が続くときは、窓口で率直に伝えてください。訓練や別の支援メニューを提案してもらえます。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費が苦しいとき", to: "q_seikatsuhi1" },
      { label: "心や体がつらいとき", to: "q_iryo_mind1" },
    ],
  };
};

/* ── こころ ── */
const buildKokoro: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("kokoro"), citySource(w.kokoro, city)];
  const contacts: Contact[] = [contact(w.kokoro), { ...NATIONAL_CONTACTS.kokorodial }, { ...NATIONAL_CONTACTS.yorisoi }, { ...NATIONAL_CONTACTS.inochi }];

  firstSteps.push(`まずは「${w.kokoro.name}」など、話を聞いてくれる窓口に電話する（うまく話せなくて大丈夫です）`);
  supports.push({
    name: `${city.cityName}のこころの相談（${w.kokoro.name}）`,
    summary: "公的なこころの相談窓口です。本人だけでなく家族からの相談もできます。",
  });

  if (t.has("mind_rest") || t.has("zai_in")) {
    // 回答した「いまの段階」に合わせて、次の一歩を変える
    const shoubyouStatus = t.has("shoubyou_receiving")
      ? {
          label: "いま：受給している",
          actions: [
            "継続して受け取るための申請の対象期間・提出方法・締切を、加入している保険者に確認する",
            "支給には通算の期間の上限があります。長引きそうなときは今後の見通しを保険者に確認する",
            "復職の時期は、手当のことも含めて主治医・会社と相談して決める",
          ],
        }
      : t.has("shoubyou_applying")
        ? {
            label: "いま：申請している途中",
            actions: [
              "提出先の保険者に、受付状況と不足書類がないかを確認する（審査期間・確認方法は加入先で異なります）",
              "提出した書類の控えを保管し、支給決定の通知（または振込）を確認する",
              "審査中の生活費が苦しいときは、下の相談窓口（生活困窮の総合相談）に早めに相談する",
            ],
          }
        : t.has("shoubyou_not_applied")
          ? {
              label: "いま：まだ申請していない",
              actions: [
                "勤務先の健康保険（保険証に書かれた保険者）に申請書類と手順を確認する",
                "申請書の「医師の意見欄」の記入を主治医に依頼する",
              ],
            }
          : t.has("shoubyou_unknown")
            ? {
                label: "いま：制度を確認する段階",
                actions: [
                  "保険証（または勤務先）で、会社の健康保険に入っているかを確認する",
                  "入っている場合は、保険者に「傷病手当金の対象になるか」を問い合わせる",
                ],
              }
            : undefined;
    supports.push({
      name: "傷病手当金（会社の健康保険に入っている場合）",
      summary:
        "心の不調で仕事を休み、給与が受けられないとき、休んでいる間の生活費を支える手当を受けられる可能性があります。支給額の計算方法は加入先の案内でご確認ください。",
      guide: {
        effect: "働けない間も、一定期間、生活費の支えになる手当が支給される可能性があります。",
        applicationWindow:
          "加入している健康保険の保険者（保険証に書かれた協会けんぽ・健康保険組合など）。申請する対象期間・提出方法は保険者へ確認してください。",
        steps: [
          "主治医に「働けない状態」であることを伝え、申請書の医師の意見欄の記入を依頼する",
          "勤務先（人事・総務）に傷病手当金を申請したいと伝え、事業主記入欄の記入を依頼する",
          "そろった書類を保険者に提出する（申請する対象期間・提出方法・提出先は加入している保険者へ確認）",
        ],
        documents: [
          "傷病手当金支給申請書（本人記入欄・事業主記入欄・医師の意見欄）",
          "振込先の口座情報など（詳細は保険者に確認）",
        ],
        afterApplying: [
          "支給決定通知・振込を確認する",
          "休みが続く場合の継続申請の対象期間・提出方法は、加入している保険者へ確認する",
        ],
        currentStatus: shoubyouStatus,
        cautions: [
          "国民健康保険には、原則としてこの制度がありません（加入先により異なるため保険者に確認）",
          "支給には「連続した休み」などの条件があります。対象になるかの最終確認は保険者へ",
          "下の公式ページは協会けんぽの案内です。健康保険組合など協会けんぽ以外に加入している場合、様式や提出方法が異なります",
        ],
      },
    });
    sources.push(ns("kenpoShoubyou"), ns("kenpoShoubyouForm"));
    firstSteps.push("休みたいときは無理をせず、医療機関の受診と、勤務先の健康保険（傷病手当金）の確認をする");
  }
  {
    // 自立支援医療は、回答した利用状況に合わせて案内を変える
    const jiritsuStatus = t.has("jiritsu_receiving")
      ? {
          label: "いま：利用している",
          actions: [
            "受給者証の有効期間（原則1年）と更新時期を確認する",
            "通院先・保険・住所が変わったときは、届け出が必要か窓口に確認する",
          ],
        }
      : t.has("jiritsu_applying")
        ? {
            label: "いま：申請している途中",
            actions: [
              "受給者証が届くまでの医療費の扱い（払い戻しできるか）を窓口に確認する",
              "通院・薬局の領収書を保管しておく",
            ],
          }
        : t.has("jiritsu_not_applied")
          ? {
              label: "いま：まだ申請していない",
              actions: [
                "主治医に「自立支援医療を使いたい」と伝え、診断書が必要かを確認する",
                "下の申請窓口で申請書類を受け取り、必要書類を確認する",
              ],
            }
          : t.has("jiritsu_unknown")
            ? {
                label: "いま：制度を確認する段階",
                actions: [
                  "通院している場合は、まず主治医または医療機関の受付に「自立支援医療を使えますか」と聞く",
                  "通院前なら、下の申請窓口に制度の対象になるかを問い合わせる",
                ],
              }
            : undefined;
    supports.push({
      name: "自立支援医療（精神通院医療）",
      summary:
        "心の治療で継続して通院する場合、医療費の自己負担が軽くなる（原則1割。所得に応じて月の上限が設けられる）可能性があります。",
      guide: {
        effect: "指定した医療機関・薬局での通院医療費の自己負担が軽くなる可能性があります。",
        // 窓口名・受付方法は都市ごとに異なる（各市の公式ページで実測確認した値を表示）
        applicationWindow:
          `${city.cityName}の申請窓口：${w.mentalMedical.name}` +
          (w.mentalMedical.note ? `／${w.mentalMedical.note}` : ""),
        steps: [
          "主治医に制度を使いたいことを伝える（診断書が必要な場合があります）",
          "申請窓口で申請書類を受け取り、記入して提出する",
          "受給者証（自立支援医療受給者証）を受け取り、指定した医療機関・薬局で提示する",
        ],
        documents: [
          "申請書（窓口で入手）",
          "医師の診断書（必要な場合。様式は窓口で確認）",
          "健康保険の情報・マイナンバーがわかるもの（必要書類は自治体により異なるため、下の公式ページ・窓口で確認）",
        ],
        afterApplying: [
          "受給者証が届いたら、指定した医療機関・薬局の窓口で毎回提示する",
          "有効期間（原則1年）と更新手続きを確認する（更新の受付方法は自治体により異なります）",
        ],
        currentStatus: jiritsuStatus,
      },
    });
    sources.push(citySource(w.mentalMedical, city));
  }
  if (t.has("mind_none")) {
    supports.push({
      name: `生活の立て直しの相談（${w.jiritsu.name}）`,
      summary: "働けない間の生活費や今後のことは、生活困窮の総合相談窓口でいっしょに考えてくれます。",
    });
    sources.push(ns("konkyu"), citySource(w.jiritsu, city));
    contacts.push(contact(w.jiritsu));
  }

  return {
    id: "r_kokoro",
    title: "心のつらさを支えるご案内",
    lead: "つらさを感じているのは、あなたの弱さのせいではありません。無料で話せる窓口と、生活を支える制度をまとめました。",
    firstSteps,
    supports,
    cautions: [
      "死にたいほどつらいときは、このページを閉じる前に、上の「緊急のとき」の番号か、よりそいホットライン（0120-279-338・24時間無料）に電話してください。",
      "眠れない・食べられない状態が続くときは、早めに医療機関（心療内科・精神科）の受診を検討してください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "医療費が心配なとき", to: "q_iryo2" },
      { label: "生活費が苦しいとき", to: "q_seikatsuhi1" },
    ],
  };
};

/* ── 介護 ── */
const buildKaigo: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("kaigo"), citySource(w.kourei, city)];
  const contacts: Contact[] = [contact(w.kourei)];

  supports.push({
    name: `高齢者・介護の総合相談（${w.kourei.name}）`,
    summary: "介護の始め方・サービスの使い方・費用・家族の負担まで、無料でまとめて相談できる公的窓口です。",
  });

  if (t.has("nintei_no") || t.has("nintei_unk")) {
    firstSteps.push("お住まいの地域の地域包括支援センターに連絡し、要介護認定の申請について相談する（申請は無料です）");
    supports.push({
      name: "要介護認定の申請",
      summary: "介護保険のサービスを使う入口です。認定を受けると、訪問介護やデイサービスなどを1〜3割の自己負担で利用できる可能性があります。",
    });
  } else {
    firstSteps.push("ケアマネジャーまたは地域包括支援センターに、いまの困りごとを率直に伝える（プランの見直しができます）");
  }

  if (t.has("kaigo_cost")) {
    supports.push(
      {
        name: "高額介護サービス費",
        summary: "1か月の介護サービスの自己負担が上限を超えた分は、申請により戻ってくる可能性があります。",
      },
      {
        name: "負担限度額認定（施設の食費・居住費の軽減）",
        summary: "所得や資産の条件を満たす場合、施設利用時の食費・部屋代が軽くなる可能性があります。",
      },
    );
    firstSteps.push("介護費用の軽減制度（高額介護サービス費など）を区役所の介護保険窓口で確認する");
  }
  if (t.has("kaigo_work")) {
    if (t.has("emp_yes")) {
      supports.push({
        name: "介護休業・介護休暇と介護休業給付金",
        summary: "家族の介護のために通算93日まで休業でき、雇用保険から給付金が出る可能性があります。会社への申し出が必要です。",
      });
      firstSteps.push("勤務先に介護休業・介護休暇の制度を確認する（法律で認められた権利です）");
    } else {
      supports.push({
        name: "仕事と介護の両立の相談",
        summary: "自営業・フリーランスの方も、サービスの組み合わせで介護の負担を減らせる場合があります。地域包括支援センターでご相談ください。",
      });
    }
    sources.push(ns("kaigoryoritsu"));
  }
  if (t.has("kaigo_tired")) {
    supports.push(
      {
        name: "ショートステイなどの一時的な預かり（レスパイト）",
        summary: "介護者が休むためのサービスです。「自分が休むため」に使ってよい制度です。ケアマネジャーにご相談ください。",
      },
      {
        name: `介護する人自身のこころの相談（${w.kokoro.name}）`,
        summary: "介護のつらさは、こころの相談窓口でも聞いてもらえます。",
      },
    );
    sources.push(citySource(w.kokoro, city));
    contacts.push(contact(w.kokoro));
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_kaigo",
    title: "介護のご案内",
    lead: "介護のことは、地域包括支援センター（高齢者の総合相談窓口）が入口です。費用・両立・介護疲れ、どれも相談できます。",
    firstSteps,
    supports,
    cautions: [
      "介護保険のサービス内容や費用軽減の対象になるかは、認定結果や所得によって変わります。必ず窓口でご確認ください。",
      "介護離職は生活全体に影響します。辞める前に、休業制度と両立支援の窓口をまず確認してください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費が苦しいとき", to: "q_seikatsuhi1" },
      { label: "自分の心や体がつらいとき", to: "q_iryo_mind1" },
    ],
  };
};

/* ── 生活費・借金 ── */
const buildSeikatsuhi: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("konkyu"), citySource(w.jiritsu, city)];
  const contacts: Contact[] = [contact(w.jiritsu)];

  const veryUrgent = t.has("urgent_now") || t.has("work_cannot");

  if (veryUrgent) {
    firstSteps.push(`今週中に「${w.jiritsu.name}」または区役所の生活保護の窓口に相談する（電話でかまいません）`);
    supports.push({
      name: "生活保護",
      summary: "収入や資産が国の基準を下回るときに生活を支える制度です。申請は国民の権利です。ためらわず相談してください。",
    });
    sources.push(ns("hogo"), citySource(w.seikatsuhogo, city));
    contacts.push(contact(w.seikatsuhogo));
  } else {
    firstSteps.push(`まず「${w.jiritsu.name}」に相談する（家計の立て直しをいっしょに考えてくれる無料の公的窓口です）`);
  }
  supports.push({
    name: `生活にお困りのときの総合相談（${w.jiritsu.name}）`,
    summary: "生活費・仕事・住まい・家計の悩みをまとめて相談できます。相談は無料です。",
  });

  if (t.has("mk_temp")) {
    supports.push({
      name: "生活福祉資金の貸付（緊急小口資金など）",
      summary: "一時的に生活費が足りないとき、社会福祉協議会による公的な貸付を利用できる可能性があります。",
    });
    sources.push(ns("seifuku"), ns("shakyo"));
    firstSteps.push("一時的な不足は、民間ローンの前に社会福祉協議会の公的貸付を確認する");
  }
  if (t.has("mk_debt")) {
    supports.push(
      {
        name: "借金の法的整理の相談（法テラス）",
        summary: "債務整理などの法的な解決方法を無料で案内してもらえます。収入等の条件を満たせば無料法律相談もあります。",
      },
      {
        name: `多重債務の相談（${w.consumer.name}）`,
        summary: "消費生活センターでも借金の相談を受け付け、解決方法の整理を手伝ってくれます。",
      },
    );
    sources.push(ns("hou"), citySource(w.consumer, city));
    contacts.push(contact(w.consumer));
    firstSteps.push("借金の督促がつらいときも、法テラスや消費生活センターに相談すれば止める方法が見つかる場合があります");
  }
  if (t.has("mk_tax")) {
    supports.push({
      name: `税金・保険料の減免と納付相談（${w.kokuho.name}）`,
      summary: "国民健康保険料などは、失業や所得の減少で減免・分割納付ができる可能性があります。放置せず早めの相談を。",
    });
    sources.push(citySource(w.kokuho, city));
    contacts.push(contact(w.kokuho));
    firstSteps.push("滞納する前に（滞納していても）保険料・税金の窓口へ納付相談に行く");
  }
  if (t.has("mk_rent")) {
    supports.push({
      name: "住居確保給付金（家賃の支援）",
      summary: "離職・収入減少で家賃が払えないとき、一定期間の家賃相当額が支給される可能性があります。",
    });
    sources.push(ns("jukyo"));
  }
  if (t.has("hh_pension")) {
    supports.push({
      name: "年金生活者支援給付金",
      summary: "所得が一定以下の年金受給者に上乗せされる給付金です。対象になる可能性があります。",
    });
    sources.push(ns("kyufukin"));
  }
  if (t.has("hh_child")) {
    supports.push({
      name: "子育て世帯向けの手当（児童手当・児童扶養手当など）",
      summary: "お子さんがいる世帯は、手当や就学援助の確認もあわせて行いましょう。",
    });
    sources.push(ns("jidoteate"));
  }
  if (t.has("work_no")) {
    supports.push({
      name: "ハローワークの支援（雇用保険・職業訓練）",
      summary: "失業中の方は、雇用保険の給付や職業訓練を確認しましょう。",
    });
    sources.push(ns("hw"));
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_seikatsuhi",
    title: "生活費・借金のご案内",
    lead: veryUrgent
      ? "今すぐの生活費にお困りの状況とのことなので、「当面の生活を守る相談」を最優先にまとめました。"
      : "生活費の不安は、早く相談するほど選択肢が増えます。無料で使える公的な窓口をまとめました。",
    firstSteps,
    supports,
    cautions: [
      "生活保護を申請する意思がある場合は、その意思を窓口にはっきり伝え、申請の手続きを相談してください。",
      "給付や減免の対象になるかは世帯の状況によって変わります。必ず窓口でご確認ください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "家賃・住まいが心配なとき", to: "q_sumai1" },
      { label: "仕事を探しているとき", to: "q_shushoku_kinkyu" },
    ],
  };
};

/* ── 住まい ── */
const buildSumai: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("konkyu"), citySource(w.jiritsu, city)];
  const contacts: Contact[] = [contact(w.jiritsu)];

  if (t.has("sm_now")) {
    firstSteps.push(`今日〜今週中に「${w.jiritsu.name}」へ電話する（住まいを失いそうなときの一時的な宿泊支援などを相談できます）`);
    supports.push(
      {
        name: "一時生活支援（住まいを失った方への宿泊場所・食事の提供）",
        summary: "住まいを失った・失いそうな方向けに、一時的な宿泊場所等を提供する事業があります。対象になるかは窓口でご確認ください。",
      },
      {
        name: "生活保護",
        summary: "住まいの確保を含め、生活全体が立ち行かないときに支える制度です。申請は国民の権利です。",
      },
    );
    sources.push(ns("hogo"), citySource(w.seikatsuhogo, city));
    contacts.push(contact(w.seikatsuhogo));
  }
  if (t.has("sm_rent") || t.has("sm_lost")) {
    supports.push({
      name: "住居確保給付金（家賃の支援）",
      summary: t.has("dec_yes")
        ? "失業や収入の減少があった方は、一定期間の家賃相当額が支給される可能性があります。早めに相談を。"
        : "主に離職・収入減少があった場合の制度ですが、対象になるかどうかは窓口で確認できます。",
    });
    sources.push(ns("jukyo"));
    if (!t.has("sm_now")) {
      firstSteps.push(`家賃を滞納する前に（滞納していても）「${w.jiritsu.name}」へ相談する`);
    }
  }
  if (t.has("sm_search")) {
    supports.push(
      {
        name: `市営住宅（${city.cityName}）`,
        summary: "収入条件を満たす場合、家賃の安い公営住宅に申し込める可能性があります。募集時期・条件は市の窓口でご確認ください。",
      },
      {
        name: "住まい探しを断られにくくする支援（セーフティネット住宅・居住支援）",
        summary: "高齢・障害・ひとり親などを理由に入居を断られやすい方向けに、受け入れ住宅の情報や入居支援があります。市の住宅窓口でご確認ください。",
      },
    );
    firstSteps.push("市営住宅の募集状況と、住まい探しの支援窓口を市に問い合わせる");
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_sumai",
    title: "住まいのご案内",
    lead: t.has("sm_now")
      ? "住まいを失いそうな状況は一刻を争います。今日動けば使える支援があります。まず電話してください。"
      : "家賃や住まいの不安は、滞納・退去になる前の相談がいちばん効果的です。",
    firstSteps,
    supports,
    cautions: [
      "「家賃が払えない月があるかも」の段階で相談するのが最善です。滞納が続くと選択肢が減っていきます。",
      "給付や入居の対象になるかは条件によります。必ず窓口でご確認ください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費ぜんぶが苦しいとき", to: "q_seikatsuhi1" },
      { label: "仕事を失った・収入が減ったとき", to: "q_shigoto_koyo" },
    ],
  };
};

/* ── 医療費（体） ── */
const buildIryoBody: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("kogaku")];
  const contacts: Contact[] = [];

  supports.push({
    name: "高額療養費制度",
    summary: "1か月の医療費の自己負担が上限額を超えた分は、あとから払い戻される制度です。上限額は年齢や所得で変わります。",
  });

  if (t.has("st_nyuin")) {
    supports.push({
      name: "限度額適用認定証（マイナ保険証でも可）",
      summary: "入院・手術の前に手続きすると、窓口での支払いを最初から上限額までに抑えられます。",
    });
    firstSteps.push("入院・手術の前に「限度額適用認定証」を申請する（マイナ保険証を使う場合は手続き不要のことがあります）");
  }
  if (t.has("st_kayoi")) {
    firstSteps.push("この1か月の医療費の領収書をまとめ、高額療養費の対象になっていないか確認する（家族分・複数の病院分を合算できる場合があります）");
  }
  if (t.has("st_notgo")) {
    firstSteps.push(`お金の心配で受診を我慢しているときは、まず「${w.jiritsu.name}」へ相談する（無料または低額で受診できる医療機関の案内を受けられる場合があります）`);
    supports.push({
      name: "無料低額診療事業",
      summary: "生活が苦しい方が無料または低額で受診できる医療機関があります。対象になるか、どの医療機関かは相談窓口でご確認ください。",
    });
    sources.push(ns("konkyu"), citySource(w.jiritsu, city));
    contacts.push(contact(w.jiritsu));
  }

  if (t.has("ins_shaho")) {
    supports.push({
      name: "傷病手当金（会社の健康保険）",
      summary: "病気やけがで仕事を休むとき、休んでいる間の生活費を支える手当を受けられる可能性があります。勤務先の健康保険の窓口でご確認ください。",
    });
    firstSteps.push("高額療養費・限度額適用認定証の手続き先は、勤務先の健康保険（保険証に書かれた保険者）です");
  } else if (t.has("ins_kokuho")) {
    supports.push({
      name: `国民健康保険の窓口（${w.kokuho.name}）`,
      summary: "高額療養費・限度額適用認定証の手続きのほか、保険料の支払いが苦しいときの減免・納付相談もできます。",
    });
    sources.push(citySource(w.kokuho, city));
    contacts.push(contact(w.kokuho));
  } else {
    firstSteps.push("保険証（またはマイナ保険証の登録）を確認し、手続き先（勤務先の健康保険か国民健康保険か）を確かめる");
    supports.push({
      name: `保険がわからない・切れているときの相談（${w.kokuho.name}）`,
      summary: "無保険の状態でも、国民健康保険への加入手続きや医療費の相談ができます。まず区役所の窓口へ。",
    });
    sources.push(citySource(w.kokuho, city));
    contacts.push(contact(w.kokuho));
  }

  if (t.has("md_mind")) {
    supports.push({
      name: `こころの相談（${w.kokoro.name}）`,
      summary: "体とあわせて心もつらいときは、公的なこころの相談窓口も利用できます。",
    });
    sources.push(citySource(w.kokoro, city));
    contacts.push(contact(w.kokoro));
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_iryo_body",
    title: "医療費のご案内",
    lead: "医療費には「あとから戻る」「最初から抑える」両方の仕組みがあります。お金を理由に受診を我慢する前に、使える制度を確認しましょう。",
    firstSteps,
    supports,
    cautions: [
      "高額療養費の上限額は所得・年齢によって異なります。正確な金額は保険者（健康保険の窓口）でご確認ください。",
      "痛み・症状が強いときは、費用の心配より受診を優先してください。支払いの相談は病院の窓口（医療ソーシャルワーカー）でもできます。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "心のつらさもあるとき", to: "q_iryo_mind1" },
      { label: "生活費ぜんぶが苦しいとき", to: "q_seikatsuhi1" },
    ],
  };
};

/* ── 年金 ── */
const buildNenkin: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [ns("nenkin")];
  const contacts: Contact[] = [{ ...NATIONAL_CONTACTS.nenkindial }];

  if (t.has("nk_low")) {
    supports.push({
      name: "年金生活者支援給付金",
      summary: "所得が一定以下の年金受給者に上乗せされる給付金です。対象になる可能性があります。",
    });
    sources.push(ns("kyufukin"));
    supports.push({
      name: `生活にお困りのときの総合相談（${w.jiritsu.name}）`,
      summary: "年金だけで生活が苦しいときは、生活困窮の総合相談窓口で家計や住まいの相談ができます。",
    });
    sources.push(ns("konkyu"), citySource(w.jiritsu, city));
    contacts.push(contact(w.jiritsu));
    if (t.has("age65")) {
      supports.push({
        name: `高齢者の総合相談（${w.kourei.name}）`,
        summary: "介護や暮らし全般の心配ごとは、地域包括支援センターでまとめて相談できます。",
      });
      sources.push(citySource(w.kourei, city));
      contacts.push(contact(w.kourei));
    }
    supports.push({
      name: "生活保護",
      summary: "年金を受け取っていても、収入が国の基準を下回る場合は利用できる可能性があります。",
    });
    sources.push(ns("hogo"));
    firstSteps.push("年金生活者支援給付金の対象か、ねんきんダイヤルまたは年金事務所で確認する");
  }
  if (t.has("nk_pay")) {
    supports.push({
      name: "国民年金保険料の免除・納付猶予",
      summary: "収入が少ないときは、申請により保険料が免除・猶予される制度があります。未納のままにせず必ず申請を。",
    });
    sources.push(ns("nenkinmenjo"));
    firstSteps.push("区役所の年金窓口または年金事務所で、免除・納付猶予を申請する（さかのぼれる場合があります）");
  }
  if (t.has("nk_izoku")) {
    supports.push({
      name: "遺族年金",
      summary: "ご家族が亡くなったとき、遺族が年金を受け取れる可能性があります。手続きには期限のあるものもあるため早めに確認を。",
    });
    firstSteps.push("ねんきんダイヤルか年金事務所に連絡し、遺族年金の対象か・必要書類を確認する");
  }
  if (t.has("nk_future")) {
    supports.push({
      name: "ねんきんネット・ねんきん定期便",
      summary: "自分の年金記録と将来の見込額をいつでも確認できます。まず現状を知ることが安心への近道です。",
    });
    sources.push(ns("nenkinnet"));
    firstSteps.push("ねんきんネットに登録して、これまでの記録と見込額を確認する");
  }
  contacts.push(contact(w.cityTop));

  return {
    id: "r_nenkin",
    title: "年金・老後のご案内",
    lead: "年金のことは「ねんきんダイヤル」と区役所の年金窓口が入口です。生活が苦しいときの上乗せ給付や免除制度もあります。",
    firstSteps,
    supports,
    cautions: [
      "保険料を未納のまま放置すると、将来の年金や障害年金・遺族年金を受け取れなくなる場合があります。払えないときは必ず免除・猶予の申請を。",
      "受け取れる金額や対象になるかは加入記録によって異なります。必ず窓口でご確認ください。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費ぜんぶが苦しいとき", to: "q_seikatsuhi1" },
      { label: "介護のこと", to: "q_kaigo1" },
    ],
  };
};

/* ── 障害・難病 ── */
const buildShogai: Builder = (city, t) => {
  const w = city.windows;
  const supports: SupportItem[] = [];
  const firstSteps: string[] = [];
  const sources: SourceLinkItem[] = [citySource(w.shogai, city)];
  const contacts: Contact[] = [contact(w.shogai)];

  if (t.has("techo_no") || t.has("techo_unk")) {
    firstSteps.push("障害者手帳の対象になるか、お住まいの区の障害福祉窓口で確認する（多くの支援の入口になります）");
    supports.push({
      name: "障害者手帳（身体・療育・精神）",
      summary: "医療費の助成・手当・割引・就労支援など多くの支援の入口です。診断があれば対象になる可能性があるため、まず窓口でご確認ください。",
    });
  } else if (t.has("techo_yes")) {
    firstSteps.push(
      `いまの困りごとを「${w.shogai.name}」に伝え、利用できるサービス・手当に追加できるものがないか確認する（手帳があっても、申請していない支援が残っていることがあります）`,
    );
  }
  supports.push({
    name: `障害のある方の総合相談（${w.shogai.name}）`,
    summary: "福祉サービスの利用・暮らし・仕事のことを無料で相談できる公的窓口です。ご家族からの相談もできます。",
  });

  if (t.has("sg_nanbyo")) {
    supports.push(
      {
        name: "指定難病の医療費助成",
        summary: "指定難病と診断された場合、医療費の自己負担が軽くなる制度があります。申請窓口は保健所・区役所です。",
      },
      {
        name: `難病の相談（${w.nanbyo.name}）`,
        summary: "療養生活・就労・制度のことを難病の専門相談窓口に相談できます。",
      },
    );
    sources.push(citySource(w.nanbyo, city), ns("nanbyou"));
    contacts.push(contact(w.nanbyo));
    firstSteps.push("指定難病の医療費助成の対象か、主治医と保健所・区役所で確認する");
  }
  if (t.has("sg_shisho")) {
    supports.push(
      {
        name: "障害福祉サービス（ホームヘルプ・就労支援など）",
        summary: "生活や仕事の困りごとに応じたサービスを利用できる可能性があります。手帳がなくても使える場合があります。",
      },
      {
        name: "障害年金",
        summary: "病気や障害で生活や仕事が制限されるとき、現役世代でも受け取れる年金です。対象になる可能性があるか、ねんきんダイヤルや年金事務所でご確認ください。",
      },
    );
    contacts.push({ ...NATIONAL_CONTACTS.nenkindial });
  }
  if (t.has("sg_mind")) {
    supports.push(
      {
        name: "自立支援医療（精神通院医療）",
        summary: "心の治療で通院する場合、医療費の自己負担が軽くなる制度があります。",
      },
      {
        name: `こころの相談（${w.kokoro.name}）`,
        summary: "本人・家族どちらからでも相談できます。",
      },
    );
    sources.push(citySource(w.kokoro, city));
    contacts.push(contact(w.kokoro));
  }
  if (t.has("sg_child")) {
    supports.push({
      name: `子どもの発達・障害の相談（${w.kodomo.name}）`,
      summary: "子どもの発達や障害のことは、児童相談所や子どもの相談窓口でも相談できます。",
    });
    sources.push(citySource(w.kodomo, city));
    contacts.push(contact(w.kodomo));
  }
  contacts.push(contact(w.cityTop));

  // どの分岐にも当てはまらず「まず行うこと」が空のままなら、総合相談を最初の一歩にする
  if (firstSteps.length === 0) {
    firstSteps.push(`まず「${w.shogai.name}」に、いまの状況と困りごとを相談する（無料・家族からの相談も可）`);
  }

  return {
    id: "r_shogai",
    title: "障害・難病のご案内",
    lead: "障害や難病の支援は「知らないと使えない」ものが多くあります。手帳・医療費助成・相談窓口の入口をまとめました。",
    firstSteps,
    supports,
    cautions: [
      "手帳・助成・年金の対象になるかは、診断内容や等級によって異なります。必ず窓口でご確認ください。",
      "申請には診断書などの書類が必要な場合があります。何が必要かを先に窓口で確認すると二度手間を防げます。",
    ],
    contacts,
    sources: dedupeSources(sources),
    next: [
      { label: "生活費が苦しいとき", to: "q_seikatsuhi1" },
      { label: "心のつらさがあるとき", to: "q_iryo_mind1" },
    ],
  };
};

/* ── その他 ── */
const buildSonota: Builder = (city) => {
  const w = city.windows;
  return {
    id: "r_sonota",
    title: "どこに相談すればいいか分からないとき",
    lead: "分野が決まっていなくても大丈夫です。「どこに聞けばいいか」から案内してくれる窓口があります。",
    firstSteps: [
      `まず「${w.cityTop.name}」に電話して、困りごとをそのまま伝える（担当窓口を案内してくれます）`,
      "契約・買い物のトラブルは消費生活センター、犯罪・トラブルの不安は警察相談専用電話（#9110）へ",
    ],
    supports: [
      {
        name: `${city.cityName}の総合案内（${w.cityTop.name}）`,
        summary: "どの窓口に相談すればよいか分からないときの入口です。",
      },
      {
        name: `消費生活のトラブル相談（${w.consumer.name}）`,
        summary: "悪質商法・契約トラブル・架空請求などの相談窓口です。",
      },
      {
        name: "法テラス（法的トラブルの案内所）",
        summary: "法律がからむ困りごとの解決方法・窓口を無料で案内してもらえます。",
      },
      {
        name: "よりそいホットライン",
        summary: "誰にも言えない悩みも、24時間・無料で相談できます。",
      },
    ],
    cautions: [
      "「こんなことで相談していいのかな」と思う内容でも大丈夫です。窓口の人は毎日いろいろな相談を受けています。",
    ],
    contacts: [
      contact(w.cityTop),
      contact(w.consumer),
      { ...NATIONAL_CONTACTS.keisatsu9110 },
      { ...NATIONAL_CONTACTS.yorisoi },
    ],
    sources: dedupeSources([
      citySource(w.cityTop, city),
      citySource(w.consumer, city),
      ns("hou"),
      ns("yorisoi"),
    ]),
    next: [],
  };
};

export const RESULT_BUILDERS: Record<NodeId, Builder> = {
  r_kosodate: buildKosodate,
  r_shigoto_shitsugyo: buildShitsugyo,
  r_roudou: buildRoudou,
  r_shushoku: buildShushoku,
  r_kokoro: buildKokoro,
  r_kaigo: buildKaigo,
  r_seikatsuhi: buildSeikatsuhi,
  r_sumai: buildSumai,
  r_iryo_body: buildIryoBody,
  r_nenkin: buildNenkin,
  r_shogai: buildShogai,
  r_sonota: buildSonota,
};

export function buildResult(id: NodeId, city: CitySoudanData, tags: Tags): Result | undefined {
  const b = RESULT_BUILDERS[id];
  return b ? b(city, tags) : undefined;
}
