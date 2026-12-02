#!/usr/bin/env python3
"""
発言データを議員JSONに統合するスクリプト

data/speeches/sapporo/ 以下の発言データを読み込み、
data/members/sapporo.json の notableQuotes フィールドに追加する。

使い方:
  python3 scripts/integrate-speeches-to-members.py              # 全議員
  python3 scripts/integrate-speeches-to-members.py 池田由美     # 1名だけ
  python3 scripts/integrate-speeches-to-members.py --dry-run    # 変更内容を表示するだけ

方針:
  - 1議員あたり最大 MAX_QUOTES 件（新しい順）
  - 1発言は先頭 MAX_CONTENT_LEN 字まで（長いテキストを省略）
  - 既存の notableQuotes（手動入力分）は先頭に保持し、会議録取得分を後ろに追記
  - 会議録取得分は source に "札幌市議会会議録" を含む = 重複検知キー
  - 冪等性あり: 同じスクリプトを2回実行しても重複しない
"""

import json
import sys
from pathlib import Path

MAX_QUOTES = 10       # 1議員あたりの最大件数（会議録取得分）
MAX_CONTENT_LEN = 600 # 1発言の最大文字数

SPEECHES_DIR = Path(__file__).parent.parent / "data" / "speeches" / "sapporo"
MEMBERS_FILE = Path(__file__).parent.parent / "data" / "members" / "sapporo.json"

COUNCIL_SOURCE_MARKER = "札幌市議会会議録"  # 会議録取得分の判定キー


def content_excerpt(text: str) -> str:
    """テキストを表示用に省略する"""
    text = text.strip()
    if len(text) <= MAX_CONTENT_LEN:
        return text
    # 文末の区切りが良いところで切る
    cutoff = text[:MAX_CONTENT_LEN].rfind("。")
    if cutoff < MAX_CONTENT_LEN // 2:
        cutoff = MAX_CONTENT_LEN
    return text[: cutoff + 1] + "…"


def speech_to_notable_quote(speech: dict) -> dict:
    """スクレイピングした発言データを NotableQuote 形式に変換"""
    return {
        "date": speech["date"],
        "content": content_excerpt(speech["content"]),
        "source": speech["source"],
        "sourceUrl": speech["sourceUrl"],
    }


def integrate(member: dict, speech_file: Path, dry_run: bool) -> tuple[dict, int]:
    """1議員の発言データを統合する。(更新後member, 追加件数) を返す"""
    with open(speech_file, encoding="utf-8") as f:
        data = json.load(f)

    speeches = data.get("speeches", [])
    if not speeches:
        return member, 0

    # 既存の notableQuotes から会議録取得分を除去（再実行時の重複防止）
    existing = member.get("notableQuotes") or []
    manual = [q for q in existing if COUNCIL_SOURCE_MARKER not in q.get("source", "")]

    # 新しい発言を変換（新しい順・上限件数まで）
    new_quotes = [speech_to_notable_quote(s) for s in speeches[:MAX_QUOTES]]

    # 手動入力分を先頭に、会議録分を後ろに結合
    merged = manual + new_quotes

    updated = dict(member)
    updated["notableQuotes"] = merged

    added = len(new_quotes)

    if dry_run:
        print(f"  [dry-run] {member['name']}: 会議録 {added}件 追加予定")
        for q in new_quotes[:3]:
            print(f"    - {q['date']} {q['source'][:40]}")
        if added > 3:
            print(f"    ... 他 {added - 3}件")

    return updated, added


def main():
    dry_run = "--dry-run" in sys.argv
    target_name = next(
        (a for a in sys.argv[1:] if not a.startswith("--")), None
    )

    with open(MEMBERS_FILE, encoding="utf-8") as f:
        members = json.load(f)

    if target_name:
        target_ids = {m["id"] for m in members if target_name in m["name"].replace(" ", "")}
        if not target_ids:
            print(f"議員 '{target_name}' が見つかりません")
            sys.exit(1)
    else:
        target_ids = None

    speech_files = {f.stem: f for f in SPEECHES_DIR.glob("*.json")}
    print(f"発言ファイル数: {len(speech_files)}")

    updated_members = []
    total_added = 0
    total_updated = 0

    for member in members:
        mid = member["id"]
        if target_ids and mid not in target_ids:
            updated_members.append(member)
            continue

        if mid not in speech_files:
            updated_members.append(member)
            continue

        updated, added = integrate(member, speech_files[mid], dry_run)
        updated_members.append(updated)
        if added > 0:
            total_added += added
            total_updated += 1
            if not dry_run:
                print(f"  ✓ {member['name']}: {added}件追加")

    if dry_run:
        print(f"\n[dry-run] {total_updated}名 / 合計 {total_added}件 を追加予定")
        return

    # 書き戻し
    with open(MEMBERS_FILE, "w", encoding="utf-8") as f:
        json.dump(updated_members, f, ensure_ascii=False, indent=2)

    print(f"\n完了: {total_updated}名 / 合計 {total_added}件の会議録発言を統合しました")
    print(f"保存先: {MEMBERS_FILE}")


if __name__ == "__main__":
    main()
