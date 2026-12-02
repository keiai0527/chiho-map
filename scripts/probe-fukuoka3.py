#!/usr/bin/env python3
"""福岡市議会 dbsr.jp 実検索テスト"""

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
    opener.addheaders = [
        ("User-Agent", "Mozilla/5.0 (chiho-map research bot)"),
        ("Accept", "text/html,application/xhtml+xml,*/*"),
        ("Accept-Language", "ja,en;q=0.9"),
    ]
    return opener

def fetch(opener, url):
    with opener.open(urllib.request.Request(url), timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def post_form(opener, url, data):
    # multipart-style: Phrase[] and Cabinet[] need to be repeated
    parts = []
    for k, v in data:
        parts.append(f"{urllib.parse.quote(k)}={urllib.parse.quote(str(v))}")
    encoded = "&".join(parts).encode("utf-8")
    req = urllib.request.Request(url, data=encoded)
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def clean(html):
    t = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style[^>]*>.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def get_session(opener):
    html, _ = fetch(opener, BASE + "/index.php/")
    m = re.search(r'/index\.php/([a-zA-Z0-9]+)\?', html)
    if not m:
        raise RuntimeError("セッションIDなし")
    return m.group(1)

def main():
    opener = make_opener()
    sid = get_session(opener)
    print(f"セッションID: {sid}")
    base_url = f"{BASE}/index.php/{sid}"
    time.sleep(1)

    # ステップ1: Phrase[] で検索（POST）
    print("\n=== POST: Phrase[]=川上晋平, Cabinet[]=1,2 ===")
    data = [
        ("Phrase[]", "川上晋平"),
        ("Cabinet[]", "1,2"),
        ("PhraseConnection", "And"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
        ("QueryTitle", "初期画面からの検索"),
    ]
    html, final_url = post_form(opener, base_url, data)
    print(f"最終URL: {final_url}")
    print(f"サイズ: {len(html)}")

    doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html)))
    print(f"DocID数: {len(doc_ids)}")
    print(f"DocIDs: {doc_ids[:10]}")

    hit = re.search(r'(\d+)\s*[件ヒット]', html)
    if hit:
        print(f"ヒット: {hit.group(0)}")

    c = clean(html)
    print(f"内容先頭: {c[:1000]}")

    time.sleep(1)

    if not doc_ids:
        # 別の Cabinet[] 値を試す
        print("\n=== Cabinet[]=1 単体で試す ===")
        data2 = [
            ("Phrase[]", "川上晋平"),
            ("Cabinet[]", "1"),
            ("PhraseConnection", "And"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ]
        html2, final2 = post_form(opener, base_url, data2)
        doc_ids2 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html2)))
        print(f"DocID数: {len(doc_ids2)}, URL={final2}")
        c2 = clean(html2)
        print(f"内容: {c2[:500]}")
        time.sleep(1)

        print("\n=== Cabinet[]なし（全議会）で試す ===")
        data3 = [
            ("Phrase[]", "川上晋平"),
            ("PhraseConnection", "And"),
            ("QueryType", "New"),
            ("ListOrder", "Desc"),
        ]
        html3, final3 = post_form(opener, base_url, data3)
        doc_ids3 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html3)))
        print(f"DocID数: {len(doc_ids3)}, URL={final3}")
        c3 = clean(html3)
        print(f"内容: {c3[:500]}")
        doc_ids = doc_ids3
        time.sleep(1)

    if not doc_ids:
        # search-phrase テンプレートの構造を確認
        print("\n=== search-phrase テンプレート確認 ===")
        ph, _ = fetch(opener, base_url + "?Template=search-phrase")
        # フォームを抽出
        forms = re.findall(r'<form[^>]*>(.*?)</form>', ph, re.DOTALL)
        print(f"フォーム数: {len(forms)}")
        for i, form in enumerate(forms):
            print(f"\n[フォーム{i}]")
            inputs = re.findall(r'<input[^>]+>', form)
            for inp in inputs:
                name = re.search(r'name=["\']([^"\']+)', inp)
                val = re.search(r'value=["\']([^"\']*)', inp)
                itype = re.search(r'type=["\']([^"\']+)', inp)
                if name:
                    print(f"  {name.group(1)} = {val.group(1) if val else '?'} [{itype.group(1) if itype else 'text'}]")
        return

    # ステップ2: 最初のDocIDのvoicelist
    did = doc_ids[0]
    print(f"\n=== DocID={did} のvoicelist ===")
    vh, vurl = fetch(opener, f"{base_url}?Template=doc-voice-list&DocID={did}")
    print(f"サイズ: {len(vh)}, URL: {vurl}")
    voice_ids = list(dict.fromkeys(re.findall(r'VoiceID=(\d+)', vh)))
    print(f"VoiceID数: {len(voice_ids)}")
    vc = clean(vh)
    print(f"Voicelist内容: {vc[:1000]}")

    time.sleep(1)

    # ステップ3: doc-page
    print(f"\n=== DocID={did} page=1 ===")
    ph, purl = fetch(opener, f"{base_url}?Template=doc-page&DocID={did}&Page=1")
    print(f"サイズ: {len(ph)}, URL: {purl}")
    pc = clean(ph)
    print(f"Page内容: {pc[:2000]}")

    time.sleep(1)

    # ステップ4: 全docIDのタイプを確認
    print(f"\n=== 全{len(doc_ids)}件のDocタイトル確認 ===")
    # HTMLから日付・タイトル・種別を探す
    rows = re.findall(r'<tr[^>]*>(.*?)</tr>', html, re.DOTALL)
    print(f"行数: {len(rows)}")
    for row in rows[:20]:
        rc = clean(row)
        if rc.strip():
            print(f"  {rc[:100]}")

    # ステップ5: search-speaker でSpeakerID=6を使った検索
    print(f"\n=== SpeakerID=6 (川上晋平) 検索 ===")
    sp_data = [
        ("SpeakerID", "6"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ]
    sph, spurl = post_form(opener, base_url, sp_data)
    sp_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', sph)))
    print(f"DocID数: {len(sp_doc_ids)}, URL={spurl}")
    spc = clean(sph)
    print(f"内容: {spc[:500]}")

if __name__ == "__main__":
    main()
