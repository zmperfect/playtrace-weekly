"use strict";

const artTag = "美术与画风";

function artFilters() {
  const root = element("section", "art-tools");
  root.id = "art-tools";
  const scopes = element("div", "art-scopes");
  for (const name of ["精选", "全库", "列表"]) scopes.append(element("a", "", name));
  const fields = element("div", "library-filters art-fields");
  for (const [key, label] of [["style","画风"], ["genre","玩法分类"], ["level","个人美术小样"]]) {
    const field = element("label");
    const select = element("select");
    select.id = "art-" + key;
    field.append(element("span", "", label), select);
    select.addEventListener("change", () => {
      const hash = libraryUrl({ ...libraryFilters(), [key]: select.value });
      if (hash !== location.hash) history.pushState(null, "", hash);
      refreshLibraryResults();
    });
    fields.append(field);
  }
  root.append(scopes, fields);
  return root;
}

function refreshArtFilters(filters, results, intro, options) {
  const gallery = filters.view === "art";
  const root = document.getElementById("art-tools");
  const [featured, all, list] = root.querySelectorAll(".art-scopes a");
  const count = libraryRows.filter(g => g.artBrief?.order).length;
  root.classList.toggle("in-gallery", gallery);
  results.classList.toggle("art-grid", gallery);
  document.getElementById("library-genres").hidden = gallery;
  options.querySelector("summary").textContent = gallery ? "按游戏名、年份或奖项筛选" : "筛选这组游戏";
  if (gallery) {
    intro.textContent = filters.focus
      ? "先看构图，再播放 30 秒实机。点大图可放大，点色块可看近似色值。"
      : "把画风和玩法放在一起找。小样难度按一个人试做卡片里的视觉效果估算。";
  }
  featured.textContent = "本期精选" + (count ? " · " + count : "");
  all.textContent = "全库画廊 · " + libraryRows.length;
  list.textContent = "回到游戏库";
  featured.href = libraryUrl({ genre: artTag });
  all.href = libraryUrl({ ...filters, view:"art", focus:"" });
  list.href = libraryUrl({ ...filters, view:"", focus:"" });
  list.hidden = !gallery;
  for (const link of [featured, all]) {
    if (gallery && Boolean(filters.focus) === (link === featured)) link.setAttribute("aria-current", "page");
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
  if (gallery) {
    const genres = [...new Set([...libraryGenres, ...libraryRows.flatMap(genresOf)])].filter(g => g !== artTag);
    fill(play, "genre", "全部玩法", genres, genresOf);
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
  for (const [label, text] of [["配色与构图",brief.composition], ["画面与操作",brief.motion], ["一个人试做",brief.solo]]) {
    if (!text) continue;
    const p = element("p");
    p.append(element("strong", "", label), document.createTextNode(text));
    note.append(p);
  }
  return note;
}

function inspectArt(game, shots, index) {
  const dialog = element("dialog", "art-lightbox");
  dialog.setAttribute("aria-label", game.title + " · 大图");
  const image = element("img");
  image.referrerPolicy = "no-referrer";
  const bar = element("div");
  const title = element("strong");
  const prev = button("", "上一张", () => show(index - 1));
  const next = button("", "下一张", () => show(index + 1));
  const close = button("", "关闭", () => dialog.close());
  prev.hidden = next.hidden = shots.length < 2;
  function show(i) {
    index = (i + shots.length) % shots.length;
    image.src = shots[index];
    title.textContent = game.title + " · " + (index + 1) + " / " + shots.length;
    image.alt = title.textContent;
  }
  dialog.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  bar.append(title, prev, next, close);
  dialog.append(image, bar);
  document.body.append(dialog);
  show(index);
  dialog.showModal();
}

function artPictures(game, media) {
  const brief = game.artBrief;
  const shots = (brief?.shots || [brief?.cover || game.image]).map(s => safeUrl(s, true)).filter(Boolean);
  const box = element("div", "art-pictures");
  let current = 0;
  const mainShot = button("art-main", "", () => inspectArt(game, shots, current));
  mainShot.setAttribute("aria-label", "放大查看《" + game.title + "》");
  const preview = element("img");
  preview.loading = "lazy";
  preview.alt = game.title;
  preview.referrerPolicy = "no-referrer";
  const strip = element("div", "art-strip");
  const show = i => {
    current = i;
    preview.src = shots[i];
    for (const [n, thumb] of [...strip.children].entries()) thumb.setAttribute("aria-pressed", String(n === current));
  };
  preview.addEventListener("error", () => {
    if (current + 1 < shots.length) show(current + 1);
    else {
      mainShot.hidden = strip.hidden = true;
      media.prepend(element("p", "art-missing", "图片暂时无法加载，可在下方查看原作。"));
    }
  });
  if (!shots.length) {
    media.append(element("p", "art-missing", "暂无可核实的画面，可在下方打开原作。"));
    return;
  }
  mainShot.append(preview);
  media.append(mainShot);
  box.append(media);
  if (shots.length > 1) {
    for (const [n, src] of shots.entries()) {
      const thumb = button("", "", () => {
        if (media.classList.contains("media-playing")) stopVideo();
        show(n);
      });
      thumb.setAttribute("aria-label", game.title + " · 图 " + (n + 1));
      const img = element("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.loading = "lazy";
      img.addEventListener("error", () => { thumb.hidden = true; }, { once:true });
      img.src = src;
      thumb.append(img);
      strip.append(thumb);
    }
    box.append(strip);
  }
  show(0);
  return box;
}

function artCard(game) {
  const article = element("article", "library-card art-card");
  const brief = game.artBrief;
  const header = element("div", "library-card-head");
  const names = element("div");
  const title = element("h3");
  title.append(openButton(game, "", game.title));
  names.append(title);
  const year = releaseYear(game);
  const genres = genresOf(game).filter(g => g !== artTag).slice(0,3);
  names.append(element("p", "art-year", [year, ...genres].filter(Boolean).join(" · ")));
  header.append(names, bookmark(game));
  const media = element("div", "art-media");
  const pictures = !game.gallery && artPictures(game, media);
  const watch = videoSection(game, article, media);
  if (pictures) article.append(pictures);
  else if (!game.gallery) article.append(media);
  article.append(header);
  if (brief) article.append(artLabels(game));
  if (brief?.palette) {
    const colors = artPalette(brief.palette);
    colors.append(watchLink(brief.source, "截图出处", "查看《" + game.title + "》截图出处"));
    article.append(colors);
  }
  if (brief?.order) {
    article.append(element("h4", "study-title", game.video.title), watch, artNotes(game));
    const more = element("details", "combat-more");
    more.append(element("summary", "", "玩法拆解、制作难点与原型点子"), referenceDigest(game), designChallenge(game, "h4"), prototypeIdeas(game, "h4"));
    article.append(more);
  } else {
    if (brief) article.append(artNotes(game));
    if (game.gallery) article.append(watch);
    else if (watch.childNodes.length) {
      const details = element("details", "combat-more");
      details.append(element("summary", "", "看实机与观察提示"), watch);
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
  results.replaceChildren(...games.map(artCard));
}
