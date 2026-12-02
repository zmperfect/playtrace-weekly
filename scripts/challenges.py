"""Derive a small, testable design question from this game's collected material."""

import re


def editorial_challenge(game):
    note = game.get("designChallenge")
    if (isinstance(note, dict) and not note.get("automatic")
            and all(isinstance(note.get(key), str) and note[key].strip()
                    for key in ("focus", "impact", "test"))):
        return note
    return None


def reuse_challenge(game, previous):
    # Callers match the store identifier first. Keep a reference editor's note
    # ahead of an archive note, and let either replace an automatic suggestion.
    note = editorial_challenge(previous)
    if note and not editorial_challenge(game):
        game["designChallenge"] = note.copy()


# Every match is made against a passage describing play. Category names and
# video titles alone cannot establish that a particular action took place.
OBSERVATIONS = (
    (r"抽牌|抽一张|补牌|draw(?:s|ing)? (?:a |two |three |new )?cards?\b",
     "补牌时，玩家要能看清哪一张刚进手，哪几张是上回合留下的。",
     "如果整手牌一起挪位，玩家会重新读一遍所有牌，也容易误用原本要留的那张。",
     "摆三张手牌，每轮用掉一张再补一张。分别试原位补牌和整手重排，让人指出新牌和最初留下的牌，记录哪轮认错。"),
    (r"弹反|招架|parr(?:y|ies|ied|ying)\b",
     "提示要让玩家读出这一下接早了、接准了，还是按晚了。",
     "三种结果看起来相近，玩家下一次只会加快连按，很难判断该提前还是推迟。",
     "画一个来回摆动的点，做一键接球。先让早按和晚按共用提示，再分别给出方向提示，记录下一次按键是否朝正确方向修正。"),
    (r"起跳|跳跃|跳上|跃过|jump(?:s|ing)? (?:onto|over|across)\b",
     "玩家看见的起跳边缘，要和还能成功起跳的位置对得上。",
     "脚还在平台边缘却没跳起来，失败会像按键失灵，下一次也很难修正。",
     "搭两块平台并标记按键时脚的位置。只改离开边缘后还能起跳的时间，让人重复跳过同一缺口，回看失败时他以为自己站在哪。"),
    (r"过弯|入弯|刹车|brak(?:e|es|ing)\b|cornering\b",
     "弯道要提前露出足够的路面，让人能在进弯前选减速点。",
     "刹晚和路线选错都会冲出去。看不见弯的走向时，玩家会在下次尝试时一起乱改。",
     "画一条自动前进的弯道，只做刹车键。用两种可见前方距离重跑，记下按键位置，再问玩家是根据哪一段路开始减速的。"),
    (r"收线|咬钩|抛竿|reel(?:s|ing)? in\b|cast a line\b",
     "等待时的普通动静要和该收线的信号分得开。",
     "两种动静差别太小，玩家可能每次浮标一动就按键，错过后也不知道早在何处。",
     "做一个浮标和一个按键，固定每轮的三次动静，只改有效信号的形状。请人见到时按下，分开计数误按和漏按。"),
    (r"线索|猜密码|推理出|clues?\b|deduc(?:e|ing)\b",
     "线索要能排除一个看似合理的答案，让玩家有办法检查自己的猜想。",
     "两个解释都能说通，玩家就只能逐个提交，猜中也说不出依据。",
     "画两张候选答案卡和两张线索卡，先只给一条线索，再亮出第二条。请人划掉一个答案，说出是哪一处细节让他改判。"),
    (r"配方|合成材料|消耗材料|crafting recipe|craft .{0,24} (?:from|using)\b",
     "提交配方前，玩家要能预判消耗了哪些材料，还剩什么可以做。",
     "做对第一件物品后才发现另一份订单也要同一材料，玩家看不到自己在哪步用掉了机会。",
     "摆两张共享一种材料的配方卡，用三枚筹码付费。只切换是否预览扣料后的余量，请人在确认前预测还能做哪一件，再翻卡核对。"),
)


def evidence(game):
    video = game.get("video") or {}
    for media in (video, video.get("preview") or {}):
        segment = media.get("segment") or {}
        if segment.get("method") == "editor" and segment.get("cue"):
            yield segment["cue"]
    review = game.get("review") or {}
    for key in ("core", "appeal"):
        if review.get(key):
            yield review[key]
    if game.get("mechanic"):
        yield game["mechanic"]


def passage(text, match=None):
    """Use a short slice near the action even when it occurs late in the copy."""
    text = text.strip().removeprefix("「").removesuffix("」（作者原文）").removesuffix("」（摘自商店介绍）")
    if match and len(text) > 48:
        for clause in re.split(r"[。！？；，\n]|(?<=[.!?])\s+", text):
            if re.search(match, clause, re.I):
                text = clause.strip()
                break
    if len(text) <= 48:
        return text
    position = re.search(match, text, re.I).start() if match else 0
    start = max(0, position - 12)
    return ("…" if start else "") + text[start:start + 48].strip() + ("…" if start + 48 < len(text) else "")


def automatic_challenge(game):
    material = list(evidence(game))
    for text in material:
        for pattern, focus, impact, test in OBSERVATIONS:
            if re.search(pattern, text, re.I):
                return {"focus": f"从「{passage(text, pattern)}」这处细节入手。{focus}",
                        "impact": impact, "test": test, "automatic": True}

    title = game["title"]
    # add_prototype_ideas has already validated these entries. Its generic
    # observation exercise supplies no additional evidence about the game.
    for idea in game.get("prototypeIdeas", []):
        if idea["title"] != f"猜《{title}》的下一步":
            return {
                "focus": f"在「{idea['title']}」里，试玩者能提前看出这条关系吗？{idea['keep']}",
                "impact": "如果只能在操作结束后理解结果，重开时试玩者仍会逐个试选项，难以有意重现上次的结果。",
                "test": f"先把「{idea['title']}」的起始局面画在纸上，让人圈出会随选择改变的地方。"
                        f"带着这个预测再试一次。{idea['playtest']}",
                "automatic": True,
            }

    context = f"结合这条描述「{passage(material[0])}」，" if material else ""
    return {
        "focus": f"{context}取《{title}》实机中第一次可见的状态变化，检查玩家能否看出画面里哪一处会响应操作。",
        "impact": "如果可操作的物体看起来和背景一样，试玩者会点遍画面，成功后也不知道刚才点中了什么。",
        "test": "照着片段把变化前后各画一张，只保留两个可能响应的区域。先让人指选并预测结果，揭开第二张，再只给真正变化的区域加一处轮廓提示，换人重试并记录首次选对的次数。",
        "automatic": True,
    }
