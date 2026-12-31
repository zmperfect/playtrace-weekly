"use strict";

const artTag = "美术与画风";
const realismStyles = new Map([
  ["写实风格", "同一款游戏可以从几个角度看。各类数量有重叠。"],
  ["自然写实", "留意日光、天气和地形怎样提示距离与路线。"],
  ["东方写实", "看山水、建筑和人物身段怎样引导视线。"],
  ["电影写实", "看实拍感、镜头位置与布光怎样引导注意力。"],
  ["科幻写实", "观察虚构设备、材质和界面怎样融入实景。"],
  ["历史写实", "从建筑、衣装和器物里找时代线索。"],
  ["末世写实", "观察废墟、残留的生活痕迹和重新生长的植被。"]
]);

function artFilters() {
  const root = element("section", "art-tools");
  root.id = "art-tools";
  const scopes = element("div", "art-scopes");
  for (const name of ["精选", "写实新选", "全库", "列表"]) scopes.append(element("a", "", name));
  const fields = element("div", "library-filters art-fields");
  for (const [key, label] of [["style","画风"], ["genre","玩法分类"], ["level","个人美术小样"]]) {
    const field = element("label");
    const select = element("select");
    select.id = "art-" + key;
    field.append(element("span", "", label), select);
    select.addEventListener("change", () => {
      const filters = libraryFilters();
      const fieldKey = key === "genre" && [picksTag, hotTag].includes(filters.genre) ? "play" : key;
      const hash = libraryUrl({ ...filters, [fieldKey]: select.value });
      if (hash !== location.hash) history.pushState(null, "", hash);
      refreshLibraryResults();
    });
    fields.append(field);
  }
  const realism = element("nav", "art-realism");
  realism.setAttribute("aria-label", "在全库中按写实风格筛选");
  root.append(scopes, fields, realism);
  return root;
}

