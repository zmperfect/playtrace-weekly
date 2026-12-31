"use strict";

const main = document.getElementById("main");
const detail = document.getElementById("detail");
const detailBody = document.getElementById("detail-body");
const notebookKey = "playtrace.notebook.v1";
const svgNamespace = "http://www.w3.org/2000/svg";
let issues = [];
let entries = readEntries();
let activeIssue = null;
let filter = "all";
let dialogOpener = null;
let storageError = false;
let activeVideo = null;
let gamesById = new Map();
let issueLoadFailed = false;

function readEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(notebookKey) || "[]");
    if (!Array.isArray(saved)) return new Map();
    return new Map(saved.filter(item =>
      item && typeof item.id === "string" && item.game && (item.saved || item.note)
    ).map(item => [item.id, item]));
  } catch {
    return new Map();
  }
}

function remember(game, change) {
  const latest = storageError ? entries : readEntries();
  const id = entryKey(game, latest);
  const entry = { id, saved: false, note: "", ...latest.get(id), ...change, game };
  if (entry.saved || entry.note.trim()) latest.set(id, entry);
  else latest.delete(id);
  entries = latest;
  try {
    localStorage.setItem(notebookKey, JSON.stringify(Array.from(entries.values())));
    storageError = false;
  } catch {
    storageError = true;
  }
  updateNavigation();
  return entry;
}

function element(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}

function icon(id) {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svgNamespace, "use");
  use.setAttribute("href", "#" + id);
  svg.append(use);
  return svg;
}

function button(className, text, onClick) {
  const result = element("button", className, text);
  result.type = "button";
  result.addEventListener("click", onClick);
  return result;
}

function safeUrl(value, relative = false) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const result = relative ? new URL(value, document.baseURI) : new URL(value);
    return ["http:", "https:"].includes(result.protocol) ? result.href : "";
  } catch {
    return "";
  }
}

function gameLink(game, className) {
  const url = safeUrl(game.url);
  if (!url) return document.createDocumentFragment();
  const link = element("a", className, game.action || "查看游戏");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.append(icon("external"));
  return link;
}

function selectedSegment(clip) {
  const part = clip?.segment;
  if (!part || !Number.isFinite(part.start) || !Number.isFinite(part.end) ||
      part.start < 0 || part.end <= part.start || part.end - part.start > 30 ||
      typeof part.cue !== "string" || !part.cue.trim()) return null;
  return part;
}

function clockTime(seconds) {
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor(whole / 60) % 60;
  const prefix = hours ? hours + ":" + String(minutes).padStart(2, "0") : String(minutes);
  return prefix + ":" + String(whole % 60).padStart(2, "0");
}

function playableSource(video) {
  if (!video) return null;
  const part = selectedSegment(video);
  const start = part ? part.start : Number.isSafeInteger(video.start) && video.start > 0 ? video.start : 0;
  if (video.provider === "youtube" && /^[A-Za-z0-9_-]{11}$/.test(video.id)) {
    const url = new URL("https://www.youtube.com/embed/" + video.id);
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("playsinline", "1");
    if (start) url.searchParams.set("start", Math.floor(start));
    if (part) url.searchParams.set("end", Math.ceil(part.end));
    return { url, label: "YouTube", embed: true };
  }
  if (video.provider === "bilibili" && /^BV[A-Za-z0-9]{10}$/.test(video.id)) {
    const url = new URL("https://player.bilibili.com/player.html");
    url.search = new URLSearchParams({ bvid: video.id, isOutside: "true", autoplay: "1", danmaku: "0" });
    if (Number.isSafeInteger(video.cid) && video.cid > 0) url.searchParams.set("cid", video.cid);
    if (Number.isSafeInteger(video.page) && video.page > 1) url.searchParams.set("p", video.page);
    if (start) url.searchParams.set("t", start);
    return { url, label: "哔哩哔哩", embed: true };
  }
  if (!["local", "steam"].includes(video.provider)) return null;
  const src = safeUrl(video.src, video.provider === "local");
  if (!src) return null;
  const url = new URL(src);
  if (video.provider === "local" && url.origin !== location.origin) return null;
  if (!/\.(mp4|webm|m3u8)$/i.test(url.pathname)) return null;
  if (part) url.hash = `t=${start},${part.end}`;
  else if (start) url.hash = "t=" + start;
  return { url, label: video.provider === "steam" ? "Steam" : "站内视频", embed: false };
}

function stopVideo() {
  if (!activeVideo) return;
  const { stage, toggle, article, mediaBox, resetRange } = activeVideo;
  activeVideo = null;
  resetRange();
  const video = stage.querySelector("video");
  if (video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  stage.replaceChildren();
  stage.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  toggle.querySelector(".watch-verb").textContent = toggle.dataset.playLabel;
  toggle.querySelector("use").setAttribute("href", "#play");
  article.classList.remove("video-open");
  mediaBox.classList.remove("media-playing");
}

function playablePreview(video) {
  const preview = video?.preview;
  if (!preview || !["steam", "local"].includes(preview.provider)) return null;
  const source = playableSource(preview);
  if (!source) return null;
  const extension = source.url.pathname.split(".").pop().toLowerCase();
  const mime = { mp4: "video/mp4", webm: "video/webm", m3u8: "application/vnd.apple.mpegurl" }[extension];
  return document.createElement("video").canPlayType(mime) ? source : null;
}

function watchLink(url, text, accessibleName) {
  const link = element("a", "watch-original", text);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", accessibleName);
  link.append(icon("external"));
  return link;
}

// TapTap's player only works on its own site. Use the public page, never a temporary stream URL.
function gallerySection(game) {
  const gallery = game.gallery;
  const part = selectedSegment(game.video);
  const url = safeUrl(part ? game.video.url : gallery.url);
  if (!url) return document.createDocumentFragment();
  const section = element("section", "watch");
  const label = part ? "去 TapTap 看实机" : "查看大图";
  const link = part
    ? watchLink(url, label, `《${game.title}》${label}，在新标签页打开`)
    : button("", label, () => {
        const expanded = link.getAttribute("aria-expanded") !== "true";
        link.setAttribute("aria-expanded", String(expanded));
        link.lastChild.textContent = expanded ? "收起大图" : label;
        link.scrollIntoView({ block: "start" });
      });
  if (!part) link.setAttribute("aria-expanded", "false");
  link.className = "gallery-link";
  const frames = element("span", "gallery-frames");
  for (const shot of gallery.shots) {
    const src = safeUrl(shot);
    if (!src) continue;
    const image = element("img");
    image.alt = "";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => image.remove(), { once: true });
    image.src = src;
    frames.append(image);
  }
  link.prepend(frames);
  section.append(link, element("p", "watch-range", part
    ? `${clockTime(part.start)}–${clockTime(part.end)} · ${game.video.format} · ${game.video.creator}`
    : "仅截图 · 暂未找到可核验的实机录像"));
  section.append(element("p", "watch-cue", part?.cue || gallery.cue));
  if (!part) section.append(watchLink(url, gallery.source + " · 图源", `查看《${game.title}》截图出处`));
  return section;
}

