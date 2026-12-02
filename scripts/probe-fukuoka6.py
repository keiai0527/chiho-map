#!/usr/bin/env python3
"""
福岡市議会 dbsr.jp:
- 新セッションIDの取得
- ドキュメントリンクの発見
- SpeakerName[]=値(ID)で絞り込み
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
        ("Accept-Language", "ja,en;q=0.9"),
    ]
    return opener

def fetch(opener, url):
    req = urllib.request.Request(url)
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def post_to(opener, url, pairs, referer=None):
    parts = "&".join(
        f"{urllib.parse.quote_plus(k)}={urllib.parse.quote_plus(str(v))}"
        for k, v in pairs
    )
    encoded = parts.encode("utf-8")
    req = urllib.request.Request(url, data=encoded)
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    if referer:
        req.add_header("Referer", referer)
    with opener.open(req, timeout=30) as r:
        return r.read().decode("utf-8", errors="replace"), r.geturl()

def extract_sid(html):
    sids = list(dict.fromkeys(re.findall(r'/index\.php/([a-zA-Z0-9]{5,10})\?', html)))
    return sids[0] if sids else None

def clean(html):
    t = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    t = re.sub(r'<style[^>]*>.*?</style>', '', t, flags=re.DOTALL)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def main():
    opener = make_opener()

    # Step 1: トップページ
    html0, _ = fetch(opener, BASE + "/index.php/")
    sid0 = extract_sid(html0)
    action_m = re.search(r'<form[^>]*action=["\']([^"\']+)', html0)
    form_action = action_m.group(1) if action_m else f"/index.php/{sid0}?Template=list"
    action_url = BASE + form_action if form_action.startswith("/") else form_action
    print(f"初期セッション: {sid0}, action: {action_url}")
    time.sleep(0.5)

    # Step 2: 発言者検索 SpeakerName[]=6 (川上晋平のID)
    print(f"\n=== 発言者検索: SpeakerName[]=6 (川上晋平) ===")
    ss_url = f"{BASE}/index.php/{sid0}?Template=search-speaker"
    ss_pairs = [
        ("SpeakerName[]", "6"),   # value=6 = 川上晋平
        ("Cabinet[]", "1,2"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
    ]
    ss_r, ss_url2 = post_to(opener, ss_url, ss_pairs, referer=ss_url)
    sid1 = extract_sid(ss_r)
    print(f"POST後URL: {ss_url2}")
    print(f"新セッション: {sid1}")
    ss_c = clean(ss_r)
    print(f"内容: {ss_c[:500]}")
    time.sleep(0.5)

    # リストを取得
    if sid1:
        list_url = f"{BASE}/index.php/{sid1}?Template=list"
        list_html, list_final = fetch(opener, list_url)
        list_sid = extract_sid(list_html)
        print(f"\nGET list → {list_final}")
        print(f"セッション in links: {list_sid}")
        print(f"Size: {len(list_html)}")

        # DocIDを探す
        doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', list_html)))
        print(f"DocID数: {len(doc_ids)}")

        # リスト内のhrefリンクを全部表示
        hrefs = re.findall(r'href=["\']([^"\']+)', list_html)
        print(f"\nhref数: {len(hrefs)}")
        for h in hrefs[:30]:
            print(f"  {h}")

        # onclick等も
        onclicks = re.findall(r'onclick=["\']([^"\']+)', list_html)
        print(f"\nonclick数: {len(onclicks)}")
        for oc in onclicks[:10]:
            print(f"  {oc}")

        # 生のHTMLの該当部分（結果リスト）
        result_section = re.search(r'(<ol[^>]*>.*?</ol>)', list_html, re.DOTALL)
        if result_section:
            print(f"\n<ol>タグ内容:\n{result_section.group(1)[:3000]}")
        else:
            # li タグを探す
            lis = re.findall(r'<li[^>]*>(.*?)</li>', list_html, re.DOTALL)
            print(f"\n<li>数: {len(lis)}")
            for li in lis[:5]:
                lc = clean(li)
                print(f"  {lc[:200]}")
        time.sleep(0.5)
    else:
        list_html = ss_r
        list_sid = sid0

    # Step 3: キーワード検索 Phrase[]=川上晋平 でリスト
    print(f"\n=== キーワード検索 (川上晋平, Cabinet=1,2) ===")
    top_html, _ = fetch(opener, BASE + "/index.php/")
    sid_kw = extract_sid(top_html)
    action_m2 = re.search(r'<form[^>]*action=["\']([^"\']+)', top_html)
    form_action2 = action_m2.group(1) if action_m2 else f"/index.php/{sid_kw}?Template=list"
    action_url2 = BASE + form_action2 if form_action2.startswith("/") else form_action2
    print(f"セッション: {sid_kw}, action: {action_url2}")
    time.sleep(0.5)

    kw_pairs = [
        ("Phrase[]", "川上晋平"),
        ("Cabinet[]", "1,2"),
        ("PhraseConnection", "And"),
        ("QueryType", "New"),
        ("ListOrder", "Desc"),
        ("QueryTitle", "初期画面からの検索"),
    ]
    kw_r, kw_url = post_to(opener, action_url2, kw_pairs, referer=BASE + "/index.php/")
    kw_sid = extract_sid(kw_r)
    print(f"POST後: {kw_url}, size={len(kw_r)}, 新SID={kw_sid}")
    time.sleep(0.5)

    if kw_sid:
        kw_list_url = f"{BASE}/index.php/{kw_sid}?Template=list"
        kw_list, kw_list_url2 = fetch(opener, kw_list_url)
        print(f"リストGET: {kw_list_url2}, size={len(kw_list)}")
        kw_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', kw_list)))
        print(f"DocID数: {len(kw_doc_ids)}")

        # hrefs
        kw_hrefs = re.findall(r'href=["\']([^"\']+)', kw_list)
        print(f"href数: {len(kw_hrefs)}, サンプル:")
        for h in kw_hrefs[:20]:
            print(f"  {h}")

        # 本文表示モードを試す
        print(f"\n=== 本文表示モード (Template=list&TextDisplay=body) ===")
        body_url = kw_list_url + "&TextDisplay=body"
        body_html, _ = fetch(opener, body_url)
        body_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', body_html)))
        print(f"DocID数: {len(body_doc_ids)}")
        body_c = clean(body_html)
        print(f"内容: {body_c[:1000]}")
        time.sleep(0.5)

        # VoiceDisplay
        print(f"\n=== VoiceDisplay=voice ===")
        voice_url = kw_list_url + "&VoiceDisplay=voice"
        voice_html, _ = fetch(opener, voice_url)
        voice_doc_ids = list(dict.fromkeys(re.findall(r'DocID=(\d+)', voice_html)))
        print(f"DocID数: {len(voice_doc_ids)}")
        vc = clean(voice_html)
        print(f"内容: {vc[:1000]}")

if __name__ == "__main__":
    main()
