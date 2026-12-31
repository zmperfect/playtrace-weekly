"use strict";

const tbsTag = "回合制策略 TBS";
const rtsTag = "即时战略 RTS";
const defenseTag = "塔防与阵地防守";
const cardTag = "卡牌对战";
const autoTag = "自走棋与自动战斗";
const tabletopTag = "棋牌与桌游";
const diceGroup = "掷骰与地图经营";
const stealthTag = "潜行与敌人 AI";
const feelTag = "动作手感";
const animeActionTag = "二次元动作";
const animePicks = "二次元新游";
const yearEndPicks = "年末新游";
const mobilePicks = "短平快手游";
const selectionFilters = new Map([
  [mobilePicks, ["全部手游", "有实机", "测试中", "微信小游戏", "美区已上线"]],
  [animePicks, ["全部新游", "可直接游玩", "测试前瞻"]],
  [yearEndPicks, ["全部选游", "正式上线", "抢先体验", "新关卡"]]
]);
const fpsTag = "FPS 手感";
const racingTag = "赛车手感";
const simulationTag = "模拟驾驶";
const vehicleTag = "载具手感";
const vehicleTopics = [vehicleTag, simulationTag, racingTag];
const mobaGenre = "多人在线战术竞技";
const slgGenre = "模拟策略";
const deckbuildingGenre = "牌组构筑";
const quickGenre = "短平快";
const csCompareHash = "#compare/cs";
const designSelection = "六组玩法精选";
const decemberPicks = "十二月新游精选";
const designTopics = new Map([
  ["打击感与连招", {
    cue: "第一下打完，第二下还够得着吗？",
    intro: "选两款对照。盯住交手后两个人的脚，看看谁留下来反击，谁得追上去，谁干脆绕到背后。",
    focus: {
      "ref-sifu": "看黑衣人躲开拳头后还离对手几步。",
      "ref-devil-may-cry-5": "看尼禄把人打远后怎么追到空中。",
      "ref-black-myth-wukong": "看寅虎消失前后，棍子在什么时候重新够到人。",
      "ref-dead-cells": "看角色翻滚、换层后下一刀朝哪边挥。"
    }
  }],
  ["高速移动", {
    cue: "从哪里起跳，落地前要做什么？",
    intro: "选两条路线对照。试着在角色离地前猜一次落点，再看途中哪一次输入改变了路线。",
    focus: {
      "ref-titanfall-2": "看铁驭在两面墙之间换脚时，准星先到了哪里。",
      "ref-neon-white": "看玩家在哪儿把枪换成一次下砸。",
      "ref-celeste": "在尖刺之间，哪一段必须留给冲刺？",
      "ref-splatoon-3": "看玩家怎样提前给自己涂出一条上墙的路。"
    }
  }],
  ["极简操作", {
    cue: "按键很少，为什么还得犹豫？",
    intro: "选两款对照。先猜玩家什么时候会动手，再找一次刻意的等待。是为了留住弹药、等到正拍，还是让沙子先落稳？",
    focus: {
      "ref-downwell": "看弹药打空后还剩多远才有地方落脚。",
      "ref-rhythm-doctor": "看画面换景以后，手指按下去的时机有没有变。",
      "ref-sandtrix": "看一块落下的方块怎么填上同色沙子间的缺口。"
    }
  }],
  ["连锁与滚雪球", {
    cue: "一次命中，怎样换来下一次收益？",
    intro: "选两款对照。分别找到第一次触发和最后一次结算，看看中间还有哪一步需要玩家亲自做。",
    focus: {
      "ref-ball-x-pit": "跟着一颗球，看一次碰撞会扫到几排敌人。",
      "ref-vampire-survivors": "怪物倒下后，玩家为什么要折回去走一趟？",
      "ref-balatro": "两次都打三条，怎样看出筹码和倍率各自的贡献？"
    }
  }],
  ["玩法融合", {
    cue: "一套规则结束时，给下一套留下什么？",
    intro: "选两款对照。留意菜单、镜头或角色切换的前后，找出一直留在场上的东西。看《潜水员戴夫》时还可以跳到夜班。",
    focus: {
      "ref-expedition-33": "看选完招式后哪一下还得自己按。",
      "ref-dave-the-diver": "先看氧气告急，再点「夜班上菜」，想想哪份订单值得多冒一次险。",
      "ref-inscryption": "一张狼牌怎样把对局推回地图？",
      "ref-genshin-impact": "看香菱离场后，谁还能带着她的火轮打。"
    }
  }],
  ["自动化与成长", {
    cue: "哪一步值得交给机器？",
    intro: "选两款对照。先跟着一件成品走，再看亲手播种或搭房子。假如能省掉十次重复操作，你还想亲自决定哪一步？",
    focus: {
      "ref-factorio": "沿传送带走到研究中心，看哪一步交给了机械臂。",
      "ref-stardew-valley": "一袋种子要走几趟，才铺得满门前的田？",
      "ref-minecraft": "如果整面墙都能一键铺好，门洞该让谁留？"
    }
  }]
]);
const studyTopics = new Map([
  ...Array.from(designTopics, ([name, topic]) => [name, { ...topic, paired: true, order: Object.keys(topic.focus) }]),
  [animeActionTag, {
    intro: "选两款放到最前面对照。先看半分钟实机，再点时间回看那一下。留意什么时候按键，以及按完后谁能先动。",
    paired: true,
    order: ["ref-wuthering-waves", "ref-punishing-gray-raven", "ref-honkai-impact-3rd", "ref-zenless-zone-zero", "ref-silver-palace", "ref-genshin-impact"]
  }],
  [feelTag, {
    intro: "先看实机里的一个动作，再亲手比较 A、B 两版。快慢刀改出手前的等待，弹反改火花，近战命中改停顿。试玩数值由周刊设定。",
    order: ["drive-impact", "cadence", "deflect", "impact", "rebound", "jump", "sword", "beat"]
  }],
  [fpsTag, {
    intro: "每段射击实机都在半分钟以内。开火时留意枪声和枪口的动作，停火时看画面怎样回稳，打中时再看目标给了什么回应。",
    order: ["fps-camera", "cs-classic", "csgo", "cs2", "apex", "pubg"]
  }]
]);
const libraryGenres = [hotTag, picksTag, artTag, mobilePicks, yearEndPicks, "动作", feelTag, animeActionTag, animePicks, "潜行", stealthTag, "格斗", "射击", fpsTag, "平台跳跃", "解谜", "策略", tbsTag, rtsTag, defenseTag, slgGenre, mobaGenre, autoTag, "棋牌", tabletopTag, "角色扮演", "动作角色扮演", "卡牌", cardTag, deckbuildingGenre, "Roguelike", "模拟经营", "生存建造", "叙事冒险", "节奏", "竞速", ...vehicleTopics, "体育", "休闲", quickGenre, "社交协作", "其他"];
const genreByCode = new Map([["RPG", "角色扮演"], ["ARPG", "动作角色扮演"], ["SLG", slgGenre], ["MOBA", mobaGenre], ["TD", defenseTag], ["RTS", rtsTag], ["TBS", tbsTag]]);
const genreLabels = new Map(Array.from(genreByCode, ([code, name]) => [name, [rtsTag, tbsTag].includes(name) ? name : name + "（" + code + "）"]));
const genreAliases = new Map([...genreByCode, ["回合制策略", tbsTag], ["回合策略", tbsTag], ["TURN-BASED STRATEGY", tbsTag], ["TURN BASED STRATEGY", tbsTag], ["即时战略", rtsTag], ["即时策略", rtsTag], ["REAL-TIME STRATEGY", rtsTag], ["REAL TIME STRATEGY", rtsTag], ["塔防", defenseTag], ["TOWER DEFENSE", defenseTag], ["快节奏", quickGenre], ...["卡组构筑", "牌组构建", "卡组构建", "牌組構築", "DBG", "DECKBUILDING", "DECKBUILDER"].map(alias => [alias, deckbuildingGenre])]);
const genreIntros = new Map([
  [quickGenre, "《One Finger Death Punch 2》让你用左右两键打出一串动作，《瓦力欧制造》让你几秒换一个任务，《超级食肉男孩》让你失误后立刻再跳。挑一段实机，看看从按键到下一次决定，中间等了多久。"],
  [slgGenre, "《文明 V》里，看前排换防时有没有给伤兵留出退路。《陷阵之志》里，试着预判敌人被推开一格后会打中哪里。《超越光速》里，留意护盾掉线时，玩家从哪个系统调电、派谁去修。"],
  [mobaGenre, "先看三款经典的五人对战。看《Dota 2》时盯住小兵在哪里拐弯，看《英雄联盟》时留意谁能进入龙坑，看《王者荣耀》时找找钟馗出钩前队友站在哪里。"],
  [deckbuildingGenre, "一局之中，你会反复改变自己接下来能抽到的牌。《杀戮尖塔》战后可以跳过奖励。《小丑牌》能用塔罗牌改花色，让同花更容易凑到。玩《邪恶冥刻》时，拿一张需要献祭的大牌前，先数数牌组里有几只小生物能帮它上场。"]
]);
const releasePeriods = ["2007-2016", "2017-2026"];
const referenceFiles = [
  ...releasePeriods.map(period => ({ name: "reference-" + period, label: period.replace("-", "–") + " 年参考库" })),
  { name: "award-selections", label: "奖项选游" },
  { name: "action-studies", label: "动作手感选游" },
  { name: "art-studies", label: "美术与画风" },
  { name: "steam-hot", label: hotTag },
  { name: "picks", label: picksTag },
  { name: "tbs-studies", label: tbsTag },
  { name: "rts-studies", label: rtsTag },
  { name: "defense-studies", label: defenseTag },
  { name: "card-studies", label: cardTag },
  { name: "auto-studies", label: autoTag },
  { name: "tabletop-studies", label: tabletopTag },
  { name: "stealth-studies", label: stealthTag },
  { name: "simulation-studies", label: simulationTag },
  { name: "racing-studies", label: racingTag },
  { name: "fps-studies", label: "FPS 手感选游" }
].map(file => ({ ...file, state: "idle", games: [] }));
const awardStatuses = { winner: "获奖", nominee: "提名" };
const awardEvents = new Map([
  ["IGF", "独立游戏节（IGF）"],
  ["BAFTA Games Awards", "英国电影和电视艺术学院游戏奖（BAFTA）"],
  ["D.I.C.E. Awards", "D.I.C.E. 游戏大奖"],
  ["GDCA", "游戏开发者选择奖（GDCA）"],
  ["The Game Awards", "The Game Awards（TGA）"]
]);
const awardCategories = new Map([
  ["British Game", "英国游戏"], ["Best Sports/Racing", "最佳体育或竞速游戏"],
  ["Best Art Direction", "最佳美术指导"], ["Best Ongoing", "最佳持续运营游戏"],
  ["Artistic Achievement", "美术成就"], ["Technical Achievement", "技术成就"],
  ["Animation", "最佳动画"], ["Players' Voice", "玩家之声"],
  ["Best Mobile Game", "最佳移动游戏"], ["Best RPG", "最佳角色扮演游戏"],
  ["Best Action Game", "最佳动作游戏"], ["Best Multiplayer", "最佳多人游戏"],
  ["Seumas McNally Grand Prize", "年度大奖"], ["Grand Prize", "年度大奖"],
  ["Game of the Year", "年度游戏"], ["Best Game", "最佳游戏"],
  ["Best Design", "最佳游戏设计"], ["Game Design", "最佳游戏设计"], ["Best Game Design", "最佳游戏设计"],
  ["Innovation Award", "创新奖"], ["Nuovo Award", "Nuovo 创新奖"],
  ["Debut Game", "首作奖"], ["Best Debut", "最佳首作"], ["Best Debut Independent Game", "最佳独立首作"],
  ["Best Independent Game", "最佳独立游戏"], ["Best Student Game", "最佳学生游戏"], ["Best Visual Art", "最佳视觉艺术"],
  ["Excellence in Design", "卓越设计"], ["Excellence in Visual Art", "卓越视觉艺术"],
  ["Excellence in Audio", "卓越音效"], ["Excellence in Narrative", "卓越叙事"],
  ["Best Audio Design", "最佳音效设计"], ["Best Fighting", "最佳格斗游戏"], ["Games for Impact", "最具影响力游戏"],
  ["Game Beyond Entertainment", "超越娱乐游戏奖"], ["Social Impact Award", "社会影响力奖"],
  ["New Intellectual Property", "最佳原创 IP"], ["Narrative", "叙事奖"],
  ["Multiplayer", "多人游戏奖"], ["Original Property", "原创作品奖"],
  ["Best Game Direction", "最佳游戏指导"], ["Best Family", "最佳家庭游戏"], ["Family", "家庭游戏奖"],
  ["Best Family Game", "最佳家庭游戏"], ["Best Role Playing Game", "最佳角色扮演游戏"],
  ["Best Action / Adventure", "最佳动作冒险游戏"], ["Technical Excellence", "卓越技术"],
  ["Audio Achievement", "音效成就"], ["Best Audio", "最佳音效"], ["Best Score/Music", "最佳配乐与音乐"], ["Best Score and Music", "最佳配乐与音乐"],
  ["Innovation in Game Design", "游戏设计创新奖"], ["Best Sim/Strategy Game", "最佳模拟或策略游戏"],
  ["Games for Change", "游戏改变世界奖"], ["Best Performance", "最佳表演"],
  ["Story", "故事奖"], ["Best Writing", "最佳编剧"],
  ["Audience Award", "观众奖"], ["Best Narrative", "最佳叙事"],
  ["Best Technology", "最佳技术"], ["Best Visual Arts", "最佳视觉艺术"],
  ["Action And Adventure", "动作冒险游戏奖"], ["Best Action/Adventure Game", "最佳动作冒险游戏"],
  ["Game Innovation", "游戏创新奖"], ["Design", "游戏设计奖"], ["Gameplay", "玩法奖"],
  ["Persistent Game", "持续运营游戏奖"], ["Action Game", "动作游戏奖"],
  ["Online Multiplayer", "在线多人游戏奖"], ["PC", "电脑游戏奖"],
  ["Art Direction", "美术指导奖"], ["Technical Direction", "技术指导奖"],
  ["Music", "音乐奖"], ["Original Music", "原创音乐奖"], ["Original Score", "原创配乐奖"],
  ["GAME Award of 2009", "2009 年 GAME 玩家票选奖"], ["GAME Award of 2011", "2011 年 GAME 玩家票选奖"],
  ["EE Game of the Year", "EE 年度游戏奖"],
  ["Sunday Times Reader Award For Games", "《星期日泰晤士报》读者游戏奖"],
  ["Adventure Game of the Year", "年度冒险游戏"], ["Action Game of the Year", "年度动作游戏"],
  ["Outstanding Achievement in Art Direction", "美术指导杰出成就奖"],
  ["Outstanding Achievement in Audio Design", "音效设计杰出成就奖"],
  ["Best Action / Adventure Game", "最佳动作冒险游戏"],
  ["Best Character Design", "最佳角色设计"],
  ["Best Debut Indie", "最佳独立游戏首作"],
  ["Best Debut Indie Game", "最佳独立游戏首作"],
  ["Best Downloadable Game", "最佳下载游戏"],
  ["Best Indie", "最佳独立游戏"],
  ["Best Score / Music", "最佳配乐与音乐"],
  ["Best Score/Soundtrack", "最佳配乐与原声"],
  ["Best Strategy Game", "最佳策略游戏"],
  ["Fighting Game of the Year", "年度格斗游戏"],
  ["Online Game of the Year", "年度在线游戏"],
  ["Outstanding Achievement for an Independent Game", "独立游戏杰出成就奖"],
  ["Outstanding Achievement in Animation", "动画杰出成就奖"],
  ["Outstanding Achievement in Game Design", "游戏设计杰出成就奖"],
  ["Outstanding Achievement in Game Direction", "游戏指导杰出成就奖"],
  ["Outstanding Achievement in Original Music Composition", "原创作曲杰出成就奖"],
  ["Outstanding Achievement in Sound Design", "声音设计杰出成就奖"],
  ["Outstanding Achievement in Story", "故事杰出成就奖"],
  ["Outstanding Technical Achievement", "杰出技术成就奖"],
  ["Role Playing Game of the Year", "年度角色扮演游戏"],
  ["Role-Playing/Massively Multiplayer Game of the Year", "年度角色扮演或大型多人在线游戏"],
  ["Writing", "编剧奖"],
  ["Outstanding Achievement in Character - Atreus", "角色塑造杰出成就奖 · 阿特柔斯"],
  ["Outstanding Achievement in Character - Courtney/Invisigal", "角色塑造杰出成就奖 · Courtney / Invisigal"],
  ["Outstanding Achievement in Character - Geralt of Rivia", "角色塑造杰出成就奖 · 利维亚的杰洛特"],
  ["Outstanding Achievement in Character - Kratos", "角色塑造杰出成就奖 · 奎托斯"],
  ["Outstanding Achievement in Character - Robert Robertson III/ Mecha Man", "角色塑造杰出成就奖 · Robert Robertson III / Mecha Man"]
]);
let libraryRows = [];
let libraryById = new Map();