function videoSection(game, article, mediaBox, { scrollOnPlay = true } = {}) {
  const video = game.video;
  const original = playableSource(video);
  const originalPart = selectedSegment(video);
  const previewPart = selectedSegment(video?.preview);
  const preferOriginal = original && originalPart && (!previewPart || previewPart.method === "official");
  const preview = playablePreview(video);
  if (!original && !preview) return game.gallery ? gallerySection(game) : document.createDocumentFragment();

  let source = preferOriginal ? original : preview || original;
  let clip = source === preview ? video.preview : video;
  const stage = element("div", "player-stage");
  if (video.portrait) stage.classList.add("portrait");
  stage.id = "player-" + game.id;
  stage.hidden = true;
  mediaBox.append(stage);
  const section = element("section", "watch");
  section.setAttribute("aria-label", `《${game.title}》实机视频`);
  const bar = element("div", "watch-bar");
  const timing = element("p", "watch-range");
  const cue = element("p", "watch-cue");
  const title = element("p", "watch-title");
  const credit = element("p", "watch-credit");
  const moments = original?.embed && Array.isArray(originalPart?.moments)
    ? originalPart.moments.filter(item => item?.label && Number.isInteger(item.start) && Number.isInteger(item.end) &&
        originalPart.start <= item.start && item.start < item.end && item.end <= originalPart.end)
    : [];
  const extra = originalPart && original?.embed && video.provider === "youtube" && video.extra?.label
    ? selectedSegment({ segment: video.extra }) : null;
  if (extra) moments.push(extra);
  const replay = element("div", "watch-replays");
  const replayButtons = new Map();
  let switchSource;
  let originalUrl = safeUrl(video.url, video.provider === "local") || (original && !original.embed ? original.url.href : safeUrl(game.url));
  if (originalUrl && originalPart?.start && original?.embed) {
    const link = new URL(originalUrl);
    link.searchParams.set("t", Math.floor(originalPart.start));
    originalUrl = link.href;
  }
  const fullLabel = preview ? `${original?.label || "平台"} 原片 · ${video.creator || "未署名"}` : video.provider === "bilibili" ? "B 站原片" : "原片";
  const fullLink = () => watchLink(originalUrl, fullLabel, `在新窗口打开《${game.title}》${fullLabel}`);

  function rangeText(part) {
    return `${clockTime(part.start)}–${clockTime(Math.ceil(part.end))} · ${Math.round(part.end - part.start)} 秒`;
  }

  function showCaption() {
    const part = selectedSegment(clip);
    replay.hidden = source !== original;
    if (switchSource) switchSource.textContent = source === original ? "改看备用短片" : "切回原片选段";
    toggle.dataset.playLabel = part ? "播放选段" : "播放实机";
    if (stage.hidden) toggle.querySelector(".watch-verb").textContent = toggle.dataset.playLabel;
    timing.textContent = part ? rangeText(part)
      : clip.provider === "steam" || clip.provider === "local" ? "实机短片" : "完整实况 · 暂无精选时间点";
    cue.hidden = !part;
    if (part) cue.textContent = part.cue;
    title.textContent = clip.title || `${game.title} 实机片段`;
    title.hidden = Boolean(part);
    const previewUrl = source === preview && safeUrl(clip.url, clip.provider === "local");
    const platform = previewUrl ? watchLink(previewUrl, source.label, `查看《${game.title}》预览片来源`) : document.createTextNode(source.label);
    const sound = clip.silent === true ? " · 无声" : clip.silent === false ? " · 有声" : "";
    const continuation = part && clip.provider === "bilibili" ? " · 到点后继续播放" : "";
    const basis = part?.basis === "visual" ? (game.hotStudy ? " · 关键画面已核对" : " · 画面已核对")
      : part?.method === "chapter" || part?.basis === "chapter" ? " · 按作者章节选取" : "";
    const format = clip.format ? " · " + clip.format : "";
    credit.replaceChildren(platform, document.createTextNode(` · ${clip.creator || "未署名"}${format}${basis}${sound}${continuation}`));
  }

  function play(moment) {
    stage.replaceChildren();
    const playerTitle = `${game.title} · ${clip.title || "实机视频"}`;
    if (source.embed) {
      const frame = element("iframe");
      frame.title = playerTitle;
      frame.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      const url = new URL(source.url);
      if (moment) {
        if (clip.provider === "bilibili") {
          url.searchParams.set("t", moment.start);
        } else {
          url.searchParams.set("start", moment.start);
          url.searchParams.set("end", moment.end);
        }
        frame.title += " · " + moment.label;
      }
      frame.src = url.href;
      stage.append(frame);
      return;
    }
    const player = element("video");
    player.controls = true;
    player.playsInline = true;
    player.setAttribute("aria-label", playerTitle);
    const part = selectedSegment(clip);
    if (part) {
      const seekToStart = () => {
        if (player.currentTime >= part.end - 0.05 || player.currentTime < part.start) {
          player.currentTime = part.start;
        }
      };
      player.addEventListener("loadedmetadata", seekToStart, { once: true });
      player.addEventListener("canplay", seekToStart, { once: true });
      player.addEventListener("play", seekToStart);
      player.addEventListener("timeupdate", () => {
        if (!player.paused && player.currentTime >= part.end) player.pause();
      });
    }
    player.addEventListener("error", () => {
      if (!stage.contains(player)) return;
      if (source === preview && original) {
        source = original;
        clip = video;
        showCaption();
        announce("预览片暂时无法播放，已切换到完整实况。");
        play();
        return;
      }
      const message = element("p", "player-error", "这段视频暂时无法播放。");
      if (originalUrl) message.append(document.createTextNode(" "), fullLink());
      stage.replaceChildren(message);
    }, { once: true });
    player.src = source.url.href;
    stage.append(player);
    player.play().catch(() => { /* Native controls remain available if autoplay is restricted. */ });
  }

  function selectRange(current) {
    for (const [moment, control] of replayButtons) {
      control.setAttribute("aria-pressed", String(current === moment));
    }
    if (moments.length && source === original) {
      timing.textContent = current ? current.label + " · " + rangeText(current) : rangeText(originalPart);
      cue.textContent = current?.cue || originalPart.cue;
    }
  }

  function openVideo(moment) {
    stopVideo();
    activeVideo = { stage, toggle, article, mediaBox, resetRange: () => selectRange(null) };
    selectRange(moment);
    article.classList.add("video-open");
    mediaBox.classList.add("media-playing");
    toggle.setAttribute("aria-expanded", "true");
    toggle.querySelector(".watch-verb").textContent = "收起视频";
    toggle.querySelector("use").setAttribute("href", "#close");
    stage.hidden = false;
    play(moment);
    if (scrollOnPlay && (stage.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().bottom > window.innerHeight)) {
      stage.scrollIntoView({ block: "nearest" });
    }
  }

  const toggle = button("watch-toggle", undefined, () => stage.hidden ? openVideo() : stopVideo());
  toggle.setAttribute("aria-controls", stage.id);
  toggle.setAttribute("aria-expanded", "false");
  toggle.append(icon("play"), element("span", "watch-verb", "播放实机"), element("span", "sr-only", `《${game.title}》`));
  bar.append(toggle);
  if (preferOriginal && preview) {
    switchSource = button("watch-original", "", () => {
      const wasPlaying = !stage.hidden;
      source = source === original ? preview : original;
      clip = source === original ? video : video.preview;
      selectRange(null);
      showCaption();
      if (wasPlaying) play();
      else toggle.click();
    });
    bar.append(switchSource);
  } else if (originalUrl && !preview) bar.append(fullLink());
  section.append(bar, timing, cue, title, credit);
  if (moments.length) {
    replay.setAttribute("role", "group");
    replay.setAttribute("aria-label", `《${game.title}》关键动作回看`);
    replay.append(element("span", "", "回看"));
    for (const moment of moments) {
      const jump = button(moment === extra ? "watch-jump watch-extra" : "watch-jump", moment.label, () => openVideo(moment));
      jump.prepend(element("span", "", clockTime(moment.start)));
      jump.setAttribute("aria-controls", stage.id);
      replayButtons.set(moment, jump);
      replay.append(jump);
    }
    const full = button("watch-jump replay-full", video.provider === "bilibili" ? "回到选段" : "整段重播", () => openVideo());
    full.setAttribute("aria-controls", stage.id);
    replayButtons.set(undefined, full);
    replay.append(full);
    selectRange(null);
    section.append(replay);
  }
  if (originalUrl && preview) {
    const full = element("div", "watch-full");
    full.append(fullLink());
    section.append(full);
  }
  showCaption();
  return section;
}

