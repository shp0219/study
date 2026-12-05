#!/usr/bin/env python3
"""리딩+ data.js 안의 모든 유튜브 영상(y t)을 전수 점검합니다.

- 1차: https://www.youtube.com/oembed (200이면 '있고 임베드 가능'으로 봅니다)
- 200이 아닌 영상은 2차로 InnerTube player(WEB)에 물어 삭제/비공개/임베드 불가를 구분합니다.
- 결과는 JSON으로 저장하며, 다시 실행하면 이미 확인한 영상은 건너뜁니다(이어서 점검).

사용:
  python3 tools/check_yt_videos.py                # 기본: reading-plus/data.js, 24동시
  python3 tools/check_yt_videos.py --workers 24 --out yt_report.json
"""
import argparse
import json
import os
import sys
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
OEMBED = "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={}&format=json"
PLAYER = "https://www.youtube.com/youtubei/v1/player?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8"

lock = threading.Lock()


def load_books(path):
    s = open(path, encoding="utf-8").read()
    key = "window.RP_DATA="
    d = json.loads(s[s.index(key) + len(key):].rstrip().rstrip(";").strip())
    return d


def http_json(url, tries=3):
    last = None
    for i in range(tries):
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.status, json.loads(r.read().decode("utf-8", "replace"))
        except urllib.error.HTTPError as e:
            body = ""
            try:
                body = e.read().decode("utf-8", "replace")[:400]
            except Exception:
                pass
            last = (e.code, body)
            if e.code in (429, 500, 502, 503, 504) and i + 1 < tries:
                time.sleep(2 + 3 * i)
                continue
            return last
        except Exception as e:  # noqa: BLE001
            last = ("ERR", str(e)[:200])
            if i + 1 < tries:
                time.sleep(1.5 * (i + 1))
                continue
            return last
    return last


def oembed(vid):
    st, data = http_json(OEMBED.format(vid))
    if st == 200 and isinstance(data, dict):
        return {"ok": True, "title": data.get("title"), "author": data.get("author_name")}
    return {"ok": False, "status": st, "detail": data if isinstance(data, str) else str(data)[:200]}


def player(vid):
    """oembed가 실패한 영상의 상태를 한 번 더 확인(삭제 vs 비공개/임베드 불가)."""
    body = json.dumps({
        "context": {"client": {"clientName": "WEB", "clientVersion": "2.20241201.01.00",
                               "hl": "en", "gl": "KR"}},
        "videoId": vid, "contentCheckOk": True, "racyCheckOk": True,
    }).encode()
    req = urllib.request.Request(PLAYER, data=body,
                                 headers={"Content-Type": "application/json", "User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            d = json.loads(r.read().decode("utf-8", "replace"))
    except Exception as e:  # noqa: BLE001
        return {"status": "ERR", "detail": str(e)[:120]}
    ps = d.get("playabilityStatus") or {}
    vd = d.get("videoDetails") or {}
    return {
        "status": ps.get("status"),
        "reason": (ps.get("reason") or "")[:120],
        "exists": bool(vd.get("videoId")),
        "title": vd.get("title"),
        "author": vd.get("author"),
        "embed_ok": ps.get("playableInEmbed"),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(os.path.dirname(__file__), "..", "reading-plus", "data.js"))
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "..", "yt_report.json"))
    ap.add_argument("--workers", type=int, default=24)
    ap.add_argument("--limit", type=int, default=0)
    args = ap.parse_args()

    data = load_books(args.data)
    books = data["books"]
    ids = []
    for b in books:
        v = (b.get("v") or "").strip()
        if v and v not in ids:
            ids.append(v)
    if args.limit:
        ids = ids[:args.limit]

    done = {}
    if os.path.exists(args.out):
        try:
            prev = json.load(open(args.out, encoding="utf-8"))
            done = prev.get("videos", {})
            print("이어서: 이미 확인한 영상 %d개" % len(done))
        except Exception:
            done = {}

    todo = [v for v in ids if v not in done]
    print("고유 영상 %d개 · 남은 점검 %d개 · 동시 %d" % (len(ids), len(todo), args.workers))

    t0 = time.time()
    n = 0
    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(oembed, v): v for v in todo}
        for f in as_completed(futs):
            v = futs[f]
            try:
                res = f.result()
            except Exception as e:  # noqa: BLE001
                res = {"ok": False, "status": "ERR", "detail": str(e)[:120]}
            if not res.get("ok"):
                res["player"] = player(v)
            with lock:
                done[v] = res
                n += 1
                if n % 100 == 0:
                    print("  %d/%d  (%.0fs)" % (n, len(todo), time.time() - t0))
                    json.dump({"generated": time.strftime("%Y-%m-%dT%H:%M:%S"), "videos": done},
                              open(args.out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

    json.dump({"generated": time.strftime("%Y-%m-%dT%H:%M:%S"), "videos": done},
              open(args.out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)

    checked = [v for v in ids if v in done]
    bad = [v for v in checked if not done[v].get("ok")]
    print("\n점검 %d개 · 정상 %d개 · 문제 %d개  (%.0fs)" % (len(checked), len(checked) - len(bad), len(bad), time.time() - t0))
    for v in bad[:80]:
        r = done[v]
        pl = r.get("player") or {}
        print("  %s oembed=%s player=%s exists=%s %s" % (v, r.get("status"), pl.get("status"),
                                                       pl.get("exists"), (pl.get("reason") or "")[:50]))
    if len(bad) > 80:
        print("  ... 외 %d개" % (len(bad) - 80))
    return 0


if __name__ == "__main__":
    sys.exit(main())