function inLibrary() {
  return location.hash === "#library" || location.hash.startsWith("#library?");
}

function releaseYear(game) {
  const value = Number(game.year);
  return Number.isInteger(value) && value >= 1900 && value <= 2200 ? value : null;
}

function genresOf(game) {
  const genres = Array.isArray(game.genres) && game.genres.length
    ? game.genres.filter(genre => typeof genre === "string" && genre.trim()).map(genre => genre.trim())
    : tagsOf(game).filter(tag => libraryGenres.includes(tag));
  if (game.hotStudy) genres.push(hotTag, ...hotTopicsOf(game).filter(topic => hotLibraryTopics.has(topic)));
  if (genres.includes(racingTag) || genres.includes(simulationTag)) genres.push(vehicleTag);
  if (game.pickStudy) genres.push(picksTag);
  if (game.tbsStudy) genres.push(tbsTag);
  if (game.rtsStudy) genres.push(rtsTag);
  if (game.defenseStudy) genres.push(defenseTag);
  return genres.length ? [...new Set(genres.map(g => g === "塔防" ? defenseTag : g))] : ["其他"];
}

function mergeAwards(...lists) {
  const records = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const award of list) {
      if (!award || typeof award.event !== "string" || !award.event.trim() || typeof award.category !== "string" || !award.category.trim()) continue;
      const url = safeUrl(award.url);
      if (!Number.isInteger(award.year) || !Object.hasOwn(awardStatuses, award.status) || !url) continue;
      const event = award.event.trim(), category = award.category.trim();
      const key = JSON.stringify([event, award.year, category, award.status]);
      if (!records.has(key)) records.set(key, { event, category, year: award.year, status: award.status, url });
    }
  }
  return Array.from(records.values()).sort((a, b) => b.year - a.year || a.event.localeCompare(b.event) ||
    (a.status === b.status ? a.category.localeCompare(b.category) : a.status === "winner" ? -1 : 1));
}

function identityKeys(game) {
  const normalize = name => name.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const keys = [game.title, game.titleEn].filter(value => typeof value === "string" && value.trim()).map(normalize);
  const steam = safeUrl(game.url).match(/^https?:\/\/store\.steampowered\.com\/app\/(\d+)(?:\/|$)/i);
  if (steam) keys.unshift("steam:" + steam[1]);
  return keys.filter(Boolean);
}

function sameGame(left, right) {
  if (left.id === right.id) return true;
  const keys = identityKeys(left);
  const shared = identityKeys(right).filter(key => keys.includes(key));
  if (shared.some(key => key.startsWith("steam:"))) return true;
  return shared.length > 0 && (!releaseYear(left) || !releaseYear(right) || releaseYear(left) === releaseYear(right));
}

function entryKey(game, stored = entries) {
  if (stored.has(game.id)) return game.id;
  for (const entry of stored.values()) {
    if (libraryById.get(entry.id)?.id === game.id || sameGame(entry.game, game)) return entry.id;
  }
  return game.id;
}