function art(game, index, featured) {
  const frame = element("span", `art style-${index % 5} ${featured ? "feature-art" : "card-art"}`);
  frame.setAttribute("aria-hidden", "true");
  const letters = element("span", "art-letter", Array.from(game.title).slice(0, 2).join("").toUpperCase());
  frame.append(letters);
  const url = safeUrl((featured && game.heroImage) || game.image, true);
  if (url) {
    const img = element("img");
    img.alt = "";
    img.decoding = "async";
    img.loading = featured || index < 5 ? "eager" : "lazy";
    if (featured) img.fetchPriority = "high";
    img.addEventListener("error", () => img.remove(), { once: true });
    img.src = url;
    frame.append(img);
  }
  return frame;
}

function announce(message) {
  document.getElementById("status").textContent = message;
}

function bookmark(game, withText = false) {
  const result = button(withText ? "outline-btn" : "save", undefined, () => {
    const next = remember(game, { saved: !Boolean(entries.get(entryKey(game))?.saved) });
    update();
    announce(storageError ? "当前浏览器无法保存，收藏仅在本次打开时有效。" : next.saved ? "已加入灵感本。" : "已取消收藏。");
    if (inNotebook() && !detail.open) render();
  });
  function update() {
    const saved = Boolean(entries.get(entryKey(game))?.saved);
    result.setAttribute("aria-pressed", String(saved));
    result.setAttribute("aria-label", `${saved ? "取消收藏" : "收藏"}《${game.title}》`);
    result.title = saved ? "取消收藏" : "收藏到灵感本";
    result.replaceChildren(icon("bookmark"));
    if (withText) result.append(document.createTextNode(saved ? "已收藏" : "收藏"));
  }
  update();
  return result;
}

function tagsOf(game) {
  return Array.isArray(game.tags) ? game.tags.filter(tag => typeof tag === "string" && tag.trim()) : [];
}

function openButton(game, className, text, target = "") {
  const result = button(className, text, () => openDetail(game, result, target));
  result.dataset.game = game.id;
  result.dataset.target = target;
  return result;
}

