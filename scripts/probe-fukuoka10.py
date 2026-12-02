#!/usr/bin/env python3
"""デバッグ: SIDを追ってlist取得まで確認"""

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
    opener.addheaders = [("User-Agent", "Mozilla/5.0 (chiho-map research bot)")]
    return opener

def fetch(opener, url):
    with opener.open(urllib.request.Request(url), timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def post_to(opener, url, pairs):
    parts = "&".join(f"{urllib.parse.quote_plus(k)}={urllib.parse.quote_plus(str(v))}" for k, v in pairs)
    req = urllib.request.Request(url, data=parts.encode("utf-8"))
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def extract_sids(html):
    return list(dict.fromkeys(re.findall(r'/index\.php/([a-zA-Z0-9]{5,10})\?', html)))

def clean(html):
    t = re.sub(r'<script.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def main():
    opener = make_opener()

    # 1. Top page
    h, _ = fetch(opener, BASE + "/index.php/")
    sids = extract_sids(h)
    sid = sids[0]
    print(f"Top page SID: {sid}")
    time.sleep(0.6)

    # 2. GET search-speaker
    ss_url = f"{BASE}/index.php/{sid}?Template=search-speaker"
    ss_get, _ = fetch(opener, ss_url)
    sids2 = extract_sids(ss_get)
    print(f"After GET search-speaker, SIDs in links: {sids2[:3]}")
    # ページに出てくるSIDを使う
    active_sid = sids2[0] if sids2 else sid
    time.sleep(0.6)

    # 3. POST search-speaker with SpeakerName[]=6 (川上晋平)
    # active_sidを使う
    post_url = f"{BASE}/index.php/{active_sid}?Template=search-speaker"
    ss_r, ss_final = post_to(opener, post_url, [
        ("SpeakerName[]", "6"),
        ("Cabinet[]", "1,2"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ])
    post_sids = extract_sids(ss_r)
    print(f"\nPOST to: {post_url}")
    print(f"Final URL: {ss_final}")
    print(f"SIDs in response: {post_sids[:3]}")
    # doc_count (re.DOTALL で)
    hits = re.search(r'文書数.*?<td[^>]*>(\d[\d,]+)', ss_r, re.DOTALL)
    doc_count = int(hits.group(1).replace(',', '')) if hits else 0
    print(f"doc_count: {doc_count}")
    c = clean(ss_r)
    # ヒット件数が含まれているか
    print(f"Clean内容（先頭300）: {c[:300]}")
    time.sleep(0.6)

    # 4. すべてのSIDでlistを取得してみる
    for test_sid in (post_sids[:3] if post_sids else [active_sid]):
        list_url = f"{BASE}/index.php/{test_sid}?Template=list"
        try:
            list_h, list_final = fetch(opener, list_url)
        except Exception as e:
            print(f"  SID={test_sid} エラー: {e}")
            continue
        voice_ids = re.findall(r'VoiceID=(\d+)', list_h)
        doc_ids = re.findall(r'DocumentID=(\d+)', list_h)
        result_c = clean(list_h)
        print(f"\n--- SID={test_sid} →Template=list ---")
        print(f"  URL: {list_final}")
        print(f"  Size: {len(list_h)}")
        print(f"  VoiceID数: {len(voice_ids)}, DocumentID数: {len(doc_ids)}")
        print(f"  内容先頭: {result_c[:400]}")
        time.sleep(0.6)
        if voice_ids:
            print(f"  → 成功! VoiceIDs: {voice_ids[:5]}")
            # 発言テキストを1件取得
            dp_url = f"{BASE}/index.php/{test_sid}?Template=doc-page&VoiceID={voice_ids[0]}"
            dp, _ = fetch(opener, dp_url)
            m = re.search(r'<p class="page-text__text[^"]*">(.*?)</p>', dp, re.DOTALL)
            if m:
                text = re.sub(r'<br\s*/?>', '\n', m.group(1))
                text = re.sub(r'<[^>]+>', '', text).strip()
                text = re.sub(r'^◯\d+番[（(][^）)]+[）)]\s*(?:登壇\s*)?', '', text)
                print(f"  発言テキスト({len(text)}文字): {text[:300]}")
            break

if __name__ == "__main__":
    main()
