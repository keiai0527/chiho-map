#!/usr/bin/env python3
"""福岡市議会 dbsr.jp 正しい検索フロー確認"""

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
        ("Referer", BASE + "/index.php/"),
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
    req.add_header("Referer", BASE + "/index.php/")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def clean(html):
    t = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style[^>]*>.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def main():
    opener = make_opener()

    # Step 1: Load top page (establishes session cookie)
    print("=== Step1: トップページロード ===")
    html, url1 = fetch(opener, BASE + "/index.php/")
    print(f"URL: {url1}, Size: {len(html)}")

    # セッションIDをリンクから取得
    sid_m = re.search(r'/index\.php/([a-zA-Z0-9]+)\?', html)
    sid = sid_m.group(1) if sid_m else "?"
    print(f"セッションID（リンクから）: {sid}")

    # フォームのaction属性
    form_action = re.search(r'<form[^>]*action=["\']([^"\']+)', html)
    print(f"フォームaction: {form_action.group(1) if form_action else '(なし=現在URL)'}")

    time.sleep(1)

    # Step 2: ルートURLにPOST（actionなしはページ自身に送信）
    print("\n=== Step2: POST to /index.php/ ===")
    pairs = [
        ("Phrase[]", "川上晋平"),
        ("Cabinet[]", "1,2"),
        ("PhraseConnection", "And"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
        ("QueryTitle", "初期画面からの検索"),
    ]
    html2, url2 = post_to(opener, BASE + "/index.php/", pairs)
    print(f"最終URL: {url2}, Size: {len(html2)}")
    doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html2)))
    print(f"DocID数: {len(doc_ids)}")
    c = clean(html2)
    print(f"内容: {c[:500]}")
    time.sleep(1)

    # Step 3: セッションURLにPOST
    if sid != "?":
        print(f"\n=== Step3: POST to /index.php/{sid} ===")
        html3, url3 = post_to(opener, f"{BASE}/index.php/{sid}", pairs)
        print(f"最終URL: {url3}, Size: {len(html3)}")
        doc_ids3 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html3)))
        print(f"DocID数: {len(doc_ids3)}")
        c3 = clean(html3)
        print(f"内容: {c3[:500]}")
        time.sleep(1)

    # Step 4: search-phraseページをGETしてからPOST
    print(f"\n=== Step4: GET search-phrase → POST ===")
    if sid != "?":
        sp_url = f"{BASE}/index.php/{sid}?Template=search-phrase"
        sp_html, sp_final = fetch(opener, sp_url)
        print(f"GET {sp_url}: {sp_final}, {len(sp_html)} bytes")

        # フォーム構造確認
        forms = re.findall(r'<form[^>]*>(.*?)</form>', sp_html, re.DOTALL)
        print(f"フォーム数: {len(forms)}")
        for form in forms:
            action = re.search(r'action=["\']([^"\']+)', form)
            print(f"  action: {action.group(1) if action else '(なし)'}")
            inputs = re.findall(r'<input[^>]+>', form)
            for inp in inputs:
                n = re.search(r'name=["\']([^"\']+)', inp)
                v = re.search(r'value=["\']([^"\']*)', inp)
                if n:
                    print(f"    {n.group(1)} = {v.group(1) if v else '?'}")

        time.sleep(1)

        # search-phrase のフォームactionに POST
        # もしactionが明示的ならそこに、なければ sp_url に
        search_post_url = sp_url
        sp_pairs = [
            ("Phrase[]", "川上晋平"),
            ("Cabinet[]", "1,2"),
            ("PhraseConnection", "And"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ]
        sp_result, sp_res_url = post_to(opener, search_post_url, sp_pairs)
        print(f"\nPOST後URL: {sp_res_url}, Size: {len(sp_result)}")
        sp_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', sp_result)))
        print(f"DocID数: {len(sp_doc_ids)}")
        c4 = clean(sp_result)
        print(f"内容: {c4[:1000]}")
        time.sleep(1)

        # もし結果なし、sessionIDなしのsearch-phraseに試す
        if not sp_doc_ids:
            print("\n=== Step4b: POST to /index.php/?Template=search-phrase ===")
            sp_result2, sp_res_url2 = post_to(
                opener,
                BASE + "/index.php/?Template=search-phrase",
                sp_pairs
            )
            print(f"URL: {sp_res_url2}, Size: {len(sp_result2)}")
            sp_doc_ids2 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', sp_result2)))
            print(f"DocID数: {len(sp_doc_ids2)}")
            c4b = clean(sp_result2)
            print(f"内容: {c4b[:500]}")

    # Step 5: search-speakerのフォーム構造確認
    print(f"\n=== Step5: search-speaker フォーム詳細 ===")
    if sid != "?":
        ss_url = f"{BASE}/index.php/{sid}?Template=search-speaker"
        ss_html, _ = fetch(opener, ss_url)
        forms = re.findall(r'<form[^>]*>(.*?)</form>', ss_html, re.DOTALL)
        for form in forms:
            action = re.search(r'action=["\']([^"\']+)', form)
            print(f"action: {action.group(1) if action else '(なし)'}")
            inputs = re.findall(r'<input[^>]+>', form)
            selects = re.findall(r'<select[^>]+name=["\']([^"\']+)', form)
            for inp in inputs:
                n = re.search(r'name=["\']([^"\']+)', inp)
                v = re.search(r'value=["\']([^"\']*)', inp)
                itype = re.search(r'type=["\']([^"\']+)', inp)
                if n:
                    print(f"  {n.group(1)} = {v.group(1) if v else '?'} [{itype.group(1) if itype else 'text'}]")
            for s in selects:
                print(f"  select: {s}")
        time.sleep(1)

        # search-speakerにPOST（SpeakerIDで）
        print("\n=== Step5b: POST speaker search (SpeakerID=6) ===")
        for sp_key in ["SpeakerID", "PersonID", "VoicePersonID"]:
            sp_pairs2 = [
                (sp_key, "6"),
                ("Cabinet[]", "1,2"),
                ("QueryType", "New"),
                ("ListOrder", "Desc"),
            ]
            sp_r2, sp_u2 = post_to(opener, ss_url, sp_pairs2)
            sp_d2 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', sp_r2)))
            print(f"  key={sp_key}: DocID={len(sp_d2)}, url={sp_u2[:80]}")
            if sp_d2:
                c5 = clean(sp_r2)
                print(f"  内容: {c5[:300]}")
                break
            time.sleep(0.5)

if __name__ == "__main__":
    main()
