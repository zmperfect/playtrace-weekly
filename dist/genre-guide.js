"use strict";

// Each name is a library filter. The examples come from games filed under that filter.
const genreGuideGroups = [
  {
    title: "操作与时机",
    entries: [
      ["动作", "看动作，抓时机", "《只狼》里，对手的刀落下来，你要在那一刻决定招架还是闪开。"],
      ["潜行", "留意角色有没有被发现", "《合金装备4》里，章鱼迷彩会模仿场景的颜色和纹理。看斯内克的衣服，再看屏幕上的迷彩指数，就能读懂游戏怎样判断他有多显眼。"],
      ["格斗", "读对手的起手，决定怎样回应", "《街头霸王 6》里，角色身后刚拉开彩色笔刷，你就能认出斗气迸放。轮到你决定怎样接这一招。"],
      ["射击", "瞄准、开火、确认命中", "《无畏契约》里，准星移到目标上，点下去，还要从画面判断这一下有没有打中。"],
      ["平台跳跃", "判断距离，找到落脚点", "《蔚蓝》里，同一个缺口，从哪里起跳、在哪一刻冲刺，决定能不能够到对岸。"],
      ["节奏", "听节拍，决定何时输入", "《节奏地牢》里，往哪一格走由你选，什么时候迈步由音乐给拍子。"]
    ]
  },
  {
    title: "推理与规划",
    entries: [
      ["解谜", "弄懂规则，找出解法", "《传送门》里，先想清楚从一扇门进去会从哪里出来，再决定把两扇门开在哪儿。"],
      ["策略", "预判局势，安排先后", "《植物大战僵尸》里，同一份阳光，种向日葵能让以后更宽裕，补防守能先撑过眼前这一波。"],
      ["模拟策略", "调动单位、分配资源，看局势怎样变化", "《文明 V》里，山口的一格只能站一支战斗单位。前排受伤时，你上一回合把后排摆在哪里，决定了现在有没有路让它撤回来。"],
      ["多人在线战术竞技", "跟兵线推进，和队友争夺地图目标", "《Dota 2》《英雄联盟》《王者荣耀》都可以先看小地图。假如队友在河道交手，而一波己方小兵刚好走到对方塔下，你会去支援，还是留下推塔？"],
      ["棋牌", "读桌面上的局势，决定这一手怎么走", "《雀魂》里，对手喊了立直，再看他之前丢过哪些牌。原本想留着凑一组的牌，现在也可能值得先打出去防守。"],
      ["卡牌", "在手牌和牌组里做取舍", "《小丑牌》里，每次出牌前都要决定保留哪几张、换掉哪几张，才有机会凑出想要的牌型。"],
      ["牌组构筑", "边玩边改牌组，决定以后会抽到什么", "《杀戮尖塔》里，战后可以从三张奖励里挑一张，也可以全部跳过。如果牌组已经很会打伤害，却总在需要防御时抽不到格挡，你还会再收一张攻击牌吗？"]
    ]
  },
  {
    title: "角色与故事",
    entries: [
      ["角色扮演", "用角色的身份和能力做选择", "《博德之门 3》里，同一场交涉，角色擅长什么会影响你能怎么开口。《女神异闻录 5 皇家版》里，带谁出战会改变队伍能打中哪些弱点。"],
      ["动作角色扮演", "把配装的选择带进实时战斗", "《怪物猎人：世界》里，换上大剑后，再看同一头怪物倒地，你要估算它多久会起身，决定这一刀能蓄多久。"],
      ["叙事冒险", "追踪线索，发现接下来会发生什么", "《星际拓荒》里，一段留言会让你改变下一站。不同星球上的发现，逐渐拼出同一个故事。"]
    ]
  },
  {
    title: "资源与建设",
    entries: [
      ["模拟经营", "分配有限资源，让系统运转", "《星露谷物语》里，今天花时间浇水，还是用积蓄添一套洒水器？这个决定会改变明天的安排。"],
      ["生存建造", "搜集材料，先解决眼前的需要", "《我的世界》的生存模式里，天快黑了，手头的材料可以先做工具，也可以先搭个过夜的地方。"]
    ]
  },
  {
    title: "运动与比赛",
    entries: [
      ["竞速", "用路线和过弯争取更短用时", "《极限竞速：地平线 6》里，入弯前松一点油门，有机会更早出弯加速。"],
      ["体育", "在运动规则里争取比分或成绩", "《火箭联盟》里，开的也是车。这次你要读的是球的落点，决定自己抢球还是回防。"]
    ]
  },
  {
    title: "每局结构与游玩方式",
    entries: [
      ["短平快", "几秒钟内做决定，马上看到结果", "《瓦力欧制造》很快换题，《超级食肉男孩》则让你回到同一个起点，趁手还记得上次怎么跳，马上再试。"],
      ["Roguelike", "开新局，用这次拿到的东西想办法", "《哈迪斯》里，这一趟遇到的祝福会改变接下来的打法。周刊也把保留部分跨局成长的 Roguelite 收在这里。"],
      ["社交协作", "和同伴配合，一起完成目标", "《双人成行》里，一人把钉子钉进墙里，另一人用锤子钩住钉子荡过去。"],
      ["休闲", "按自己的步调玩一会儿", "《拆箱搬新家》里，可以花好几分钟给一件物品找位置，放下再回来也容易接着玩。"]
    ]
  }
];

