"""Offline checks for the Steam charts collection and its weekly reuse."""
from collections import Counter
from datetime import date
import json
from pathlib import Path
import re
import sys
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from scripts import collect

DATA = ROOT / "dist" / "data"
INVITE = "steam-1422450"  # Deadlock


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def check_video(video, key):
    assert collect.editorial_segment(video) and video["creator"].strip() and video["title"].strip(), key
    url = urlsplit(video["url"])
    page = video.get("page", 1)
    assert url.scheme == "https" and video["id"] in video["url"], key
    if video["provider"] == "bilibili":
        assert url.hostname in {"www.bilibili.com", "bilibili.com"}, key
        assert re.fullmatch(r"BV[a-zA-Z0-9]{10}", video["id"]), key
        assert type(page) is int and page >= 1 and parse_qs(url.query).get("p", ["1"]) == [str(page)], key
    else:
        assert video["provider"] == "youtube" and url.hostname in {"www.youtube.com", "youtube.com", "youtu.be"}, key
        assert re.fullmatch(r"[\w-]{11}", video["id"], re.ASCII), key
    part = video["segment"]
    assert part["basis"] == "visual" and part["method"] == "editor" and part["cue"].strip(), key
    assert part["end"] - part["start"] == 30 and len(part["moments"]) == 3, key
    cursor = part["start"]
    for moment in part["moments"]:
        assert moment["start"] == cursor < moment["end"] and moment["label"].strip(), key
        cursor = moment["end"]
    assert cursor == part["end"], key
    return video["provider"], video["id"], page, part["start"]


def check_release(game, key, reference):
    assert game["yearNote"].strip() and collect.game_key(game["yearSourceUrl"]) == key, key
    if key == INVITE:
        assert game["releaseStatus"] == "邀请测试" and game["year"] is None and game["releaseDate"] is None, key
    else:
        assert date.fromisoformat(game["releaseDate"]).year == game["year"], key
        assert game.get("releaseStatus") in (None, "抢先体验"), key
    if game.get("releaseStatusSourceUrl"):
        assert collect.game_key(game["releaseStatusSourceUrl"]) == key, key
    # A conflicting store timestamp must not replace an editorial date or turn
    # an invitation into a released game.
    store = {"release": {"steam_release_date": 946684800}}
    release = collect.release_fields(store, game["url"], reference)
    for field in ("year", "releaseDate", "yearNote", "yearSourceUrl", "releaseStatus", "releaseStatusSourceUrl"):
        if field in game:
            assert field in release and release[field] == game[field], (key, field)


def check_content(game, key):
    for field in ("title", "titleEn", "core", "lesson", "genres", "mechanics"):
        assert game[field], (key, field)
    art = game["artBrief"]
    assert len(art["shots"]) == len(art["captions"]) == 4 and game["image"] in art["shots"], key
    assert all(c.strip() for c in art["captions"]), key
    assert all(collect.trusted_url(s, "steamstatic.com") for s in art["shots"]), key
    assert art["styles"] and art["difficulty"] in {"友好", "适中", "较难"}, key
    assert art["palette"] and all(re.fullmatch(r"#[0-9a-fA-F]{6}", color) for color in art["palette"]), key
    assert collect.editorial_challenge(game), key
    assert len(game["prototypeIdeas"]) == len(collect.valid_ideas(game["prototypeIdeas"])) == 2, key
    critic = game["criticNote"]
    assert critic["text"] and critic["label"], key
    links = [game["sourceUrl"], art["source"], critic["url"]]
    sections = game["designNote"]["sections"]
    assert len(sections) >= 3, key
    for section in sections:
        assert section["heading"] and section["text"] and section["sources"], key
        links.extend(s["url"] for s in section["sources"])
    awards = set()
    for record in game["awards"]:
        award = record["year"], record["event"], record["category"]
        assert award not in awards and record["status"] in {"winner", "nominee"}, (key, award)
        awards.add(award)
        links.append(record["url"])
    for link in links:
        url = urlsplit(link)
        assert url.scheme in {"https", "http"} and url.hostname, (key, link)


