"""Crawl public HTTPS pages or process permitted web excerpts offline.

Run Research.command URL [URL ...]. If networking is unavailable, retrieve
the requested public sources using an approved web tool, then pipe a JSON
object mapping exact URLs to plain text into Research.command --import-text.
Imported reports are labeled and reused for up to 24 hours when offline.
Search with Research.command --search "keywords" https://host/path.
Search checks up to eight pages on the same host, with no redirects.
When shell networking is restricted, use the printed site query in connected
Firecrawl search, then pipe its JSON response into the same command with
--import-search. Search snippets are partial. Open the matching sources
separately for verification. Exit 1 means no usable pages, 3 means no matches.
Use --live to require fresh HTTP results. Keep Reports private.
"""
import argparse
import asyncio
import html
import json
import os
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlsplit, urldefrag, urljoin

from crawl4ai.async_configs import HTTPCrawlerConfig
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


async def extract(crawler, url, excerpt=None, links=None):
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
    if links is not None and not offline:
        links.extend((result.links or {}).get("internal", []))
    header = IMPORTED if offline else "HTTP 200. Inspect for challenge pages and relevant product details."
    return f"{header}\n\n{text}"


def score(text, terms):
    words = re.findall(r"\w+", text.casefold())
    return sum(min(words.count(term), 4) for term in terms)


def same_site(url, host):
    try:
        p = urlsplit(url)
        return (p.scheme == "https" and p.hostname == host and p.username is None
                and p.port in (None, 443) and "\\" not in url)
    except ValueError:
        return False


def cached_site(host):
    now = datetime.now().astimezone()
    seen = set()
    for path in sorted(REPORTS.glob("*/*.txt"), reverse=True):
        try:
            with path.open(encoding="utf-8") as src:
                url = src.readline().strip()
                if url in seen or not same_site(url, host):
                    continue
                stamp = datetime.fromisoformat(src.readline().strip())
                label = src.readline().strip()
                if not (label == IMPORTED or label.startswith("HTTP 200.")):
                    continue
                if timedelta(0) <= now - stamp <= timedelta(hours=24):
                    seen.add(url)
                    yield url, f"Offline {stamp.isoformat()} {label}\n\n{src.read().strip()}"
        except (OSError, ValueError, TypeError):
            continue


async def search(args, dest, restricted):
    seed = args.urls[0]
    host = urlsplit(seed).hostname
    if not same_site(seed, host):
        raise SystemExit("Search requires standard HTTPS on port 443")
    terms = set(re.findall(r"\w+", args.search.casefold()))
    pages, failures = {}, {}
    queue = {seed: 0}
    if args.import_search:
        try:
            payload = json.load(sys.stdin)
            rows = payload["data"]["web"]
            if not isinstance(rows, list):
                raise ValueError()
            queue = {}
            for row in rows:
                url = row["url"]
                if same_site(url, host):
                    snippet = " ".join(str(row.get(k) or "") for k in ("title", "description"))
                    if snippet.strip():
                        queue[url] = snippet
        except (KeyError, TypeError, ValueError, AttributeError):
            raise SystemExit("Expected Firecrawl search JSON with data.web entries")
    elif restricted:
        print("Shell networking disabled. No live HTTP requests made.")
        queue.clear()
    if queue:
        strategy = AsyncHTTPCrawlerStrategy(browser_config=HTTPCrawlerConfig(follow_redirects=False))
        async with AsyncWebCrawler(crawler_strategy=strategy, verbose=False) as crawler:
            for index in range(args.limit):
                if not queue:
                    break
                url = next(iter(queue)) if args.import_search else max(queue, key=queue.get)
                value = queue.pop(url)
                links = []
                if index and not args.import_search:
                    await asyncio.sleep(1)
                try:
                    pages[url] = await extract(crawler, url, value if args.import_search else None, links)
                except Exception as exc:
                    failures[url] = str(exc)[:400] or type(exc).__name__
                    print(url, failures[url].splitlines()[0])
                    continue
                (dest / f"{index+1:02d}-{host}.txt").write_text(
                    f"{url}\n{datetime.now().astimezone().isoformat()}\n{pages[url]}\n", encoding="utf-8")
                for link in links:
                    try:
                        target = urldefrag(urljoin(url, link.get("href") or ""))[0]
                    except ValueError:
                        continue
                    if not same_site(target, host) or target in pages or target in failures:
                        continue
                    if re.search(r"\.(pdf|zip|png|jpg|mp4|gif|svg)$", urlsplit(target).path, re.I):
                        continue
                    priority = score(re.sub("[-_/]", " ", target) + " " + (link.get("text") or ""), terms)
                    queue[target] = max(priority, queue.get(target, 0))
    if not args.live and not args.import_search:
        for url, body in cached_site(host):
            pages.setdefault(url, body)
    hits = []
    for url, body in pages.items():
        label, _, content = body.partition("\n\n")
        # Navigation and repeated link destinations should not outrank body text.
        visible = re.sub(r"\[([^\]]*)\]\([^)]+\)", r" \1 ", content)
        prose = re.sub(r"\[[^\]]*\]\([^)]+\)", "", content)
        rank = score(visible, terms) + 2 * score(prose, terms)
        if rank:
            line = max(visible.splitlines(), key=lambda s: score(s, terms))
            pos = min((line.casefold().find(t) for t in terms if t in line.casefold()), default=0)
            hits.append(dict(url=url, source=label, score=rank, excerpt=line[max(0,pos-70):pos+170]))
    hits.sort(key=lambda hit: -hit["score"])
    query = f"site:{host} {args.search}"
    report = dict(query=query, checked=len(pages), failures=failures, matches=hits[:args.limit])
    (dest / "search.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    for hit in report["matches"]:
        print(hit["url"], hit["source"], hit["excerpt"], sep="\n")
    print(f"{len(hits)} matches across {len(pages)} usable pages or excerpts. Report: {dest}")
    if not args.import_search and (restricted or failures or not hits):
        print("Connected search query:", query)
        print("Use approved search results with --import-search. Never treat excerpts as live pages.")
    return 0 if hits else (1 if not pages else 3)


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--import-text", action="store_true", help="Read URL-to-text JSON from stdin")
    mode.add_argument("--live", action="store_true", help="Never use offline excerpts")
    mode.add_argument("--import-search", action="store_true", help="Read Firecrawl search JSON from stdin")
    parser.add_argument("--search", help="Rank exact-host pages by keywords, following relevant internal links")
    parser.add_argument("--limit", type=int, default=8, help="Search page budget, 1 to 25")
    parser.add_argument("urls", nargs="*")
    args = parser.parse_args()
    if args.search is not None:
        if len(args.urls) != 1 or args.import_text or not re.search(r"\w", args.search):
            parser.error('Use --search "keywords" https://host/path with one seed URL')
        if not 1 <= args.limit <= 25:
            parser.error("Use --limit 1 through 25")
    elif args.import_search:
        parser.error("--import-search requires --search and one site URL")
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
    if args.search:
        return await search(args, dest, restricted)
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
