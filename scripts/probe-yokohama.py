#!/usr/bin/env python3
"""横浜市議会 dbsr.jp 構造確認"""

import re
import ssl
import time
import urllib.request
import urllib.parse
from http.cookiejar import CookieJar

BASE = "https://gikai-yokohamashi.dbsr.jp"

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

    # 1. トップページ
    print("=== トップページ ===")
    try:
        h, final = fetch(opener, BASE + "/index.php/")
    except Exception as e:
        print(f"エラー: {e}")
        # /index.php/ が無い場合
        h, final = fetch(opener, BASE + "/")
    print(f"最終URL: {final}")
    print(f"サイズ: {len(h)}")
    sids = extract_sids(h)
    print(f"SIDs: {sids[:3]}")

    # フォームaction
    action = re.search(r'<form[^>]*action=["\']([^"\']+)', h)
    print(f"action: {action.group(1) if action else '(なし)'}")

    # タイトル
    title = re.search(r'<title>(.*?)</title>', h)
    print(f"title: {title.group(1) if title else '?'}")

    # links
    links = re.findall(r'href=["\']([^"\']+)', h)[:15]
    for l in links:
        if 'index.php' in l:
            print(f"  link: {l}")

    c = clean(h)
    print(f"\n内容先頭: {c[:500]}")

    if not sids:
        print("SIDなし - URLを変えて試す")
        return

    sid = sids[0]
    time.sleep(0.5)

    # 2. search-speaker
    print(f"\n=== search-speaker ===")
    ss_url = f"{BASE}/index.php/{sid}?Template=search-speaker"
    try:
        ss, _ = fetch(opener, ss_url)
        opts = re.findall(r'<option[^>]+value=["\'](\d+)["\'][^>]*>(.*?)</option>', ss, re.DOTALL)
        print(f"SpeakerName オプション数: {len(opts)}")
        for v, t in opts[:10]:
            name = re.sub(r'\s+', '', t.strip())
            print(f"  value={v}: {name}")
    except Exception as e:
        print(f"エラー: {e}")
    time.sleep(0.5)

    # 3. Cabinet[] 値を確認
    print(f"\n=== トップページフォーム Cabinet[] 値 ===")
    cabinets = re.findall(r'Cabinet\[\][^>]*value=["\']([^"\']+)', h)
    if not cabinets:
        cabinets = re.findall(r'<input[^>]+Cabinet[^>]+value=["\']([^"\']+)', h)
    for c_val in cabinets:
        print(f"  Cabinet[]: {c_val}")

    # 4. テスト検索 (最初のSpeaker)
    if opts:
        first_id = opts[0][0]
        first_name = re.sub(r'\s+', '', opts[0][1].strip())
        print(f"\n=== テスト: SpeakerName[]={first_id} ({first_name}) ===")
        action_url = action.group(1) if action else f"{BASE}/index.php/{sid}?Template=list"
        if action_url.startswith("/"):
            action_url = BASE + action_url
        ss_post, ss_final = post_to(opener, f"{BASE}/index.php/{sid}?Template=search-speaker", [
            ("SpeakerName[]", first_id),
            ("Cabinet[]", cabinets[0] if cabinets else "1,2"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ])
        new_sids = extract_sids(ss_post)
        hits = re.search(r'文書数.*?<td[^>]*>(\d[\d,]+)', ss_post, re.DOTALL)
        doc_count = int(hits.group(1).replace(',', '')) if hits else 0
        print(f"doc_count: {doc_count}, new SIDs: {new_sids[:3]}")

        if new_sids and doc_count > 0:
            time.sleep(0.5)
            list_url = f"{BASE}/index.php/{new_sids[0]}?Template=list"
            list_h, _ = fetch(opener, list_url)
            vids = re.findall(r'VoiceID=(\d+)', list_h)
            print(f"VoiceID数: {len(vids)}, サンプル: {vids[:3]}")
            if vids:
                time.sleep(0.5)
                dp_url = f"{BASE}/index.php/{new_sids[0]}?Template=doc-page&VoiceID={vids[0]}"
                dp, _ = fetch(opener, dp_url)
                m = re.search(r'<p class="page-text__text[^"]*">(.*?)</p>', dp, re.DOTALL)
                if m:
                    text = re.sub(r'<br\s*/?>', '\n', m.group(1))
                    text = re.sub(r'<[^>]+>', '', text).strip()
                    text = re.sub(r'^◯\d+番[（(][^）)]+[）)]\s*(?:登壇\s*)?', '', text)
                    print(f"発言テキスト({len(text)}文字): {text[:200]}")

if __name__ == "__main__":
    main()
