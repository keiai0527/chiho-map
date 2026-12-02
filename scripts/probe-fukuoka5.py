#!/usr/bin/env python3
"""福岡市議会 dbsr.jp: Template=list で文書一覧取得"""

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
        ("Accept-Language", "ja,en;q=0.9"),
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
    encoded = parts.encode("utf-8")
    req = urllib.request.Request(url, data=encoded)
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def clean(html):
    t = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style[^>]*>.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def main():
    opener = make_opener()

    # Step 1: Load top page → get session ID and form action
    html, _ = fetch(opener, BASE + "/index.php/")
    sid_m = re.search(r'/index\.php/([a-zA-Z0-9]+)\?', html)
    sid = sid_m.group(1) if sid_m else None
    action_m = re.search(r'<form[^>]*action=["\']([^"\']+)', html)
    form_action = action_m.group(1) if action_m else None
    print(f"セッションID: {sid}")
    print(f"フォームaction: {form_action}")
    time.sleep(1)

    # Step 2: POST to the actual form action (Template=list) with search params
    if form_action:
        action_url = BASE + form_action if form_action.startswith("/") else form_action
        print(f"\n=== POST to {action_url} ===")
        pairs = [
            ("Phrase[]", "川上晋平"),
            ("Cabinet[]", "1,2"),
            ("PhraseConnection", "And"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
            ("QueryTitle", "初期画面からの検索"),
        ]
        list_html, list_url = post_to(opener, action_url, pairs)
        print(f"最終URL: {list_url}, Size: {len(list_html)}")
        doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', list_html)))
        print(f"DocID数: {len(doc_ids)}, サンプル: {doc_ids[:5]}")
        c = clean(list_html)
        print(f"内容: {c[:1000]}")
        time.sleep(1)

        if doc_ids:
            # Step 3: DocIDのvoicelist
            did = doc_ids[0]
            print(f"\n=== DocID={did} のvoicelist ===")
            vh, vurl = fetch(opener, f"{BASE}/index.php/{sid}?Template=doc-voice-list&DocID={did}")
            print(f"URL: {vurl}, Size: {len(vh)}")
            voice_ids = list(dict.fromkeys(re.findall(r'VoiceID=(\d+)', vh)))
            print(f"VoiceID数: {len(voice_ids)}, サンプル: {voice_ids[:5]}")
            vc = clean(vh)
            print(f"Voicelist: {vc[:1000]}")
            time.sleep(1)

            if voice_ids:
                # Step 4: VoiceIDのテキスト
                vid = voice_ids[0]
                print(f"\n=== VoiceID={vid} のdoc-voice ===")
                gh, gurl = fetch(opener, f"{BASE}/index.php/{sid}?Template=doc-voice&VoiceID={vid}")
                print(f"URL: {gurl}, Size: {len(gh)}")
                gc = clean(gh)
                print(f"Voice内容: {gc[:2000]}")
            else:
                # doc-page を試す
                print(f"\n=== DocID={did} page=1 ===")
                ph, purl = fetch(opener, f"{BASE}/index.php/{sid}?Template=doc-page&DocID={did}&Page=1")
                print(f"URL: {purl}, Size: {len(ph)}")
                pc = clean(ph)
                print(f"Page内容: {pc[:2000]}")
        else:
            print("\nDocIDなし → Template=list の実際のHTML構造確認:")
            print(list_html[:3000])

    time.sleep(1)

    # Step 3: search-speaker で SpeakerName[] を使う
    if sid:
        print(f"\n=== search-speaker: SpeakerName[]=川上晋平 ===")
        ss_url = f"{BASE}/index.php/{sid}?Template=search-speaker"
        # まずGETでフォームの構造を確認
        ss_html, _ = fetch(opener, ss_url)

        # SpeakerName[] の選択肢を確認
        options = re.findall(r'<option[^>]+value=["\']([^"\']*)["\'][^>]*>(.*?)</option>', ss_html, re.DOTALL)
        print(f"SpeakerName オプション数: {len(options)}")
        # 川上晋平を探す
        for v, t in options:
            if "川上" in t or "川上" in v:
                print(f"  川上: value={v!r}, text={t.strip()!r}")
        time.sleep(0.5)

        # SpeakerName[] = "川上晋平" でPOST
        ss_pairs = [
            ("SpeakerName[]", "川上晋平"),
            ("Cabinet[]", "1,2"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ]
        ss_r, ss_url2 = post_to(opener, ss_url, ss_pairs)
        print(f"POST後URL: {ss_url2}, Size: {len(ss_r)}")
        ss_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', ss_r)))
        print(f"DocID数: {len(ss_doc_ids)}")
        ss_c = clean(ss_r)
        print(f"内容: {ss_c[:500]}")
        time.sleep(1)

        if not ss_doc_ids:
            # search-speaker後に list テンプレートを取得
            print(f"\n=== search-speaker → GET list ===")
            list_url2 = f"{BASE}/index.php/{sid}?Template=list"
            l2, lu2 = fetch(opener, list_url2)
            print(f"URL: {lu2}, Size: {len(l2)}")
            l2_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', l2)))
            print(f"DocID数: {len(l2_ids)}")
            l2c = clean(l2)
            print(f"内容: {l2c[:1000]}")

if __name__ == "__main__":
    main()
