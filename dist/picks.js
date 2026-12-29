"use strict";

const picksTag = "口碑精选";
const pickQuestions = new Map(Object.entries({
  "节奏与听觉": "把画面里最亮的部分遮住，试试用弯道、盒盖或弹幕的轮廓预测下一拍。哪种提示最容易跟上？",
  "运动与技巧": "先猜车轮或球的落点，再回看它离地时的方向。你是从姿势、蓄力条，还是碰撞后的停顿读出力度的？",
  "调查与推理": "同一个推断，分别用填词、翻译和出示证物来回答。哪种方式最能让你说清证据在哪？",
  "恐怖与心理": "记住走廊里的一件东西、门外的声响或旁白的一句话。它下一次出现时，是什么让你不敢再照原样做？",
  "工厂与编程": "沿着一份原料追到下一个工位。要是那里缺货，你会先挪传送带、检查运输船，还是改一拍指令？",
  "城市与聚落": "先看一名居民、一座暖炉或一块地的邻居。为了让这里多运转一轮，你会先绕开哪一个瓶颈？",
  "派对与整蛊": "试着在笑出声前停一下。刚才出乎意料的是谁放的陷阱、脚下的变化，还是别人先一步到达终点？",
  "沟通与协作": "只能对队友说一句话，你会告诉他下一步去哪儿，还是告诉他一件只有你能看见的事？",
  "弹幕与街机": "先找出一条安全路线，看看决定它的是同伴的位置、弹幕的空隙，还是房间里的障碍物。",
  "格斗与对抗": "先猜下一拳打在哪儿。哪一款给你时间看落点，哪一款让你从击退和反弹里接下一招？",
  "物理与破坏": "要是能提前看见一处会断的地方，你会挪动支架、拆掉它，还是等车压上去再试？",
  "海洋与远航": "还有一件东西就在眼前。你会因为氧气、天色，还是手里这件工具快用坏了而放弃？",
  "荒野与生存": "决定你下一步往哪走的，是通向未知的小路、快熄灭的火把，还是家里还缺的一样东西？",
  "温馨日常": "想想主线暂时停下来时，还有什么值得多待一分钟。去山路旁开个箱子，修一段拱桥，或给朋友看看刚钓上来的鱼？",
  "空间与错觉": "一扇窗、一个立方体、一段直廊。换个观察位置，原来挡住你去路的东西会变成什么？",
  "时间与循环": "再给一次机会，真正留下来的是手里的物品、对别人命运的预知，还是一次失败带来的线索？",
  "互动叙事": "把选择写成一个动作。走进一扇门、蹬腿荡秋千、派一名队员出勤，各自替代了哪句话？",
  "地图与探索": "找一条还没走过的路。说明书上的图、挡路的对手和岩壁上的手点，分别给你什么提示？",
  "放置与增量": "如果十秒钟都不操作，哪一项还在增长？再点一下，看看自己刚刚省掉了哪一步。",
  "物品与整理": "把眼前的物件挪一格。它会让图案完整、让邻座满意，还是让下一次攻击更强？",
  "单键与鼠标": "看手松开的那一下。方块落地、长号断音、攀岩者失去支点，哪一种最容易预判后果？",
  "街机与冲分": "只盯紧一个数字，试着决定什么时候出手。你更在意离过关还差几分、还剩几次，还是还能撑几秒？",
  "角色与抉择": "遇到同一个难题，换一种身份会改变什么？看看酒馆里的一句追问、战场上的一次出手和分身的一段回忆。",
  "日式冒险": "记住下一位行动者的位置，等镜头转回来。出招顺序、角色脚下的圆圈、场景边线，谁在帮你保持方向感？",
  "视觉小说": "给角色回一条短信、端一杯饮料、反驳一句话。哪种操作最像你真的在和对面的人交流？",
  "电影化叙事": "试着在提示出现前找出那一刻改变了什么。是多出一句能说的话、重新获得一件东西，还是被人记住了态度？",
  "农场与养成": "挑一块地、一格背包和一个水箱。哪个空位或数字会让你临时改变今天的计划？",
  "职业模拟": "工具扫过表面，怎样一眼看出还差最后一点？比较残留的泥、零件虚影和失重中仍在晃动的船板。",
  "经营与服务": "在餐厅、卡牌店和博物馆里，顾客看到的是最后一步。往回追两步，哪里最容易让人白等？",
  "太空与星球": "把镜头从脚下拉远。高度表、返程氧气和星体轨迹各自告诉你什么？试着只用这一条线索决定下一步。",
  "近战与腾挪": "看下一步能不能走得更大胆。接住连击的节拍、近在眼前的敌人和井壁上的钩点，分别给了你多长时间？",
  "地牢与构筑": "先猜下一张牌、下一次冲刺或下一个拐弯。刚才拿到的强化改变了你的选择，还是只让数字变大？",
  "射击与配合": "瞄准的同时，还得照看哪里？试试轮流盯住场上的法术范围、侧边的方格和被烟雾挡住的下一个目标。",
  "联机与整活": "动手前先看看旁边的人在做什么。钓起鱼、藏进涂鸦、瞄好球洞以后，别人还能从哪一步插手？",
  "取景与观察": "相机举起、鸟儿入框、箱体转动。只改变观察角度时，哪件原来做不到的事突然能做了？",
  "小镇与布置": "从一处空位开始。一个拱门、一排书脊和墙上的搁板各自在邀请你放下什么？",
  "夸张与喜剧": "把牙齿当路标，把罐子滚成球，站在路桩旁边和它差不多高。哪一次比例变化最让你想伸手试试？",
  "无言的旅途": "关掉字幕，只看鱼背上的光、冒出的黑烟和沙地上的尾迹。你能说出哪里该停、哪里该加速吗？",
  "开放世界与支线": "主角换了位置、书里藏着技能、草丛里多了一行脚印。是哪一个细节让你暂时放下眼前的任务？",
  "空间与机关": "先找能用的墙、能搬的圆片和缠白绳的横梁。如果拿掉按钮提示，你还能猜到它们会怎么改变眼前的路吗？",
  "近战与反击": "把注意力放到出手之后。斧头回到手里、拳头换向、对手露出空档，哪一帧让你知道下一击可以开始了？",
  "潜行与路线": "留在门后、翻上屋顶、打灭路灯。哪个动作让你确信自己下一步走出去也不会被发现？",
  "中式悬疑": "看一块接头、一张验单和一把字锁。你是在哪个细节上第一次想到，旁边那件寻常物品也许能派上用场？",
  "联机与突围": "烟里的血条、洞里的缆绳和传送器的光圈，你会跟着哪个信号停下来，转身看看队友还在不在？",
  "生存与追逐": "试着在门口、走廊或屋顶选一条退路。哪次转头是为了避开眼前的危险，哪次是为下一个落脚点做准备？"
}));
const pickFamilies = new Map(Object.entries({
  "动作对战": [
    "格斗与对抗",
    "近战与反击",
    "潜行与路线",
    "近战与腾挪",
    "弹幕与街机",
    "地牢与构筑",
    "运动与技巧"
  ],
  "短局休闲": [
    "节奏与听觉",
    "单键与鼠标",
    "街机与冲分",
    "物品与整理",
    "放置与增量",
    "温馨日常"
  ],
  "多人同乐": [
    "派对与整蛊",
    "沟通与协作",
    "射击与配合",
    "联机与突围",
    "联机与整活"
  ],
  "解谜创意": [
    "调查与推理",
    "中式悬疑",
    "时间与循环",
    "空间与错觉",
    "空间与机关",
    "物理与破坏",
    "取景与观察"
  ],
  "模拟经营": [
    "工厂与编程",
    "城市与聚落",
    "小镇与布置",
    "农场与养成",
    "职业模拟",
    "经营与服务",
    "太空与星球"
  ],
  "探索生存": [
    "海洋与远航",
    "荒野与生存",
    "地图与探索",
    "开放世界与支线",
    "恐怖与心理",
    "生存与追逐",
    "无言的旅途"
  ],
  "故事角色": [
    "角色与抉择",
    "日式冒险",
    "视觉小说",
    "电影化叙事",
    "互动叙事",
    "夸张与喜剧"
  ]
}));