function coverFor(game, index, featured) {
  const image = art(game, index, featured);
  if (playableSource(game.video) || playablePreview(game.video)) {
    const cover = button("cover-button video-cover", undefined, () => {
      const control = cover.closest("article").querySelector(".watch-toggle");
      control.focus({ preventScroll: true });
      control.click();
    });
    cover.setAttribute("aria-label", `播放《${game.title}》实机视频`);
    const play = element("span", "cover-play");
    play.append(icon("play"));
    cover.append(image, play);
    return cover;
  }
  if (featured) return image;
  const cover = openButton(game, "cover-button", undefined);
  cover.setAttribute("aria-label", `查看《${game.title}》玩法`);
  cover.append(image);
  return cover;
}

function reviewDigest(game) {
  const review = game.review;
  const sources = Array.isArray(review?.sources) ? review.sources.filter(s => s?.label && safeUrl(s.url)) : [];
  if (!sources.length || (!review.core && !review.appeal)) return null;
  const section = element("section", "review-digest");
  section.setAttribute("aria-label", "测评里的玩法与吸引力");
  const excerpts = review.mode === "excerpts";
  const cited = new Set();
  const labels = excerpts ? [["core", "玩家谈玩法"], ["appeal", "玩家谈体验"]]
    : [["core", "玩法核心"], ["appeal", "吸引力"]];
  for (const [key, label] of labels) {
    if (!review[key]) continue;
    const row = element("p", "review-line");
    row.append(element("strong", "review-label", label), document.createTextNode(excerpts ? "「" + review[key] + "」" : review[key]));
    const reference = sources.find(s => s.url === review[key + "SourceUrl"]);
    if (excerpts && reference) {
      row.append(document.createTextNode(" "), watchLink(reference.url, reference.label, "阅读" + reference.label + "的评价"));
      cited.add(reference.url);
    }
    section.append(row);
  }
  const remaining = sources.filter(s => !cited.has(s.url));
  if (remaining.length) {
    const credits = element("div", "review-sources");
    credits.append(element("span", "", excerpts ? "玩家原评" : "测评来源"));
    for (const source of remaining) {
      credits.append(watchLink(source.url, source.label, "阅读测评来源：" + source.label));
    }
    section.append(credits);
  }
  return section;
}

function issueUpdate(game) {
  const note = game.issueUpdate;
  const url = safeUrl(note?.url);
  if (!url || !note.date || !note.text || !note.label) return document.createDocumentFragment();
  const line = element("p", "issue-update");
  const date = element("time", "review-label", note.date);
  date.dateTime = note.date;
  date.title = "官方公告日期";
  line.append(date, document.createTextNode(" " + note.text + " "), watchLink(url, note.label, note.label));
  return line;
}

// Keep a later expansion next to its original observation without changing
// the game's identity, saved notes or primary recording.
function expansionStudy(game, article) {
  const study = game.expansion;
  if (!study) return document.createDocumentFragment();
  const box = element("section", "expansion-study");
  box.append(element("h4", "study-title", study.title), element("p", "review-line", study.text));
  if (article) {
    const media = element("div", "library-media");
    const watch = videoSection({ ...study, id: game.id + "-expansion" }, article, media);
    box.append(media, watch);
  }
  const url = safeUrl(study.sourceUrl);
  if (url) box.append(watchLink(url, study.sourceLabel, study.sourceLabel));
  box.append(designChallenge(study, "h4", !article, "扩展玩法难点"));
  return box;
}

function designChallenge(game, headingTag = "h3", expanded = false, heading = "制作难点") {
  const note = game.designChallenge || game.reference?.designChallenge;
  if (![note?.focus, note?.impact, note?.test].every(value => typeof value === "string" && value.trim())) {
    return document.createDocumentFragment();
  }
  const section = element("section", "design-challenge");
  section.setAttribute("aria-label", `《${game.title}》的${heading}`);
  const details = element("details", "challenge-details");
  details.open = expanded;
  const summary = element("summary");
  const line = element("span", "prototype-title");
  const source = note.sourceLabel && safeUrl(note.sourceUrl);
  const basis = source ? "开发者资料" : note.automatic ? "自动原型假设" : "原型假设";
  line.append(element("strong", "prototype-name", note.focus), element("span", "prototype-days", basis), icon("down"));
  summary.append(line);
  const plan = element("dl", "prototype-plan");
  plan.append(element("dt", "", "做偏的体验"), element("dd", "", note.impact),
    element("dt", "", "最小验证"), element("dd", "", note.test));
  if (source) {
    const credit = element("dd");
    credit.append(watchLink(source, note.sourceLabel, `阅读《${game.title}》制作难点的开发者资料`));
    plan.append(element("dt", "", "难点出处"), credit);
  }
  details.append(summary, plan);
  section.append(element(headingTag, "prototype-heading", heading), details);
  return section;
}

function prototypeIdeas(game, headingTag = "h3") {
  const ideas = Array.isArray(game.prototypeIdeas) ? game.prototypeIdeas.filter(idea =>
    typeof idea?.title === "string" && idea.title.trim() &&
    typeof idea.change === "string" && idea.change.trim()
  ).slice(0, 2) : [];
  if (!ideas.length) return document.createDocumentFragment();
  const section = element("section", "prototype-ideas");
  section.setAttribute("aria-label", `《${game.title}》的周刊原型点子`);
  section.append(element(headingTag, "prototype-heading", "周刊原型点子"));
  for (const idea of ideas) {
    const details = element("details", "prototype-idea");
    const summary = element("summary");
    const name = element("span", "prototype-title");
    name.append(element("strong", "prototype-name", idea.title));
    if ([1, 2].includes(idea.days)) name.append(element("span", "prototype-days", `约 ${idea.days} 天`));
    name.append(icon("down"));
    const rule = element("span", "prototype-change");
    rule.append(element("strong", "prototype-label", "改动"), document.createTextNode(idea.change));
    summary.append(name, rule);
    const plan = element("dl", "prototype-plan");
    for (const [label, value] of [["保留的乐趣", idea.keep], ["最小做法", idea.build], ["试玩问题", idea.playtest]]) {
      if (typeof value === "string" && value.trim()) {
        plan.append(element("dt", "", label), element("dd", "", value));
      }
    }
    details.append(summary, plan);
    if (idea.lab === "popcorn") {
      const play = element("dd");
      play.append(popcornLink());
      plan.append(element("dt", "", "原型试玩"), play);
    }
    section.append(details);
  }
  return section;
}

