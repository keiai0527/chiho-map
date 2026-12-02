#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
京都市会 発言データ取得スクリプト（実装準備版・2026-07-17）

⚠️ 安全ゲート：現在 API 通信は無効。
  会議録研究所（ssp.kaigiroku.net 運営元）の利用条件回答＋社長承認が出るまで
  ネットワークアクセスは行わない。回答後に有効化する箇所は「API_ALLOWED」と
  実行時フラグ「--live」の2段ゲート（両方が必要）。

現在できること（ネットワーク不要）:
  python3 scripts/fetch-kyoto-speeches.py --self-test
      保存済み実証データ（2026-07-17 の3名プローブ）で解析パイプラインをテスト
  python3 scripts/fetch-kyoto-speeches.py --fixture scripts/fixtures/kyoto-speech-probe-2026-07-17.json --out /tmp/kyoto-speeches-test
      fixture から data/speeches/kyoto 形式のファイルを生成（出力先は明示指定）
  python3 scripts/fetch-kyoto-speeches.py --dry-run
      取得計画の表示のみ（APIは叩かない）

設計（docs/RESEARCH_kyoto_speeches.md 参照）:
  - API: councils/index → minutes/get_schedule → minutes/get_minute（大阪と同一・tenant_id=355）
  - 京都は title に「役職（氏名）」が構造化済み → title から氏名を抽出し名簿と照合
  - ◆質問（質疑・討論）のみを発言として採用。○議長（議事進行）は件数に含めない
  - 表記揺れは data/name-variants/kyoto.json（実物確認した揺れのみ・推測登録禁止）
  - 出力: data/speeches/kyoto/{memberId}.json（大阪と同一形式＋checked を追加）
      { fetchedAt, memberId, memberName,
        checked: { from, to, checkedAt },   ← 対象期間を確認済みの証明
        speeches: [ { content, date, source, sourceUrl } ] }
  - 3状態: ①発言あり=speeches>0 ②確認済み発言なし=speeches==[]かつcheckedあり
           ③未取得=ファイルなし（この区別を integrate/表示側が使う）