// A cached reader may fall back to a newer unversioned archive after a deploy.
// Keep its extra groups selectable without changing the editorial taxonomy.
let availablePickFamilies = pickFamilies;
function refreshPickFamilies(games) {
  const known = new Set([...pickFamilies.values()].flat());
  const extra = new Set();
  for (const game of games) {
    const group = game.pickStudy?.group;
    if (group && !known.has(group)) extra.add(group);
  }
  availablePickFamilies = extra.size ? new Map([...pickFamilies, ["新增玩法", [...extra]]]) : pickFamilies;
}

function pickFamily(group) {
  for (const [name, groups] of availablePickFamilies) {
    if (name === group || groups.includes(group)) return name;
  }
  return "";
}

function matchesPickGroup(group, game) {
  const specific = game.pickStudy?.group;
  return specific === group || availablePickFamilies.get(group)?.includes(specific);
}

const pickOrders = new Map([
  ["", "按玩法分组"], ["likes", "好评数最多"], ["ratio", "好评率最高"], ["new", "最近发行"]
]);

function pickFilters(params, genre) {
  if (genre !== picksTag) return {};
  const group = params.get("group"), sort = params.get("sort");
  return {
    group: pickFamily(group) ? group : "",
    play: params.get("play") || "",
    sort: pickOrders.has(sort) ? sort : "",
    likes: ["10000", "50000", "100000"].includes(params.get("likes")) ? params.get("likes") : ""
  };
}

