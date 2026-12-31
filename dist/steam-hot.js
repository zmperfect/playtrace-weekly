"use strict";

const hotTag = "Steam 热门";
const hotQuestions = new Map([
  ["搜打撤与射击", "两次交火之间，玩家为什么会收枪？对比一下换弹、搜东西和离开掩体，哪一步最容易让人犹豫？"],
  ["动作与手感", "看一次命中和一次落空。分别从哪一帧开始，你觉得自己可以转身、闪开或接下一招？"],
  ["竞技与对抗", "先找到双方都想抢的东西。一次绕路、换位或让步，怎样把下一次出手的机会换到自己手上？"],
  ["生存与建造", "第一次回家带回了什么？看看做出的第一件工具，怎样改变下一趟出门的路线。"],
  ["策略与构筑", "把画面停在投入资源之前。放弃眼前的收益，下一次选择能多出哪条路？"],
  ["角色与冒险", "两款游戏都把玩家带到岔路口时，谁靠远景吸引你走近，谁靠角色的新能力让你想回头？"],
  ["派对与协作", "队友第一次把事情搞砸时，别人能怎么补救？比较一下这次失误让人笑出来，还是让人想重开。"],
  ["模拟与放置", "升完一次级，刚才最花时间的步骤变快了吗？留意下一个让人停下来思考的环节。"],
  ["载具与体育", "方向已经改了，车身或身体还要多久才跟上？比较两个转向动作，看速度感藏在哪一段。"]
]);

// Topics that already have a destination in the library. The other editorial
// comparisons belong to this snapshot only, so they stay out of the genre bar.
const hotLibraryTopics = new Set([
  "FPS 手感", "动作手感", "潜行与敌人 AI", "即时战略 RTS", "回合制策略 TBS",
  "塔防与阵地防守", "模拟驾驶", "载具手感", "多人在线战术竞技"
]);
const hotTopicQuestions = new Map([
  ["FPS 手感", "听第一声枪响，再看停火后的准星。两把枪里，哪一把更容易判断下一发该什么时候打？"],
  ["动作手感", "把注意力放在命中的一瞬。哪些动作靠停顿强调重量，哪些靠敌人失衡给下一击让路？"],
  ["潜行与敌人 AI", "敌人从起疑到追击之前，给了玩家几次补救的机会？先观察他转头的那一下。"],
  ["即时战略 RTS", "试着跟踪同一笔资源。它从基地变成前线优势，中间要经过哪些命令？"],
  ["回合制策略 TBS", "先看谁能行动，再看谁能反击。把第一步让给另一名单位，结果会有什么不同？"],
  ["塔防与阵地防守", "第一处缺口出现后，哪一种补救最快？对照加固原地、改道和主动出击。"],
  ["模拟驾驶", "松开控制之后，载具还会向前或向侧面滑多远？看看第一次修正有没有过头。"],
  ["载具手感", "速度表先变，还是周围的景物先动？同样一次急转，换到另一种载具时你会提前多久操作？"],
  ["多人在线战术竞技", "玩家把视线从线上移到小地图时，什么信号足以让他放弃下一次补兵？"],
  ["搜打撤", "刚捡到一件贵重物品，玩家先看背包还是先听门口？哪一个声音最可能让他提前撤离？"],
  ["非对称追逃", "同一个转角，追的人和逃的人分别能看到什么？谁能利用短暂的视野空白改变路线？"],
  ["生存建造与驯养", "第一次带回一名伙伴后，哪些活可以交出去？腾出来的时间又花在了哪里？"],
  ["大战略", "一块不起眼的领地在什么时刻突然变得重要？先找出改写了它价值的那条新信息。"],
  ["回合与构筑", "对照选技能、拿道具和安排出手顺序。哪一次选择当下看不出收益，却改变了后面一整场战斗的打法？"],
  ["角色成长与探索", "带着新能力回到熟悉的地方，玩家会先试着开一条新路，还是挑战原来要绕开的对手？"],
  ["多人协作", "一个人刚刚腾出手时，另一个人正缺什么？游戏用什么动作让双方明白可以分工？"],
  ["放置与经营", "假设现在离开十分钟，回来时最想检查什么？哪件事值得出门前先安排？"],
  ["周末原型", "只留一个按钮、一个目标和一次失败反馈，哪一段操作仍会让人想马上再试？"],
  ["球场攻防", "防守者的重心刚偏向一边时，进攻者能否用第一步把这半拍优势留到出手？"]
]);
const hotCharts = new Map([["online", "在线人数榜"], ["sales", "全球热销榜"], ["both", "两榜都有"]]);
const hotStatuses = new Map([["ea", "抢先体验"], ["test", "测试中"]]);

