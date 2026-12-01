"""Refresh stored 2026 diaries for one member and the people who follow them.

Letterboxd does not notify this app when someone new follows the seed account.
Run the module again on a residential machine. Each run re-reads the followers
list, scrapes every current follower plus the seed, and overwrites that user's
file. People who unfollow are left on disk so a username already prepared still
resolves. A diary page that comes back as a Cloudflare challenge is recorded
and does not replace a file that was written earlier.

    cd backend
    python -m app.services.follower_refresh --seed semihmutsuz

A daily cron is the trigger. New followers are ready after the next run, and
that run also refreshes everyone already on the list. There is no webhook.

    10 4 * * * cd /path/to/movieswrapped/backend && python -m app.services.follower_refresh --seed semihmutsuz

Diary HTML and followers pages after the first are Cloudflare-challenged from
this project's datacenter hosts. Run the command from a home network. Commit
backend/data/year_wrapped afterwards so the site can serve the files.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Optional
from urllib.parse import urljoin

from app.services.diary_year import (
    BASE_URL,
    DiaryYearError,
    Fetch,
    _classify,
    _default_fetch,
    scrape_diary_year,
    store_root,
    write_stored_year,
)

PAGE_DELAY_SECONDS = 0.6
PAGE_RETRY_DELAY_SECONDS = 3.0
PAGE_ATTEMPTS = 3
USER_DELAY_SECONDS = 1.5
USER_DEADLINE_SECONDS = 180
MAX_FOLLOWER_PAGES = 40


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_followers_html(html: str) -> tuple[list[str], Optional[int], Optional[str]]:
    """Usernames on one followers page, the reported total, and the next-page path."""
    import re
    from html import unescape

    text = unescape(html or "")
    usernames = []
    seen: set[str] = set()
    for match in re.finditer(r'href="/([a-z0-9_]+)/" class="name"', text, re.IGNORECASE):
        name = match.group(1).lower()
        if name not in seen:
            seen.add(name)
            usernames.append(name)
    total = None
    # The following tab is also "N people". The followers tab is the one this job has to finish.
    count = re.search(
        r'/followers/"[^>]*title="([\d,]+)\s*people"',
        text,
        re.IGNORECASE,
    )
    if count:
        total = int(count.group(1).replace(",", ""))
    nxt = re.search(r'class="next" href="([^"]+)"', text)
    return usernames, total, (nxt.group(1) if nxt else None)


def read_followers(
    seed: str,
    *,
    fetch: Optional[Fetch] = None,
    sleeper: Callable[[float], None] = time.sleep,
    page_delay: float = PAGE_DELAY_SECONDS,
    retry_delay: float = PAGE_RETRY_DELAY_SECONDS,
) -> dict[str, Any]:
    """Read every followers page. A challenged page is tried twice more, then the read stops."""
    fetch = fetch or _default_fetch
    url = f"{BASE_URL}/{seed}/followers/"
    followers: list[str] = []
    seen: set[str] = set()
    reported: Optional[int] = None
    pages: list[dict[str, Any]] = []
    for _ in range(MAX_FOLLOWER_PAGES):
        page = None
        kind = "other"
        for attempt in range(PAGE_ATTEMPTS):
            if attempt:
                sleeper(retry_delay)
            page = fetch(url, 20)
            kind = _classify(page)
            pages.append({
                "url": url,
                "http_status": page.status_code,
                "elapsed_ms": page.elapsed_ms,
                "kind": kind,
                "attempt": attempt + 1,
            })
            if kind == "ok":
                break
        if kind != "ok":
            raise DiaryYearError(
                "scrape_blocked" if kind == "blocked" else "scrape_failed",
                f"Could not read the followers list at {url}.",
                {"pages": pages, "followers_so_far": len(followers), "reported_count": reported},
            )
        found, total, nxt = parse_followers_html(page.text)
        if total is not None:
            reported = total
        for name in found:
            if name == seed or name in seen:
                continue
            seen.add(name)
            followers.append(name)
        if not nxt:
            break
        sleeper(page_delay)
        url = urljoin(BASE_URL + "/", nxt)
    else:
        raise DiaryYearError(
            "scrape_failed",
            "The followers list did not end within the page limit.",
            {"pages": pages, "followers_so_far": len(followers), "reported_count": reported},
        )
    if reported is not None and len(followers) != reported:
        raise DiaryYearError(
            "scrape_failed",
            f"Read {len(followers)} followers, but the page says {reported}.",
            {"pages": pages, "followers_so_far": len(followers), "reported_count": reported},
        )
    return {"followers": followers, "reported_count": reported, "pages": pages}


def _index_path(year: int) -> Path:
    return store_root() / str(year) / "index.json"


def _write_index(year: int, payload: dict[str, Any]) -> None:
    path = _index_path(year)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)


def refresh_follower_wrapped(
    seed: str,
    year: int,
    *,
    fetch: Optional[Fetch] = None,
    sleeper: Callable[[float], None] = time.sleep,
    page_delay: float = PAGE_DELAY_SECONDS,
    user_delay: float = USER_DELAY_SECONDS,
    deadline_seconds: float = USER_DEADLINE_SECONDS,
    only: Optional[list[str]] = None,
) -> dict[str, Any]:
    """Re-read followers and rewrite each stored diary. Safe to run again after a crash."""
    fetch = fetch or _default_fetch
    seed = seed.strip().lstrip("@").lower()
    started = time.perf_counter()
    report: dict[str, Any] = {
        "seed": seed,
        "year": year,
        "started_at": _now(),
        "followers_complete": False,
        "followers": [],
        "reported_count": None,
        "wrote": [],
        "failed": [],
        "kept_previous": [],
    }
    if only is None:
        listing = read_followers(seed, fetch=fetch, sleeper=sleeper, page_delay=page_delay)
        followers = listing["followers"]
        report["followers"] = followers
        report["reported_count"] = listing["reported_count"]
        report["list_pages"] = listing["pages"]
        report["followers_complete"] = True
        _write_index(year, {
            "seed": seed,
            "year": year,
            "synced_at": _now(),
            "reported_count": listing["reported_count"],
            "followers": followers,
        })
        targets = [seed] + followers
    else:
        targets = []
        for name in only:
            cleaned = name.strip().lstrip("@").lower()
            if cleaned and cleaned not in targets:
                targets.append(cleaned)
        report["followers_complete"] = None
        report["only"] = targets

    for index, username in enumerate(targets):
        if index:
            sleeper(user_delay)
        user_started = time.perf_counter()
        try:
            payload = scrape_diary_year(
                username,
                year,
                fetch=fetch,
                sleeper=sleeper,
                deadline_seconds=deadline_seconds,
                allow_rss=False,
            )
        except DiaryYearError as exc:
            item = {
                "username": username,
                "code": exc.code,
                "message": exc.message,
                "elapsed_ms": int((time.perf_counter() - user_started) * 1000),
            }
            report["failed"].append(item)
            previous = store_root() / str(year) / f"{username}.json"
            if previous.is_file():
                report["kept_previous"].append(username)
            continue
        if (payload.get("coverage") or {}).get("partial"):
            report["failed"].append({
                "username": username,
                "code": "partial_diary",
                "message": "The diary did not finish within the page cap, so the previous file was left in place.",
                "elapsed_ms": int((time.perf_counter() - user_started) * 1000),
            })
            continue
        path = write_stored_year(payload)
        report["wrote"].append({
            "username": username,
            "path": str(path),
            "entries": (payload.get("stats") or {}).get("entry_count"),
            "elapsed_ms": int((time.perf_counter() - user_started) * 1000),
        })
    report["finished_at"] = _now()
    report["elapsed_ms"] = int((time.perf_counter() - started) * 1000)
    report_path = store_root() / str(year) / "last_report.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return report


def main(argv: Optional[list[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Store full-year diaries for a member and their followers.")
    parser.add_argument("--seed", default="semihmutsuz")
    parser.add_argument("--year", type=int, default=2026)
    parser.add_argument("--users", default="", help="Comma-separated usernames to refresh without reading the followers list.")
    parser.add_argument("--user-delay", type=float, default=USER_DELAY_SECONDS)
    parser.add_argument("--page-delay", type=float, default=PAGE_DELAY_SECONDS)
    args = parser.parse_args(argv)
    only = [part for part in args.users.split(",") if part.strip()] or None
    try:
        report = refresh_follower_wrapped(
            args.seed,
            args.year,
            user_delay=args.user_delay,
            page_delay=args.page_delay,
            only=only,
        )
    except DiaryYearError as exc:
        print(json.dumps({
            "ok": False,
            "code": exc.code,
            "message": exc.message,
            "evidence": exc.evidence,
        }, ensure_ascii=False, indent=2))
        return 2
    print(json.dumps({
        "ok": not report["failed"],
        "followers": len(report["followers"]),
        "reported_count": report["reported_count"],
        "wrote": len(report["wrote"]),
        "failed": report["failed"],
        "elapsed_ms": report["elapsed_ms"],
    }, ensure_ascii=False, indent=2))
    return 0 if not report["failed"] else 1


if __name__ == "__main__":
    sys.exit(main())