function refreshArtFilters(filters, results, intro, options) {
  const gallery = filters.view === "art";
  const hot = filters.genre === hotTag;
  const root = document.getElementById("art-tools");
  const [featured, real, all, list] = root.querySelectorAll(".art-scopes a");
  const count = libraryRows.filter(g => g.artBrief?.order).length;
  root.classList.toggle("in-gallery", gallery);
  results.classList.toggle("art-grid", gallery);
  document.getElementById("library-genres").hidden = gallery;
  options.querySelector("summary").textContent = gallery ? "按游戏名、年份或奖项筛选" : "筛选这组游戏";
  if (gallery) {
    if (hot) {
      intro.textContent = "点缩略图切换画面，点大图放大。可叠加画风和玩法筛选，返回专题时保留当前条件。";
    } else if (filters.focus === "real") {
      intro.textContent = "每款三张图，点大图可左右翻看。播放半分钟实机，点时间重看关键动作。下方写实标签可跳到全库对照。";
    } else if (filters.focus) {
      intro.textContent = "先看构图，再播放 30 秒实机。点大图可放大，点色块可看近似色值。";
    } else {
      intro.textContent = "点缩略图切换，点大图放大。放大后可左右滑动或按方向键翻图。小样难度按一个人试做卡片里的视觉效果估算。";
    }
  }
  featured.textContent = "美术精选" + (count ? " · " + count : "");
  const realCount = libraryRows.filter(g => g.artBrief?.collection === "real").length;
  real.textContent = "写实新选 · " + realCount;
  real.hidden = !realCount;
  real.href = libraryUrl({ view: "art", focus: "real" });
  all.textContent = "全库画廊 · " + libraryRows.length;
  list.textContent = "回到游戏库";
  featured.href = libraryUrl({ genre: artTag });
  all.href = libraryUrl(hot || (gallery && !filters.focus) ? { view:"art" } : { ...filters, view:"art", focus:"" });
  list.href = filters.genre === picksTag || hot ? "#library" : libraryUrl({ ...filters, view:"", focus:"" });
  list.hidden = !gallery || filters.genre === picksTag || hot;
  const scope = filters.focus === "real" ? real : filters.focus ? featured : all;
  for (const link of [featured, real, all]) {
    if (gallery && link === scope && !(link === all && (filters.genre || filters.q || filters.style || filters.level))) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const style = document.getElementById("art-style");
  const play = document.getElementById("art-genre");
  const level = document.getElementById("art-level");
  play.parentElement.hidden = !gallery;
  // Recount each menu with the other filters applied, so the next choice really exists.
  function fill(select, key, label, values, tags) {
    const subset = filteredLibrary({ ...filters, [key]: "" });
    const counts = new Map();
    for (const game of subset) {
      for (const name of tags(game)) counts.set(name, (counts.get(name) || 0) + 1);
    }
    const current = filters[key];
    if (current && !values.includes(current)) values.push(current);
    select.replaceChildren(new Option(label + " · " + subset.length, ""));
    for (const value of values) {
      if (!counts.has(value) && current !== value) continue;
      const name = key === "level" ? { "友好": "个人开发友好", "适中": "有一定难度", "较难": "制作较难" }[value] : value;
      select.append(new Option((name || value) + " · " + (counts.get(value) || 0), value));
    }
    select.value = current;
  }
  const styles = [...new Set(libraryRows.flatMap(g => g.artBrief?.styles || []))].sort((a,b) => a.localeCompare(b,"zh-CN"));
  fill(style, "style", "全部画风", styles, g => g.artBrief?.styles || []);
  fill(level, "level", "不限难度", ["友好","适中","较难"], g => g.artBrief ? [g.artBrief.difficulty] : []);
  const realism = root.querySelector(".art-realism");
  realism.hidden = !gallery;
  if (gallery) {
    const genres = [...new Set([...libraryGenres, ...libraryRows.flatMap(genresOf)])].filter(g => g !== artTag);
    if (filters.genre === picksTag || hot) {
      fill(play, "play", "全部玩法", genres.filter(g => g !== picksTag && g !== hotTag && !(hot && hotLibraryTopics.has(g))), genresOf);
    } else {
      fill(play, "genre", "全部玩法", genres, genresOf);
    }
    const base = { ...filters, focus: "", style: "" };
    const pool = filteredLibrary(base);
    realism.replaceChildren(element("strong", "", hot ? "专题写实" : "全库写实"));
    realism.setAttribute("aria-label", hot ? "在 Steam 热门中按写实风格筛选" : "在全库中按写实风格筛选");
    for (const [name, hint] of realismStyles) {
      const count = pool.filter(g => g.artBrief?.styles.includes(name)).length;
      const active = !filters.focus && filters.style === name;
      if (!count && !active) continue;
      const link = element("a", "", (name === "写实风格" ? "全部写实" : name) + " · " + count);
      link.href = libraryUrl({ ...base, style: active ? "" : name });
      link.title = hint;
      if (active) link.setAttribute("aria-current", "page");
      realism.append(link);
    }
    realism.hidden = realism.childElementCount === 1;
    if (!filters.focus && realismStyles.has(filters.style)) intro.textContent = realismStyles.get(filters.style) + " 点大图翻看截图，或叠加玩法和难度筛选。";
  }
}

function artLabels(game) {
  const brief = game.artBrief;
  const row = element("div", "art-labels");
  for (const style of brief.styles) {
    const tag = element("a", "", style);
    tag.href = libraryUrl({ ...(inLibrary() ? libraryFilters() : {}), view: "art", focus: "", style });
    tag.title = "在画廊筛选" + style;
    tag.addEventListener("click", () => { if (detail.open) detail.close(); });
    row.append(tag);
  }
  const solo = brief.difficulty === "友好" ? "个人开发友好" : "小样 · " + brief.difficulty;
  row.append(element("span", brief.difficulty === "友好" ? "art-easy" : "", solo));
  return row;
}

function artPalette(colors) {
  const palette = element("div", "art-palette");
  const readout = element("output", "", "参考色");
  for (const hex of colors) {
    if (!/^#[\da-f]{6}$/i.test(hex)) continue;
    const swatch = button("", "", () => { readout.textContent = hex; });
    swatch.style.backgroundColor = hex;
    swatch.title = hex;
    swatch.setAttribute("aria-label", "参考色 " + hex);
    palette.append(swatch);
  }
  palette.append(readout);
  return palette;
}

function artNotes(game, full = false) {
  const note = element("section", "art-notes");
  const brief = game.artBrief;
  if (full) {
    note.append(element("h3", "", artTag), artLabels(game));
    if (brief.palette) note.append(artPalette(brief.palette));
  }
  for (const [label, text] of [["写实看点",brief.realismNote], ["配色与构图",brief.composition], ["画面与操作",brief.motion], ["一个人试做",brief.solo]]) {
    if (!text) continue;
    const p = element("p");
    p.append(element("strong", "", label), document.createTextNode(text));
    note.append(p);
  }
  return note;
}

// Steam provides both sizes of the same screenshot. Leave the full image for the lightbox.
function artPreview(src) {
  return src.startsWith("https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/")
    ? src.replace(/\.1920x1080\.jpg$/, ".600x338.jpg") : src;
}

function inspectArt(game, shots, index) {
  const dialog = element("dialog", "art-lightbox");
  dialog.setAttribute("aria-label", game.title + " · 大图");
  const image = element("img");
  image.referrerPolicy = "no-referrer";
  const status = element("p", "art-missing");
  status.hidden = true;
  image.addEventListener("error", () => {
    const smaller = artPreview(shots[index]);
    if (image.src !== smaller) {
      image.src = smaller;
      status.textContent = "大图暂时无法加载，已切换为预览图。";
    } else {
      image.hidden = true;
      status.textContent = "这张图片暂时无法加载，请查看其他图片或截图出处。";
    }
    status.hidden = false;
  });
  const bar = element("div");
  const title = element("strong");
  title.setAttribute("aria-live", "polite");
  const prev = button("", "上一张", () => show(index - 1));
  const next = button("", "下一张", () => show(index + 1));
  const close = button("", "关闭", () => dialog.close());
  prev.hidden = next.hidden = shots.length < 2;
  function show(i) {
    index = (i + shots.length) % shots.length;
    status.hidden = true;
    image.hidden = false;
    image.src = shots[index];
    const caption = game.artBrief?.captions?.[game.artBrief.shots.indexOf(shots[index])];
    title.textContent = [game.title, caption, (index + 1) + " / " + shots.length].filter(Boolean).join(" · ");
    image.alt = title.textContent;
  }
  let start;
  dialog.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  dialog.addEventListener("touchend", event => {
    if (!start || event.touches.length || shots.length < 2) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 44 && Math.abs(dx) > 1.6 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });
  dialog.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  bar.append(title, prev, next, close);
  dialog.append(image, status, bar);
  document.body.append(dialog);
  show(index);
  dialog.showModal();
}

function artPictures(game, media) {
  const brief = game.artBrief;
  const sources = brief?.shots || game.gallery?.shots || game.storeShots || [game.image];
  const shots = [...new Set(sources.map(s => safeUrl(s, true)).filter(Boolean))];
  const box = element("div", "art-pictures");
  box.append(media);
  const missing = text => media.append(element("p", "art-missing", text));
  if (!shots.length) {
    missing("暂无可核实的画面，可在下方打开原作。");
    return box;
  }
  const failed = new Set();
  function enlarge(i) {
    const available = shots.filter(url => !failed.has(url));
    if (available.length) inspectArt(game, available, Math.max(0, available.indexOf(shots[i])));
  }
  const strip = element("div", "art-strip");
  const portrait = brief?.portrait && shots.length > 1;
  if (portrait) strip.classList.add("art-portrait");
  let current = 0;
  const mainShot = button("art-main", "", () => enlarge(current));
  mainShot.setAttribute("aria-label", "放大查看《" + game.title + "》");
  const preview = element("img");
  preview.loading = "lazy";
  preview.referrerPolicy = "no-referrer";
  const show = i => {
    current = i;
    preview.alt = game.title + " · 图 " + (i + 1);
    if (brief?.captions?.[i]) preview.alt += " · " + brief.captions[i];
    preview.src = artPreview(shots[i]);
    for (const [n, thumb] of [...strip.children].entries()) thumb.setAttribute("aria-pressed", String(n === current));
  };
  function onFailure(img, i) {
    if (img.src !== shots[i]) {
      img.src = shots[i];
      return;
    }
    failed.add(shots[i]);
    if (strip.children[i]) strip.children[i].hidden = true;
    if (failed.size === shots.length) {
      mainShot.hidden = strip.hidden = true;
      if (!media.querySelector(".art-missing")) missing("图片暂时无法加载，可在下方查看原作。");
    } else if (!portrait && current === i) {
      show(shots.findIndex(url => !failed.has(url)));
    }
  }
  if (!portrait) {
    preview.addEventListener("error", () => onFailure(preview, current));
    mainShot.append(preview);
    media.append(mainShot);
  }
  if (shots.length > 1) {
    for (const [n, src] of shots.entries()) {
      const thumb = button("", "", () => {
        if (media.classList.contains("media-playing")) stopVideo();
        if (portrait) enlarge(n);
        else show(n);
      });
      thumb.setAttribute("aria-label", game.title + " · 图 " + (n + 1));
      if (brief?.captions?.[n]) thumb.title = brief.captions[n];
      const img = element("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.loading = "lazy";
      img.addEventListener("error", () => onFailure(img, n));
      img.src = artPreview(src);
      thumb.append(img);
      strip.append(thumb);
    }
    box.append(strip);
  }
  if (!portrait) show(0);
  return box;
}

// Rank 0 means the game was outside that chart's top 100 at collection time.
function steamSnapshot(game) {
  const { rank, rev, players, peak } = game.hotStudy;
  const row = element("aside", "pick-reception steam-snapshot");
  row.setAttribute("aria-label", game.title + " · Steam 榜单快照与发行状态");
  const status = game.releaseStatus || game.reference?.releaseStatus;
  if (status) {
    const url = safeUrl(game.releaseStatusSourceUrl || game.yearSourceUrl || game.sourceUrl);
    const badge = url ? watchLink(url, status, "查看《" + game.title + "》" + status + "的依据") : element("strong", "", status);
    badge.classList.add("steam-status");
    row.append(badge);
  }
  if (rank > 0) row.append(element("strong", "", "同时在线 #" + rank));
  if (rev > 0) row.append(element("strong", "", "全球热销 #" + rev));
  if (Number.isFinite(players)) row.append(element("span", "", "在线 " + players.toLocaleString("zh-CN") + " 人"));
  if (Number.isFinite(peak)) row.append(element("span", "", "24 小时峰值 " + peak.toLocaleString("zh-CN") + " 人"));
  row.append(element("small", "", "2026.12.31 · Steam 榜单快照"));
  return row;
}

function artCard(game, collection, preferShooting = false) {
  const article = element("article", "library-card art-card");
  const brief = game.artBrief;
  const race = game.raceStudy;
  const study = game[collection] || game.hotStudy || game.autoStudy || game.tabletopStudy || game.cardStudy || game.stealthStudy || game.defenseStudy || game.rtsStudy || game.tbsStudy || game.pickStudy;
  const coreVideo = study?.video || race?.video || game.video;
  const shooting = game.hotStudy?.fpsVideo;
  const video = preferShooting && shooting ? shooting : coreVideo;
  const header = element("div", "library-card-head");
  const names = element("div");
  const title = element("h3");
  title.append(openButton(game, "", game.title));
  names.append(title);
  const year = releaseYear(game);
  const genres = genresOf(game).filter(g => ![artTag, tabletopTag, autoTag, cardTag, defenseTag, rtsTag, tbsTag, picksTag, hotTag].includes(g));
  const groupedStudy = game.hotStudy || game.autoStudy || game.tabletopStudy || game.cardStudy || game.defenseStudy || game.rtsStudy || game.tbsStudy || game.pickStudy;
  const meta = game.hotStudy
    ? [year, study.group, study.edition, ...genres]
    : [year, race?.group || study?.group, race?.edition || study?.edition, groupedStudy && game.releaseStatus, ...genres.slice(0,3)];
  names.append(element("p", "art-year", meta.filter(Boolean).join(" · ")));
  header.append(names, bookmark(game));
  const media = element("div", "art-media");
  article.append(artPictures(game, media));
  // Some mobile entries use a screenshot strip as their video link in the list.
  // The gallery already shows these frames above, so only keep the link and cue.
  const galleryOnly = game.gallery && !study?.video;
  let watch = galleryOnly ? element("section", "watch") : videoSection({ ...game, video }, article, media);
  if (galleryOnly) {
    const part = selectedSegment(game.video);
    const url = safeUrl(game.video?.url);
    if (part && url) {
      watch.append(watchLink(url, "去 TapTap 看实机", "去 TapTap 看《" + game.title + "》实机"),
        element("p", "watch-range", clockTime(part.start) + "–" + clockTime(part.end) + " · " + game.video.format));
    }
    const cue = part?.cue || game.gallery.cue;
    if (cue) watch.append(element("p", "watch-cue", cue));
  }
  article.append(header);
  if (game.hotStudy) article.append(steamSnapshot(game));
  if (game.reception) article.append(pickReception(game));
  if (brief) article.append(artLabels(game));
  if (brief?.palette) {
    const colors = artPalette(brief.palette);
    if (brief.sourceExtra) {
      colors.append(watchLink(brief.sourceExtra.url, brief.sourceExtra.label, game.title + " · " + brief.sourceExtra.label));
    }
    colors.append(watchLink(brief.source, brief.sourceLabel || "截图出处", "查看《" + game.title + "》截图出处"));
    for (const item of brief.shotSources || []) {
      colors.append(watchLink(item.url, item.label, game.title + " · " + item.label));
    }
    article.append(colors);
  } else if (brief?.source || game.storeShots) {
    const url = safeUrl(brief?.source || game.url);
    const source = element("div", "art-credit");
    const count = (brief?.shots || game.storeShots).length;
    source.append(element("span", "", brief?.edition || (brief?.shots ? "" : "商店自动选图 · ") + count + " 张截图"));
    if (url) source.append(watchLink(url, "截图出处", "查看《" + game.title + "》截图出处"));
    article.append(source);
  }
  if (study) {
    const question = element("h4", "study-title", video?.title || "观察提示");
    const rule = element("p", groupedStudy ? "stealth-rule tabletop-rule" : "stealth-rule", video?.question || study.rule);
    if (shooting) {
      const clips = element("div", "hot-clips");
      clips.setAttribute("role", "group");
      clips.setAttribute("aria-label", game.title + " · 选段切换");
      for (const [label, clip] of [["核心玩法", coreVideo], ["射击手感", shooting]]) {
        const pick = button("", label, () => {
          if (pick.getAttribute("aria-pressed") === "true") return;
          const playing = article.classList.contains("video-open");
          if (playing) stopVideo();
          media.querySelector(".player-stage")?.remove();
          const next = videoSection({ ...game, video: clip }, article, media);
          watch.replaceWith(next);
          watch = next;
          question.textContent = clip.title;
          rule.textContent = clip.question || study.rule;
          for (const control of clips.children) control.setAttribute("aria-pressed", String(control === pick));
          if (playing) watch.querySelector(".watch-toggle").click();
        });
        pick.setAttribute("aria-pressed", String(video === clip));
        clips.append(pick);
      }
      article.append(clips);
    }
    article.append(question, watch, rule);
    if (game.feelStudy && !game.hotStudy) {
      const trial = element("a","guide-back","进入动作手感 · 试玩弹反 A/B");
      trial.href = libraryUrl({genre:feelTag,q:game.title});
      article.append(trial);
    }
    const previous = study.previous;
    if (previous) {
      const url = new URL(previous.url);
      url.searchParams.set("t",previous.segment.start);
      const label = "延伸实机 · " + study.previousLabel;
      article.append(watchLink(url.href, label, game.title + " · " + label));
    }
    const more = element("details", "combat-more");
    more.append(element("summary","",game.pickStudy || game.hotStudy ? "玩法拆解、媒体观察、制作难点与原型点子" : "玩法拆解、测评、制作难点与原型点子"),
      referenceDigest(game,true),designChallenge(game,"h4"),prototypeIdeas(game,"h4"));
    article.append(more);
    if (brief) article.append(artNotes(game));
  } else if (brief?.order || race) {
    if (race?.lab) article.append(simLink(race.lab));
    if (race && !video) article.append(element("p", "race-stills", "截图观察 · 暂无已核实的实机片段"));
    article.append(element("h4", "study-title", video?.title || game.gallery?.title), watch, artNotes(game));
    const more = element("details", "combat-more");
    more.append(element("summary", "", "玩法拆解、制作难点与原型点子"), referenceDigest(game), designChallenge(game, "h4"), prototypeIdeas(game, "h4"));
    article.append(more);
  } else {
    if (brief) article.append(artNotes(game));
    if (watch.childNodes.length) {
      const details = element("details", "combat-more");
      details.append(element("summary", "", game.gallery && !game.video ? "画面观察提示" : "看实机与观察提示"), watch);
      details.addEventListener("toggle", () => {
        if (!details.open && article.classList.contains("video-open")) stopVideo();
      });
      article.append(details);
    }
  }
  const foot = element("div", "card-foot");
  foot.append(openButton(game, "", "玩法与笔记"), gameLink(game, ""));
  article.append(foot);
  return article;
}

function renderArtGallery(results, games) {
  const rank = g => g.artBrief?.order ?? Infinity;
  games.sort((a, b) => rank(a) - rank(b));
  // Keep positions stable when returning from a detail view. Images load on approach.
  results.replaceChildren(...games.map(game => artCard(game)));
}