function hotFilters(params, genre) {
  if (genre !== hotTag) return {};
  const chart = params.get("chart"), status = params.get("status");
  return {
    group: params.get("group") || "", play: params.get("play") || "", topic: params.get("topic") || "",
    chart: hotCharts.has(chart) ? chart : "", status: hotStatuses.has(status) ? status : ""
  };
}

function hotTopicsOf(game) {
  const topics = game.hotStudy?.topics || [];
  return topics.includes("模拟驾驶") && !topics.includes("载具手感") ? [...topics, "载具手感"] : topics;
}

function hotChartMatch(study, chart) {
  if (chart === "online") return study.rank > 0;
  if (chart === "sales") return study.rev > 0;
  if (chart === "both") return study.rank > 0 && study.rev > 0;
  return true;
}

function hotStatusOf(game) {
  const label = game.releaseStatus || game.reference?.releaseStatus || "";
  return label.includes("抢先体验") ? "ea" : label.includes("测试") ? "test" : "";
}

function matchesHot(game, filters) {
  const study = game.hotStudy;
  return study && (!filters.group || filters.group === study.group) &&
    (!filters.topic || hotTopicsOf(game).includes(filters.topic)) &&
    (!filters.status || filters.status === hotStatusOf(game)) && hotChartMatch(study, filters.chart);
}

function hotOrder(chart, a, b) {
  const key = chart === "sales" ? "rev" : chart ? "rank" : "order";
  return a.hotStudy[key] - b.hotStudy[key] || a.hotStudy.order - b.hotStudy.order;
}

