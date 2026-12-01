"""Follower-list refresh: re-readable, overwrite-in-place, and unwilling to store a partial diary."""

from __future__ import annotations

import json

import pytest

from app.services.diary_year import DiaryYearError, FetchedPage, get_year_wrapped, scrape_diary_year
from app.services.follower_refresh import parse_followers_html, refresh_follower_wrapped


def _page(html: str, *, status: int = 200, url: str = "https://letterboxd.com/x") -> FetchedPage:
    return FetchedPage(status, html, {"content-type": "text/html"}, 10, "test", url)


def _followers(names: list[str], *, total: int, nxt: str | None) -> str:
    rows = "\n".join(f'<a href="/{name}/" class="name">{name}</a>' for name in names)
    link = f'<a class="next" href="{nxt}">Next</a>' if nxt else ""
    return (
        f'<html><title>followers</title>'
        f'<a href="/semihmutsuz/following/" class="tooltip" title="999 people">Following</a>'
        f'<a href="/semihmutsuz/followers/" class="tooltip" title="{total} people">Followers</a>'
        f'{rows}{link}</html>'
    )


def _diary(username: str, title: str) -> str:
    return f"""
    <html><head><title>Diary</title></head><body>
      <table><tr class="diary-entry-row">
        <td class="col-production">
          <div data-item-slug="{title}" data-item-name="{title} (1999)" data-item-link="/film/{title}/">
            <h2><a href="/film/{title}/">{title}</a></h2>
          </div>
        </td>
        <td class="col-releaseyear">1999</td>
        <td class="col-daydate"><a class="daydate" href="/{username}/diary/films/for/2026/01/02/">d</a></td>
        <td class="col-rating"><span class="rating rated-8">x</span></td>
        <td class="col-rewatch icon-status-off"></td>
      </tr></table>
    </body></html>
    """


def test_followers_page_parses_names_total_and_next_link():
    names, total, nxt = parse_followers_html(
        '<a href="/semihmutsuz/following/" class="tooltip" title="168&nbsp;people">Following</a>'
        '<a href="/semihmutsuz/followers/" class="tooltip" title="173&nbsp;people">Followers</a>'
        '<a href="/PatrickJane_/" class="name">Emin</a>'
        '<a class="next" href="/semihmutsuz/followers/page/2/">Next</a>'
    )
    assert names == ["patrickjane_"]
    assert total == 173
    assert nxt == "/semihmutsuz/followers/page/2/"


def test_refresh_rewrites_the_same_files_and_keeps_someone_who_unfollowed(monkeypatch, tmp_path):
    monkeypatch.setenv("YEAR_WRAPPED_DIR", str(tmp_path))
    lists = [
        ["ada", "bo"],
        ["ada", "cy"],
    ]
    call = {"n": 0}

    def fetch(url: str, _timeout: int) -> FetchedPage:
        if "/followers/" in url:
            call["n"] += 1
            names = lists[min(call["n"], len(lists)) - 1]
            nxt = None
            return _page(_followers(names, total=len(names), nxt=nxt), url=url)
        username = url.split("/")[3]
        return _page(_diary(username, f"film-{username}-{call['n']}"), url=url)

    first = refresh_follower_wrapped("semihmutsuz", 2026, fetch=fetch, sleeper=lambda _s: None, user_delay=0)
    assert first["followers"] == ["ada", "bo"]
    assert {item["username"] for item in first["wrote"]} == {"semihmutsuz", "ada", "bo"}
    bo_file = tmp_path / "2026" / "bo.json"
    first_bo = json.loads(bo_file.read_text(encoding="utf-8"))
    assert first_bo["source"] == "diary_html"
    assert first_bo["coverage"]["partial"] is False

    second = refresh_follower_wrapped("semihmutsuz", 2026, fetch=fetch, sleeper=lambda _s: None, user_delay=0)
    assert second["followers"] == ["ada", "cy"]
    assert (tmp_path / "2026" / "cy.json").is_file()
    assert bo_file.is_file()
    assert json.loads((tmp_path / "2026" / "ada.json").read_text(encoding="utf-8"))["entries"][0]["title"] == "film-ada-2"
    index = json.loads((tmp_path / "2026" / "index.json").read_text(encoding="utf-8"))
    assert index["followers"] == ["ada", "cy"]
    assert index["reported_count"] == 2