function feature(game) {
  const article = element("article", "feature");
  const media = element("div", "feature-media");
  media.append(coverFor(game, 0, true));
  const contents = element("div", "feature-content");
  const top = element("div", "feature-top");
  const label = element("span", "feature-label");
  label.append(icon("focus"), document.createTextNode("本期焦点"));
  top.append(label, bookmark(game));
  const tags = element("div", "feature-tags");
  for (const item of [game.source, ...tagsOf(game).slice(0, 3)].filter(Boolean)) tags.append(element("span", "", item));
  tags.append(genreLinks(game));
  const read = openButton(game, "primary", "查看玩法");
  read.append(icon("arrow"));
  const actions = element("div", "feature-actions");
  actions.append(read, gameLink(game, "external"));
  contents.append(top, element("h2", "", game.title), tags, videoSection(game, article, media));
  contents.append(issueUpdate(game), awardEvidence(game));
  contents.append(reviewDigest(game) || element("p", "feature-signal", game.signal || game.mechanic), designChallenge(game), expansionStudy(game, article), prototypeIdeas(game), actions);
  article.append(media, contents);
  return article;
}

function card(game, index, inNotes = false) {
  const article = element("article", "card");
  const artWrap = element("div", "card-art-wrap");
  artWrap.append(coverFor(game, index, false), bookmark(game));
  const body = element("div", "card-body");
  const info = element("div", "card-info");
  info.append(element("span", "source", game.source || "游戏"));
  const tag = tagsOf(game)[0];
  if (tag) info.append(element("span", "", "·"), element("span", "", tag));
  info.append(genreLinks(game));
  const title = element("h3");
  title.append(openButton(game, "", game.title));
  body.append(info, title, videoSection(game, article, artWrap));
  body.append(issueUpdate(game), awardEvidence(game));
  body.append(reviewDigest(game) || element("p", "card-blurb", game.mechanic || game.signal), designChallenge(game, "h4"), expansionStudy(game, article), prototypeIdeas(game, "h4"));
  const entry = entries.get(entryKey(game));
  if (inNotes && entry?.note) body.append(element("p", "note-snippet", entry.note));
  const foot = element("div", "card-foot");
  const read = openButton(game, "", inNotes && entry?.note ? "编辑笔记" : "查看玩法", inNotes && entry?.note ? "note" : "");
  read.append(icon(inNotes && entry?.note ? "pencil" : "arrow"));
  foot.append(read, gameLink(game, ""));
  body.append(foot);
  article.append(artWrap, body);
  return article;
}

function openDetail(game, opener, target = "") {
  stopVideo();
  game = { ...libraryById.get(game.id), ...game };
  dialogOpener = opener;
  const wrap = element("div", "dialog-main");
  const top = element("div", "dialog-top");
  const kicker = element("span", "dialog-kicker");
  kicker.append(icon("focus"), document.createTextNode("玩法观察"));
  const close = button("close", undefined, () => detail.close());
  close.setAttribute("aria-label", "关闭玩法观察");
  close.append(icon("close"));
  top.append(kicker, close);
  const title = element("h2", "", game.title);
  title.id = "detail-title";
  const date = game.hotStudy && game.releaseStatus && !releaseYear(game) ? "" : yearText(game);
  const source = [game.titleEn && game.titleEn !== game.title ? game.titleEn : "", date, game.source, ...tagsOf(game)].filter(Boolean).join("  /  ");
  wrap.append(top, title, element("p", "detail-source", source));
  if (game.hotStudy) wrap.append(steamSnapshot(game));
  const yearNote = yearEvidence(game);
  if (yearNote) wrap.append(yearNote);
  wrap.append(genreLinks(game));
  if (game.reception) wrap.append(pickReception(game));
  const actions = element("div", "dialog-actions");
  actions.append(gameLink(game, "primary"), bookmark(game, true));
  wrap.append(actions);
  if (game.hotStudy) {
    const prompt = element("section", "observation");
    prompt.append(element("h3", "", game.hotStudy.edition), element("p", "", game.hotStudy.rule));
    const album = element("a", "guide-back", "查看实机与画廊");
    const current = inLibrary() ? libraryFilters() : {};
    album.href = libraryUrl({ ...(current.genre === hotTag ? current : {}), genre: hotTag, view: "art", q: game.title });
    album.addEventListener("click", () => detail.close());
    prompt.append(album);
    wrap.append(prompt);
  }
  if (game.artBrief) wrap.append(artNotes(game, true));
  if (game.gallery) wrap.append(gallerySection(game));
  wrap.append(issueUpdate(game), awardEvidence(game));
  const digest = reviewDigest(game);
  if (digest) wrap.append(digest);
  else if (game.review) wrap.append(element("p", "review-empty", "这款游戏暂未收录可核实的测评。"));
  const reference = referenceDigest(game, true);
  if (reference) wrap.append(reference);
  wrap.append(designChallenge(game, "h3", true));
  if (game.designChallenge && game.reference?.designChallenge && game.reference.designChallenge.focus !== game.designChallenge.focus) {
    wrap.append(designChallenge(game.reference, "h3", true, "历年参考的制作难点"));
  }
  wrap.append(expansionStudy(game), prototypeIdeas(game));
  for (const [heading, text] of [["为什么入选", game.signal], ["玩家在做什么选择", game.mechanic]]) {
    if (!text) continue;
    const observation = element("section", "observation");
    observation.append(element("h3", "", heading), element("p", "", text));
    const evidenceUrl = safeUrl(game.sourceUrl || game.signalUrl);
    if (heading === "为什么入选" && evidenceUrl) {
      const evidence = element("a", "evidence", "查看来源");
      evidence.href = evidenceUrl;
      evidence.target = "_blank";
      evidence.rel = "noopener noreferrer";
      evidence.append(icon("external"));
      observation.append(evidence);
    }
    wrap.append(observation);
  }
  const notes = element("div", "note-form");
  const head = element("div", "note-header");
  const label = element("label");
  label.htmlFor = "game-note";
  label.append(icon("pencil"), document.createTextNode("我的改法"));
  const noteStatus = element("span", "note-status", "保存在此浏览器");
  noteStatus.id = "note-status";
  const prompt = element("p", "", game.prompt || "如果只改一条规则，你会怎么改？");
  prompt.id = "note-prompt";
  const input = element("textarea");
  input.id = "game-note";
  input.setAttribute("aria-describedby", "note-prompt note-status");
  input.placeholder = "写下一条你想试试的规则…";
  input.value = entries.get(entryKey(game))?.note || "";
  input.addEventListener("input", () => {
    remember(game, { note: input.value });
    noteStatus.textContent = storageError ? "仅本次打开有效" : input.value.trim() ? "已保存到此浏览器" : "保存在此浏览器";
  });
  head.append(label, noteStatus);
  notes.append(head, prompt, input);
  wrap.append(notes);
  if (typeof game.artCredit === "string" && game.artCredit) {
    const credit = element("p", "art-credit", "封面图　" + game.artCredit);
    const creditUrl = safeUrl(game.artSource);
    if (creditUrl) {
      const link = element("a", "evidence", "图片出处");
      link.href = creditUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(icon("external"));
      credit.append(document.createTextNode("　"), link);
    }
    wrap.append(credit);
  }
  detailBody.replaceChildren(wrap);
  detail.showModal();
  if (target === "note") input.focus();
  else close.focus();
}

