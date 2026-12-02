#!/usr/bin/env python3
"""
福岡市議会 dbsr.jp システム調査スクリプト
本文ドキュメントのvoicelist → doc-page からテキストを取得できるか確認する
"""

import json
import re
import ssl
import sys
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
    handlers = [
        urllib.request.HTTPSHandler(context=ctx),
        urllib.request.HTTPCookieProcessor(cj),
    ]
    opener = urllib.request.build_opener(*handlers)
    opener.addheaders = [
        ("User-Agent", "Mozilla/5.0 (chiho-map research bot)"),
        ("Accept", "text/html,application/xhtml+xml,*/*"),
    ]
    return opener

def get(opener, url, params=None):
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url)
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")

def post(opener, url, data):
    encoded = urllib.parse.urlencode(data).encode("utf-8")
    req = urllib.request.Request(url, data=encoded)
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")

def get_session(opener):
    """トップページからセッションIDを取得"""
    html = get(opener, BASE + "/index.php/")
    m = re.search(r'/index\.php/([a-zA-Z0-9]+)\?', html)
    if not m:
        raise RuntimeError("セッションIDが見つかりません\n" + html[:500])
    return m.group(1)

def search_docs(opener, sid, cabinet=1, keyword="川上晋平", doc_type=None):
    """ドキュメント検索"""
    url = f"{BASE}/index.php/{sid}"
    params = {
        "Template": "search-result",
        "Keyword": keyword,
        "Cabinet[]": cabinet,
        "MaxResults": 50,
    }
    if doc_type:
        params["DocType"] = doc_type
    return get(opener, url, params)

def get_voicelist(opener, sid, doc_id):
    """ドキュメントの発言一覧を取得"""
    url = f"{BASE}/index.php/{sid}"
    return get(opener, url, {"Template": "doc-voice-list", "DocID": doc_id})

def get_doc_page(opener, sid, doc_id, page=1):
    """ドキュメントの特定ページを取得"""
    url = f"{BASE}/index.php/{sid}"
    return get(opener, url, {"Template": "doc-page", "DocID": doc_id, "Page": page})

def get_voice(opener, sid, voice_id):
    """特定の発言テキストを取得"""
    url = f"{BASE}/index.php/{sid}"
    return get(opener, url, {"Template": "doc-voice", "VoiceID": voice_id})

def parse_doc_list(html):
    """検索結果からドキュメントID・タイプ・タイトルを抽出"""
    docs = []
    # DocIDを探す
    for m in re.finditer(r'DocID=(\d+)', html):
        doc_id = m.group(1)
        if not any(d["id"] == doc_id for d in docs):
            docs.append({"id": doc_id})

    # タイトルと種別を探す（パターンは実際のHTMLに依存）
    title_matches = re.findall(r'<td[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)</td>', html, re.DOTALL)
    type_matches = re.findall(r'<td[^>]*class="[^"]*type[^"]*"[^>]*>(.*?)</td>', html, re.DOTALL)

    return docs, title_matches, type_matches