function rebuildLibrary() {
  const rows = [];
  const byId = new Map();
  const byNameOrStore = new Map();
  const weekly = [];
  const seen = new Set();
  for (const issue of issues) {
    for (const game of issue.games) {
      if (seen.has(game.id)) continue;
      seen.add(game.id);
      weekly.push({ ...gamesById.get(game.id), issueId: issue.id });
    }
  }
  function add(game, source) {
    const keys = identityKeys(game);
    let row = byId.get(game.id);
    if (!row) {
      for (const key of keys) {
        const matches = byNameOrStore.get(key);
        row = matches?.find(item => key.startsWith("steam:") || !releaseYear(item) || !releaseYear(game) || releaseYear(item) === releaseYear(game));
        if (row) break;
      }
    }
    if (!row) {
      row = { ...game, genres: genresOf(game), awards: mergeAwards(game.awards) };
      rows.push(row);
    } else {
      row.awards = mergeAwards(row.awards, game.awards);
      row.genres = [...new Set([...row.genres, ...genresOf(game)])];
      if (row.genres.length > 1) row.genres = row.genres.filter(genre => genre !== "其他");
      if (!row.titleEn && game.titleEn) row.titleEn = game.titleEn;
      if (!releaseYear(row) && releaseYear(game)) {
        row.year = game.year;
        row.yearNote = game.yearNote;
      }
      if (releaseYear(row) === releaseYear(game) && !row.yearSourceUrl) row.yearSourceUrl = game.yearSourceUrl;
      if (!row.video && game.video) row.video = game.video;
      if (!row.feelStudy && game.feelStudy) row.feelStudy = game.feelStudy;
      if (!row.expansion && game.expansion) row.expansion = game.expansion;
      if (!row.designNote && game.designNote) row.designNote = game.designNote;
      if ((!row.designChallenge || row.designChallenge.automatic) && game.designChallenge) row.designChallenge = game.designChallenge;
      if (!row.criticNote && game.criticNote) row.criticNote = game.criticNote;
      if (!row.prototypeIdeas?.length && game.prototypeIdeas?.length) row.prototypeIdeas = game.prototypeIdeas;
    }
    if (source && !row.reference) {
      row.reference = game;
      row.referenceLabel = source.name === "award-selections" ? "奖项选游" : "历年参考";
    }
    if (game.hotStudy) {
      row.hotStudy = game.hotStudy;
      row.referenceLabel = hotTag;
      // A later automatic weekly entry must not replace an invitation test
      // with a guessed launch year, or hide this selection's reviewed clip.
      for (const field of ["year", "releaseDate", "yearNote", "yearSourceUrl", "releaseStatus", "releaseStatusSourceUrl", "artBrief", "video"]) {
        if (game[field] !== undefined) row[field] = game[field];
      }
    }
    if (game.pickStudy) {
      row.pickStudy = game.pickStudy;
      row.reception = game.reception;
      row.referenceLabel = picksTag;
      // Weekly charts can carry a later Steam date than the documented first release.
      for (const field of ["year", "releaseDate", "yearNote", "yearSourceUrl", "releaseStatus"]) {
        if (game[field] !== undefined) row[field] = game[field];
      }
    }
    if (game.tbsStudy) row.tbsStudy = game.tbsStudy;
    if (game.rtsStudy) row.rtsStudy = game.rtsStudy;
    if (game.defenseStudy) row.defenseStudy = game.defenseStudy;
    if (game.cardStudy) row.cardStudy = game.cardStudy;
    if (game.autoStudy) row.autoStudy = game.autoStudy;
    if (game.tabletopStudy) row.tabletopStudy = game.tabletopStudy;
    if (game.stealthStudy) row.stealthStudy = game.stealthStudy;
    if (game.raceStudy) row.raceStudy = game.raceStudy;
    byId.set(game.id, row);
    for (const key of keys) {
      if (!byNameOrStore.has(key)) byNameOrStore.set(key, []);
      const matches = byNameOrStore.get(key);
      if (!matches.includes(row)) matches.push(row);
    }
  }
  weekly.forEach(game => add(game, false));
  referenceFiles.forEach(file => file.games.forEach(game => add(game, file)));
  const archive = referenceFiles.find(file => file.name === "art-studies")?.archive;
  for (const [id, row] of byId) {
    row.artBrief ||= row.reference?.artBrief || archive?.[id];
    if (row.artBrief?.order) row.referenceLabel = artTag;
  }
  libraryById = byId;
  if (typeof refreshPickFamilies === "function") refreshPickFamilies(rows);
  libraryRows = rows.sort((a, b) => (releaseYear(b) || 0) - (releaseYear(a) || 0) || a.title.localeCompare(b.title, "zh-CN"));
}

const archiveFiles = JSON.parse(document.getElementById("archive-files")?.textContent || "{}");

async function fetchArchive(name) {
  const versioned = archiveFiles[name];
  if (versioned) {
    const response = await fetch(versioned);
    // A long-lived tab may open an archive after its old release was replaced.
    if (response.status !== 404) return response;
  }
  return fetch(`./data/${name}.json`, { cache: "no-cache" });
}

function loadReferences(retry = false) {
  const pending = referenceFiles.filter(file => file.state === "idle" || (retry && file.state === "failed"));
  if (!pending.length) return;
  for (const file of pending) file.state = "loading";
  Promise.all(pending.map(async file => {
    try {
      const response = await fetchArchive(file.name);
      if (!response.ok) throw new Error("Archive unavailable");
      const data = await response.json();
      const games = Array.isArray(data) ? data : data.games;
      if (!Array.isArray(games) || !games.length || !games.every(game => typeof game?.id === "string" && typeof game.title === "string")) throw new Error("Invalid archive");
      file.games = games;
      if (file.name === "art-studies") file.archive = data.archive;
      file.state = "ready";
    } catch {
      file.state = "failed";
    }
  })).then(() => {
    rebuildLibrary();
    for (const slot of document.querySelectorAll(".award-records[data-game]")) {
      const game = libraryById.get(slot.dataset.game);
      if (game) fillAwardRecords(slot, game.awards);
    }
    if (location.hash === csCompareHash) renderCsComparison();
    else if (inLibrary() && !detail.open) refreshLibraryResults();
    else if (inNotebook() && !detail.open) render();
    else {
      const weekly = document.getElementById("weekly-genres");
      if (weekly) showGenreOptions(weekly, {}, libraryRows);
    }
  });
}

function libraryFilters() {
  const params = new URLSearchParams(inLibrary() ? location.hash.split("?")[1] : "");
  const status = params.get("awardStatus");
  const genre = params.get("genre") || "";
  const gallery = genre === artTag || params.get("view") === "art";
  const focus = genre === artTag ? "1" : params.get("focus");
  return {
    ...pickFilters(params, genre),
    ...hotFilters(params, genre),
    genre: genre === artTag ? "" : genreAliases.get(genre.toUpperCase()) || genre,
    view: gallery ? "art" : "",
    focus: gallery && ["1", "real"].includes(focus) ? focus : "",
    style: params.get("style") || "",
    level: params.get("level") || "",
    year: params.get("year") || "",
    period: params.get("period") || "",
    q: params.get("q") || "",
    award: params.get("award") || (Object.hasOwn(awardStatuses, status) ? "all" : ""),
    awardStatus: Object.hasOwn(awardStatuses, status) ? status : ""
  };
}

function libraryUrl(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ["genre", "view", "focus", "style", "level", "year", "period", "q", "award", "awardStatus"]) if (filters[key]) params.set(key, filters[key]);
  if (filters.genre === picksTag) {
    for (const key of ["group", "sort", "likes", "play"]) if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.genre === hotTag) {
    for (const key of ["group", "play", "topic", "chart", "status"]) if (filters[key]) params.set(key, filters[key]);
  }
  if (studyTopics.get(filters.genre)?.paired && filters.pair) params.set("pair", filters.pair);
  const query = params.toString();
  return query ? "#library?" + query : "#library";
}

function popcornLink() {
  const link = element("a", "guide-back", "试玩《左右爆米花》 · 20 秒");
  link.href = "#popcorn";
  return link;
}

function genreNavigation(weekly) {
  const section = element("section", "genre-browser");
  section.id = weekly ? "weekly-genres" : "library-genres";
  const head = element("div", "genre-browser-head");
  const heading = element("h2", "", weekly ? "按分类找游戏" : "游戏分类");
  heading.id = section.id + "-title";
  const status = element("p", "genre-browser-status");
  status.setAttribute("role", "status");
  head.append(heading);
  const guides = element("div", "genre-shortcuts");
  const guide = element("a", "award-entry", "分类速查");
  guide.href = "#genres";
  guide.append(icon("book"));
  guides.append(guide);
  const gallery = element("a", "award-entry", "全库画廊");
  gallery.href = libraryUrl({ view: "art" });
  gallery.append(icon("arrow"));
  guides.append(gallery);
  const latest = element("a", "award-entry", "12 月上半月 · 12 款");
  latest.href = libraryUrl({ q: decemberPicks });
  latest.append(icon("arrow"));
  guides.append(latest);
  if (weekly) {
    const awards = element("a", "award-entry", "奖项选游");
    awards.href = libraryUrl({ award: "all" });
    awards.append(icon("arrow"));
    guides.append(awards);
  }
  head.append(guides, status);
  const links = element("nav", "genre-options");
  links.setAttribute("aria-labelledby", heading.id);
  section.append(head, links);
  return section;
}

function showGenreOptions(section, filters, games) {
  const weekly = section.id === "weekly-genres";
  const status = section.querySelector(".genre-browser-status");
  const links = section.querySelector(".genre-options");
  const focusedGenre = links.contains(document.activeElement) ? document.activeElement.dataset.genre : undefined;
  const loading = referenceFiles.some(file => file.state === "loading") || (!issues.length && !issueLoadFailed);
  const failed = referenceFiles.some(file => file.state === "failed");
  const counts = new Map();
  for (const game of games) {
    for (const genre of genresOf(game)) counts.set(genre, (counts.get(genre) || 0) + 1);
  }
  status.replaceChildren();
  if (loading) status.textContent = "正在补齐分类，数量按已载入的游戏统计";
  else if (failed || issueLoadFailed) {
    status.textContent = "仅统计已载入的游戏";
    if (weekly && failed) status.append(button("genre-retry", "重新加载", () => {
      loadReferences(true);
      showGenreOptions(section, filters, libraryRows);
    }));
  } else if (weekly) status.textContent = `游戏库共 ${games.length} 款`;
  status.hidden = !status.childNodes.length;

  function chip(genre, count) {
    const label = genreLabels.get(genre) || genre || "全部分类";
    const link = element("a", "genre-option", label);
    link.href = libraryUrl({ ...filters, genre });
    link.dataset.genre = genre;
    link.append(element("span", "genre-option-count", String(count)));
    link.setAttribute("aria-label", `${label}，${count} 款游戏`);
    if (!weekly && genre === (filters.genre || "")) link.setAttribute("aria-current", "page");
    return link;
  }
  const items = weekly ? [] : [chip("", games.length)];
  const available = new Set(libraryGenres.filter(genre => counts.has(genre) || genre === filters.genre));
  for (const genre of counts.keys()) available.add(genre);
  if (filters.genre) available.add(filters.genre);
  for (const genre of available) {
    if (!designTopics.has(genre)) items.push(chip(genre, counts.get(genre) || 0));
  }
  const topics = [...designTopics.keys()].filter(name => available.has(name));
  if (topics.length) {
    const divider = element("span", "topic-divider", "玩法专题");
    const picks = element("a", "award-entry", "六组精选 · 15 款");
    picks.href = libraryUrl({ q: designSelection });
    picks.append(icon("arrow"));
    divider.append(picks);
    items.push(divider, ...topics.map(name => chip(name, counts.get(name) || 0)));
  }
  links.replaceChildren(...items);
  if (focusedGenre !== undefined) items.find(link => link.dataset.genre === focusedGenre)?.focus({ preventScroll: true });
}

function genreLinks(game) {
  const box = element("span", "genre-links");
  const current = inLibrary() ? libraryFilters() : {};
  for (const genre of genresOf(game)) {
    const label = genreLabels.get(genre) || genre;
    const link = element("a", "genre-link", label);
    const filters = genre === artTag || studyTopics.has(genre) || selectionFilters.has(genre) ? {} : { ...current };
    // A subgroup belongs to its own collection, even when one game occurs in both.
    if (genre !== current.genre && studyCollections.get(current.genre)?.questions.has(current.q)) delete filters.q;
    link.href = libraryUrl({ ...filters, genre });
    link.setAttribute("aria-label", `在游戏库查看${label}游戏`);
    link.addEventListener("click", () => { if (detail.open) detail.close(); });
    box.append(link);
  }
  return box;
}

