#!/usr/bin/env python3
"""
札幌市議会 発言データ取得スクリプト（パイロット版）
sapporo.gijiroku.com から議員ごとの発言テキストを取得して
data/speeches/sapporo/ に保存する。

使い方:
  python3 scripts/fetch-sapporo-speeches.py              # 全議員（67名）
  python3 scripts/fetch-sapporo-speeches.py 池田由美     # 1名だけテスト
  python3 scripts/fetch-sapporo-speeches.py --limit 5   # 先頭5名だけ

注意:
  - サーバー負荷を避けるため各リクエスト間に1秒の待機を入れる
  - 取得対象は直近2年分（2024・2025年）
  - 1議員あたり最大10セッション
"""

import json
import os
import re
import sys
import time
import urllib.request
import urllib.parse
from pathlib import Path

BASE_URL = "https://sapporo.gijiroku.com/voices/cgi/voiweb.exe"
TARGET_YEARS = [2025, 2024]
MAX_SESSIONS_PER_MEMBER = 10
SLEEP_BETWEEN_REQUESTS = 1.0

DATA_DIR = Path(__file__).parent.parent / "data" / "speeches" / "sapporo"
MEMBERS_FILE = Path(__file__).parent.parent / "data" / "members" / "sapporo.json"


def fetch(url: str, retries=2) -> str:
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (chiho-map research bot)"})
            with urllib.request.urlopen(req, timeout=15) as r:
                return r.read().decode("shift_jis", errors="replace")
        except Exception as e:
            if attempt == retries:
                raise
            time.sleep(2)
    return ""


def names_encode(name: str) -> str:
    """議員名をShift-JISのURLエンコードに変換"""
    return urllib.parse.quote(name.encode("shift_jis"))


def get_session_urls(member_name: str, year: int) -> list[dict]:
    """指定議員・年の発言セッション一覧を取得"""
    encoded = names_encode(member_name)
    url = (
        f"{BASE_URL}?ACT=100&KENSAKU=1&SORT=0&KTYP=1,2,3"
        f"&FBMODE1=SYNONYM&KGTP=1,2,3&NAMES={encoded}&YEAR={year}"
    )
    html = fetch(url)
    time.sleep(SLEEP_BETWEEN_REQUESTS)

    # ACT=200（個別発言ポップアップ）のパラメータを抽出
    # 形式: winopen('voiweb.exe?ACT=200&...&FINO=XXXX&...&HUID=YYYY&...')
    sessions = []
    pattern = r"winopen\('(voiweb\.exe\?ACT=200[^']+)'\)"
    for match in re.finditer(pattern, html):
        raw = match.group(1)
        # クエリパラメータをASCII安全な形で抽出（エンコーディング問題を避ける）
        raw_qs = raw.split("?", 1)[1]
        params = {}
        for part in raw_qs.split("&"):
            if "=" in part:
                k, v = part.split("=", 1)
                params[k] = v

        # TITL_SUBT はShift-JISのURLエンコードなのでバイト列で取り出してからデコード
        titl_raw = params.get("TITL_SUBT", "")
        try:
            decoded_titl = urllib.parse.unquote_to_bytes(titl_raw).decode("shift_jis", errors="replace")
        except Exception:
            decoded_titl = titl_raw

        sessions.append({
            "raw_url": raw,
            "fino": params.get("FINO", ""),
            "huid": params.get("HUID", ""),
            "kgno": params.get("KGNO", ""),
            "title": decoded_titl,
        })

    return sessions


def get_speech_text(session: dict, member_name: str):
    """セッションの全文を取得し、指定議員の発言部分だけを抽出"""
    raw_url = session["raw_url"]
    # ACT=200 → ACT=203（本文フレーム）に変換
    act203_url = BASE_URL + "?" + raw_url.split("?", 1)[1].replace("ACT=200", "ACT=203")
    # &STYLE=0 以降を削除してシンプルに
    act203_url = re.sub(r"&STYLE=.*", "", act203_url)

    html = fetch(act203_url)
    time.sleep(SLEEP_BETWEEN_REQUESTS)

    # HTMLタグを除去
    text = re.sub(r"<[^>]+>", "", html)
    text = re.sub(r"\s+", " ", text).strip()

    # 議員名のスペースなし版と全角スペース区切り版の両方に対応
    # 例: "池田由美" → "池田由美" or "池 田 由 美"
    name_no_space = member_name.replace(" ", "").replace("　", "")

    escaped = re.escape(name_no_space)

    # パターン1: ◆名前　委員（委員会）または ◆名前　議員（本会議）
    pattern1 = rf"◆{escaped}[　\s]*(?:委|議)\s*員[　\s]+(.*?)(?=◆|◎|○|$)"
    # パターン2: ○議長（名前）または ○副議長（名前）
    pattern2 = rf"○(?:副)?議長（{escaped}）[　\s]*(.*?)(?=◆|◎|○|$)"

    speeches = re.findall(pattern1, text, re.DOTALL)
    if not speeches:
        speeches = re.findall(pattern2, text, re.DOTALL)
    if not speeches:
        return None

    combined = "\n\n".join(s.strip() for s in speeches if len(s.strip()) > 20)
    return combined if combined else None


