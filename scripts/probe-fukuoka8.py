#!/usr/bin/env python3
"""
福岡市議会 dbsr.jp:
- doc-one-voicelist から全文取得できるか確認
- list の result-text 長さを確認
- 複数ページの取得確認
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

def parse_speeches_from_list(html):
    """result-doc → (date, doc_name, [excerpts]) を抽出"""
    results = []
    doc_blocks = re.findall(r'<div class="result-doc">(.*?)</div>\s*<!--', html, re.DOTALL)
    if not doc_blocks:
        doc_blocks = re.split(r'<div class="result-doc">', html)[1:]

    for block in doc_blocks:
        # 日付
        date_m = re.search(r'開催日：(\d{4}-\d{2}-\d{2})', block)
        date = date_m.group(1) if date_m else ""

        # ドキュメント名
        name_m = re.search(r'class="result-title__name"[^>]*>(.*?)</a>', block, re.DOTALL)
        doc_name = re.sub(r'\s+', ' ', name_m.group(1).strip()) if name_m else ""

        # 発言テキスト抽出
        texts = re.findall(r'class="result-text__item">(.*?)</p>', block, re.DOTALL)
        for text in texts:
            # HTMLタグ除去
            t = re.sub(r'<[^>]+>', '', text)
            t = re.sub(r'\s+', ' ', t).strip()
            # 先頭の「...◯XX番（名前）」を除去
            t = re.sub(r'^\.{0,3}◯\d+番[（(][^）)]+[）)]\s*(?:登壇\s*)?', '', t)
            t = re.sub(r'^\.{0,3}', '', t).strip()
            # 末尾の ... を除去
            t = re.sub(r'\.\.\.$', '', t).strip()
            if len(t) >= 20:
                results.append({"date": date, "doc": doc_name, "text": t})

    return results

def main():
    opener = make_opener()

    # セットアップ
    html0, _ = fetch(opener, BASE + "/index.php/")
    sid0 = extract_sid(html0)
    time.sleep(0.5)

    # SpeakerName[]=6 (川上晋平) で検索
    ss_url = f"{BASE}/index.php/{sid0}?Template=search-speaker"
    ss_r, _ = post_to(opener, ss_url, [
        ("SpeakerName[]", "6"),
        ("Cabinet[]", "1,2"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ])
    sid1 = extract_sid(ss_r)
    time.sleep(0.5)

    # リスト取得
    list_url = f"{BASE}/index.php/{sid1}?Template=list"
    list_html, _ = fetch(opener, list_url)
    print(f"Listサイズ: {len(list_html)}")

    # result-text の全テキストを抽出
    speeches = parse_speeches_from_list(list_html)
    print(f"抽出した発言数: {len(speeches)}")
    for s in speeches[:5]:
        print(f"\n  日付: {s['date']}")
        print(f"  文書: {s['doc']}")
        print(f"  テキスト({len(s['text'])}文字): {s['text'][:200]}")

    # テキストの長さ分布
    lengths = [len(s['text']) for s in speeches]
    if lengths:
        print(f"\nテキスト長 min={min(lengths)}, max={max(lengths)}, avg={sum(lengths)//len(lengths)}")

    time.sleep(0.5)

    # doc-one-voicelist でより長いテキストが取れるか確認
    voice_ids = list(dict.fromkeys(re.findall(r'VoiceID=(\d+)', list_html)))
    if voice_ids:
        vid = voice_ids[0]
        print(f"\n=== doc-one-voicelist (VoiceID={vid}) ===")
        vl_url = f"{BASE}/index.php/{sid1}?Template=doc-one-voicelist"
        vl_html, _ = fetch(opener, vl_url)
        print(f"サイズ: {len(vl_html)}")
        print(f"内容先頭2000:\n{vl_html[:2000]}")
        time.sleep(0.5)

        # doc-page (フレーム内の実際のページ) を取得
        print(f"\n=== doc-page (VoiceID={vid}のframe) ===")
        dp_url = f"{BASE}/index.php/{sid1}?Template=doc-page&VoiceID={vid}"
        dp_html, _ = fetch(opener, dp_url)
        print(f"サイズ: {len(dp_html)}")
        print(f"内容先頭3000:\n{dp_html[:3000]}")
        time.sleep(0.5)

    # ページ2のリストも確認
    print(f"\n=== リストPage=2 ===")
    list2_url = f"{BASE}/index.php/{sid1}?Template=list&Page=2"
    list2_html, _ = fetch(opener, list2_url)
    speeches2 = parse_speeches_from_list(list2_html)
    print(f"Page2発言数: {len(speeches2)}")
    if speeches2:
        print(f"  最初: {speeches2[0]['date']} / {speeches2[0]['doc'][:30]}")

    # 全ページから合計何件取れるか確認（総発言数 4115 vs ページ数6）
    page_total = re.search(r'(\d+)件中', list_html)
    if page_total:
        print(f"\n総文書数: {page_total.group(1)}件")
    print(f"Page1から{len(speeches)}件の発言テキストを抽出 → 十分か？")

if __name__ == "__main__":
    main()