function yearText(game) {
  const status = game.reference?.releaseStatus || game.releaseStatus;
  if (status && !releaseYear(game)) return status;
  const date = game.reference?.releaseDate || game.releaseDate;
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y, m, d] = date.split("-").map(Number);
    return `${y} 年 ${m} 月 ${d} 日`;
  }
  const year = releaseYear(game);
  return year ? `${year} 年发行` : "发行年份未知";
}

function yearEvidence(game) {
  const note = element("p", "library-year-note");
  if (game.yearNote) note.append(document.createTextNode(game.yearNote));
  const url = safeUrl(game.yearSourceUrl);
  const references = [game.sourceUrl || game.signalUrl, game.reference?.sourceUrl].map(value => safeUrl(value));
  if (url && !references.includes(url)) {
    const label = !releaseYear(game) && game.releaseStatus ? "测试公告" : "发行依据";
    note.append(watchLink(url, label, `查看《${game.title}》的${label}`));
  }
  return note.childNodes.length ? note : null;
}

function awardEvidence(game) {
  const box = element("section", "award-records");
  box.dataset.game = game.id;
  box.setAttribute("aria-label", `《${game.title}》的获奖与提名记录`);
  fillAwardRecords(box, libraryById.get(game.id)?.awards || mergeAwards(game.awards));
  return box;
}

function fillAwardRecords(box, awards) {
  box.replaceChildren();
  box.hidden = !awards.length;
  const groups = new Map();
  for (const record of awards) {
    const key = JSON.stringify([record.event, record.year, record.url]);
    if (!groups.has(key)) {
      const group = element("div", "award-group");
      const head = element("div", "award-head");
      head.append(element("strong", "", awardEvents.get(record.event) || record.event), element("span", "", `${record.year} 年颁奖`),
        watchLink(record.url, "奖项来源", `查看 ${record.year} 年 ${record.event} 的获奖或提名依据`));
      const list = element("ul", "award-list");
      group.append(head, list);
      box.append(group);
      groups.set(key, list);
    }
    const item = element("li");
    const name = element("span");
    const translated = awardCategories.get(record.category);
    if (translated) name.append(document.createTextNode(translated + " "), element("span", "award-original", record.category));
    else name.textContent = record.category;
    item.append(element("span", "award-result " + record.status, awardStatuses[record.status]), name);
    groups.get(key).append(item);
  }
}

function designNoteSection(game, expanded = false) {
  const note = game.designNote || game.reference?.designNote;
  if (!note) return document.createDocumentFragment();
  const chapters = note.sections || [];
  const section = element(chapters.length ? "details" : "section", "game-design-note");
  const title = element("h4", "study-title", note.title);
  if (chapters.length) {
    const summary = element("summary");
    summary.append(title);
    section.append(summary);
    section.open = expanded;
  } else {
    section.append(title);
  }
  for (const paragraph of note.paragraphs || []) section.append(element("p", "", paragraph));
  for (const chapter of chapters) {
    const block = element("section", "design-chapter");
    block.append(element("h5", "", chapter.heading), element("p", "", chapter.text));
    const src = safeUrl(chapter.image?.src);
    if (src) {
      const figure = element("figure");
      const image = element("img");
      image.alt = chapter.image.alt;
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = src;
      figure.append(image, element("figcaption", "", chapter.image.caption));
      block.append(figure);
    }
    for (const source of chapter.sources || []) {
      const url = safeUrl(source.url);
      if (url) block.append(watchLink(url, source.label, source.label));
    }
    section.append(block);
  }
  return section;
}

function referenceDigest(game, expanded = false) {
  const reference = game.reference || (game.id.startsWith("ref-") ? game : null);
  if (!reference) return null;
  const box = element("section", "reference-digest");
  box.setAttribute("aria-label", `${game.title}的设计参考`);
  for (const [label, value] of [["玩法核心", reference.core], ["设计借鉴", reference.lesson]]) {
    if (!value) continue;
    const p = element("p", "review-line");
    p.append(element("strong", "review-label", label), document.createTextNode(value));
    box.append(p);
  }
  const url = safeUrl(reference.sourceUrl);
  if (url) {
    const label = reference.sourceLabel || "查看出处";
    const source = element("div", "reference-source");
    source.append(element("span", "", "参考来源"), watchLink(url, label, `阅读《${game.title}》的参考来源 · ${label}`));
    box.append(source);
  }
  const critic = reference.criticNote || game.criticNote;
  const criticUrl = safeUrl(critic?.url);
  if (criticUrl && typeof critic.text === "string" && critic.text.trim() && typeof critic.label === "string" && critic.label.trim()) {
    const line = element("p", "review-line critic-note");
    const pick = game.pickStudy || reference.pickStudy || game.hotStudy || reference.hotStudy;
    line.append(element("strong", "review-label", critic.heading || (pick ? "媒体观察" : "测评观察")), document.createTextNode(critic.text),
      watchLink(criticUrl, pick ? critic.label + " · 阅读原文" : critic.label,
        pick ? `阅读《${game.title}》原文 · ${critic.label}` : `阅读《${game.title}》的测评原文 · ${critic.label}`));
    box.append(line);
  }
  box.append(designNoteSection(game, expanded));
  return box;
}

function studyPlayer(game, article, media, { segment, scrollOnPlay = true, useStudy = true } = {}) {
  const study = (useStudy && game.feelStudy) || {};
  const recording = study.video || game.reference?.video || game.video;
  // The study uses this recording's timecode and cue together, including on later weekly appearances.
  const video = { ...recording, preview: undefined };
  if (segment) video.segment = segment;
  else if (study.cue && video.segment) video.segment = { ...video.segment, cue: study.cue };
  const watch = videoSection({ ...game, video }, article, media, { scrollOnPlay });
  const posterUrl = safeUrl(game.image, true);
  const play = watch.querySelector(".watch-toggle");
  if (posterUrl && play) {
    const poster = element("img", "study-poster");
    poster.alt = "";
    poster.loading = "lazy";
    poster.referrerPolicy = "no-referrer";
    poster.src = posterUrl;
    poster.addEventListener("error", () => poster.remove(), { once: true });
    play.prepend(poster);
  }
  return watch;
}

function csCompareLink() {
  const link = element("a", "cs-compare-link", "CS:GO 与 CS2 同枪对照");
  link.href = csCompareHash;
  link.append(icon("arrow"));
  return link;
}

function renderCsComparison() {
  const archive = referenceFiles.find(file => file.name === "fps-studies");
  const previous = document.getElementById("cs-comparison");
  if (previous && previous.dataset.state === archive.state) return;
  stopVideo();
  const page = element("section", "cs-comparison");
  page.id = "cs-comparison";
  page.dataset.state = archive.state;
  const head = element("header", "library-head");
  const back = element("a", "guide-back", "返回 FPS 手感");
  back.href = libraryUrl({ genre: fpsTag });
  const title = "CS:GO 与 CS2 同枪对照";
  document.title = title + " · 游感周刊";
  head.append(back, element("h1", "", title));
  page.append(head);
  main.replaceChildren(page);
  if (archive.state !== "ready") {
    const loading = archive.state !== "failed";
    const status = element("p", "library-status", loading ? "正在载入两段实机…" : "实机资料暂时未能载入。");
    status.setAttribute("role", "status");
    if (!loading) status.append(button("outline-btn", "重新加载", () => { loadReferences(true); renderCsComparison(); }));
    page.append(status);
    return;
  }
  const games = ["csgo", "cs2"].map(kind => archive.games.find(game => game.feelStudy?.kind === kind));
  const gun = games[0]?.feelStudy.comparison?.weapon;
  if (!gun || !games.every(game => game?.feelStudy.comparison?.weapon === gun && playableSource(game.video) && selectedSegment({ segment: game.feelStudy.comparison }))) {
    page.append(element("p", "library-status", "这版资料尚未收齐同款枪的两段选段，请从 FPS 手感查看单款实机。"));
    return;
  }
  head.append(element("p", "", "两段都用 " + gun + "，点版本就从连射前开始，再点一次可以重听。先听枪声怎样连成一串，再盯住背景的一条固定边线，看停火后画面何时回稳。"));
  const controls = element("div", "cs-compare-controls");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "从选段起点播放或重播");
  const panels = element("div", "cs-compare-panels");
  for (const game of games) {
    const edition = game.feelStudy.kind === "csgo" ? "CS:GO" : "CS2";
    const panel = element("article", "study-footage cs-compare-panel");
    panel.id = "cs-panel-" + game.feelStudy.kind;
    const media = element("div", "library-media");
    const comparison = game.feelStudy.comparison;
    const watch = studyPlayer(game, panel, media, { segment: comparison, scrollOnPlay: false });
    const toggle = watch.querySelector(".watch-toggle");
    const listen = button("cs-compare-listen", "听 " + edition, () => { stopVideo(); toggle.click(); });
    listen.setAttribute("aria-controls", panel.id);
    const selected = String(game === games[0]);
    panel.dataset.selected = selected;
    listen.setAttribute("aria-pressed", selected);
    function select() {
      for (const item of panels.children) item.dataset.selected = String(item === panel);
      for (const control of controls.children) control.setAttribute("aria-pressed", String(control === listen));
    }
    toggle.addEventListener("click", select, { capture: true });
    panel.append(element("h2", "", edition + " · " + gun), element("p", "cs-compare-edition", comparison.recordingLabel), media, watch);
    const sourceUrl = safeUrl(game.feelStudy.sourceUrl);
    if (sourceUrl && game.feelStudy.sourceLabel) panel.append(watchLink(sourceUrl, game.feelStudy.sourceLabel, game.feelStudy.sourceLabel));
    panels.append(panel);
    controls.append(listen);
  }
  page.append(controls, panels, element("p", "cs-compare-note", "两段来自不同录像，录制音量和玩家的视角输入都可能不同。"));
}

function feelContent(game, article) {
  const study = game.feelStudy;
  const grid = element("div", "study-grid");
  const footage = element("section", "study-footage");
  footage.append(element("h4", "study-title", study.focus));
  const media = element("div", "library-media");
  footage.append(media, studyPlayer(game, article, media));
  const source = safeUrl(study.sourceUrl || game.reference?.sourceUrl || game.sourceUrl);
  const label = study.sourceLabel || game.reference?.sourceLabel || game.sourceLabel;
  if (source && label) footage.append(watchLink(source, label, "阅读《" + game.title + "》的动作设计来源"));

  const experiment = element("section", "study-experiment");
  const title = study.exercise ? "小原型 · " + study.exercise : study.comparison ? "回看这段实机" : "回看这 30 秒";
  experiment.append(element("h4", "study-title", title), element("p", "study-build", study.build));
  if (study.a && study.b) {
    const versions = element("dl", "study-versions");
    for (const [key, value] of [["A", study.a], ["B", study.b]]) {
      versions.append(element("dt", "", key), element("dd", "", value));
    }
    experiment.append(versions);
  }
  experiment.append(element("p", "study-question", study.test));
  if (study.comparison) experiment.append(csCompareLink());
  const lab = study.kind === "fps-camera" ? window.fpsLab?.() : window.feelLab?.(study.kind);
  if (lab) {
    lab.addEventListener("click", stopVideo);
    experiment.append(lab);
  }
  grid.append(footage, experiment);
  const content = document.createDocumentFragment();
  const note = designNoteSection(game);
  if (study.kind === "drive-impact" && window.spacingLab) {
    const duel = window.spacingLab();
    duel.addEventListener("click", stopVideo);
    note.append(duel);
  }
  content.append(note, grid);
  return content;
}