def parse_date_from_title(title: str) -> str:
    """タイトルから日付を推定。例: '令和　７年第　４回定例会|12月10日-01号' → '2025-12-10'"""
    # 和暦から西暦変換
    reiwa_match = re.search(r"令和[　\s]*(\d+)年", title)
    if reiwa_match:
        reiwa_year = int(reiwa_match.group(1))
        western_year = 2018 + reiwa_year
    else:
        return "不明"

    # 月日
    date_match = re.search(r"(\d+)月(\d+)日", title)
    if date_match:
        month = int(date_match.group(1))
        day = int(date_match.group(2))
        return f"{western_year}-{month:02d}-{day:02d}"

    return str(western_year)


def process_member(member: dict):
    """1議員の発言データを取得してdictで返す"""
    name = member["name"].replace(" ", "").replace("　", "")
    print(f"  処理中: {name}")

    all_speeches = []
    seen_huid = set()

    for year in TARGET_YEARS:
        try:
            sessions = get_session_urls(name, year)
            print(f"    {year}年: {len(sessions)}件")
        except Exception as e:
            print(f"    {year}年: エラー {e}")
            continue

        for session in sessions[:MAX_SESSIONS_PER_MEMBER]:
            huid = session["huid"]
            if huid in seen_huid:
                continue
            seen_huid.add(huid)

            try:
                text = get_speech_text(session, name)
                if not text:
                    continue

                date = parse_date_from_title(session["title"])
                source_url = BASE_URL + "?" + session["raw_url"].split("?", 1)[1]

                all_speeches.append({
                    "date": date,
                    "content": text[:2000],  # 長すぎる場合は先頭2000字
                    "source": f"札幌市議会会議録 {session['title']}",
                    "sourceUrl": source_url,
                })
                print(f"      ✓ {session['title'][:40]} ({len(text)}字)")
            except Exception as e:
                print(f"      ✗ エラー: {e}")

        if len(all_speeches) >= MAX_SESSIONS_PER_MEMBER:
            break

    if not all_speeches:
        return None

    return {
        "memberId": member["id"],
        "memberName": name,
        "speeches": all_speeches,
        "fetchedAt": "2026-06-17",
    }


def main():
    with open(MEMBERS_FILE, encoding="utf-8") as f:
        members = json.load(f)

    # コマンドライン引数の処理
    target_name = None
    limit = None
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        if args[i] == "--limit" and i + 1 < len(args):
            limit = int(args[i + 1])
            i += 2
        elif not args[i].startswith("--"):
            target_name = args[i]
            i += 1
        else:
            i += 1

    if target_name:
        members = [m for m in members if target_name in m["name"].replace(" ", "")]
        if not members:
            print(f"議員 '{target_name}' が見つかりません")
            sys.exit(1)
    elif limit:
        members = members[:limit]

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    print(f"対象: {len(members)}名")

    success = 0
    for i, member in enumerate(members, 1):
        print(f"\n[{i}/{len(members)}] {member['name']}")
        try:
            result = process_member(member)
            if result:
                out_path = DATA_DIR / f"{member['id']}.json"
                with open(out_path, "w", encoding="utf-8") as f:
                    json.dump(result, f, ensure_ascii=False, indent=2)
                success += 1
                print(f"  → {len(result['speeches'])}件保存")
            else:
                print("  → 発言なし（スキップ）")
        except Exception as e:
            print(f"  → エラー: {e}")

    print(f"\n完了: {success}/{len(members)}名で発言データ取得")


if __name__ == "__main__":
    main()
