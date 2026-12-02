#!/usr/bin/env python3
"""デバッグ: search_by_speaker の動作確認"""

import json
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

def extract_sid(html):
    sids = list(dict.fromkeys(re.findall(r'/index\.php/([a-zA-Z0-9]{5,10})\?', html)))
    return sids[0] if sids else None

def main():
    opener = make_opener()

    # Step 1: トップページ
    html0, _ = fetch(opener, BASE + "/index.php/")
    sid0 = extract_sid(html0)
    print(f"Step1 SID: {sid0}")
    time.sleep(0.6)

    # Step 2: search-speaker をGETで取得（get_speaker_id_map相当）
    ss_get_url = f"{BASE}/index.php/{sid0}?Template=search-speaker"
    ss_get, _ = fetch(opener, ss_get_url)
    sid_after_get = extract_sid(ss_get)
    print(f"Step2 GET search-speaker, SID in links: {sid_after_get}")
    options_count = len(re.findall(r'<option[^>]+value=["\'](\d+)["\']', ss_get))
    print(f"  optionの数: {options_count}")
    time.sleep(0.6)

    # Step 3: search-speaker にPOST（SpeakerName[]=6）
    # sid0 を使うか sid_after_get を使うか両方試す
    for use_sid, label in [(sid0, "旧SID"), (sid_after_get, "新SID")]:
        if not use_sid:
            continue
        print(f"\n=== POST with {label} ({use_sid}) ===")
        ss_post_url = f"{BASE}/index.php/{use_sid}?Template=search-speaker"
        ss_r, ss_final = post_to(opener, ss_post_url, [
            ("SpeakerName[]", "6"),
            ("Cabinet[]", "1,2"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ])
        new_sid = extract_sid(ss_r)
        hits = re.search(r'文書数[^<]*?(\d[\d,]+)', ss_r)
        doc_count = int(hits.group(1).replace(',', '')) if hits else 0
        print(f"  final URL: {ss_final}")
        print(f"  new SID in links: {new_sid}")
        print(f"  doc_count: {doc_count}")

        # タイトルを確認
        title_m = re.search(r'<title>(.*?)</title>', ss_r)
        print(f"  title: {title_m.group(1) if title_m else '?'}")

        if new_sid and doc_count > 0:
            # リスト取得
            time.sleep(0.6)
            list_url = f"{BASE}/index.php/{new_sid}?Template=list"
            list_html, _ = fetch(opener, list_url)
            voice_ids = re.findall(r'VoiceID=(\d+)', list_html)
            print(f"  LIST VoiceID数: {len(voice_ids)}")
            # 最初のVoiceIDで発言取得
            if voice_ids:
                time.sleep(0.6)
                dp_url = f"{BASE}/index.php/{new_sid}?Template=doc-page&VoiceID={voice_ids[0]}"
                dp, _ = fetch(opener, dp_url)
                m = re.search(r'<p class="page-text__text[^"]*">(.*?)</p>', dp, re.DOTALL)
                if m:
                    text = re.sub(r'<br\s*/?>', '\n', m.group(1))
                    text = re.sub(r'<[^>]+>', '', text)
                    text = re.sub(r'[ \t　]+', ' ', text).strip()
                    text = re.sub(r'^◯\d+番[（(][^）)]+[）)]\s*(?:登壇\s*)?', '', text)
                    print(f"  発言テキスト ({len(text)}文字): {text[:200]}")
            break  # 成功したら終了
        time.sleep(0.6)

if __name__ == "__main__":
    main()
