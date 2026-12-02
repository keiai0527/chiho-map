#!/usr/bin/env python3
"""
福岡市議会 発言データ取得スクリプト
www.city.fukuoka.fukuoka.dbsr.jp から議員ごとの発言テキストを取得

使い方:
  python3 scripts/fetch-fukuoka-speeches.py              # 全議員
  python3 scripts/fetch-fukuoka-speeches.py 川上晋平     # 1名だけ
  python3 scripts/fetch-fukuoka-speeches.py --limit 5   # 先頭5名
  python3 scripts/fetch-fukuoka-speeches.py --dry-run   # 構造確認のみ

仕組み:
  1. search-speaker ページのoption値で議員IDを特定
  2. SpeakerName[]={ID} + Cabinet[]="1,2" で本会議発言を検索
  3. 結果リストから各ドキュメントの最初のVoiceIDを取得
  4. doc-page&VoiceID で全文取得
  5. data/speeches/fukuoka/{member_id}.json に保存
"""

import json
import re
import ssl
import sys
import time
import urllib.request
import urllib.parse
from pathlib import Path
from http.cookiejar import CookieJar

BASE = "https://www.city.fukuoka.fukuoka.dbsr.jp"
MAX_SPEECHES_PER_MEMBER = 10
MAX_CONTENT_LEN = 2000
SLEEP = 0.6

DATA_DIR = Path(__file__).parent.parent / "data" / "speeches" / "fukuoka"
MEMBERS_FILE = Path(__file__).parent.parent / "data" / "members" / "fukuoka.json"


def make_opener():
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    cj = CookieJar()
    opener = urllib.request.build_opener(
        urllib.request.HTTPSHandler(context=ctx),
        urllib.request.HTTPCookieProcessor(cj),
    )
    opener.addheaders = [
        ("User-Agent", "Mozilla/5.0 (chiho-map research bot)"),
        ("Accept", "text/html,application/xhtml+xml,*/*"),
    ]
    return opener


def fetch(opener, url):
    with opener.open(urllib.request.Request(url), timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()


def post_to(opener, url, pairs):
    parts = "&".join(
        f"{urllib.parse.quote_plus(k)}={urllib.parse.quote_plus(str(v))}"
        for k, v in pairs
    )
    req = urllib.request.Request(url, data=parts.encode("utf-8"))
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()


def extract_sid(html):
    sids = list(dict.fromkeys(re.findall(r'/index\.php/([a-zA-Z0-9]{5,10})\?', html)))
    return sids[0] if sids else None


def clean_text(html_text):
    t = re.sub(r'<br\s*/?>', '\n', html_text)
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'[ \t　]+', ' ', t)
    t = re.sub(r'\n{3,}', '\n\n', t)
    return t.strip()


def get_speaker_id_map(opener, sid):
    """search-speaker ページのoption値 → 議員名 のマップを返す"""
    url = f"{BASE}/index.php/{sid}?Template=search-speaker"
    html, _ = fetch(opener, url)
    options = re.findall(r'<option[^>]+value=["\'](\d+)["\'][^>]*>(.*?)</option>', html, re.DOTALL)
    result = {}
    for val, name in options:
        clean_name = re.sub(r'\s+', '', name.strip())
        result[clean_name] = val
    return result


def clean_member_name(name):
    return re.sub(r'[\s　　]+', '', name).strip()


def search_by_speaker(opener, sid0, speaker_id, cabinet="1,2"):
    """SpeakerName[]={speaker_id} で検索し、新セッションIDを返す"""
    ss_url = f"{BASE}/index.php/{sid0}?Template=search-speaker"
    ss_r, _ = post_to(opener, ss_url, [
        ("SpeakerName[]", str(speaker_id)),
        ("Cabinet[]", cabinet),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ])
    # レスポンス内のリンクから新セッションIDを取得
    sid1 = extract_sid(ss_r)
    # 文書数は <th>文書数</th><td>N</td> の形式なので re.DOTALL で取得
    hits = re.search(r'文書数.*?<td[^>]*>(\d[\d,]+)', ss_r, re.DOTALL)
    doc_count = int(hits.group(1).replace(',', '')) if hits else 0
    return sid1, doc_count