function hotNavigation(nav, filters) {
  nav.setAttribute("aria-label", "按玩法、榜单、开放状态和专题筛选 Steam 热门游戏");
  const hotRows = libraryRows.filter(g => g.hotStudy);
  if (!hotRows.length) {
    // While the deferred archive is loading, the common status line below
    // handles both progress and retries. Never show a misleading zero here.
    nav.replaceChildren();
    return;
  }
  const box = element("div", "hot-browser");
  const source = element("div", "hot-source");
  const date = element("time", "", "2026.12.31");
  date.dateTime = "2026-12-31";
  source.append(date, element("span", "", "Steam 榜单快照"),
    watchLink("https://store.steampowered.com/charts/mostplayed", "在线人数榜", "打开 Steam 当前在线人数榜"),
    watchLink("https://store.steampowered.com/charts/topselling/global", "全球热销榜", "打开 Steam 当前全球热销榜"));
  const gallery = element("a", "race-launch", filters.view ? "返回 Steam 热门" : "查看专题画廊");
  gallery.href = libraryUrl({ ...filters, view: filters.view ? "" : "art", focus: "" });
  const home = element("a", "race-album", "回到游戏库");
  home.href = "#library";
  const routes = element("div", "hot-routes");
  routes.append(gallery, home);
  source.append(routes);

  // Each control counts against the other active filters, never itself.
  const pool = key => filteredLibrary({ ...filters, [key]: "" });
  const byGroup = pool("group");
  const groups = element("div", "race-groups hot-groups");
  const addGroup = (name, count) => {
    const link = element("a", "", name || "全部玩法");
    link.append(element("span", "", String(count)));
    link.setAttribute("aria-label", (name || "全部玩法") + "，" + count + " 款游戏");
    link.href = libraryUrl({ ...filters, group: name });
    if (name === filters.group) link.setAttribute("aria-current", "page");
    groups.append(link);
  };
  addGroup("", byGroup.length);
  const names = new Set([...hotQuestions.keys(), ...byGroup.map(g => g.hotStudy.group), filters.group]);
  for (const name of names) {
    if (!name) continue;
    const count = byGroup.filter(g => g.hotStudy.group === name).length;
    if (count || name === filters.group) addGroup(name, count);
  }

  const fields = element("div", "hot-fields");
  function menu(key, label, all, choices, match) {
    const rows = pool(key);
    const field = element("label");
    const select = element("select");
    select.id = "hot-" + key;
    select.append(new Option(all + " · " + rows.length, ""));
    for (const [value, title] of choices) {
      const n = rows.filter(game => match(game, value)).length;
      if (n || value === filters[key]) select.append(new Option(title + " · " + n, value));
    }
    select.value = filters[key];
    select.addEventListener("change", () => {
      const hash = libraryUrl({ ...libraryFilters(), [key]: select.value });
      if (location.hash !== hash) history.pushState(null, "", hash);
      refreshLibraryResults();
      document.getElementById(select.id)?.focus({ preventScroll: true });
    });
    field.append(element("span", "", label), select);
    fields.append(field);
  }
  const entries = items => [...new Set(items)].filter(Boolean).map(name => [name, name]);
  menu("chart", "热度来源", "不限榜单", hotCharts, (game, chart) => hotChartMatch(game.hotStudy, chart));
  menu("status", "开放状态", "不限状态", hotStatuses, (game, status) => hotStatusOf(game) === status);
  menu("topic", "对照专题", "全部专题", entries([...hotTopicQuestions.keys(), ...hotRows.flatMap(hotTopicsOf), filters.topic]),
    (game, topic) => hotTopicsOf(game).includes(topic));
  if (!filters.view) {
    const genres = [...libraryGenres, ...hotRows.flatMap(genresOf)].filter(name => name !== hotTag && !hotLibraryTopics.has(name));
    menu("play", "玩法分类", "不限分类", entries([...genres, filters.play]), (game, name) => genresOf(game).includes(name));
  }
  box.append(source, groups, fields);
  const question = hotTopicQuestions.get(filters.topic) || hotQuestions.get(filters.group);
  if (question) {
    const line = element("div", "hot-question");
    line.append(element("strong", "", "对照看"), element("span", "", question));
    if (hotLibraryTopics.has(filters.topic)) {
      const link = element("a", "race-album", "查看完整专题");
      link.href = libraryUrl({ genre: filters.topic, view: filters.view });
      line.append(link);
    }
    box.append(line);
  }
  if (!filters.view) {
    const active = element("div", "pick-applied");
    for (const key of ["style", "level"]) {
      if (!filters[key]) continue;
      const remove = element("a", "", filters[key] + " ×");
      remove.href = libraryUrl({ ...filters, [key]: "" });
      remove.setAttribute("aria-label", "移除筛选 " + filters[key]);
      active.append(remove);
    }
    if (active.childElementCount) box.append(active);
  }
  nav.replaceChildren(box);
}

// Keep the original groups, footage and interactive labs intact. A new title
// can be relevant to a topic without having that topic's bespoke comparison.
function splitHotTopic(filters, games) {
  const jump = document.getElementById("hot-jump");
  jump.hidden = true;
  jump.onclick = null;
  const related = hotLibraryTopics.has(filters.genre) ? games.filter(game => game.hotStudy) : [];
  if (!related.length) return { primary: games };
  const extra = element("section", "hot-extra");
  extra.id = "hot-extra";
  extra.tabIndex = -1;
  const title = element("h2", "", "Steam 热门 · " + filters.genre);
  title.id = "hot-extra-title";
  extra.setAttribute("aria-labelledby", title.id);
  const head = element("div", "hot-extra-head");
  const link = element("a", "race-album", "进入热门筛选");
  link.href = libraryUrl({ ...filters, genre: hotTag, topic: filters.genre });
  head.append(title, link);
  const cards = element("div", "library-results art-grid");
  cards.append(...related.sort((a,b) => hotOrder("", a, b)).map(game => artCard(game, "hotStudy", filters.genre === fpsTag)));
  extra.append(head, element("p", "", hotTopicQuestions.get(filters.genre)), cards);
  jump.hidden = false;
  jump.textContent = "直接看 Steam 热门 · " + related.length + " 款 ↓";
  jump.onclick = () => {
    extra.focus({ preventScroll: true });
    extra.scrollIntoView({ block: "start" });
  };
  return { primary: games.filter(game => !game.hotStudy), extra };
}