const combatPairs = [
  ["原神", "鸣潮", "《鸣潮》看刀刃相接的瞬间，《原神》看火轮绕完一圈后谁还在场。前者要踩准对手的一次出手，后者要安排几名队友的技能何时重叠。"],
  ["原神", "战双帕弥什", "《战双帕弥什》先看球列怎样缩短，《原神》再找换人后还留着的剑雨。一个把资源攒到一起打出去，一个把动作分几次放出来。"],
  ["原神", "崩坏3", "《崩坏3》里，队友头像亮起时看谁可以上场。《原神》里，换人后看谁的招还留在场上。两种接力分别把注意力放在换人的哪一侧？"],
  ["原神", "绝区零", "《绝区零》换人前，看敌人的金光。《原神》换人后，找队友的火轮。一次要赶上对方的来招，一次要让几个持续动作叠在一起。"],
  ["原神", "白银之城", "《白银之城》盯住敌人身前的圆环，《原神》盯住自己身边的火轮。下一次贴近对手，分别是谁决定了时机？"],
  ["鸣潮", "战双帕弥什", "《鸣潮》看 0:29，挥刀迎上落下的首领，碰撞那一刻就知道有没有截住。《战双》看 0:09，闪过之后敌人慢了下来，玩家还能继续连斩，把消球留到稍后。"],
  ["鸣潮", "崩坏3", "《鸣潮》要把挥刀的时间算进去，让刀尖赶上金圈收拢。《崩坏3》里上一招已经打中，队友头像才亮。一个要预判碰撞，一个要抓住追击机会。"],
  ["鸣潮", "绝区零", "都能正面挡回去。《鸣潮》盯刀尖和敌人之间还差几步，《绝区零》盯金光出现后谁冲到最前面。试着遮住伤害数字，你从哪里看出挡住了？"],
  ["鸣潮", "白银之城", "《鸣潮》从 0:25 看侧翻接迎击，《白银之城》从 2:13 看侧闪和打断。两边都躲开了红光，下一次主动出手时，对手的招已经落下了吗？"],
  ["战双帕弥什", "崩坏3", "先看亮起来的东西。《战双》是手里那排球，留着也能继续挥刀。《崩坏3》是场下队友，点亮的头像决定谁能接力。你会马上按，还是再等一招？"],
  ["战双帕弥什", "绝区零", "《绝区零》在快挨打时按换人，队友立刻挡在前面。《战双》先闪开，再看球列决定消哪颗。比较防守成功到下一次选择之间，能喘几口气。"],
  ["战双帕弥什", "白银之城", "同样闪过一击，《白银之城》还要盯对手是否开始蓄力，《战双》却值得低头看一眼球。哪种设计给了你把视线移开敌人的时间？"],
  ["崩坏3", "绝区零", "对比两次换人。《崩坏3》约 0:06 两个头像都亮了，玩家还能决定先让谁追击。《绝区零》约 0:14 金光一闪，队友得赶在挨打前进场。"],
  ["崩坏3", "白银之城", "《崩坏3》看右侧头像亮了多久，《白银之城》看敌人身前的圆环持续多久。错过前一种提示会少一次接力，错过后一种可能就得躲招了。"],
  ["绝区零", "白银之城", "《绝区零》看金光之后谁来挡，《白银之城》看红光之后角色往哪躲。前者换了进攻的人，后者换了人和敌人之间的位置。"]
];

function topicComparison(games, results, topic) {
  const panel = element("section", "combat-compare");
  panel.setAttribute("aria-label", topic.focus ? "玩法对照" : "战斗手感对照");
  const requested = new URLSearchParams(location.hash.split("?")[1]).get("pair")?.split(",") || [];
  const selected = requested.map(title => games.find(game => game.title === title));
  const pair = selected.length === 2 && selected.every(Boolean) && selected[0] !== selected[1] ? selected : games.slice(0, 2);
  const prompt = element("p");
  prompt.setAttribute("aria-live", "polite");
  const cards = new Map(games.map((game, i) => [game, results.children[i]]));
  const selects = pair.map((game, i) => {
    const select = element("select");
    select.setAttribute("aria-label", i ? "第二款对照游戏" : "第一款对照游戏");
    for (const option of games) {
      const key = option.reference?.mechanics?.[0] || option.mechanics?.[0];
      select.add(new Option(option.title + (key ? " · " + key : ""), option.id));
    }
    select.addEventListener("change", () => {
      const next = games.find(item => item.id === select.value);
      if (next === pair[1 - i]) pair[1 - i] = pair[i];
      pair[i] = next;
      stopVideo();
      arrange();
      history.replaceState(null, "", libraryUrl({ ...libraryFilters(), pair: pair.map(item => item.title).join(",") }));
    });
    panel.append(select);
    return select;
  });
  function arrange() {
    if (topic.focus) {
      prompt.textContent = pair.map(game => {
        const focus = topic.focus[game.reference?.id || game.id] || game.video?.title || topic.cue;
        return `《${game.title}》${focus}`;
      }).join("  ");
    } else {
      const titles = pair.map(game => game.title);
      const match = combatPairs.find(([a, b]) => titles.includes(a) && titles.includes(b));
      prompt.textContent = match?.[2] || pair.map(game =>
        `《${game.title}》${game.reference?.video?.title || game.video?.title || "留意角色何时行动。"}`
      ).join("  ");
    }
    selects.forEach((select, i) => { select.value = pair[i].id; });
    const ordered = pair.concat(games.filter(game => !pair.includes(game)));
    results.replaceChildren(...ordered.map(game => cards.get(game)));
  }
  panel.append(prompt);
  arrange();
  return panel;
}

function libraryCard(game, inNotes = false, topic = null, selection = false) {
  const article = element("article", "library-card");
  const compact = selection || topic?.paired;
  const head = element("div", "library-card-head");
  const names = element("div");
  const status = game.reference?.releaseStatus || game.releaseStatus;
  const meta = element("p", "library-card-meta", game.hotStudy && status && !releaseYear(game) ? "" : yearText(game));
  if (status && !game.hotStudy && !releaseYear(game)) {
    meta.replaceChildren(element("strong", "release-badge preview", status));
  } else if (status && !game.hotStudy) {
    const badge = element("strong", "release-badge", status);
    if (status === "抢先体验" || status.includes("测试")) badge.classList.add("preview");
    if (game.reference?.pick?.updateDate) {
      meta.replaceChildren(badge, document.createTextNode(game.reference.pick.updateDate + " 更新"));
    } else meta.prepend(badge);
  }
  const pick = game.reference?.pick;
  const group = [pick?.duration, pick?.group].filter(Boolean).join(" · ");
  meta.append(element("span", "", group || (game.issueId ? "周刊选游" : game.referenceLabel || "历年参考")));
  if (selection) {
    const genre = genresOf(game).find(name => designTopics.has(name));
    if (genre) {
      const link = element("a", "library-clear", genre + "对照");
      link.href = libraryUrl({ genre });
      meta.append(link);
    }
  }
  const heading = element("h3");
  heading.append(openButton(game, "", game.title));
  names.append(meta, heading);
  if (game.titleEn && game.titleEn !== game.title) names.append(element("p", "library-en", game.titleEn));
  const imageUrl = safeUrl(game.image, true);
  if (imageUrl && !compact && !(topic && game.feelStudy)) {
    const image = element("img", "library-thumb");
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => image.remove(), { once: true });
    image.src = imageUrl;
    head.append(image);
  }
  head.append(names, bookmark(game));
  article.append(head);
  if (game.reception) article.append(pickReception(game));
  if (game.hotStudy) article.append(steamSnapshot(game));
  if (game.artBrief) article.append(artLabels(game));
  if (compact) {
    const footage = element("section", "study-footage paired-footage");
    const media = element("div", "library-media");
    const source = game.reference || game;
    const question = source.tags?.includes(designSelection)
      ? source.video?.title : topic?.focus?.[source.id] || source.video?.title;
    footage.append(element("h4", "study-title", question || source.gallery?.title || "实机观察"), media, studyPlayer(game, article, media, { useStudy: false }));
    const more = element("details", "combat-more");
    more.append(element("summary", "", "玩法拆解、制作难点与原型点子"), referenceDigest(game) || reviewDigest(game) || "", designChallenge(game, "h4"), prototypeIdeas(game, "h4"));
    if (selection) more.append(genreLinks(game), yearEvidence(game) || "", awardEvidence(game));
    article.append(footage, more);
  } else if (topic && game.feelStudy) {
    article.classList.add("study-card");
    article.dataset.study = game.feelStudy.kind;
    article.append(feelContent(game, article), designChallenge(game, "h4"));
  } else {
    article.append(genreLinks(game));
    const evidence = yearEvidence(game);
    if (evidence) article.append(evidence);
    article.append(issueUpdate(game), awardEvidence(game));
    const mechanisms = game.reference?.mechanics || game.mechanics || tagsOf(game);
    if (Array.isArray(mechanisms) && mechanisms.length) article.append(element("p", "library-mechanics", mechanisms.join(" / ")));
    const digest = referenceDigest(game) || reviewDigest(game);
    if (digest) article.append(digest);
    else if (game.mechanic) article.append(element("p", "library-mechanics", game.mechanic));
    const media = element("div", "library-media");
    const watch = videoSection(game, article, media);
    article.append(media, watch);
    if (game.exercise === "airmail") article.append(airmailExercise());
    article.append(designChallenge(game, "h4"), expansionStudy(game, article), prototypeIdeas(game, "h4"));
    const studyGenre = genresOf(game).find(genre => genre === feelTag || genre === fpsTag);
    if (studyGenre && game.feelStudy?.exercise) {
      const play = element("a", "guide-back", game.feelStudy.kind === "drive-impact" ? "试玩双人立回和起手提示 A/B" : "试玩 A/B · " + game.feelStudy.exercise);
      play.href = libraryUrl({ genre: studyGenre, q: game.title });
      article.append(play);
    }
  }
  const note = entries.get(entryKey(game))?.note;
  if (inNotes && note) article.append(element("p", "note-snippet", note));
  const foot = element("div", "card-foot");
  const read = openButton(game, "", inNotes && note ? "编辑笔记" : "玩法与笔记", inNotes && note ? "note" : "");
  read.append(icon(inNotes && note ? "pencil" : "arrow"));
  foot.append(read, gameLink(game, ""));
  article.append(foot);
  return article;
}

