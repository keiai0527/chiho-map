#!/usr/bin/env python3
"""
名古屋市議会 発言データ取得スクリプト
ssp.kaigiroku.net/tenant/nagoya から議員ごとの発言テキストを取得

使い方:
  python3 scripts/fetch-nagoya-speeches.py              # 全議員
  python3 scripts/fetch-nagoya-speeches.py 赤松哲次     # 1名だけテスト
  python3 scripts/fetch-nagoya-speeches.py --limit 5   # 先頭5名だけ
  python3 scripts/fetch-nagoya-speeches.py --dry-run   # APIを叩かず構造確認

仕組み:
  - ssp.kaigiroku.net の REST API (POST / JSON) を使用
  - 2024-2025年の全議会の議事録を取得し、発言者名パターンで議員発言を抽出
  - 本会議: ◆（名前君）形式、委員会: ◆名前委員 形式の両方に対応
  - 1回の API コール結果から全議員分を一括収集（効率重視）
"""

import json
import re
import sys
import time
import urllib.request
import urllib.parse
from pathlib import Path

BASE_URL = "https://ssp.kaigiroku.net/dnp/search"
TENANT_ID = 207
TARGET_YEARS = ["2025", "2024"]
MAX_SPEECHES_PER_MEMBER = 15  # 1議員あたりの最大発言件数
MAX_CONTENT_LEN = 2000        # 1発言の最大文字数
SLEEP_BETWEEN_REQUESTS = 1.0  # サーバー負荷配慮

DATA_DIR = Path(__file__).parent.parent / "data" / "speeches" / "nagoya"
MEMBERS_FILE = Path(__file__).parent.parent / "data" / "members" / "nagoya.json"


def post_api(endpoint: str, data: dict) -> dict:
    """kaigiroku.net API に POST して JSON を返す"""
    url = f"{BASE_URL}/{endpoint}"
    encoded = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(url, data=encoded, headers={
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 (chiho-map research bot)",
    })
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def clean_name(name: str) -> str:
    return name.replace(" ", "").replace("　", "").replace("　", "")


def build_name_lookups(members: list) -> tuple:
    """
    名前→member_id の2種類のマップを返す:
    1. full_name_map: 正規化フルネーム → member_id (本会議用)
    2. surname_map: 名字 → [member_id, ...] (委員会用・名字一致)
    """
    full_name_map = {}
    surname_map = {}
    for m in members:
        cname = clean_name(m["name"])
        full_name_map[cname] = m["id"]
        # 名字（最初の文字〜スペースまで）を抽出
        # 例: 赤松哲次 → 赤松, さわだ晃一 → さわだ
        surname = cname[:2] if len(cname) >= 2 else cname
        # もう少し長く取る: 漢字2〜3文字の名字が多い
        for length in [3, 2]:
            s = cname[:length]
            if s not in surname_map:
                surname_map[s] = []
            if m["id"] not in surname_map[s]:
                surname_map[s].append(m["id"])
    return full_name_map, surname_map


def extract_councils(target_years: list) -> list:
    """2024-2025年の全議会リストを取得"""
    resp = post_api("councils/index", {"tenant_id": TENANT_ID})
    councils = resp.get("councils", [])
    view_years = councils[0].get("view_years", []) if councils else []

    result = []
    for vy in view_years:
        if vy.get("view_year") not in target_years:
            continue
        for ct in vy.get("council_type", []):
            for c in ct.get("councils", []):
                result.append({
                    "council_id": c["council_id"],
                    "name": c["name"],
                    "year": vy["view_year"],
                })
    return result


def get_schedules(council_id: int) -> list:
    """議会のスケジュール一覧を取得（index除く）"""
    resp = post_api("minutes/get_schedule", {"tenant_id": TENANT_ID, "council_id": council_id})
    # schedule_id=1 は目次なのでスキップ
    return [s for s in resp.get("council_schedules", []) if s.get("schedule_id", 0) > 1]


def get_minutes(council_id: int, schedule_id: int) -> list:
    """指定スケジュールの全発言を取得"""
    resp = post_api("minutes/get_minute", {
        "tenant_id": TENANT_ID,
        "council_id": council_id,
        "schedule_id": schedule_id,
    })
    return resp.get("tenant_minutes", [])


def parse_speaker_name(body_text: str):
    """
    発言本文から発言者名を抽出。(extracted_name, is_full_name) を返す。
    - 本会議: ◆（名前君）→ (フルネーム, True)
    - 委員会: ◆名前委員 → (名前プレフィックス, False)
    is_full_name=False の場合は surname_map でマッチする
    """
    text = body_text.strip()
    # パターン1: 本会議 ◆（田中太郎君）
    m = re.match(r'^◆[（(]([^）)君さ]+?)(?:君|さん)?[）)]', text)
    if m:
        return clean_name(m.group(1)), True
    # パターン2: 委員会 ◆田中委員 or ◆田中委員長（名前は最大10文字）
    m = re.match(r'^◆([^（(委員長\s　◆◎○]{1,10})(?:委員長?|議員)', text)
    if m:
        return clean_name(m.group(1)), False
    return "", False


def resolve_speaker(speaker_str: str, is_full: bool, full_name_map: dict, surname_map: dict):
    """抽出した発言者名を member_id に解決する。見つからなければ None"""
    if not speaker_str:
        return None
    if is_full:
        return full_name_map.get(speaker_str)
    # 委員会: 名字プレフィックスで検索（ユニークな場合のみ採用）
    for length in [len(speaker_str), 3, 2]:
        prefix = speaker_str[:length]
        candidates = surname_map.get(prefix, [])
        if len(candidates) == 1:
            return candidates[0]
    return None


