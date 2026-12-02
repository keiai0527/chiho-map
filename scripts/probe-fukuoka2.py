#!/usr/bin/env python3
"""福岡市議会 dbsr.jp 構造確認"""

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
    encoded = urllib.parse.urlencode(data, encoding="utf-8").encode("utf-8")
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

    # 1. トップページ
    print("=== トップページ ===")
    html, final_url = fetch(opener, BASE + "/index.php/")
    print(f"最終URL: {final_url}")
    print(f"サイズ: {len(html)}")

    # フォームのaction・inputを抽出
    forms = re.findall(r'<form[^>]*>(.*?)</form>', html, re.DOTALL)
    print(f"\nフォーム数: {len(forms)}")
    for i, form in enumerate(forms):
        action = re.search(r'action=["\']([^"\']+)', form)
        inputs = re.findall(r'<input[^>]+>', form)
        selects = re.findall(r'<select[^>]+name=["\']([^"\']+)', form)
        print(f"\n[フォーム{i}]")
        if action:
            print(f"  action: {action.group(1)}")
        for inp in inputs:
            name = re.search(r'name=["\']([^"\']+)', inp)
            val = re.search(r'value=["\']([^"\']*)', inp)
            itype = re.search(r'type=["\']([^"\']+)', inp)
            if name:
                print(f"  input: {name.group(1)} = {val.group(1) if val else '?'} (type={itype.group(1) if itype else 'text'})")
        for s in selects:
            print(f"  select: {s}")

    # リンクを抽出
    links = re.findall(r'href=["\']([^"\']+)', html)
    print(f"\nリンク先サンプル:")
    for l in links[:20]:
        print(f"  {l}")

    # セッションIDを抽出
    sid_matches = re.findall(r'/index\.php/([a-zA-Z0-9]+)', html)
    sids = list(dict.fromkeys(sid_matches))
    print(f"\nセッションID候補: {sids[:5]}")

    if not sids:
        print("セッションIDなし")
        return

    sid = sids[0]
    time.sleep(1)

    # 2. search-speaker テンプレートを試す（議員一覧）
    print(f"\n=== search-speaker ({sid}) ===")
    sp_url = f"{BASE}/index.php/{sid}?Template=search-speaker"
    sph, _ = fetch(opener, sp_url)
    print(f"サイズ: {len(sph)}")
    # optionタグから議員名を抽出
    speaker_opts = re.findall(r'<option[^>]+value=["\'](\d+)["\'][^>]*>(.*?)</option>', sph, re.DOTALL)
    print(f"議員数(option): {len(speaker_opts)}")
    for opt in speaker_opts[:5]:
        print(f"  {opt}")

    time.sleep(1)

    # 3. 検索フォームを探す
    print(f"\n=== メイン検索フォーム ===")
    # search-form テンプレートを試す
    for tmpl in ["search-form", "search", "top", "index"]:
        try:
            url = f"{BASE}/index.php/{sid}?Template={tmpl}"
            h, fu = fetch(opener, url)
            if len(h) > 500:
                print(f"Template={tmpl}: OK ({len(h)} bytes), URL={fu}")
                # フォームのaction
                faction = re.search(r'action=["\']([^"\']+)', h)
                if faction:
                    print(f"  action: {faction.group(1)}")
                inputs = re.findall(r'<input[^>]+name=["\']([^"\']+)', h)
                selects = re.findall(r'<select[^>]+name=["\']([^"\']+)', h)
                print(f"  inputs: {inputs}")
                print(f"  selects: {selects}")
                break
        except Exception as e:
            print(f"Template={tmpl}: {e}")
        time.sleep(0.5)

    time.sleep(1)

    # 4. 直接GETで検索を試みる（パラメータ名を推測）
    print(f"\n=== GET検索テスト ===")
    for keyword_param in ["Keyword", "keyword", "q", "search", "SearchText"]:
        try:
            params = urllib.parse.urlencode({keyword_param: "川上晋平"})
            url = f"{BASE}/index.php/{sid}?{params}"
            h, fu = fetch(opener, url)
            doc_ids = re.findall(r'DocID=(\d+)', h)
            if doc_ids:
                print(f"パラメータ '{keyword_param}': ヒット! DocID={doc_ids[:3]}, URL={fu}")
                break
            else:
                c = clean(h)
                print(f"パラメータ '{keyword_param}': DocIDなし ({len(h)}bytes) - {c[:100]}")
        except Exception as e:
            print(f"パラメータ '{keyword_param}': {e}")
        time.sleep(0.5)

    # 5. 発言検索（SpeakerIDを使う）
    print(f"\n=== SpeakerID検索テスト (ID=6: 川上晋平) ===")
    for sp_param in ["SpeakerID", "speaker_id", "Speaker", "VoicePersonID"]:
        try:
            params = urllib.parse.urlencode({sp_param: "6"})
            url = f"{BASE}/index.php/{sid}?{params}"
            h, fu = fetch(opener, url)
            doc_ids = re.findall(r'DocID=(\d+)', h)
            if doc_ids:
                print(f"パラメータ '{sp_param}': ヒット! DocID={doc_ids[:3]}")
                print(clean(h)[:500])
                break
            else:
                print(f"パラメータ '{sp_param}': DocIDなし ({len(h)}bytes)")
        except Exception as e:
            print(f"パラメータ '{sp_param}': {e}")
        time.sleep(0.5)

if __name__ == "__main__":
    main()