function weekLabel(issue) {
  const match = /^(\d{4})-W(\d{2})$/.exec(issue.id);
  return match ? `WEEK ${match[2]}` : issue.id;
}

function weekly() {
  const issue = activeIssue;
  const mast = element("div", "mast");
  const heading = element("div");
  const meta = element("div", "issue-meta");
  const date = element("time", "", issue.date.replaceAll("-", "."));
  date.dateTime = issue.date;
  meta.append(element("span", "signal-light"), element("span", "", weekLabel(issue)), element("span", "meta-line"), date);
  heading.append(meta, element("h1", "", issue === issues[0] ? "本周游戏观察" : "往期游戏观察"));
  const picker = element("label", "issue-picker");
  const select = element("select");
  select.setAttribute("aria-label", "选择周刊期次");
  for (const entry of issues) {
    const option = element("option", "", `${entry.date} · ${weekLabel(entry)} · ${entry.games.length} 款`);
    option.value = entry.id;
    select.append(option);
  }
  select.value = issue.id;
  select.addEventListener("change", () => { location.hash = "issue/" + encodeURIComponent(select.value); });
  picker.append(icon("layers"), element("span", "", "期刊档案"), icon("down"), select);
  mast.append(heading, picker);
  const categories = genreNavigation(true);
  showGenreOptions(categories, {}, libraryRows);
  const nodes = [mast];
  const readings = element("div", "weekly-readings");
  const artSelection = issue.artSelection || (issue === issues[0] && issues.find(entry => entry.artSelection)?.artSelection);
  const hot = issue.hotStudy || (issue === issues[0] && issues.find(entry => entry.hotStudy)?.hotStudy);
  const picks = issue.pickStudy || (issue === issues[0] && issues.find(entry => entry.pickStudy)?.pickStudy);
  const tbs = issue.tbsStudy || (issue === issues[0] && issues.find(entry => entry.tbsStudy)?.tbsStudy);
  const rts = issue.rtsStudy || (issue === issues[0] && issues.find(entry => entry.rtsStudy)?.rtsStudy);
  const defense = issue.defenseStudy || (issue === issues[0] && issues.find(entry => entry.defenseStudy)?.defenseStudy);
  const duel = issue.cardStudy || (issue === issues[0] && issues.find(entry => entry.cardStudy)?.cardStudy);
  const auto = issue.autoStudy || (issue === issues[0] && issues.find(entry => entry.autoStudy)?.autoStudy);
  const tabletop = issue.tabletop || (issue === issues[0] && issues.find(entry => entry.tabletop)?.tabletop);
  const stealth = issue.stealth || (issue === issues[0] && issues.find(entry => entry.stealth)?.stealth);
  const simulation = issue.simulation || (issue === issues[0] && issues.find(entry => entry.simulation)?.simulation);
  const racingSelection = issue.racingSelection || (issue === issues[0] && issues.find(entry => entry.racingSelection)?.racingSelection);
  for (const [note, label, className, gameName, gameRoute] of [
    [hot, "Steam 热门", "weekly-picks weekly-hot"],
    [picks, "口碑精选", "weekly-picks"],
    [tbs, "回合制策略专题", "weekly-tabletop", "十回合征服", "#ten-turns"],
    [rts, "即时战略专题", "weekly-tabletop", "两分钟坦克大战", "#tank-rush"],
    [defense, "塔防专题", "weekly-tabletop", "边拆边守", "#break-guard"],
    [duel, "卡牌专题", "weekly-tabletop", "三路对决", "#lane-duel"],
    [auto, "自走棋专题", "weekly-tabletop", "两分钟自走棋", "#auto-arena"],
    [tabletop, "棋牌专题", "weekly-tabletop"],
    [stealth, "潜行专题", "weekly-stealth"],
    [simulation, "载具手感", "weekly-simulation"],
    [racingSelection, "驾驶专题", "weekly-racing"],
    [artSelection, "画风专题", "weekly-art-selection"],
    [issue.extraSelection, "本期加选", "weekly-extra-selection"],
    [issue.designNote, "本期设计手记", "weekly-design-note"],
    [issue.seriesSelection, "系列选读", "weekly-series-selection"]
  ]) {
    if (!note) continue;
    const section = element("section", className);
    section.append(element("span", "review-label", note.label || label));
    const title = element("h2");
    const link = element("a", "", note.title);
    link.href = libraryUrl({ genre: note.genre, q: note.query, view: note.view, focus: note.focus });
    link.append(icon("arrow"));
    title.append(link);
    section.append(title, element("p", "", note.intro));
    if (note === hot) {
      const links = element("div", "tabletop-links");
      const browse = element("a", "race-launch", "按玩法看实机");
      browse.href = libraryUrl({ genre: note.genre });
      const album = element("a", "race-launch", "查看专题画廊");
      album.href = libraryUrl({ genre: note.genre, view: "art" });
      links.append(browse, album);
      section.append(links);
    }
    if (gameRoute) {
      const links = element("div", "tabletop-links");
      const gallery = element("a","race-launch","查看专题画廊");
      gallery.href = libraryUrl({genre:note.genre,view:"art"});
      const play = element("a", "race-launch", "试玩《" + gameName + "》");
      play.href = gameRoute;
      links.append(gallery,play);
      section.append(links);
    }
    if (note === tabletop) {
      const links = element("div", "tabletop-links");
      for (const [text, href] of [
        [diceGroup, libraryUrl({genre:note.genre, q:diceGroup})],
        ["查看专题画廊", libraryUrl({genre:note.genre, view:"art"})],
        ["试玩《麻将爆分》", "#mahjong-rush"],
        ["试玩《暴富两分钟》", "#dice-town"]
      ]) {
        const action = element("a", "race-launch", text);
        action.href = href;
        links.append(action);
      }
      section.append(links);
    }
    if (note === stealth || note === picks) {
      const album = element("a","race-launch","查看专题画廊");
      album.href = libraryUrl({genre:note.genre, view:"art"});
      section.append(album);
    }
    if (note === simulation) section.append(vehicleHubLink());
    if (note === racingSelection) section.append(racingLabLink());
    readings.append(section);
  }
  if (readings.childElementCount) nodes.push(readings);
  nodes.push(categories, feature(issue.games[0]));
  const rest = issue.games.slice(1);
  if (rest.length) {
    const section = element("section");
    const bar = element("div", "section-head");
    const label = element("div", "section-title");
    label.append(element("h2", "", "本期入选"));
    bar.append(label, element("span", "count", `另 ${rest.length} 款游戏`));
    const cards = element("div", "cards");
    rest.forEach((game, index) => cards.append(card(game, index + 1)));
    section.append(bar, cards);
    nodes.push(section);
  }
  return nodes;
}