// Recounting the gallery's menus runs the same search several times per input.
// Rows are replaced on each rebuild, so cached text cannot outlive a data change.
const librarySearchIndex = new WeakMap();
function librarySearchText(game, genres) {
  if (librarySearchIndex.has(game)) return librarySearchIndex.get(game);
  const reference = game.reference || {};
  const art = game.artBrief;
  const note = game.designNote || reference.designNote;
  const critic = game.criticNote || reference.criticNote;
  const shooting = game.hotStudy?.fpsVideo;
  const ideas = game.prototypeIdeas || reference.prototypeIdeas;
  const text = [game.title, game.titleEn, game.mechanic, game.review?.core, game.review?.appeal, reference.title, reference.titleEn,
    reference.core, reference.lesson, game.issueUpdate?.text, game.expansion?.title, game.expansion?.text,
    ...(art?.styles || []), ...(art?.captions || []), art?.composition, art?.motion, art?.realismNote, art?.solo,
    game.video?.title, game.video?.format, game.video?.segment?.cue,
    shooting?.title, shooting?.format, shooting?.segment?.cue, ...(shooting?.segment?.moments || []).map(item => item.label),
    ...(game.video?.segment?.moments || []).map(item => item.label),
    critic?.heading, critic?.label, critic?.text, note?.title, ...(note?.paragraphs || []),
    ...(note?.sections || []).flatMap(section => [section.heading, section.text, section.image?.caption]),
    pickFamily(game.pickStudy?.group), game.pickStudy?.group, game.pickStudy?.edition, game.pickStudy?.rule, game.reception?.label,
    game.releaseStatus, reference.releaseStatus, game.hotStudy?.group, game.hotStudy?.edition, game.hotStudy?.rule, ...hotTopicsOf(game),
    game.tbsStudy?.group, game.tbsStudy?.edition, game.tbsStudy?.rule,
    game.rtsStudy?.group, game.rtsStudy?.edition, game.rtsStudy?.rule,
    game.defenseStudy?.group, game.defenseStudy?.rule, game.defenseStudy?.edition,
    game.defenseStudy?.video?.title, game.defenseStudy?.video?.segment?.cue,
    game.cardStudy?.group, game.cardStudy?.rule, game.cardStudy?.edition,
    game.autoStudy?.group, game.autoStudy?.rule, game.autoStudy?.edition,
    game.tabletopStudy?.group, game.tabletopStudy?.rule, game.tabletopStudy?.edition,
    game.stealthStudy?.group, game.stealthStudy?.rule, game.stealthStudy?.previous?.segment?.cue,
    game.raceStudy?.group, game.raceStudy?.video?.segment?.cue, game.raceStudy?.video?.title,
    game.designChallenge?.focus, game.designChallenge?.impact, game.designChallenge?.test,
    reference.designChallenge?.focus, reference.designChallenge?.impact, reference.designChallenge?.test,
    ...(Array.isArray(ideas) ? ideas.flatMap(idea => [idea?.title, idea?.keep, idea?.change, idea?.build, idea?.playtest]) : []),
    game.feelStudy?.focus, game.feelStudy?.exercise, ...(reference.mechanics || []), ...genres, ...tagsOf(game), ...tagsOf(reference),
    ...game.awards.flatMap(record => [record.event, awardEvents.get(record.event), record.category, awardCategories.get(record.category)])].filter(Boolean).join(" ").normalize("NFKC").toLocaleLowerCase();
  librarySearchIndex.set(game, text);
  return text;
}

function filteredLibrary(filters, { ignoreGenre = false } = {}) {
  const query = filters.q.normalize("NFKC").toLocaleLowerCase().trim();
  const terms = genreAliases.has(query.toUpperCase()) ? [query] : query.split(/\s+/).filter(Boolean);
  // An exact release-state query should not match references to prototype
  // testing inside a game's build notes.
  const statusQuery = ["测试", "测试中", "邀请测试"].includes(query) ? "test" : query === "抢先体验" ? "ea" : "";
  const collection = studyCollections.get(filters.genre);
  const vehicleGroup = vehicleTopics.includes(filters.genre) && libraryRows.some(g => g.raceStudy?.group === query);
  const exactGroup = vehicleGroup ? "raceStudy" :
    collection && ![picksTag, hotTag].includes(filters.genre) && collection.questions.has(query) ? collection.field :
    !filters.genre && [tbsTag, rtsTag, defenseTag].map(tag => studyCollections.get(tag)).find(study => study.questions.has(query))?.field;
  return libraryRows.filter(game => {
    const year = releaseYear(game);
    const genres = genresOf(game);
    const art = game.artBrief;
    if (filters.genre === hotTag && !matchesHot(game, filters)) return false;
    if (filters.genre === picksTag && filters.group && !matchesPickGroup(filters.group, game)) return false;
    if (filters.play && !genres.includes(filters.play)) return false;
    if (filters.likes && !(game.reception?.positive >= Number(filters.likes))) return false;
    if (filters.style && !art?.styles.includes(filters.style)) return false;
    if (filters.level && filters.level !== art?.difficulty) return false;
    if (filters.focus && !art?.order) return false;
    if (filters.focus === "real" && art?.collection !== "real") return false;
    if (!ignoreGenre && filters.genre && !genres.includes(filters.genre)) return false;
    if (filters.award && !game.awards.some(record =>
      (filters.award === "all" || record.event === filters.award) &&
      (!filters.awardStatus || record.status === filters.awardStatus))) return false;
    if (filters.year && (filters.year === "unknown" ? year !== null : year !== Number(filters.year))) return false;
    if (filters.period) {
      const [start, end] = filters.period.split("-").map(Number);
      if (!year || !Number.isInteger(start) || !Number.isInteger(end) || year < start || year > end) return false;
    }
    if (statusQuery && game.hotStudy) return hotStatusOf(game) === statusQuery;
    if (exactGroup) return game[exactGroup]?.group === query;
    if (!terms.length) return true;
    const text = librarySearchText(game, genres);
    return terms.every(term => {
      const genre = genreAliases.get(term.toUpperCase());
      return genre ? genres.includes(genre) : text.includes(term);
    });
  });
}

const stealthQuestions = new Map([
  ["视野与伪装", "初代把敌人的视野画在雷达上，四代把隐蔽程度写在玩家身上。遮住数字，还能判断何时该走吗？"],
  ["声响与调查", "二代悄悄跟在巡逻兵身后，《幻痛》主动把守卫引到自己身边。什么时候值得打破安静，让对方改变路线？"],
  ["路径与撤离", "《和平行者》要靠近倒地的敌人才能回收，《原爆点》需要把人带出去。返程路线会怎样影响进场选择？"],
  ["接敌与反击", "《食蛇者》里等前路露出空当，《崛起》里等对手准备出招。两种等待各看哪个动作？"]
]);

const tbsQuestions = new Map([
  ["文明与发展", "选一块地、花一道命令、保住一个单位。把视线从现在的收益移到下回合，哪件事值得先做？"],
  ["内政与战争", "给一队兵下令后，你还能改变什么？对照九代的旬内推进、十一代的逐队操作和十四代会被切断的补给线。"],
  ["英雄与军团", "开战前先找出行动顺序。一次施法、一次等待，能让下一支上场的部队多打一下，还是少挨一下？"],
  ["战棋与战术", "先预判松手后会发生什么。把敌人换到坑里、换掩体找射线、让友军先站好位置，哪一步最能改变战果？"]
]);

const rtsQuestions = new Map([
  ["经典基地建设", "前线刚接敌，你敢把镜头移回基地吗？从窄路上的坦克到栈桥边的舰队，看看队伍哪一刻最需要指挥，哪一刻能腾出手补兵。"],
  ["英雄与微操", "同样的兵力，换一个移动落点会怎样？看山丘之王从包围圈里脱身、飞龙在矿线边折返，再数一数绕到敌人身后的跳虫。"],
  ["经济与文明", "出门侦察、推冲车攻城、越过边境，都要家里有人接应。镜头回到城镇时，试着找出接下来最需要干活的那个人。"],
  ["战术与创新", "从《英雄连 2》的一处掩体看到《最高指挥官》的整张地图，再试着跟住《Tooth and Tail》的旗手。指挥的范围变了，最值得下的那道命令也变了吗？"]
]);

const defenseQuestions = new Map([
  ["经典塔防", "《植物大战僵尸》里，下一份阳光还够种向日葵吗？《保卫萝卜》里，炮塔还能再打几下障碍？盯住走在最前面的敌人，猜猜什么时候必须补防。"],
  ["策略部署", "《王国保卫战》里移动集结点，《明日方舟》里决定干员的朝向。把敌人拦在拐角前后，身后能帮忙的远程火力差多少？"],
  ["动作塔防", "《兽人必须死！3》里可以转身补射，《穹顶守护者》里还得先从地下赶回来。漏掉第一只怪时，玩家本人离最危险的地方有多远？"],
  ["融合创新", "《塔楼战术：解放》里合塔会空出旧位置，《箭之岛》里一块弯路能让敌人再次走进射程。盯着同一段路，出手前后能打到它的塔多了还是少了？"]
]);

const cardQuestions = new Map([
  ["连锁与反制", "把两款《游戏王》暂停在对手能响应的那一刻。现在交掉反制，下一张关键牌谁来挡？再看《影之诗》里，主动进化能不能把压力推回去。"],
  ["资源与节奏", "对照《炉石传说》和《万智牌竞技场》，回合结束前要不要花光费用？再看《昆特牌》和《符文之地传说》，什么时候值得主动让出行动机会？"],
  ["短局与预判", "对手在一边持续投入，你会跟上还是换个目标？看《漫威终极逆转》的区域、《宝可梦》的备战区和《皇室战争》的另一路。"]
]);

const autoQuestions = new Map([
  ["棋盘与羁绊", "对照《刀塔自走棋》《多多自走棋》《刀塔霸业》。同样花一笔钱，补一个羁绊、追第三张相同的棋子、多上一个人，哪种最能改变下一战？"],
  ["招募与转型", "《云顶之弈》和《金铲铲之战》可以把棋子留在备战席，《酒馆战棋》还要为打出手牌腾出位置。看那张不得不卖的牌，猜一猜玩家放弃了什么。"],
  ["站位与连锁", "把位置换一格会发生什么？《超级自动宠物》改变触发次序，《背包乱斗》改变道具联动，《钢铁指挥官》让第一轮火力打向另一群兵。"]
]);

const tabletopQuestions = new Map([
  ["听牌与和牌", "先看《雀魂》横放的牌，再看《麻雀一番街》结算时逐行亮起的役种。换到《欢乐麻将》，胡了一次，为什么还要接着看牌桌？"],
  ["争夺出牌权", "《欢乐斗地主》用一手大牌争取下一次先出，《UNO》用一张变色牌改变下一家能出的颜色。要赢下这一轮，哪张牌应该留到最后？"],
  ["出牌与反制", "《三国杀》里看谁接下这一张牌，《炉石传说》里看一张牌带动多少个随从。把每一步单独亮给玩家看，哪些步骤可以快进？"],
  ["牌型与倍率", "《青天井》里多留一对北风，《小丑牌》里再找一组三条。下次想拿高分，应该先改变手牌、结算顺序，还是下一轮的构筑？"],
  [diceGroup, "《大富翁4》里，少掷一颗骰子有机会停在自家门口。《超级马力欧派对 空前盛会》里，抢先赶到星星旁却可能没钱买。掷骰前先猜，这一轮你想走多远？"]
]);