function genreGuide() {
  const guide = element("div", "genre-guide");
  const head = element("header", "library-head");
  const back = element("a", "guide-back", "回到游戏库");
  back.href = libraryUrl();
  head.append(back, element("h1", "", "游戏分类速查"),
    element("p", "", "想不起类型名时，先问自己「我在游戏里反复做什么决定？」点一个分类，就能看库里的同类游戏。"));

  function row([name, cue, example, filters]) {
    const item = element("li");
    const link = element("a", "guide-row");
    link.href = libraryUrl(filters || { genre: name });
    const note = element("span", "guide-example", example);
    const genreLabel = genreLabels.get(name) || name;
    note.id = "guide-note-" + name.replaceAll(" ", "-");
    link.setAttribute("aria-label", genreLabel + "，" + cue + (/[。？！]$/.test(cue) ? "" : "。") + "查看同类游戏");
    link.setAttribute("aria-describedby", note.id);
    const label = element("span", "guide-label");
    label.append(element("strong", "", genreLabel), element("span", "guide-cue", cue), icon("arrow"));
    link.append(label, note);
    item.append(link);
    return item;
  }

  const groups = element("div", "guide-groups");
  for (const { title, entries } of genreGuideGroups) {
    const section = element("section", "guide-group");
    const list = element("ul", "guide-entries");
    list.append(...entries.map(row));
    section.append(element("h2", "", title), list);
    groups.append(section);
  }

  const overlap = element("section", "guide-overlap");
  overlap.append(element("h2", "", "容易混的几组"));
  for (const [pair, explanation, series] of [
    ["解谜和策略", "《传送门》问的是「怎样才能到出口？」。《植物大战僵尸》里好几种安排都能挡住这一波，你要权衡哪种更利于下一波。"],
    ["RPG 和 ARPG", "ARPG 是 RPG 的一个分支。初代《古剑奇谭》轮到你出手时，可以先在菜单里排好剑技和法术，再按提示打出组合技。《古剑奇谭三》里，北洛刚打到八连，红色预警就亮了。多接一剑还是马上撤开，得在那一刻决定。", "古剑奇谭"],
    ["卡牌和 Roguelike", "《小丑牌》里，留下哪张、换掉哪张，是卡牌。开新局后，围绕这次遇到的小丑牌重新搭配，是这款游戏的局内变化。"]
  ]) {
    const item = element("p");
    item.append(element("strong", "", pair), document.createTextNode(explanation));
    if (series) {
      const link = element("a", "guide-back", "对照看《" + series + "》两作的实机");
      link.href = libraryUrl({ q: series });
      item.append(" ", link);
    }
    overlap.append(item);
  }

  const terms = element("details", "guide-terms");
  terms.open = true;
  terms.append(element("summary", "", "常见游戏缩写 · 英文全称与中文类型"));
  const glossary = element("dl");
  for (const [abbr, fullName, meaning, hint, sourceLabel, sourceUrl] of [
    ["FPS", "First-Person Shooter", "第一人称射击", "从角色的眼睛看出去"],
    ["TPS", "Third-Person Shooter", "第三人称射击", "镜头在角色身外"],
    ["RPG", "Role-Playing Game", "角色扮演游戏"],
    ["ARPG", "Action Role-Playing Game", "动作角色扮演游戏", "在实时战斗中操控角色出招"],
    ["RTS", "Real-Time Strategy", "即时战略", "采集、生产和指挥同时进行，下令时战局仍在推进"],
    ["TBS", "Turn-Based Strategy", "回合制策略", "按回合下令和结算"],
    ["TD", "Tower Defense", "塔防", "沿敌人的路线布置火力，守住目标"],
    ["SLG", "Simulation Game", "模拟策略游戏", "如经营城池、调配资源", "行业报告第 83 页", "https://www.mct.gov.cn/whzx/bnsj/whscs/201305/W020130516550447658654.pdf#page=83"],
    ["SSG", "Science-Simulation Game", "科幻飞行模拟游戏", "早期中文分类的用法，如《自由空间》", "2005 年分类表", "https://games.sina.com.cn/o/z/xyj2/2005-03-27/215775.shtml"],
    ["SSG", "Sports Simulation Games", "体育模拟游戏", "电竞研究中的一种用法，如《FIFA》", "研究中的定义", "https://doi.org/10.1177/10468781231197175"],
    ["MOBA", "Multiplayer Online Battle Arena", "多人在线战术竞技", "如《英雄联盟》，两队各控英雄、推塔争胜"],
    ["MMO", "Massively Multiplayer Online", "大型多人在线", "可以和 RPG 等玩法类型组合"],
    ["MMORPG", "Massively Multiplayer Online Role-Playing Game", "大型多人在线角色扮演游戏"]
  ]) {
    const entry = element("div", "guide-term");
    const english = element("dd", "", fullName);
    english.lang = "en";
    const chinese = element("dd", "guide-term-meaning", meaning);
    if (hint) chinese.append(element("span", "guide-term-hint", hint));
    if (sourceUrl) chinese.append(" ", watchLink(sourceUrl, sourceLabel, `查看 ${abbr}（${meaning}）的出处`));
    const term = element("dt", "", abbr);
    const genre = genreByCode.get(abbr);
    if (genre) {
      const link = element("a", "", abbr);
      link.href = libraryUrl({ genre });
      link.setAttribute("aria-label", `查看${genreLabels.get(genre)}游戏`);
      term.replaceChildren(link);
    }
    entry.append(term, english, chinese);
    glossary.append(entry);
  }
  terms.append(glossary);

  const studies = element("section", "guide-studies");
  const studyLinks = element("ul", "guide-entries");
  studyLinks.append(
    row([animeActionTag, "迎击、消球，还是换人接力？", "《鸣潮》盯刀尖，《战双帕弥什》盯球列，《崩坏3》盯队友头像。再看《绝区零》换人挡招、《白银之城》自己闪开、《原神》换人留招。"]),
    row([feelTag, "看一个动作如何回应按键", "从《只狼》的招架或《黑暗之魂 III》的快慢刀开始。看过实机，再亲手比较两个版本。"]),
    row([fpsTag, "听开火的声音，看回弹与命中反馈", "在《无畏契约》的小原型里，先听点空和命中的声音，再换一版感受命中时镜头跟着停一下的区别。"]),
    row([tbsTag, "这一手能给下回合留下什么？", "看《文明6》怎样规划地块，在《三国志14》留意粮道，再试试《十回合征服》里每回合 3 点行动够不够用。"]),
    row([rtsTag, "先造一辆坦克，还是再添一辆矿车？", "在《红色警戒 2》看车队过窄口，在《魔兽争霸 3》看英雄脱围，在《帝国时代》看村民分工。到《两分钟坦克大战》里试试用一根手指调动全队。"]),
    row([defenseTag, "先拆障碍赚钱，还是先打怪？", "看《保卫萝卜》怎样切换目标，《王国保卫战》在哪里拦住敌人，《明日方舟》朝哪边部署干员。再去《边拆边守》试试自己能多贪几秒。"]),
    row([cardTag, "卡牌对战 · 这一手，什么时候出？", "对照《游戏王》的连锁、《炉石传说》的费用和《漫威终极逆转》的暗出牌。再试试六回合的《三路对决》，预判对方押哪一路。"]),
    row([autoTag, "队伍自动交手，胜负在哪一步决定？", "买棋、合成、排站位，再看队伍自动交手。对照《云顶之弈》和《酒馆战棋》，再试试只用三格排兵的《两分钟自走棋》。"]),
    row([tabletopTag, "出哪张牌，走到哪一格？", "五组游戏从看牌猜对手到掷骰买地。先对照三款麻将的听牌和结算，再到《麻将爆分》试试抢连击和攒同花色的取舍。"]),
    row([diceGroup, "什么时候值得少走几步？", "《大富翁4》可以少掷一颗骰子，《大富翁11》的机关会改变道路。去《暴富两分钟》试试用指定点数买下相邻的地。", { genre: tabletopTag, q: diceGroup }]),
    row([stealthTag, "守卫到底知道多少？", "对照八款《合金装备》，看守卫如何从转头确认、离岗调查到呼叫同伴。再从《崛起》观察近战的反击时机。"]),
    row([vehicleTag, "载具怎样回应操作", "从赛车手感进到模拟驾驶，比较卡车收油后的滑行、飞机触地时的位置和陷在泥里的车轮转速。"]),
    row([simulationTag, "让车停准，让飞机落稳", "看欧卡倒车时的两面后视镜，再试试满载时的制动距离。也可以从两段 A330 实机入手，对照驾驶舱和机外看见的接地动作。"]),
    row([racingTag, "速度感、抓地和漂移", "先看车尾和路肩，再看速度表。试驾同一段路，分别开关动态视野和镜头震动，比较哪一种更容易让你误判入弯速度。"])
  );
  studies.append(element("h2", "", "想研究手感时"), studyLinks);
  const designs = element("section", "guide-studies");
  const list = element("ul", "guide-entries");
  list.append(row([hotTag, "从 Steam 在线榜和全球热销榜找玩法", "从《永劫无间》的蓄力变招看到《怪物猎人：荒野》的方向修正。试着暂停在出手前，猜猜哪一帧还能改变主意。"]));
  list.append(row([picksTag, "按口碑找没玩过的类型", "试试从两款美术风格相近、操作却完全不同的游戏中，各找一条能在一天内做出来的规则。"]));
  for (const [name, topic] of designTopics) list.append(row([name, topic.cue, topic.intro]));
  designs.append(element("h2", "", "选两款，拆开一个玩法"), list);
  guide.append(head, terms, designs, groups, overlap, studies);
  return guide;
}
