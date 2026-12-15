"""Crawl public HTTPS pages or process permitted web excerpts offline.

Run Research.command URL [URL ...]. If networking is unavailable, retrieve
the requested public sources using an approved web tool, then pipe a JSON
object mapping exact URLs to plain text into Research.command --import-text.
Imported reports are labeled and reused for up to 24 hours when offline.
Use --live to require fresh HTTP results. Keep Reports private.
"""
import argparse
import asyncio
import html
import json
import os
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit

from crawl4ai import AsyncWebCrawler, CacheMode, CrawlerRunConfig
from crawl4ai.async_crawler_strategy import AsyncHTTPCrawlerStrategy

REPORTS = Path(__file__).resolve().parent / "Reports"
SOURCES = (
    "https://www.rockstargames.com/VI/media/screenshots",
    "https://www.etsy.com/market/vintage_leopard_shirt_dress",
)
IMPORTED = "Imported web excerpt (partial, no direct HTTP verification)."


def recent_excerpt(url):
    now = datetime.now().astimezone()
    for path in sorted(REPORTS.glob("*/*.txt"), reverse=True):
        try:
            with path.open(encoding="utf-8") as src:
                if src.readline().strip() != url:
                    continue
                stamp = datetime.fromisoformat(src.readline().strip())
                if src.readline().strip() != IMPORTED:
                    continue
                if timedelta(0) <= now - stamp <= timedelta(hours=24):
                    body = src.read().strip()
                    if body:
                        return f"Offline excerpt imported {stamp.isoformat()} (partial).\n\n{body}"
        except (OSError, ValueError, TypeError):
            continue
    return None


async def extract(crawler, url, excerpt=None):
    offline = excerpt is not None
    target = url
    if offline:
        if not isinstance(excerpt, str) or not excerpt.strip():
            raise ValueError("Expected nonempty plain text")
        paragraphs = "".join(f"<p>{html.escape(s)}</p>" for s in excerpt.splitlines() if s.strip())
        target = f"raw://<html><body><article>{paragraphs}</article></body></html>"
    config = CrawlerRunConfig(cache_mode=CacheMode.BYPASS, verbose=False,
                              check_robots_txt=not offline, base_url=url if offline else None)
    result = await asyncio.wait_for(crawler.arun(url=target, config=config), timeout=30)
    if not result.success or (not offline and result.status_code != 200):
        raise RuntimeError(result.error_message or f"HTTP {result.status_code}")
    text = str(result.markdown or "").strip()
    if not text:
        raise ValueError("Empty extraction")
    if any(marker in text[:1000].lower() for marker in (
        "verify that you're not a robot", "verify you are human",
        "checking your browser before accessing", "enable javascript and cookies to continue",
    )):
        raise ValueError("Verification page, no usable extract")
    header = IMPORTED if offline else "HTTP 200. Inspect for challenge pages and relevant product details."
    return f"{header}\n\n{text}"


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--import-text", action="store_true", help="Read URL-to-text JSON from stdin")
    mode.add_argument("--live", action="store_true", help="Never use offline excerpts")
    parser.add_argument("urls", nargs="*")
    args = parser.parse_args()
    data = {}
    if args.import_text:
        if args.urls:
            parser.error("Supply URLs as keys of the input JSON only")
        try:
            data = json.load(sys.stdin)
        except ValueError as exc:
            parser.error(str(exc))
        if not isinstance(data, dict) or not data or not all(isinstance(v, str) for v in data.values()):
            parser.error("Expected a nonempty object mapping URLs to plain text")
    urls = list(data) or args.urls or SOURCES
    for url in urls:
        parsed = urlsplit(url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username is not None:
            parser.error("Pass public HTTPS URLs without credentials")
    dest = REPORTS / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    dest.mkdir(parents=True)
    failed = []
    restricted = os.getenv("CODEX_SANDBOX_NETWORK_DISABLED") == "1"
    async with AsyncWebCrawler(crawler_strategy=AsyncHTTPCrawlerStrategy(), verbose=False) as crawler:
        for index, url in enumerate(urls, 1):
            try:
                if restricted and not data:
                    raise ConnectionError("Shell networking disabled in this session")
                body = await extract(crawler, url, data.get(url))
            except Exception as exc:
                message = str(exc) or type(exc).__name__
                network = isinstance(exc, (ConnectionError, TimeoutError)) or any(
                    s in message.lower() for s in ("nodename nor servname", "name resolution",
                                                  "name or service not known", "network is unreachable"))
                body = recent_excerpt(url) if network and not args.live and not data else None
                if not body:
                    failed.append(url)
                    detail = message.splitlines()[0]
                    if isinstance(exc, TimeoutError):
                        detail = "Timed out after 30 seconds"
                    elif network and not restricted:
                        detail = "Network unavailable. Check DNS and connectivity"
                    body = f"Fetch failed. {detail}"
            path = dest / f"{index:02d}-{urlsplit(url).hostname}.txt"
            path.write_text(f"{url}\n{datetime.now().astimezone().isoformat()}\n{body}\n", encoding="utf-8")
            print(url, body.splitlines()[0][:200])
    if failed:
        (dest / "failed.json").write_text(json.dumps(failed, indent=2), encoding="utf-8")
        print("See failed.json. For network failures use approved web excerpts with --import-text, "
              "or retry --live with network access. Respect robots and site terms.", file=sys.stderr)
    print(dest)
    return int(bool(failed))


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