function notebook() {
  const heading = element("div", "notebook-head");
  const meta = element("div", "issue-meta");
  meta.append(element("span", "signal-light"), element("span", "", "FIELD NOTES"));
  heading.append(meta, element("h1", "", "我的灵感本"), element("p", "", "收藏的游戏和写过的改法都保存在这个浏览器里。"));
  const filters = element("div", "filter-row");
  filters.setAttribute("aria-label", "筛选灵感");
  filters.setAttribute("role", "group");
  for (const [id, label] of [["all", "全部"], ["saved", "已收藏"], ["notes", "有笔记"]]) {
    const item = button("filter", label, () => {
      filter = id;
      render();
      main.querySelector(".filter[aria-pressed=true]")?.focus();
    });
    item.setAttribute("aria-pressed", String(filter === id));
    filters.append(item);
  }
  const visible = Array.from(entries.values()).filter(entry =>
    filter === "all" || (filter === "saved" ? entry.saved : entry.note?.trim())
  ).reverse();
  if (!visible.length) {
    const empty = element("section", "empty");
    const back = element("a", "", "去看本期周刊");
    back.href = "#weekly";
    empty.append(icon("book"), element("h2", "", filter === "notes" ? "还没有玩法笔记" : filter === "saved" ? "还没有收藏的游戏" : "灵感本还是空的"), element("p", "", "读到有意思的玩法时，点收藏，或在「我的改法」留下一句话。"), back);
    return [heading, filters, empty];
  }
  const cards = element("div", "cards");
  visible.forEach((entry, index) => {
    const game = { ...entry.game, ...(libraryById.get(entry.id) || gamesById.get(entry.id)), id: entry.id };
    cards.append(game.reference || entry.id.startsWith("ref-") ? libraryCard(game, true) : card(game, index, true));
  });
  return [heading, filters, cards];
}

function inNotebook() {
  return location.hash === "#notebook";
}

function inCsComparison() {
  return typeof csCompareHash !== "undefined" && location.hash === csCompareHash;
}