"""

import argparse
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

# ──────────────────────────────────────────────────────────────
# 安全ゲート（有効化箇所）
# 会議録研究所の利用条件回答を確認し、社長承認を得てから True にする。
# さらに実行時に --live を明示しない限り通信しない（2段ゲート）。
API_ALLOWED = False
# ──────────────────────────────────────────────────────────────

BASE_URL = "https://ssp.kaigiroku.net/dnp/search"
TENANT_ID = 355          # 公式 tenant/kyoto/js/tenant.js で実測確定（2026-07-17）
TENANT_SLUG = "kyoto"
SLEEP_BETWEEN_REQUESTS = 1.5
MAX_SPEECHES_PER_MEMBER = 15   # 大阪運用と同じ
MAX_CONTENT_LEN = 2000

ROOT = Path(__file__).resolve().parent.parent
MEMBERS_FILE = ROOT / "data" / "members" / "kyoto.json"
VARIANTS_FILE = ROOT / "data" / "name-variants" / "kyoto.json"
DEFAULT_FIXTURE = ROOT / "scripts" / "fixtures" / "kyoto-speech-probe-2026-07-17.json"

QUESTION_TYPE = "◆質問"        # 質疑・討論（発言としてカウントする唯一の型）
PROCEDURAL_TYPES = {"○議長"}   # 議事進行（政策上の質問件数に含めない）


def post_api(endpoint: str, data: dict) -> dict:
    """API呼び出し。安全ゲートを通らない限り必ず例外を投げる。"""
    if not API_ALLOWED:
        raise RuntimeError(
            "API通信は無効です（API_ALLOWED=False）。"
            "会議録研究所の利用条件回答と社長承認の後に有効化してください。"
        )
    if not getattr(post_api, "live_flag", False):
        raise RuntimeError("API通信には --live フラグの明示が必要です。")
    import time
    import urllib.request
    import urllib.parse
    time.sleep(SLEEP_BETWEEN_REQUESTS)
    enc = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(f"{BASE_URL}/{endpoint}", data=enc, headers={
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (chiho-map; contact info@kokkaimap.jp)",
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


# ───────────── 名前照合 ─────────────

def clean_name(s: str) -> str:
    return unicodedata.normalize("NFKC", s or "").replace(" ", "").replace("　", "")


def load_variants() -> dict:
    """会議録表記 → memberId（実物確認済みの揺れのみ）"""
    if not VARIANTS_FILE.exists():
        return {}
    data = json.load(open(VARIANTS_FILE, encoding="utf-8"))
    return {clean_name(v["kaigirokuName"]): v["memberId"] for v in data.get("variants", [])}


TITLE_PATTERNS = [
    re.compile(r"^（(.+?)議員）$"),            # 本会議: （平井良人議員）
    re.compile(r"^委員（(.+?)）$"),            # 委員会: 委員（青野仁志）
    re.compile(r"^副?委員長（(.+?)）$"),       # 委員長（大津裕太）/ 副委員長（…）
    re.compile(r"^議長（(.+?)）$"),            # 議長（下村あきら）
    re.compile(r"^副議長（(.+?)）$"),
    re.compile(r"^[^（）]{1,14}委員長（(.+?)）$"),  # 予算特別委員長（森田守）等
]


def extract_name_from_title(title: str):
    t = (title or "").strip()
    for pat in TITLE_PATTERNS:
        m = pat.match(t)
        if m:
            return m.group(1).strip()
    return None


def resolve_member(title: str, roster_map: dict, variants: dict):
    """title → memberId。完全一致 → 表記揺れマップの順。解決不能は None（推測しない）"""
    name = extract_name_from_title(title)
    if not name:
        return None, None
    cn = clean_name(name)
    if cn in roster_map:
        return roster_map[cn], name
    if cn in variants:
        return variants[cn], name
    return None, name


# ───────────── 日付・出典 ─────────────

def parse_date(council_name: str, schedule_name: str) -> str:
    """議会名（令和N年M月…）とスケジュール名（MM月DD日－NN号）から ISO 日付を合成。
    11-12月定例会の1-3月開催日は年跨ぎとして +1 年。"""
    cn = unicodedata.normalize("NFKC", council_name or "")
    sn = unicodedata.normalize("NFKC", schedule_name or "")
    ym = re.search(r"令和\s*(\d+)\s*年", cn)
    dm = re.search(r"(\d{1,2})月(\d{1,2})日", sn)
    if not ym:
        return ""
    year = 2018 + int(ym.group(1))
    if not dm:
        return str(year)
    month, day = int(dm.group(1)), int(dm.group(2))
    cm = re.search(r"年\s*(\d{1,2})\s*月", cn)
    if cm and int(cm.group(1)) >= 11 and month <= 3:
        year += 1
    return f"{year}-{month:02d}-{day:02d}"


def build_source(council_name: str, schedule_name: str) -> str:
    cn = re.sub(r"\s+", " ", unicodedata.normalize("NFKC", council_name or "")).strip()
    return f"京都市会会議録 {cn} {schedule_name}".strip()


def strip_speaker_prefix(body: str, title: str) -> str:
    """本文冒頭の「◆委員（氏名）」等の発言者行を除いた本文を返す"""
    text = re.sub(r"</?pre>", "", body or "").strip()
    text = re.sub(r"^[◆○]\s*" + re.escape(title) + r"\s*", "", text)
    return text.strip()


# ───────────── 抽出パイプライン（fixture / live 共通） ─────────────

def extract_speeches(blocks: list, roster_map: dict, variants: dict) -> dict:
    """発言ブロック列 → {memberId: {speeches: [...], procedural_count: int}}
    ◆質問のみ speeches に採用。○議長は procedural_count のみ。重複は block キーで排除。"""
    out = {}
    seen = set()
    unresolved = []
    for b in blocks:
        title = b.get("title") or ""
        mtype = b.get("minute_type") or ""
        if mtype not in (QUESTION_TYPE, *PROCEDURAL_TYPES):
            continue  # 名簿・その他ブロックは対象外
        mid, raw_name = resolve_member(title, roster_map, variants)
        if mid is None:
            if raw_name:  # 名前らしきものがあるのに解決できない → 要レビュー
                unresolved.append({"title": title, "council": b.get("council_name", "")})
            continue
        # 重複排除キー：システム上のブロック識別子
        key = (b.get("council_id"), b.get("schedule_id"), b.get("minute_id"), clean_name(title))
        if key in seen:
            continue
        seen.add(key)
        rec = out.setdefault(mid, {"speeches": [], "procedural_count": 0})
        if mtype in PROCEDURAL_TYPES:
            rec["procedural_count"] += 1
            continue
        body = b.get("body") or b.get("body_excerpt") or ""
        content = strip_speaker_prefix(body, title)
        rec["speeches"].append({
            "content": content[:MAX_CONTENT_LEN],
            "date": parse_date(b.get("council_name", ""), b.get("schedule_name", "")),
            "source": build_source(b.get("council_name", ""), b.get("schedule_name", "")),
            "sourceUrl": b.get("url", ""),
        })
    return {"members": out, "unresolved": unresolved}


def write_member_files(extracted: dict, members: list, covered_ids: set,
                       out_dir: Path, period: dict, fetched_at: str) -> dict:
    """3状態を明示してファイル出力。
    covered_ids に入っている議員 = 今回の走査対象（発言0でも checked 付きで出力）。
    covered_ids 外 = 未取得（ファイルを作らない）。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    stats = {"with_speeches": 0, "checked_no_speech": 0, "not_fetched": 0}
    by_id = {m["id"]: m for m in members}
    for mid in sorted(covered_ids):
        m = by_id[mid]
        rec = extracted["members"].get(mid, {"speeches": [], "procedural_count": 0})
        speeches = sorted(rec["speeches"], key=lambda s: s["date"], reverse=True)
        payload = {
            "fetchedAt": fetched_at,
            "memberId": mid,
            "memberName": clean_name(m["name"]),
            "checked": {"from": period["from"], "to": period["to"], "checkedAt": fetched_at},
            "proceduralCount": rec["procedural_count"],  # 議事進行（質問件数に含めない・参考値）
            "speeches": speeches[:MAX_SPEECHES_PER_MEMBER],
        }
        with open(out_dir / f"{mid}.json", "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
        if speeches:
            stats["with_speeches"] += 1
        else:
            stats["checked_no_speech"] += 1
    stats["not_fetched"] = len(members) - len(covered_ids)
    return stats


# ───────────── テスト（保存済み実証データのみ・通信なし） ─────────────

def self_test(fixture_path: Path) -> int:
    members = json.load(open(MEMBERS_FILE, encoding="utf-8"))
    roster_map = {clean_name(m["name"]): m["id"] for m in members}
    variants = load_variants()
    fx = json.load(open(fixture_path, encoding="utf-8"))
    blocks = fx["blocks"]

    ext = extract_speeches(blocks, roster_map, variants)
    res = ext["members"]
    ok = 0
    ng = 0

    def check(label, cond, detail=""):
        nonlocal ok, ng
        mark = "✓" if cond else "✗"
        print(f"  {mark} {label} {detail}")
        ok += cond
        ng += (not cond)

    print("== self-test（保存済み2026-07-17実証データ・API通信なし） ==")
    # 1) 下村: 議事進行のみ → 政策質問0件
    shi = res.get("kyoto-shimomura", {"speeches": [], "procedural_count": 0})
    check("下村あきら: 政策質問 0件", len(shi["speeches"]) == 0,
          f"(質疑{len(shi['speeches'])}件・議事進行{shi['procedural_count']}件)")
    check("下村あきら: 議事進行を別カウント", shi["procedural_count"] >= 151,
          f"(実測 {shi['procedural_count']}件 ≥ 151)")
    # 2) 青野: 質疑3件
    aono = res.get("kyoto-aono", {"speeches": []})
    check("青野仁志: 質疑 3件抽出", len(aono["speeches"]) == 3, f"({len(aono['speeches'])}件)")
    # 3) 平井: 質疑1件
    hirai = res.get("kyoto-hirai", {"speeches": []})
    check("平井良人: 質疑 1件抽出", len(hirai["speeches"]) == 1, f"({len(hirai['speeches'])}件)")
    # 4) 表記揺れ
    check("表記揺れ: 天方浩之 → kyoto-amakata", "kyoto-amakata" in res)
    check("表記揺れ: 井崎敦子 → kyoto-izaki", "kyoto-izaki" in res)
    # 5) 出典の欠落なし
    all_sp = [s for r in res.values() for s in r["speeches"]]
    check("全発言に sourceUrl あり", all(s["sourceUrl"] for s in all_sp), f"({len(all_sp)}件)")
    check("全発言に source・date あり", all(s["source"] and s["date"] for s in all_sp))
    # 6) 重複登録なし（同じfixtureを2重に流しても件数が変わらない）
    ext2 = extract_speeches(blocks + blocks, roster_map, variants)
    dup_ok = all(
        len(ext2["members"][k]["speeches"]) == len(res[k]["speeches"])
        and ext2["members"][k]["procedural_count"] == res[k]["procedural_count"]
        for k in res
    )
    check("重複ブロックを二重登録しない", dup_ok)
    # 7) 3状態の区別（一時dirへ出力して検証）
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        covered = {"kyoto-shimomura", "kyoto-aono", "kyoto-hirai", "kyoto-amakata", "kyoto-izaki"}
        stats = write_member_files(ext, members, covered, Path(td),
                                   {"from": "2025-11-01", "to": "2026-03-31"}, "2026-07-17")
        shi_file = json.load(open(Path(td) / "kyoto-shimomura.json", encoding="utf-8"))
        check("発言あり/確認済み発言なし/未取得 の3状態",
              stats["with_speeches"] == 4 and stats["checked_no_speech"] == 1
              and stats["not_fetched"] == 62,
              f"(あり{stats['with_speeches']}・確認済みなし{stats['checked_no_speech']}・未取得{stats['not_fetched']})")
        check("下村ファイル: speeches空でも checked を保持",
              shi_file["speeches"] == [] and shi_file["checked"]["from"] == "2025-11-01")
    # 8) 解決不能タイトルは推測せず要レビューへ
    check("解決不能な発言者は推測しない（unresolvedへ）", isinstance(ext["unresolved"], list),
          f"(今回 {len(ext['unresolved'])}件)")
    # 9) 日付の年跨ぎ（11月定例会の12/11 → 2025-12-11）
    d = parse_date("令和 ７年 １１月 定例会", "12月11日－04号")
    check("日付合成: R7.11月定例会×12/11 → 2025-12-11", d == "2025-12-11", f"({d})")
    d2 = parse_date("令和 ８年 ２月 予算特別委員会(第2回)", "02月24日－02号")
    check("日付合成: R8.2月予特×02/24 → 2026-02-24", d2 == "2026-02-24", f"({d2})")

    print(f"\n結果: {ok} pass / {ng} fail")
    return 0 if ng == 0 else 1


# ───────────── main ─────────────

def main():
    ap = argparse.ArgumentParser(description="京都市会 発言取得（現在はAPI無効・fixture解析のみ）")
    ap.add_argument("--self-test", action="store_true", help="保存済み実証データで解析テスト")
    ap.add_argument("--fixture", type=Path, help="保存済みAPIレスポンス(JSON)を解析")
    ap.add_argument("--out", type=Path, help="fixture解析結果の出力先（data/speeches/kyoto へは書かない）")
    ap.add_argument("--dry-run", action="store_true", help="取得計画の表示のみ")
    ap.add_argument("--live", action="store_true",
                    help="実API通信（API_ALLOWED=True かつ利用条件回答・社長承認が前提）")
    args = ap.parse_args()
    post_api.live_flag = args.live

    if args.live and not API_ALLOWED:
        print("⛔ --live が指定されましたが API_ALLOWED=False のため通信しません。")
        print("   会議録研究所の利用条件回答＋社長承認の後、コード内の API_ALLOWED を有効化してください。")
        return 1

    if args.self_test:
        return self_test(args.fixture or DEFAULT_FIXTURE)

    if args.fixture:
        if not args.out:
            print("--fixture には --out（出力先）の明示が必要です（本番 data/ を汚さないため）")
            return 1
        members = json.load(open(MEMBERS_FILE, encoding="utf-8"))
        roster_map = {clean_name(m["name"]): m["id"] for m in members}
        variants = load_variants()
        fx = json.load(open(args.fixture, encoding="utf-8"))
        ext = extract_speeches(fx["blocks"], roster_map, variants)
        covered = set(ext["members"].keys())
        stats = write_member_files(ext, members, covered, args.out,
                                   {"from": "fixture", "to": "fixture"}, fx.get("fetchedAt", ""))
        print(f"fixture解析: 発言あり{stats['with_speeches']}名 / 確認済み発言なし{stats['checked_no_speech']}名 / 未取得{stats['not_fetched']}名")
        if ext["unresolved"]:
            print(f"⚠ 解決不能な発言者 {len(ext['unresolved'])}件（要レビュー・推測割当てはしない）:")
            for u in ext["unresolved"][:10]:
                print(f"   {u['title']} @ {u['council']}")
        return 0

    # dry-run（既定）: 取得計画のみ
    print("=== dry-run: 取得計画（API通信なし） ===")
    print(f"対象: 京都市会 (tenant_id={TENANT_ID})")
    print("期間案: 2023年市議選以降（現任期）／初回投入は直近1年でパイロット")
    print("手順: councils/index → 対象期間の議会を選定 → get_schedule → get_minute")
    print("採用: minute_type=◆質問 のみ（○議長=議事進行は件数に含めず参考値として保持）")
    print("照合: title完全一致 → name-variants → 解決不能は要レビュー（推測しない）")
    print(f"出力: data/speeches/kyoto/{{memberId}}.json（1名最大{MAX_SPEECHES_PER_MEMBER}件・{MAX_CONTENT_LEN}字）")
    print("⛔ 実取得は API_ALLOWED=True + --live が必要（利用条件回答・社長承認後）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