function pickOrder(sort, a, b) {
  const x = a.reception, y = b.reception;
  if (!x || !y) return Number(!!y) - Number(!!x);
  const byLikes = y.positive - x.positive;
  const byRatio = y.positive / y.count - x.positive / x.count;
  if (sort === "ratio") return byRatio || byLikes;
  if (sort === "likes") return byLikes || byRatio;
  if (sort === "new") return (b.releaseDate || String(b.year)).localeCompare(a.releaseDate || String(a.year)) || byLikes;
  return a.pickStudy.order - b.pickStudy.order;
}

function pickReception(game) {
  const { label, positive, count, scope, source, date } = game.reception;
  const row = element("div", "pick-reception");
  const format = n => n.toLocaleString("zh-CN");
  const rate = (positive * 100 / count).toFixed(1) + "%";
  row.append(element("strong", "", rate + " 好评"), element("span", "", format(positive) + " / " + format(count) + " 条"));
  const url = safeUrl(source);
  if (url) {
    const link = watchLink(url, "Steam · " + label, "查看《" + game.title + "》的 Steam 玩家评价");
    link.title = date + " · " + scope + " · Steam 购买者";
    row.append(link);
  }
  row.append(element("small", "", date.replaceAll("-",".") + " · " + scope + " · Steam 购买者"));
  return row;
}

function pickNavigation(nav, filters) {
  const pool = filteredLibrary({ ...filters, group: "" });
  const counts = new Map();
  for (const game of pool) {
    const group = game.pickStudy?.group;
    counts.set(group, (counts.get(group) || 0) + 1);
  }
  const selected = pickFamily(filters.group);
  const families = element("div", "race-groups pick-families");
  const groups = element("div", "race-groups pick-groups");
  function chip(parent, group, label, n, active) {
    const a = element("a", "", label);
    a.append(element("span", "", " · " + n));
    a.href = libraryUrl({ ...filters, group });
    if (active) a.setAttribute("aria-current", group === filters.group ? "page" : "true");
    parent.append(a);
  }
  chip(families, "", "全部", pool.length, !selected);
  for (const [name, members] of availablePickFamilies) {
    const total = members.reduce((n, group) => n + (counts.get(group) || 0), 0);
    if (!total && name !== selected) continue;
    chip(families, name, name, total, name === selected);
    if (name !== selected) continue;
    for (const group of members) {
      const n = counts.get(group) || 0;
      if (n || group === filters.group) chip(groups, group, group, n, group === filters.group);
    }
  }
  const options = element("div", "pick-options");
  function menu(key, label, pairs) {
    const wrap = element("label");
    const select = element("select");
    for (const [value, title] of pairs) select.append(new Option(title, value));
    select.value = filters[key] || "";
    select.id = "pick-" + key;
    select.addEventListener("change", () => {
      const hash = libraryUrl({ ...libraryFilters(), [key]: select.value });
      if (hash !== location.hash) history.pushState(null, "", hash);
      refreshLibraryResults();
      document.getElementById(select.id)?.focus({ preventScroll: true });
    });
    wrap.append(element("span", "", label), select);
    options.append(wrap);
  }
  menu("sort", "排序", pickOrders);
  menu("likes", "好评条数", [["","不限"],["10000","1 万以上"],["50000","5 万以上"],["100000","10 万以上"]]);
  const gallery = element("a","race-launch", filters.view ? "返回口碑精选" : "查看专题画廊");
  gallery.href = libraryUrl({ ...filters, view: filters.view ? "" : "art" });
  const home = element("a","race-album","回到游戏库");
  home.href = "#library";
  options.append(gallery,home);
  nav.setAttribute("aria-label","口碑精选分组与排序");
  const next = [...counts.keys()].filter(group => group && group !== filters.group);
  if (next.length) {
    const explore = button("pick-surprise", "随机看一组", () => {
      location.hash = libraryUrl({ ...filters, group: next[Math.floor(Math.random() * next.length)] });
    });
    explore.title = "从当前筛选结果的其他玩法中随机挑一组";
    options.insertBefore(explore, gallery);
  }
  nav.replaceChildren(options, families);
  if (groups.childElementCount) nav.append(groups);
  if (!filters.view) {
    const applied = element("div", "pick-applied");
    for (const [key, label] of [["play", "玩法"], ["style", "画风"], ["level", "小样难度"]]) {
      if (!filters[key]) continue;
      const text = label + " · " + filters[key];
      const remove = element("a", "", text + " ×");
      remove.href = libraryUrl({ ...filters, [key]: "" });
      remove.setAttribute("aria-label", "移除筛选 " + text);
      applied.append(remove);
    }
    if (applied.childElementCount) nav.append(applied);
  }
  if (pickQuestions.has(filters.group)) nav.append(element("p","stealth-pair",pickQuestions.get(filters.group)));
}