def parse_date(council_name: str, schedule_name: str) -> str:
    """議会名・スケジュール名から日付を推定"""
    # スケジュール名: 「11月17日－22号」
    date_m = re.search(r'(\d+)月(\d+)日', schedule_name)
    if date_m:
        month = int(date_m.group(1))
        day = int(date_m.group(2))
        # 議会名から年を取得: 令和　７年 → 2025
        year_m = re.search(r'令和[　\s]*(\d+)年', council_name)
        if year_m:
            western_year = 2018 + int(year_m.group(1))
            return f"{western_year}-{month:02d}-{day:02d}"
    # 年だけ取得できる場合
    year_m = re.search(r'令和[　\s]*(\d+)年', council_name)
    if year_m:
        return str(2018 + int(year_m.group(1)))
    return "不明"


def build_source_url(council_id: int, schedule_id: int) -> str:
    return f"https://ssp.kaigiroku.net/tenant/nagoya/SpMinuteView.html?council_id={council_id}&schedule_id={schedule_id}&minute_id=1"


def main():
    dry_run = "--dry-run" in sys.argv
    target_name = None
    limit = None
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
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

    with open(MEMBERS_FILE, encoding="utf-8") as f:
        members = json.load(f)

    if target_name:
        members = [m for m in members if clean_name(target_name) in clean_name(m["name"])]
        if not members:
            print(f"議員 '{target_name}' が見つかりません")
            sys.exit(1)
    elif limit:
        members = members[:limit]

    full_name_map, surname_map = build_name_lookups(members)
    print(f"対象議員: {len(members)}名")

    # 全発言を格納: {member_id: [speech_dict, ...]}
    speeches_by_member = {m["id"]: [] for m in members}

    if dry_run:
        print("[dry-run] APIは叩かず終了")
        return

    # 2024-2025年の全議会取得
    print("議会一覧を取得中...")
    councils = extract_councils(TARGET_YEARS)
    print(f"対象議会: {len(councils)}件")
    time.sleep(SLEEP_BETWEEN_REQUESTS)

    total_schedules = 0
    total_minutes = 0

    for ci, council in enumerate(councils, 1):
        council_id = council["council_id"]
        council_name = council["name"]
        print(f"\n[{ci}/{len(councils)}] {council_name} (council_id={council_id})")

        try:
            schedules = get_schedules(council_id)
            time.sleep(SLEEP_BETWEEN_REQUESTS)
        except Exception as e:
            print(f"  scheduleエラー: {e}")
            continue

        print(f"  schedules: {len(schedules)}件")

        for si, schedule in enumerate(schedules):
            schedule_id = schedule.get("schedule_id")
            schedule_name = schedule.get("name", "")
            date = parse_date(council_name, schedule_name)
            source_url = build_source_url(council_id, schedule_id)

            try:
                minutes = get_minutes(council_id, schedule_id)
                time.sleep(SLEEP_BETWEEN_REQUESTS)
            except Exception as e:
                print(f"    minuteエラー(schedule_id={schedule_id}): {e}")
                continue

            total_schedules += 1
            total_minutes += len(minutes)

            # ◆質問（minute_type_code=5）のみ対象（市議会議員の発言）
            member_minutes = [m for m in minutes if m.get("minute_type_code") == 5]

            for minute in member_minutes:
                body_html = minute.get("body", "")
                body_text = re.sub(r"<[^>]+>", "", body_html)
                body_text = re.sub(r"\s+", " ", body_text).strip()

                speaker_str, is_full = parse_speaker_name(body_text)
                member_id = resolve_speaker(speaker_str, is_full, full_name_map, surname_map)
                if not member_id:
                    continue

                speeches = speeches_by_member.get(member_id)
                if speeches is None:
                    continue

                if len(speeches) >= MAX_SPEECHES_PER_MEMBER:
                    continue

                # 発言内容から発言者プレフィックスを除去
                content = re.sub(r'^◆[（(][^）)]+(?:君|さん)?[）)]\s*', '', body_text)
                content = re.sub(r'^◆[^（(委\s　]{1,10}(?:委員長?|議員)\s*', '', content)
                if len(content) < 30:
                    continue

                speeches.append({
                    "date": date,
                    "content": content[:MAX_CONTENT_LEN],
                    "source": f"名古屋市会会議録 {council_name} {schedule_name}",
                    "sourceUrl": source_url,
                })

        hits = sum(1 for sid, ss in speeches_by_member.items() if ss)
        print(f"  累計: {hits}名で発言収集済み")

    # 結果をファイルに保存
    print(f"\n=== 集計 ===")
    print(f"スキャンしたschedule数: {total_schedules}")
    print(f"スキャンしたminute数: {total_minutes}")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    success = 0
    for m in members:
        mid = m["id"]
        speeches = speeches_by_member[mid]
        if not speeches:
            print(f"  → 発言なし: {m['name']}")
            continue
        out_path = DATA_DIR / f"{mid}.json"
        result = {
            "memberId": mid,
            "memberName": clean_name(m["name"]),
            "speeches": speeches,
            "fetchedAt": "2026-06-17",
        }
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
        success += 1
        print(f"  ✓ {m['name']}: {len(speeches)}件")

    print(f"\n完了: {success}/{len(members)}名で発言データ取得")


if __name__ == "__main__":
    main()