const studyCollections = new Map([
  [hotTag, { field: "hotStudy", questions: hotQuestions, back: "返回 Steam 热门" }],
  [picksTag, { field: "pickStudy", questions: pickQuestions, back: "返回口碑精选" }],
  [tbsTag, { field: "tbsStudy", questions: tbsQuestions, back: "返回回合制策略专题" }],
  [rtsTag, { field: "rtsStudy", questions: rtsQuestions, back: "返回即时战略专题" }],
  [defenseTag, { field: "defenseStudy", questions: defenseQuestions, back: "返回塔防专题" }],
  [cardTag, { field: "cardStudy", questions: cardQuestions, back: "返回卡牌专题" }],
  [autoTag, { field: "autoStudy", questions: autoQuestions, back: "返回自走棋专题" }],
  [tabletopTag, { field: "tabletopStudy", questions: tabletopQuestions, back: "返回棋牌专题" }],
  [stealthTag, { field: "stealthStudy", questions: stealthQuestions, back: "返回潜行专题" }]
]);

function collectionNavigation(nav, filters, { field, questions, back }) {
  if (filters.genre === hotTag) return hotNavigation(nav, filters);
  if (filters.genre === picksTag) return pickNavigation(nav, filters);
  const groups = element("div", "race-groups");
  const pool = filteredLibrary({ ...filters, q:"" });
  for (const group of ["", ...questions.keys()]) {
    const count = pool.filter(g => !group || g[field]?.group === group).length;
    if (group && !count && group !== filters.q) continue;
    const a = element("a", "", (group || "全部") + " · " + count);
    a.href = libraryUrl({ ...filters, q:group });
    if (filters.q === group) a.setAttribute("aria-current","page");
    groups.append(a);
  }
  const gallery = element("a", "race-launch", filters.view ? back : "查看专题画廊");
  gallery.href = libraryUrl({...filters, view:filters.view ? "" : "art", style:"", level:"", focus:""});
  nav.replaceChildren();
  if (filters.genre === tbsTag && !filters.view) nav.append(tenTurnsFeature());
  if (filters.genre === rtsTag && !filters.view) nav.append(tankRushFeature());
  if (filters.genre === defenseTag && !filters.view) nav.append(breakGuardFeature());
  if (filters.genre === cardTag && !filters.view) nav.append(laneDuelFeature());
  if (filters.genre === autoTag && !filters.view) nav.append(autoArenaFeature());
  if (filters.genre === tabletopTag && !filters.view) {
    const games = element("div", "tabletop-games");
    if (!filters.q || filters.q === "听牌与和牌" || filters.q === "牌型与倍率") games.append(mahjongRushFeature());
    if (!filters.q || filters.q === diceGroup) games.append(diceTownFeature());
    if (games.childElementCount) nav.append(games);
  }
  nav.append(gallery);
  if (filters.genre === stealthTag) {
    const rising = element("a", "race-album", "崛起 · 试玩弹反 A/B");
    rising.href = libraryUrl({genre:feelTag, q:"合金装备崛起"});
    nav.append(rising);
  }
  const home = element("a", "race-album", "回到游戏库");
  home.href = "#library";
  nav.append(home,groups);
  nav.setAttribute("aria-label", filters.genre + "分组与对照");
  if (questions.has(filters.q)) nav.append(element("p","stealth-pair", questions.get(filters.q)));
}

function libraryYearOptions(select, filters) {
  const selected = filters.year ? "year:" + filters.year : filters.period ? "period:" + filters.period : "";
  select.replaceChildren(new Option("全部发行时间", ""));
  const periods = element("optgroup");
  periods.label = "发行时期";
  for (const period of ["1997-2006", ...releasePeriods]) periods.append(new Option(period.replace("-", "–") + " 年", "period:" + period));
  select.append(periods);
  const group = element("optgroup");
  group.label = "具体发行年份";
  const years = new Set(libraryRows.map(releaseYear).filter(Boolean));
  if (/^\d{4}$/.test(filters.year)) years.add(Number(filters.year));
  for (const year of [...years].sort((a, b) => b - a)) group.append(new Option(year + " 年", "year:" + year));
  group.append(new Option("发行年份未知", "year:unknown"));
  select.append(group);
  select.value = selected;
}