def check_snapshot(entries):
    studies = [game["hotStudy"] for game in entries]
    assert sorted(s["order"] for s in studies) == list(range(1, 77)), "Expected positions 1–76"
    # Read the same labels the reader uses so a renamed category cannot
    # silently leave its page empty.
    frontend = (DATA.parent / "steam-hot.js").read_text(encoding="utf-8")
    prefix = "const hotQuestions = new Map("
    assert frontend.count(prefix) == 1, "Missing group prompts"
    pairs, _ = json.JSONDecoder().raw_decode(frontend.split(prefix, 1)[1].lstrip())
    groups = {s["group"] for s in studies}
    assert len(groups) == len(pairs) == 9 and groups == set(dict(pairs)), groups
    assert all(group.strip() and prompt.strip() for group, prompt in pairs), "Empty group or prompt"
    for study in studies:
        assert study["edition"].strip() and study["rule"].strip(), study
        assert isinstance(study["topics"], list) and all(t.strip() for t in study["topics"]), study
        assert all(type(study[k]) is int and 0 <= study[k] <= 100 for k in ("rank", "rev")), study
        assert study["rank"] or study["rev"], study
        if study["rank"]:
            assert type(study["players"]) is int and type(study["peak"]) is int, study
            assert 0 < study["players"] <= study["peak"], study
        else:
            assert study["players"] is None and study["peak"] is None, study
    for chart, expected in (("rank", 48), ("rev", 53)):
        ranks = [s[chart] for s in studies if s[chart]]
        assert len(ranks) == len(set(ranks)) == expected, (chart, ranks)
    assert sum(bool(s["rank"] and s["rev"]) for s in studies) == 25, "Expected 25 games on both charts"
    statuses = Counter(g["releaseStatus"] for g in entries if g.get("releaseStatus"))
    assert statuses == {"抢先体验": 10, "邀请测试": 1}, statuses
    return groups


def main():
    entries = read(DATA / "steam-hot.json")
    groups = check_snapshot(entries)
    refs = collect.steam_references()
    seen, clips, shots, ideas = set(), set(), set(), set()
    shooting = set()
    for game in entries:
        key = collect.game_key(game["url"])
        assert key.startswith("steam-") and game["id"] == "ref-" + key and key not in seen, key
        seen.add(key)
        reference = refs.get(key)
        assert reference and reference.get("video") == game["video"], (key, "weekly clip")
        check_release(game, key, reference)
        check_content(game, key)
        clips.add(check_video(game["video"], key))
        study = game["hotStudy"]
        if "fpsVideo" in study:
            assert "FPS 手感" in study["topics"], key
            assert study["fpsVideo"]["question"].strip(), key
            shooting.add(check_video(study["fpsVideo"], key))
        shots.update(urlsplit(s).path for s in game["artBrief"]["shots"])
        ideas.update(idea["title"].strip() for idea in game["prototypeIdeas"])
    assert len(seen) == len(clips) == 76 and INVITE in seen, (len(seen), len(clips))
    assert len(shooting) == 10 and not shooting & clips, "Check alternate shooting clips"
    assert len(shots) == 304 and len(ideas) == 152, (len(shots), len(ideas))
    # An issue may revisit any title. A second permanent entry would duplicate it.
    for path in DATA.glob("*.json"):
        if path.name in {"issues.json", "steam-hot.json"}:
            continue
        archive = read(path)
        for other in archive if isinstance(archive, list) else archive.get("games", []):
            assert other["id"].removeprefix("ref-") not in seen, (path, other["id"])
            assert collect.game_key(other.get("url") or "") not in seen, (path, other["id"])
    print(f"{len(seen)} Steam games / {len(groups)} groups / {len(clips)} core clips + {len(shooting)} FPS clips / {len(shots)} images / {len(ideas)} ideas")


if __name__ == "__main__":
    main()
