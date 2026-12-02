#!/usr/bin/env python3
"""
福岡市議会 dbsr.jp:
- SpeakerName[]=6 (川上晋平) で検索
- doc-one-frame VoiceID でテキスト取得
- list内テキスト直接抽出
"""

import re
import ssl
import time
import urllib.request
import urllib.parse
from http.cookiejar import CookieJar

BASE = "https://www.city.fukuoka.fukuoka.dbsr.jp"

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
    req = urllib.request.Request(url)
    with opener.open(req, timeout=30) as r:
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

def clean(html):
    t = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style[^>]*>.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'[ \t　]+', ' ', t).strip()

def main():
    opener = make_opener()

    # Step 1: トップページ → セッション取得
    html0, _ = fetch(opener, BASE + "/index.php/")
    sid0 = extract_sid(html0)
    print(f"初期SID: {sid0}")
    time.sleep(0.5)

    # Step 2: SpeakerName[]=6 (川上晋平) で発言者検索
    ss_url = f"{BASE}/index.php/{sid0}?Template=search-speaker"
    ss_r, _ = post_to(opener, ss_url, [
        ("SpeakerName[]", "6"),
        ("Cabinet[]", "1,2"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ])
    sid1 = extract_sid(ss_r)
    print(f"検索後SID: {sid1}")
    hits = re.search(r'文書数.*?(\d[\d,]+)', ss_r)
    if hits:
        print(f"文書数: {hits.group(1)}")
    time.sleep(0.5)

    # Step 3: リスト取得 (154KB)
    list_url = f"{BASE}/index.php/{sid1}?Template=list"
    list_html, _ = fetch(opener, list_url)
    print(f"Listサイズ: {len(list_html)}")

    # VoiceIDリストを抽出
    voice_ids = list(dict.fromkeys(re.findall(r'VoiceID=(\d+)', list_html)))
    doc_ids = list(dict.fromkeys(re.findall(r'DocumentID=(\d+)', list_html)))
    print(f"VoiceID数: {len(voice_ids)}, DocumentID数: {len(doc_ids)}")
    print(f"VoiceIDサンプル: {voice_ids[:5]}")
    time.sleep(0.5)

    # Step 4: list内から speech テキストを抽出してみる
    # 検索結果リスト内のテキストブロックを探す
    print(f"\n=== listの生HTML断片 (5000-10000文字) ===")
    print(list_html[5000:10000])

    time.sleep(0.5)

    # Step 5: VoiceID=140068 の doc-one-frame を取得
    if voice_ids:
        vid = voice_ids[0]
        print(f"\n=== doc-one-frame&VoiceID={vid} ===")
        frame_url = f"{BASE}/index.php/{sid1}?Template=doc-one-frame&VoiceType=onehit&VoiceID={vid}"
        frame_html, frame_final = fetch(opener, frame_url)
        print(f"URL: {frame_final}")
        print(f"サイズ: {len(frame_html)}")
        print(f"\n生HTML先頭3000文字:\n{frame_html[:3000]}")
        time.sleep(0.5)

        # クリーンテキスト
        fc = clean(frame_html)
        print(f"\nクリーンテキスト:\n{fc[:2000]}")

    time.sleep(0.5)

    # Step 6: DocumentID の frame を取得
    if doc_ids:
        did = doc_ids[0]
        print(f"\n=== doc-one-frame&DocumentID={did} ===")
        dframe_url = f"{BASE}/index.php/{sid1}?Template=doc-one-frame&VoiceType=onehit&DocumentID={did}"
        dframe_html, _ = fetch(opener, dframe_url)
        print(f"サイズ: {len(dframe_html)}")
        dc = clean(dframe_html)
        print(f"内容: {dc[:1000]}")

if __name__ == "__main__":
    main()