def main():
    opener = make_opener()
    print("セッション取得中...")
    sid = get_session(opener)
    print(f"セッションID: {sid}")
    time.sleep(1)

    # ステップ1: Cabinet=1 (本会議定例会) で 川上晋平 を検索
    print("\n--- ステップ1: 本会議定例会 × 川上晋平 検索 ---")
    html = search_docs(opener, sid, cabinet=1, keyword="川上晋平")

    # 結果の概要
    hit_m = re.search(r'(\d+)\s*件', html)
    if hit_m:
        print(f"ヒット: {hit_m.group(0)}")

    # DocID一覧
    doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', html)))
    print(f"DocID数: {len(doc_ids)}")
    print(f"DocIDs: {doc_ids[:10]}")

    # HTMLの断片を表示（構造確認）
    print("\n検索結果HTML (先頭3000文字):")
    # script/style を除去
    cleaned = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    cleaned = re.sub(r'<style[^>]*>.*?</style>', '', cleaned, flags=re.DOTALL)
    cleaned = re.sub(r'<[^>]+>', ' ', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    print(cleaned[:3000])

    if not doc_ids:
        print("DocIDが見つかりませんでした")
        return

    time.sleep(1)

    # ステップ2: 最初のDocIDのvoicelistを取得
    first_id = doc_ids[0]
    print(f"\n--- ステップ2: DocID={first_id} のvoicelist ---")
    vhtml = get_voicelist(opener, sid, first_id)

    voice_ids = list(dict.fromkeys(re.findall(r'VoiceID=(\d+)', vhtml)))
    print(f"VoiceID数: {len(voice_ids)}")

    vcleaned = re.sub(r'<script[^>]*>.*?</script>', '', vhtml, flags=re.DOTALL)
    vcleaned = re.sub(r'<style[^>]*>.*?</style>', '', vcleaned, flags=re.DOTALL)
    vcleaned = re.sub(r'<[^>]+>', ' ', vcleaned)
    vcleaned = re.sub(r'\s+', ' ', vcleaned).strip()
    print(f"Voicelist内容: {vcleaned[:1000]}")

    time.sleep(1)

    # ステップ3: doc-page を取得（最初のDocID、ページ1）
    print(f"\n--- ステップ3: DocID={first_id} page=1 のdoc-page ---")
    phtml = get_doc_page(opener, sid, first_id, page=1)

    pcleaned = re.sub(r'<script[^>]*>.*?</script>', '', phtml, flags=re.DOTALL)
    pcleaned = re.sub(r'<style[^>]*>.*?</style>', '', pcleaned, flags=re.DOTALL)
    pcleaned = re.sub(r'<[^>]+>', ' ', pcleaned)
    pcleaned = re.sub(r'\s+', ' ', pcleaned).strip()
    print(f"Page1内容 ({len(phtml)}bytes):\n{pcleaned[:2000]}")

    time.sleep(1)

    # ステップ4: VoiceIDが見つかったら最初のvoiceを取得
    if voice_ids:
        vid = voice_ids[0]
        print(f"\n--- ステップ4: VoiceID={vid} のdoc-voice ---")
        ghtml = get_voice(opener, sid, vid)

        gcleaned = re.sub(r'<script[^>]*>.*?</script>', '', ghtml, flags=re.DOTALL)
        gcleaned = re.sub(r'<style[^>]*>.*?</style>', '', gcleaned, flags=re.DOTALL)
        gcleaned = re.sub(r'<[^>]+>', ' ', gcleaned)
        gcleaned = re.sub(r'\s+', ' ', gcleaned).strip()
        print(f"Voice内容: {gcleaned[:2000]}")
    else:
        print("VoiceIDなし → 全ドキュメントを走査")
        # 複数のDocIDを試す
        for did in doc_ids[:5]:
            time.sleep(0.5)
            vh = get_voicelist(opener, sid, did)
            vids = re.findall(r'VoiceID=(\d+)', vh)
            if vids:
                print(f"  DocID={did}: VoiceID={vids}")
                break
            else:
                print(f"  DocID={did}: VoiceIDなし")

    time.sleep(1)

    # ステップ5: Cabinet=2 (本会議臨時会) も試す
    print("\n--- ステップ5: Cabinet=2 (臨時会) × 川上晋平 ---")
    h2 = search_docs(opener, sid, cabinet=2, keyword="川上晋平")
    hit2 = re.search(r'(\d+)\s*件', h2)
    if hit2:
        print(f"ヒット: {hit2.group(0)}")
    ids2 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', h2)))
    print(f"DocID数: {len(ids2)}")

    time.sleep(1)

    # ステップ6: keyword なし Cabinet=1 で全ドキュメントを見る
    print("\n--- ステップ6: keyword=なし Cabinet=1 全ドキュメント ---")
    h3 = search_docs(opener, sid, cabinet=1, keyword="")
    hit3 = re.search(r'(\d+)\s*件', h3)
    if hit3:
        print(f"ヒット: {hit3.group(0)}")
    ids3 = list(dict.fromkeys(re.findall(r'DocID=(\d+)', h3)))
    print(f"DocID数: {len(ids3)}")

    # タイトルやファイルタイプを探す
    c3 = re.sub(r'<script[^>]*>.*?</script>', '', h3, flags=re.DOTALL)
    c3 = re.sub(r'<style[^>]*>.*?</style>', '', c3, flags=re.DOTALL)
    c3 = re.sub(r'<[^>]+>', ' ', c3)
    c3 = re.sub(r'\s+', ' ', c3).strip()
    print(f"内容先頭: {c3[:2000]}")

if __name__ == "__main__":
    main()