function updateNavigation() {
  const activeId = inLibrary() || simulationRoute() || ["#genres", "#popcorn", "#racing-lab", "#mud-jump", "#mahjong-rush", "#dice-town", "#auto-arena", "#lane-duel", "#break-guard", "#tank-rush", "#ten-turns"].includes(location.hash) || inCsComparison() ? "library-nav" : inNotebook() ? "notes-nav" : "weekly-nav";
  for (const link of document.querySelectorAll(".nav-item")) {
    if (link.id === activeId) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const count = document.getElementById("notes-count");
  count.textContent = String(entries.size);
  count.hidden = entries.size === 0;
}

function render() {
  updateNavigation();
  if (location.hash !== "#racing-lab") window.stopRacingLab?.();
  const lab = simulationRoute();
  if (!lab || main.firstElementChild?.dataset.sim !== lab) window.stopSimLab?.();
  if (location.hash !== "#mahjong-rush") window.stopMahjongRush?.();
  if (location.hash !== "#ten-turns") window.stopTenTurns?.();
  if (location.hash !== "#tank-rush") window.stopTankRush?.();
  if (location.hash !== "#break-guard") window.stopBreakGuard?.();
  if (location.hash !== "#lane-duel") window.stopLaneDuel?.();
  if (location.hash !== "#auto-arena") window.stopAutoArena?.();
  if (location.hash !== "#dice-town") window.stopDiceTown?.();
  if (location.hash === "#mud-jump") {
    stopVideo();
    if (main.firstElementChild?.id !== "mud-jump") main.replaceChildren(mudJumpGame());
    document.title = "泥潭弹射赛车 · 游感周刊";
    return;
  }
  window.stopMudJump?.();
  if (location.hash === "#ten-turns") {
    stopVideo();
    if (main.firstElementChild?.id !== "ten-turns") main.replaceChildren(tenTurns());
    document.title = "十回合征服 · 游感周刊";
    return;
  }
  if (location.hash === "#tank-rush") {
    stopVideo();
    if (main.firstElementChild?.id !== "tank-rush") main.replaceChildren(tankRush());
    document.title = "两分钟坦克大战 · 游感周刊";
    return;
  }
  if (location.hash === "#break-guard") {
    stopVideo();
    if (main.firstElementChild?.id !== "break-guard") main.replaceChildren(breakGuard());
    document.title = "边拆边守 · 游感周刊";
    return;
  }
  if (location.hash === "#lane-duel") {
    stopVideo();
    if (main.firstElementChild?.id !== "lane-duel") main.replaceChildren(laneDuel());
    document.title = "三路对决 · 游感周刊";
    return;
  }
  if (location.hash === "#auto-arena") {
    stopVideo();
    if (main.firstElementChild?.id !== "auto-arena") main.replaceChildren(autoArena());
    document.title = "两分钟自走棋 · 游感周刊";
    return;
  }
  if (location.hash === "#dice-town") {
    stopVideo();
    if (main.firstElementChild?.id !== "dice-town") main.replaceChildren(diceTown());
    document.title = "暴富两分钟 · 游感周刊";
    return;
  }
  if (location.hash === "#mahjong-rush") {
    stopVideo();
    if (main.firstElementChild?.id !== "mahjong-rush") main.replaceChildren(mahjongRush());
    document.title = "麻将爆分 · 游感周刊";
    return;
  }
  if (lab) {
    stopVideo();
    if (main.firstElementChild?.dataset.sim !== lab) main.replaceChildren(simulationLab(lab));
    document.title = simModes[lab].title + " · 游感周刊";
    return;
  }
  if (location.hash === "#racing-lab") {
    stopVideo();
    if (main.firstElementChild?.id !== "racing-lab") main.replaceChildren(racingLab());
    document.title = "速度感 A/B 试驾 · 游感周刊";
    return;
  }
  if (inCsComparison()) {
    loadReferences();
    renderCsComparison();
    return;
  }
  stopVideo();
  if (location.hash === "#popcorn") {
    if (main.firstElementChild?.id !== "popcorn-lab") main.replaceChildren(popcornLab());
    document.title = "左右爆米花 · 游感周刊";
    return;
  }
  if (location.hash === "#genres") {
    if (!main.firstElementChild?.classList.contains("genre-guide")) main.replaceChildren(genreGuide());
    document.title = "游戏分类速查 · 游感周刊";
    return;
  }
  if (inLibrary()) {
    loadReferences();
    main.replaceChildren(...libraryView());
    refreshLibraryResults();
    return;
  }
  if (inNotebook()) {
    if (entries.size) loadReferences();
    main.replaceChildren(...notebook());
    document.title = "我的灵感本 · 游感周刊";
    return;
  }
  if (!issues.length) {
    const state = element("div", issueLoadFailed ? "empty" : "load-state", issueLoadFailed ? "暂时无法打开周刊。" : "正在打开周刊…");
    if (issueLoadFailed) state.append(document.createTextNode(" "), button("outline-btn", "重新加载", load));
    main.replaceChildren(state);
    return;
  }
  if (location.hash.startsWith("#issue/")) {
    let issueId;
    try { issueId = decodeURIComponent(location.hash.slice(7)); } catch { issueId = ""; }
    activeIssue = issues.find(issue => issue.id === issueId) || issues[0];
  } else if (location.hash === "#weekly" || !activeIssue) {
    activeIssue = issues[0];
  }
  loadReferences();
  main.replaceChildren(...weekly());
  document.title = "游戏观察 · 游感周刊";
}

detail.addEventListener("click", event => {
  if (event.target !== detail) return;
  const box = detail.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) detail.close();
});
detail.addEventListener("close", () => {
  const oldId = dialogOpener?.dataset.game;
  const oldTarget = dialogOpener?.dataset.target;
  const oldClass = dialogOpener?.className;
  render();
  const opener = Array.from(main.querySelectorAll("button[data-game]")).find(el =>
    el.dataset.game === oldId && el.dataset.target === oldTarget && el.className === oldClass
  );
  (opener || main).focus({ preventScroll: true });
  dialogOpener = null;
});
window.addEventListener("hashchange", () => {
  if (detail.open) detail.close();
  if (location.hash === "#main") return;
  render();
  window.scrollTo(0, 0);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !activeVideo || document.fullscreenElement) return;
  const { toggle } = activeVideo;
  stopVideo();
  toggle.focus({ preventScroll: true });
});
window.addEventListener("pagehide", stopVideo);
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});
window.addEventListener("storage", event => {
  if (event.key !== notebookKey && event.key !== null) return;
  entries = readEntries();
  updateNavigation();
  if (!detail.open) render();
});

async function load() {
  issueLoadFailed = false;
  try {
    // Older cached HTML can load this flat script beside an earlier library.js.
    const response = typeof fetchArchive === "function"
      ? await fetchArchive("issues")
      : await fetch("./data/issues.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Cannot load editions");
    const data = await response.json();
    issues = data.issues.filter(issue => typeof issue?.id === "string" && typeof issue.date === "string" && Array.isArray(issue.games) && issue.games.length);
    if (!issues.length) throw new Error("No editions");
    gamesById = new Map();
    for (const issue of [...issues].reverse()) {
      for (const game of issue.games) {
        const previous = gamesById.get(game.id);
        gamesById.set(game.id, { ...previous, ...game, awards: mergeAwards(previous?.awards, game.awards) });
      }
    }
    activeIssue = issues[0];
    rebuildLibrary();
    render();
  } catch {
    issueLoadFailed = true;
    render();
  }
}
render();
load();
