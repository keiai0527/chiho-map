#!/usr/bin/env python3
"""全議員のSpeakerID一致確認"""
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
    opener.addheaders = [("User-Agent", "Mozilla/5.0")]
    return opener

def fetch(opener, url):
    with opener.open(urllib.request.Request(url), timeout=30) as r:
        return r.read().decode("utf-8", errors="replace")

def clean_name(name):
    return re.sub(r'[\s　　]+', '', name)

opener = make_opener()
html = fetch(opener, BASE + "/index.php/")
sid = re.search(r'/index\.php/([a-zA-Z0-9]{5,10})\?', html).group(1)
time.sleep(0.5)

ss_html = fetch(opener, f"{BASE}/index.php/{sid}?Template=search-speaker")
options = re.findall(r'<option[^>]+value=["\'](\d+)["\'][^>]*>(.*?)</option>', ss_html, re.DOTALL)
speaker_map = {re.sub(r'\s+', '', t.strip()): v for v, t in options}

with open('/Users/keiai/Desktop/chiho-map/data/members/fukuoka.json') as f:
    members = json.load(f)

matched = 0
unmatched = []
for m in members:
    cn = clean_name(m["name"])
    sid_val = speaker_map.get(cn)
    if sid_val:
        matched += 1
    else:
        # 部分一致を試みる
        partial = None
        for key, val in speaker_map.items():
            if cn in key or key in cn:
                partial = (key, val)
                break
        unmatched.append((m["name"], cn, partial))

print(f"完全一致: {matched}名 / 全{len(members)}名")
print(f"\n不一致({len(unmatched)}名):")
for name, cn, partial in unmatched:
    if partial:
        print(f"  {name!r} ({cn!r}) → 部分一致: {partial[0]!r} (ID={partial[1]})")
    else:
        print(f"  {name!r} ({cn!r}) → 一致なし")
