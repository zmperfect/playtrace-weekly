"""Validate the curated reader data locally without network access."""
from collections import Counter
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlparse

DIST = Path(__file__).resolve().parents[1] / "dist"
DATA = DIST / "data"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def steam_id(url):
    match = re.search(r"/app/(\d+)", url or "")
    return match[1] if match else None


def validate(game):
    key = game["id"]
    assert key.startswith("ref-") and game["title"].strip()
    assert date.fromisoformat(game["releaseDate"]).year == game["year"], key
    assert "口碑精选" in game["genres"] and len(game["genres"]) > 1, key
    assert game["core"] and game["lesson"] and game["mechanics"], key
    assert game["pickStudy"]["rule"] and game["pickStudy"]["edition"], key

    r = game["reception"]
    date.fromisoformat(r["date"])
    assert r["scope"] == "全部语言" and r["label"], key
    assert 0 < r["positive"] <= r["count"] and isinstance(r["count"], int), key
    assert abs(100 * r["positive"] / r["count"] - r["percent"]) <= .05001, key
    assert steam_id(game["url"]) and steam_id(game["url"]) == steam_id(r["source"]), key
    assert urlparse(r["source"]).hostname == "store.steampowered.com", key

    art = game["artBrief"]
    assert len(art["shots"]) == len(set(art["shots"])) == len(art["captions"]) == 4, key
    assert all(art["captions"]) and art["styles"] and art["difficulty"] in {"友好", "适中", "较难"}, key
    assert art["palette"] and all(re.fullmatch("#[0-9A-Fa-f]{6}", c) for c in art["palette"]), key
    assert game["image"] in art["shots"], key
    assert len(game["prototypeIdeas"]) == 2, key
    for idea in game["prototypeIdeas"]:
        assert all(idea.get(k) for k in ("title", "keep", "change", "build", "playtest")), key
        assert idea["days"] in (1, 2), key
    assert all(game["designChallenge"].get(k) for k in ("focus", "impact", "test")), key
    assert game["criticNote"]["text"] and game["criticNote"]["label"], key
    urls = [game["criticNote"]["url"], game["sourceUrl"], game["yearSourceUrl"], art["source"], *art["shots"]]
    assert len(game["designNote"]["sections"]) >= 3, key
    for section in game["designNote"]["sections"]:
        assert section["sources"] and section["text"] and section["heading"], key
        urls.extend(s["url"] for s in section["sources"])
    for url in urls:
        assert urlparse(url).scheme in {"http", "https"} and urlparse(url).hostname, (key, url)

    video = game["video"]
    assert video["creator"] and video["title"] and video["id"] in video["url"], key
    if video["provider"] == "bilibili":
        assert re.fullmatch("BV[a-zA-Z0-9]{10}", video["id"]), key
        assert video["page"] == 1 or f'p={video["page"]}' in video["url"], key
    part = video["segment"]
    assert part["basis"] == "visual" and part["method"] == "editor" and part["cue"], key
    assert part["end"] - part["start"] == 30 and len(part["moments"]) == 3, key
    start = part["start"]
    for shot in part["moments"]:
        assert shot["start"] == start < shot["end"] and shot["label"], key
        start = shot["end"]
    assert start == part["end"], key


def main():
    entries = load(DATA / "picks.json")
    groups = Counter(g["pickStudy"]["group"] for g in entries)
    frontend = (DIST / "picks.js").read_text(encoding="utf-8")
    assert all(f'"{g}"' in frontend for g in groups)
    ids, stores, frames, videos = set(), set(), set(), set()
    for path in DATA.glob("*.json"):
        if path.name in {"picks.json", "issues.json"}:
            continue
        archive = load(path)
        for other in archive if isinstance(archive, list) else archive.get("games", []):
            ids.add(other["id"])
            stores.add(steam_id(other.get("url")))
    for g in entries:
        validate(g)
        app = steam_id(g["url"])
        assert g["id"] not in ids and app not in stores, g["title"]
        ids.add(g["id"])
        stores.add(app)
        imgs = g["artBrief"]["shots"]
        assert not frames.intersection(imgs), g["id"]
        frames.update(imgs)
        v = g["video"]
        key = (v.get("id"), v.get("page", 1), v["segment"]["start"])
        assert key not in videos, g["id"]
        videos.add(key)
    assert sorted(g["pickStudy"]["order"] for g in entries) == list(range(1, len(entries) + 1))
    print(f"{len(entries)} games / {len(groups)} groups / {len(videos)} clips / {len(frames)} screenshots")


if __name__ == "__main__":
    main()