def parse_voice_entries_from_list(html):
    """
    result-doc ブロックから (date, doc_name, [voice_ids]) を抽出。
    「XX番（名前）」形式のVoiceIDのみを対象（議長・副議長の手続きは除外）。
    """
    entries = []
    parts = re.split(r'(?=<div class="result-doc">)', html)
    for part in parts[1:]:
        # 日付
        date_m = re.search(r'開催日：(\d{4}-\d{2}-\d{2})', part)
        if not date_m:
            continue
        date = date_m.group(1)

        # ドキュメント名
        name_m = re.search(r'class="result-title__name"[^>]*>(.*?)</a>', part, re.DOTALL)
        doc_name = re.sub(r'\s+', ' ', name_m.group(1).strip()) if name_m else ""

        # 「◯XX番（名前）」形式のVoiceIDのみ収集（◯議長・◯副議長は除外）
        # result-voice__name のリンクテキストで判定
        voice_pairs = re.findall(
            r'class="result-voice__name"[^>]*href="[^"]*VoiceID=(\d+)"[^>]*>(.*?)</a>',
            part, re.DOTALL
        )
        voice_ids = [
            vid for vid, vtxt in voice_pairs
            if re.search(r'◯\d+番', vtxt)  # 「◯28番（川上晋平）」形式のみ
        ]

        if voice_ids:
            entries.append({
                "date": date,
                "doc": doc_name,
                "voice_ids": voice_ids,
            })
    return entries


def fetch_voice_text(opener, sid, voice_id):
    """doc-page&VoiceID で1発言の全文を取得"""
    url = f"{BASE}/index.php/{sid}?Template=doc-page&VoiceID={voice_id}"
    html, _ = fetch(opener, url)
    # page-text__text textwrap からテキストを抽出
    m = re.search(r'<p class="page-text__text[^"]*">(.*?)</p>', html, re.DOTALL)
    if not m:
        return ""
    raw = m.group(1)
    text = clean_text(raw)
    # 先頭の「◯XX番（名前）登壇」などを除去
    text = re.sub(r'^◯\d+番[（(][^）)]+[）)]\s*(?:登壇\s*)?', '', text).strip()
    return text


def build_source_url(sid, voice_id):
    return f"{BASE}/index.php/{sid}?Template=doc-page&VoiceID={voice_id}"


def fetch_member_speeches(opener, member, speaker_id, sid0):
    """1名分の発言を取得して返す（ページネーション対応）"""
    name = member["name"]
    sid1, doc_count = search_by_speaker(opener, sid0, speaker_id)
    if not sid1 or doc_count == 0:
        print(f"  {name}: 発言なし (SpeakerID={speaker_id})")
        return [], sid1 or sid0

    time.sleep(SLEEP)

    speeches = []
    seen_dates = set()
    list_sid = sid1
    MAX_PAGES = 6

    for page in range(1, MAX_PAGES + 1):
        if len(speeches) >= MAX_SPEECHES_PER_MEMBER:
            break

        # リスト取得（ページネーション）
        page_param = f"&Page={page}" if page > 1 else ""
        list_url = f"{BASE}/index.php/{list_sid}?Template=list{page_param}"
        list_html, _ = fetch(opener, list_url)
        time.sleep(SLEEP)

        # ボイスエントリを解析
        entries = parse_voice_entries_from_list(list_html)
        if not entries:
            if page == 1:
                vid_count = len(re.findall(r'VoiceID=(\d+)', list_html))
                print(f"  {name}: エントリ解析失敗 (VoiceID数={vid_count})")
            break

        for entry in entries:
            if len(speeches) >= MAX_SPEECHES_PER_MEMBER:
                break
            if not entry["voice_ids"]:
                continue
            date = entry["date"]
            if date in seen_dates:
                continue  # 同じ日は1件だけ

            voice_id = entry["voice_ids"][0]
            text = fetch_voice_text(opener, list_sid, voice_id)
            time.sleep(SLEEP)

            if len(text) < 30:
                # テキストが短すぎ → 別のVoiceIDを試す
                for alt_vid in entry["voice_ids"][1:4]:
                    text = fetch_voice_text(opener, list_sid, alt_vid)
                    time.sleep(SLEEP * 0.5)
                    if len(text) >= 30:
                        voice_id = alt_vid
                        break

            if len(text) < 30:
                continue

            seen_dates.add(date)
            speeches.append({
                "date": date,
                "content": text[:MAX_CONTENT_LEN],
                "source": f"福岡市議会会議録 {entry['doc']}",
                "sourceUrl": build_source_url(list_sid, voice_id),
            })

        # 最後のページか確認（10件未満なら終わり）
        if len(entries) < 10:
            break

    return speeches, list_sid