def test_a_blocked_diary_does_not_replace_a_stored_file(monkeypatch, tmp_path):
    monkeypatch.setenv("YEAR_WRAPPED_DIR", str(tmp_path))

    def ok(url: str, _timeout: int) -> FetchedPage:
        if "/followers/" in url:
            return _page(_followers(["ada"], total=1, nxt=None), url=url)
        return _page(_diary(url.split("/")[3], "heat"), url=url)

    refresh_follower_wrapped("semihmutsuz", 2026, fetch=ok, sleeper=lambda _s: None, user_delay=0)
    original = (tmp_path / "2026" / "ada.json").read_text(encoding="utf-8")

    def blocked(url: str, _timeout: int) -> FetchedPage:
        if "/followers/" in url:
            return _page(_followers(["ada"], total=1, nxt=None), url=url)
        return _page("<html><title>Just a moment...</title></html>", status=403, url=url)

    report = refresh_follower_wrapped("semihmutsuz", 2026, fetch=blocked, sleeper=lambda _s: None, user_delay=0)
    assert report["failed"]
    assert "ada" in report["kept_previous"]
    assert (tmp_path / "2026" / "ada.json").read_text(encoding="utf-8") == original
    served = get_year_wrapped("ada", 2026, fetch=blocked)
    assert served["stored"] is True
    assert served["entries"][0]["title"] == "heat"


def test_a_followers_page_is_read_on_the_second_attempt(monkeypatch, tmp_path):
    monkeypatch.setenv("YEAR_WRAPPED_DIR", str(tmp_path))
    calls = {"page2": 0}

    def fetch(url: str, _timeout: int) -> FetchedPage:
        if "/followers/page/" in url:
            calls["page2"] += 1
            if calls["page2"] == 1:
                return _page("<html><title>Just a moment...</title></html>", status=403, url=url)
            return _page(_followers(["ada", "bo"], total=2, nxt=None), url=url)
        if "/followers" in url:
            return _page(_followers(["ada"], total=1, nxt="/semihmutsuz/followers/page/2/"), url=url)
        return _page(_diary(url.split("/")[3], "heat"), url=url)

    report = refresh_follower_wrapped("semihmutsuz", 2026, fetch=fetch, sleeper=lambda _s: None, user_delay=0)
    assert calls["page2"] == 2
    assert report["followers"] == ["ada", "bo"]


def test_a_challenged_second_followers_page_does_not_replace_the_index(monkeypatch, tmp_path):
    monkeypatch.setenv("YEAR_WRAPPED_DIR", str(tmp_path))
    index = tmp_path / "2026" / "index.json"
    index.parent.mkdir(parents=True)
    index.write_text('{"followers":["kept"]}', encoding="utf-8")

    def fetch(url: str, _timeout: int) -> FetchedPage:
        if url.rstrip("/").endswith("/followers"):
            return _page(_followers(["ada"], total=173, nxt="/semihmutsuz/followers/page/2/"), url=url)
        return _page("<html><title>Just a moment...</title></html>", status=403, url=url)

    with pytest.raises(DiaryYearError) as caught:
        refresh_follower_wrapped("semihmutsuz", 2026, fetch=fetch, sleeper=lambda _s: None)
    assert caught.value.code == "scrape_blocked"
    assert json.loads(index.read_text(encoding="utf-8"))["followers"] == ["kept"]
    assert list(tmp_path.joinpath("2026").glob("*.json")) == [index]


def test_blocked_diary_html_is_not_replaced_by_the_profile_feed():
    seen: list[str] = []

    def fetch(url: str, _timeout: int) -> FetchedPage:
        seen.append(url)
        if url.endswith("/rss/"):
            return _page("<?xml version='1.0'?><rss><channel></channel></rss>", url=url)
        return _page("<html><title>Just a moment...</title></html>", status=403, url=url)

    with pytest.raises(DiaryYearError):
        scrape_diary_year("semihmutsuz", 2026, fetch=fetch, sleeper=lambda _s: None, allow_rss=False)
    assert not any(url.endswith("/rss/") for url in seen)