function refreshLibraryResults() {
  const results = document.getElementById("library-results");
  if (!results) return;
  stopVideo();
  document.querySelector(".combat-compare")?.remove();
  const filters = libraryFilters();
  const gallery = filters.view === "art";
  const topic = !gallery && studyTopics.get(filters.genre);
  const studyView = Boolean(topic);
  const designPicks = !gallery && !filters.genre && filters.q === designSelection;
  const newGames = !gallery && !filters.genre && filters.q === decemberPicks;
  const series = !gallery && selectionFilters.has(filters.genre);
  const selection = designPicks || newGames || series;
  const genreTitle = selection ? filters.genre || filters.q : genreLabels.get(filters.genre) || (studyView ? filters.genre : filters.genre ? filters.genre + "游戏" : "");
  const galleryHeading = filters.focus === "real" ? "写实的八种风景" : artTag;
  const vehicles = vehicleTopics.includes(filters.genre);
  const collection = studyCollections.get(filters.genre);
  const heading = vehicles || collection ? filters.genre : gallery ? galleryHeading : filters.award ? [genreTitle, "奖项选游"].filter(Boolean).join(" · ") : genreTitle || "游戏库";
  document.getElementById("library-heading").textContent = heading;
  const intro = document.getElementById("library-intro");
  intro.textContent = topic?.intro || genreIntros.get(filters.genre) || "从周刊选游和历年作品中，找一个值得借鉴的玩法。";
  if (designPicks) intro.textContent = "精选 15 款，每段实机约半分钟。选一个专题，可以把两款放在一起看。六个专题还收进了 6 款旧作，方便对照。";
  if (newGames) intro.textContent = "12 月上半月发售的 12 款游戏，含《雷曼：传奇再叙》重制版。点封面看半分钟实机，点时间重看关键动作。";
  if (filters.genre === animePicks) intro.textContent = "点封面看半分钟实机，点时间回看关键操作。开放状态截至 2026 年 12 月 26 日，测试画面可能与正式版不同。";
  if (filters.genre === mobilePicks) intro.textContent = "12 款手游，先看一局有多长，再看哪一步最让人想重来。首款可在页内播放，8 款点开 TapTap 看原片，另 3 款附玩法截图。状态核对于 2026 年 12 月 29 日。";
  if (filters.genre === yearEndPicks) intro.textContent = "8 款游戏和《元气骑士》的新关卡「数据中心」。点封面看半分钟实机，点时间回看关键动作。发行状态截至 2026 年 12 月 29 日。";
  for (const menu of document.querySelectorAll(".selection-nav")) {
    menu.hidden = gallery || menu.dataset.genre !== filters.genre;
    if (menu.hidden) continue;
    for (const link of menu.children) {
      if (link.dataset.query === filters.q) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }
  const nav = document.getElementById("topic-nav");
  nav.hidden = gallery || (!designPicks && !designTopics.has(filters.genre));
  for (const link of nav.children) {
    if (link.dataset.genre === filters.genre) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.getElementById("library-cs-compare").hidden = gallery || filters.genre !== fpsTag;
  document.getElementById("library-popcorn").hidden = gallery || filters.genre !== quickGenre;
  const options = document.getElementById("library-options");
  const view = gallery ? "art" : collection ? collection.field : vehicles ? "vehicles" : selection ? "selection" : studyView ? "study" : "library";
  refreshArtFilters(filters, results, intro, options);
  document.getElementById("art-tools").hidden = (vehicles || collection) && !gallery;
  const raceNav = document.getElementById("racing-nav");
  raceNav.hidden = !vehicles && !collection;
  if (collection) {
    document.getElementById("library-genres").hidden = true;
    results.classList.add("art-grid");
    if (filters.genre === hotTag) options.querySelector("summary").textContent = "按游戏名、年份或奖项筛选";
    intro.textContent = filters.genre === hotTag
      ? (gallery ? "点大图看原图，左右翻看。可以叠加画风、玩法和难度筛选。" :
        "从 Steam 在线人数和全球热销前 100 名里，挑出周刊还没收过的游戏。选一组，对照看半分钟实机。")
      : gallery ? "点缩略图换图，点大图放大。可以叠加画风、年份和小样难度。" :
      filters.genre === picksTag ? "点分类挑玩法，或随机看一组。每款有半分钟实机和两个原型点子。好评数和好评率取自 Steam 全语言购买者评测。" :
      filters.genre === tbsTag ? "从四组对照里挑一场，看看玩家把这一手留给了谁。也可以在《十回合征服》里，试试每回合只花 3 点行动攻下城堡。" :
      filters.genre === rtsTag ? "从四组对照里挑一场，找出哪道命令改变了局势。再到《两分钟坦克大战》里，试试先抢矿还是直冲基地。" :
      filters.genre === defenseTag ? "在四组对照里，先猜哪一路会漏怪，再看半分钟实机。试试《边拆边守》，亲手决定炮塔何时从障碍物转向敌人。" :
      filters.genre === cardTag ? "10 款游戏，三组对照。出牌前先猜对手下一步，再看半分钟实机。点游戏名读玩法、测评和原型点子。" :
      filters.genre === autoTag ? "9 款游戏，三组对照。先猜谁会吃到第一击，再用半分钟看答案。点游戏名可读玩法、测评和原型点子。" :
      filters.genre === tabletopTag && filters.q === diceGroup ? "掷骰与地图经营 · 6 款游戏。沿街买地、抢星星、赶火车，看看同一个点数落到不同的棋盘上，下一步会怎么选。" :
      filters.genre === tabletopTag ? "15 款游戏，五组对照。从留哪张牌到买哪块地，先猜一步，再看半分钟实机。展开游戏卡片，读测评、制作难点和原型点子。" :
      "从《合金装备》初代到《食蛇者》重制版，每两款看一个问题。先看玩家露出了什么线索，再看守卫往哪走。最后用《崛起》对照正面交锋。";
    collectionNavigation(raceNav, filters, collection);
  }
  if (vehicles) {
    document.getElementById("library-genres").hidden = true;
    if (!gallery) intro.textContent = filters.genre === simulationTag
      ? "从客机落地到挂车入库。点时间回看操作，再用相同的输入，试试载重、侧风和轮胎抓地力。"
      : filters.genre === racingTag
        ? "对照入弯、回正和再加速。点大图翻看截图，点时间重看动作。两款暂无可核实录像的手游用截图讲解。"
        : "赛车看过弯和加速，模拟驾驶看惯性、侧风与抓地力。挑一个专题看实机，或直接进入四个 A/B 试玩。";
    results.classList.add("art-grid");
    raceNav.setAttribute("aria-label","载具手感分组与试玩");
    renderVehicleNav(raceNav, filters);
  }
  if (options.dataset.view !== view) {
    options.dataset.view = view;
    const showSearch = filters.q && (filters.genre === picksTag || filters.genre === hotTag || (!vehicles && !collection && !selection));
    options.open = view === "library" || Boolean(showSearch || filters.year || filters.period || filters.award);
  }
  results.classList.toggle("study-results", studyView && !topic.paired);
  results.classList.toggle("paired-results", selection || Boolean(topic?.paired));
  document.title = heading + " · 游感周刊";
  const matches = filteredLibrary(filters, { ignoreGenre: true });
  showGenreOptions(document.getElementById("library-genres"), filters, matches);
  libraryYearOptions(document.getElementById("library-year"), filters);
  const award = document.getElementById("library-award");
  award.replaceChildren(new Option("不限奖项", ""), new Option("全部奖项选游", "all"));
  const events = new Set(libraryRows.flatMap(game => game.awards.map(record => record.event)));
  if (filters.award && filters.award !== "all") events.add(filters.award);
  for (const event of Array.from(events).sort()) award.append(new Option(awardEvents.get(event) || event, event));
  award.value = filters.award;
  document.getElementById("library-award-status").value = filters.awardStatus;
  const visible = filters.genre ? matches.filter(game => genresOf(game).includes(filters.genre)) : matches;
  const { primary: games, extra } = splitHotTopic(filters, visible);
  if (topic?.paired && (filters.q || filters.period || filters.year || filters.award || filters.style || filters.level)) {
    if (games.length < 2) intro.textContent = games.length ? "先看实机，点时间重看关键动作。" : "当前筛选下没有匹配的游戏。";
    const reset = element("a", "guide-back", "回到完整专题对照");
    reset.href = libraryUrl({ genre: filters.genre });
    intro.append(" ", reset);
  }
  document.getElementById("library-count").textContent = `${visible.length} 款游戏`;
  const clearLink = document.getElementById("library-clear");
  clearLink.href = vehicles || collection ? libraryUrl({ genre: filters.genre, view: filters.view }) : gallery ? libraryUrl({ view: "art", focus: filters.focus }) : "#library";
  clearLink.hidden = !Object.entries(filters).some(([key,value]) => !["view","focus"].includes(key) && !((vehicles || collection) && key === "genre") && value);
  const notice = document.getElementById("library-status");
  notice.replaceChildren();
  const failed = referenceFiles.filter(file => file.state === "failed");
  if (failed.length) {
    notice.append(document.createTextNode(`${failed.map(file => file.label).join("、")}暂时无法载入。 `),
      button("outline-btn", "重新加载参考库", () => { loadReferences(true); refreshLibraryResults(); }));
  } else if (referenceFiles.some(file => file.state === "loading")) {
    notice.textContent = "正在载入游戏资料…";
  }
  if (issueLoadFailed) {
    notice.append(document.createTextNode(" 周刊选游暂时无法载入。 "), button("outline-btn", "重新加载周刊", load));
  }
  notice.hidden = !notice.childNodes.length;
  if (collection && games.length) {
    const { field } = collection;
    if (filters.genre === hotTag) games.sort((a,b) => hotOrder(filters.chart, a, b));
    else if (filters.genre === picksTag) games.sort((a,b) => pickOrder(filters.sort, a, b));
    else games.sort((a,b) => (a[field]?.order ?? Infinity) - (b[field]?.order ?? Infinity));
    results.replaceChildren(...games.map(game => artCard(game, field, filters.topic === fpsTag)));
  } else if (vehicles && games.length) {
    const rank = game => (genresOf(game).includes(simulationTag) ? 0 : 100) + (game.raceStudy?.order ?? Infinity);
    games.sort((a, b) => rank(a) - rank(b));
    results.replaceChildren(...games.map(game => artCard(game)));
  } else if (gallery && games.length) {
    renderArtGallery(results, games);
  } else if (games.length) {
    if (newGames || series) {
      const rank = game => game.reference?.pick?.order ?? Infinity;
      games.sort((a, b) => rank(a) - rank(b));
    } else if (designPicks) {
      const order = [...designTopics.values()].flatMap(item => Object.keys(item.focus));
      const rank = game => order.indexOf(game.reference?.id || game.id);
      games.sort((a, b) => rank(a) - rank(b));
    } else if (studyView) {
      const order = topic.order;
      const rank = game => {
        const index = order.indexOf(topic.paired ? game.reference?.id || game.id : game.feelStudy?.kind);
        return index < 0 ? order.length : index;
      };
      games.sort((a, b) => rank(a) - rank(b));
    }
    results.replaceChildren(...games.map(game => libraryCard(game, false, topic, selection)));
    if (topic?.paired && games.length >= 2) results.before(topicComparison(games, results, topic));
  } else if (extra || (referenceFiles.some(file => file.state === "loading") && !failed.length)) {
    results.replaceChildren();
  } else {
    const empty = element("div", "empty");
    empty.append(element("h2", "", "没有符合条件的游戏"), element("p", "", "可以换个玩法关键词，或清除筛选查看全部游戏。"));
    const reset = element("a", "", collection ? "查看专题全部游戏" : "查看全部游戏");
    reset.href = collection ? libraryUrl({ genre: filters.genre, view: filters.view }) : gallery ? libraryUrl({ view: "art" }) : "#library";
    empty.append(reset);
    results.replaceChildren(empty);
  }
  if (extra) results.append(extra);
}

function libraryView() {
  const filters = libraryFilters();
  const head = element("div", "library-head");
  const heading = element("h1", "", "游戏库");
  heading.id = "library-heading";
  const intro = element("p");
  intro.id = "library-intro";
  const compare = csCompareLink();
  compare.id = "library-cs-compare";
  compare.hidden = true;
  const popcorn = popcornLink();
  popcorn.id = "library-popcorn";
  popcorn.hidden = true;
  const hotJump = element("button", "hot-jump");
  hotJump.id = "hot-jump";
  hotJump.type = "button";
  hotJump.hidden = true;
  head.append(heading, intro, compare, popcorn, hotJump);
  const raceNav = element("nav", "racing-nav");
  raceNav.id = "racing-nav";
  raceNav.setAttribute("aria-label", "载具手感分组与试玩");
  head.append(raceNav);
  const nav = element("nav", "topic-nav");
  nav.id = "topic-nav";
  nav.setAttribute("aria-label", "切换玩法专题");
  for (const genre of ["", ...designTopics.keys()]) {
    const link = element("a", "genre-option", genre || "六组精选 · 15 款");
    link.href = libraryUrl(genre ? { genre } : { q: designSelection });
    link.dataset.genre = genre;
    nav.append(link);
  }
  head.append(nav);
  for (const [genre, labels] of selectionFilters) {
    const menu = element("nav", "topic-nav selection-nav");
    menu.dataset.genre = genre;
    menu.setAttribute("aria-label", "按开放状态查看" + genre);
    for (const [index, label] of labels.entries()) {
      const link = element("a", "genre-option", label);
      const query = index ? label : "";
      link.href = libraryUrl({ genre, q: query });
      link.dataset.query = query;
      menu.append(link);
    }
    head.append(menu);
  }
  const categories = genreNavigation(false);
  categories.addEventListener("click", event => {
    const link = event.target.closest("a.genre-option");
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash === link.hash) return;
    history.pushState(null, "", link.hash);
    refreshLibraryResults();
  });
  const form = element("form", "library-filters");
  form.setAttribute("role", "search");
  form.setAttribute("aria-label", "筛选游戏库");
  const search = element("input");
  search.id = "library-search";
  search.type = "search";
  search.placeholder = "搜中英文游戏名或玩法关键词";
  search.value = filters.q;
  const year = element("select");
  year.id = "library-year";
  libraryYearOptions(year, filters);
  const award = element("select");
  award.id = "library-award";
  const status = element("select");
  status.id = "library-award-status";
  status.append(new Option("不限结果", ""));
  for (const [value, label] of Object.entries(awardStatuses)) status.append(new Option(label, value));
  for (const [label, control] of [["搜索游戏", search], ["发行时间", year], ["游戏奖项", award], ["奖项结果", status]]) {
    const field = element("label");
    const caption = element("span", "", label);
    caption.id = control.id + "-label";
    control.setAttribute("aria-labelledby", caption.id);
    field.append(caption, control);
    form.append(field);
  }
  let searchTimer;
  function apply(push = false, typing = false) {
    clearTimeout(searchTimer);
    const [kind, value] = year.value.split(":");
    const hash = libraryUrl({ ...libraryFilters(), year: "", period: "", q: search.value.trim(), [kind]: value, award: award.value, awardStatus: status.value });
    if (location.hash !== hash) history[push ? "pushState" : "replaceState"](null, "", hash);
    // Keep the shared URL current, but render only after a short pause in typing.
    if (typing) {
      searchTimer = setTimeout(() => {
        if (search.isConnected && hash === location.hash) refreshLibraryResults();
      }, 140);
      return;
    }
    refreshLibraryResults();
  }
  search.addEventListener("input", event => { if (!event.isComposing) apply(false, true); });
  search.addEventListener("compositionend", () => apply(false, true));
  year.addEventListener("change", () => apply(true));
  award.addEventListener("change", () => {
    if (!award.value) status.value = "";
    apply(true);
  });
  status.addEventListener("change", () => {
    if (status.value && !award.value) award.value = "all";
    apply(true);
  });
  form.addEventListener("submit", event => { event.preventDefault(); apply(); });
  const bar = element("div", "library-result-head");
  const count = element("p", "library-count");
  count.id = "library-count";
  count.setAttribute("role", "status");
  const clear = element("a", "library-clear", "清除筛选");
  clear.href = "#library";
  clear.id = "library-clear";
  const actions = element("div", "library-filter-actions");
  const copy = button("library-clear", "复制筛选链接", async () => {
    actions.querySelector("input")?.remove();
    try {
      await navigator.clipboard.writeText(location.href);
      announce("筛选链接已复制。");
      copy.textContent = "已复制";
      setTimeout(() => { copy.textContent = "复制筛选链接"; }, 1600);
    } catch {
      const field = element("input", "library-share-url");
      field.value = location.href;
      field.readOnly = true;
      field.setAttribute("aria-label", "复制此筛选链接");
      actions.append(field);
      field.focus();
      field.select();
    }
  });
  actions.append(copy, clear);
  bar.append(count, actions);
  const notice = element("div", "library-status");
  notice.id = "library-status";
  notice.setAttribute("role", "status");
  const results = element("div", "library-results");
  results.id = "library-results";
  const options = element("details", "library-options");
  options.id = "library-options";
  options.append(element("summary", "", "筛选这组游戏"), categories, form);
  return [head, artFilters(), options, bar, notice, results];
}