def reset_session(opener):
    """新しいセッションIDを取得"""
    html, _ = fetch(opener, BASE + "/index.php/")
    return extract_sid(html)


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
        members = [m for m in members if clean_member_name(target_name) in clean_member_name(m["name"])]
        if not members:
            print(f"議員 '{target_name}' が見つかりません")
            sys.exit(1)
    elif limit:
        members = members[:limit]

    print(f"対象議員: {len(members)}名")

    opener = make_opener()

    print("セッション確立中...")
    sid = reset_session(opener)
    print(f"セッション: {sid}")
    time.sleep(SLEEP)

    print("議員名→SpeakerID マップ取得中...")
    speaker_map = get_speaker_id_map(opener, sid)
    print(f"オプション数: {len(speaker_map)}")
    time.sleep(SLEEP)

    if dry_run:
        print("[dry-run] APIは叩かず終了")
        for m in members[:5]:
            cn = clean_member_name(m["name"])
            sid_val = speaker_map.get(cn)
            print(f"  {m['name']} → SpeakerID={sid_val}")
        return

    DATA_DIR.mkdir(parents=True, exist_ok=True)

    success = 0
    no_match = 0
    no_speech = 0

    for idx, member in enumerate(members):
        mid = member["id"]
        mname = member["name"]
        cn = clean_member_name(mname)

        # Speaker IDを探す（完全一致 → なければ先頭3文字一致）
        speaker_id = speaker_map.get(cn)
        if not speaker_id:
            for key, val in speaker_map.items():
                if cn in key or key in cn:
                    speaker_id = val
                    print(f"  {mname}: 部分一致 '{key}' → ID={val}")
                    break
        if not speaker_id:
            print(f"  {mname}: SpeakerID未発見 → スキップ")
            no_match += 1
            continue

        # セッションが古くなったら更新（10名ごと）
        if idx > 0 and idx % 10 == 0:
            sid = reset_session(opener)
            time.sleep(SLEEP)

        print(f"[{idx+1}/{len(members)}] {mname} (SpeakerID={speaker_id})...")
        speeches, current_sid = fetch_member_speeches(opener, member, speaker_id, sid)
        sid = current_sid  # セッション更新

        if not speeches:
            print(f"  → 発言なし")
            no_speech += 1
            continue

        out_path = DATA_DIR / f"{mid}.json"
        result = {
            "memberId": mid,
            "memberName": cn,
            "speeches": speeches,
            "fetchedAt": "2026-06-17",
        }
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)

        success += 1
        print(f"  ✓ {len(speeches)}件保存")

    print(f"\n完了: {success}名成功 / {no_match}名ID未発見 / {no_speech}名発言なし")
    print(f"保存先: {DATA_DIR}")


if __name__ == "__main__":
    main()
