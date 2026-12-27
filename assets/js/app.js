/* ==========================================================================
   GL2005 · Earth Science Atlas — application
   Hash routes: #/  #/lecture/:id  #/mock  #/atlas  #/mistakes
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.GL2005_DATA || { course: {}, themes: {}, chapters: [] };
  var CHAPTERS = DATA.chapters.slice().sort(function (a, b) { return a.id - b.id; });
  var COURSE = DATA.course || {};
  var THEMES = DATA.themes || {};
  var BY = {};
  CHAPTERS.forEach(function (c) { BY[c.id] = c; });

  var STORE_KEY = "gl2005_atlas_v2";
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); };

  /* ------------------------------------------------------------------ state */
  function defaults() {
    var dark = false;
    try { dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) {}
    return {
      readSec: {}, quiz: {}, cards: {}, mustKnow: {}, mistakes: {}, mock: [],
      settings: { theme: dark ? "dark" : "light", zh: true, lastChapter: 1 }
    };
  }
  var S = defaults();
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        var d = defaults();
        S = {
          readSec: p.readSec || {}, quiz: p.quiz || {}, cards: p.cards || {}, mustKnow: p.mustKnow || {},
          mistakes: p.mistakes || {}, mock: Array.isArray(p.mock) ? p.mock : [],
          settings: Object.assign(d.settings, p.settings || {})
        };
      }
    } catch (e) { S = defaults(); }
  }
  var saveTimer = null;
  function save() { if (saveTimer) return; saveTimer = setTimeout(function () { saveTimer = null; try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} }, 120); }
  function saveNow() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {} }

  /* -------------------------------------------------------------- derived */
  function readCount(ch) { var arr = S.readSec[ch.id] || []; var set = {}; arr.forEach(function (i) { if (i >= 0 && i < ch.story.length) set[i] = 1; }); return Object.keys(set).length; }
  function readFrac(ch) { return ch.story.length ? readCount(ch) / ch.story.length : 0; }
  function quizFrac(ch) { var q = S.quiz[ch.id]; return q && q.best != null ? Math.min(1, q.best / ch.quiz.length) : 0; }
  function cardMastered(ch) { var st = S.cards[ch.id] || {}; var n = 0; ch.flashcards.forEach(function (_, i) { if (st[i] && st[i].box >= 2) n++; }); return n; }
  function cardFrac(ch) { return ch.flashcards.length ? cardMastered(ch) / ch.flashcards.length : 0; }
  function mastery(ch) { return Math.round(100 * (0.25 * readFrac(ch) + 0.45 * quizFrac(ch) + 0.30 * cardFrac(ch))); }
  function chapterStatus(ch) { var m = mastery(ch); if (m >= 75) return "mastered"; if (m > 0 || readCount(ch) > 0) return "studied"; return "new"; }
  function mistakeCount() { var n = 0; Object.keys(S.mistakes).forEach(function (k) { n += Object.keys(S.mistakes[k] || {}).length; }); return n; }
  function addMistake(chId, qi) { if (!S.mistakes[chId]) S.mistakes[chId] = {}; S.mistakes[chId][qi] = Date.now(); }
  function removeMistake(chId, qi) { if (S.mistakes[chId]) { delete S.mistakes[chId][qi]; if (!Object.keys(S.mistakes[chId]).length) delete S.mistakes[chId]; } }
  function overallStats() {
    var done = 0, mSum = 0, qBest = 0, cMast = 0, cTotal = 0, qTotal = 0;
    CHAPTERS.forEach(function (ch) {
      mSum += mastery(ch); if (mastery(ch) >= 75) done++;
      qBest += (S.quiz[ch.id] && S.quiz[ch.id].best) || 0; qTotal += ch.quiz.length;
      cMast += cardMastered(ch); cTotal += ch.flashcards.length;
    });
    var bestMock = 0; S.mock.forEach(function (m) { if (m.pct > bestMock) bestMock = m.pct; });
    return { done: done, avg: Math.round(mSum / Math.max(1, CHAPTERS.length)), quizPct: qTotal ? Math.round(100 * qBest / qTotal) : 0, qBest: qBest, qTotal: qTotal, cards: cMast, cardsTotal: cTotal, bestMock: bestMock };
  }
  function ringHtml(pct, cls) {
    var r = 19, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<span class="ring ' + (cls || "") + '"><svg viewBox="0 0 46 46"><circle class="ring-bg" cx="23" cy="23" r="' + r + '"></circle><circle class="ring-val" cx="23" cy="23" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"></circle></svg><b>' + pct + '%</b></span>';
  }

  /* ------------------------------------------------------------ glossary */
  var TERMS = [];
  var TERM_MAP = {};
  CHAPTERS.forEach(function (ch) {
    ch.flashcards.forEach(function (c) {
      var t = { term: c.term, zh: c.zh, def: c.def, defZh: c.defZh, chId: ch.id, chTitle: ch.titleEn, theme: ch.theme };
      TERMS.push(t); TERM_MAP[c.term.toLowerCase()] = t;
    });
  });
  var TERMS_BY_LEN = TERMS.slice().sort(function (a, b) { return b.term.length - a.term.length; });
  function escapeReg(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function linkTerms(html) {
    var linked = {};
    var parts = html.split(/(<[^>]+>)/);
    var skip = 0, out = "";
    for (var p = 0; p < parts.length; p++) {
      var part = parts[p];
      if (!part) continue;
      if (part.charAt(0) === "<") {
        if (/^<(b|strong|i|em|a|button)\b/i.test(part) && !/\/>$/.test(part)) skip++;
        else if (/^<\/(b|strong|i|em|a|button)\s*>/i.test(part)) skip = Math.max(0, skip - 1);
        out += part; continue;
      }
      if (skip > 0) { out += part; continue; }
      var text = part;
      for (var k = 0; k < TERMS_BY_LEN.length; k++) {
        var t = TERMS_BY_LEN[k];
        if (linked[t.term] || t.term.length < 3 || /[()\/]/.test(t.term)) continue;
        var re = new RegExp("\\b" + escapeReg(t.term) + "\\b", "i");
        var m = re.exec(text);
        if (m) {
          linked[t.term] = 1;
          text = text.slice(0, m.index) + '<button type="button" class="term" data-action="term" data-term="' + esc(t.term) + '">' + esc(m[0]) + "</button>" + text.slice(m.index + m[0].length);
        }
      }
      out += text;
    }
    return out;
  }

  /* ------------------------------------------------------------- toast/pop */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast"); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
  }
  function speak(text) {
    try {
      if (!window.speechSynthesis) { toast("Speech not supported in this browser"); return; }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (e) { toast("Speech not supported in this browser"); }
  }
  var popTerm = null;
  function openTermPop(btn) {
    var t = TERM_MAP[(btn.dataset.term || "").toLowerCase()];
    var pop = $("#termPop"); if (!t || !pop) return;
    popTerm = t;
    pop.innerHTML = '<div class="tp-top"><b>' + esc(t.term) + '</b><span class="tp-zh zh">' + esc(t.zh) + '</span></div><p>' + esc(t.def) + '</p><p class="zh" style="font-size:12.5px;color:var(--ink-3)">' + esc(t.defZh) + '</p><button type="button" class="tp-say" data-action="speak" data-text="' + esc(t.term) + '">🔊 朗读英文</button>';
    pop.hidden = false;
    var r = btn.getBoundingClientRect();
    var pw = Math.min(340, window.innerWidth - 24);
    var left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + r.width / 2 - pw / 2));
    var top = r.bottom + 10;
    if (top + 190 > window.innerHeight) top = Math.max(10, r.top - 190);
    pop.style.left = left + "px"; pop.style.top = top + "px";
  }
  function closeTermPop() { var pop = $("#termPop"); if (pop) pop.hidden = true; popTerm = null; }

  /* ------------------------------------------------------------- theme/zh */
  function applyTheme() {
    var th = S.settings.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", th);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", th === "dark" ? "#0e1013" : "#f3efe6");
  }
  function applyZh() {
    document.body.classList.toggle("zh-off", !S.settings.zh);
    var b = $("#zhToggle"); if (b) b.dataset.mode = S.settings.zh ? "bi" : "en";
  }

  /* ------------------------------------------------------------- sidebar */
  function renderSidebarChapters() {
    var root = $("#sideChapters"); if (!root) return;
    var tNames = { 1: "主题一 · 地球动力学与构造", 2: "主题二 · 矿物与岩石", 3: "主题三 · 地球历史与地质灾害" };
    var tRanges = { 1: "第 1–5 讲", 2: "第 6–13 讲", 3: "第 14–17 讲" };
    var html = "";
    [1, 2, 3].forEach(function (t) {
      html += '<div class="side-group" data-theme="' + t + '"><div class="side-group-head"><span class="dot"></span><span>' + tNames[t] + '</span><span>' + tRanges[t] + "</span></div>";
      CHAPTERS.filter(function (c) { return c.theme === t; }).forEach(function (ch) {
        var st = chapterStatus(ch);
        html += '<a class="side-ch" href="#/lecture/' + ch.id + '" data-ch="' + ch.id + '"><span class="side-ch-num">' + pad2(ch.id) + '</span><span class="side-ch-title">' + esc(ch.titleEn) + '</span><span class="side-ch-dot ' + st + '" title="' + st + '"></span></a>';
      });
      html += "</div>";
    });
    html += '<div class="side-group"><div class="side-group-head"><span class="dot" style="background:var(--ink-3)"></span><span>不考</span></div><div class="side-ch" style="cursor:default;opacity:.65"><span class="side-ch-num">18</span><span class="side-ch-title">第 18 讲 · 岩石综合复习</span><span class="side-ch-dot"></span></div></div>';
    root.innerHTML = html;
    var at = $("#atlasCount"); if (at) at.textContent = TERMS.length;
  }
  function updateSidebarState(route, chapterId) {
    $$(".side-link[data-nav]").forEach(function (a) { a.classList.toggle("active", a.dataset.nav === route || (route === "lecture" && a.dataset.nav === "home" && false)); });
    $$(".side-ch[data-ch]").forEach(function (a) { a.classList.toggle("active", +a.dataset.ch === chapterId); });
    $$(".mobile-nav [data-mnav]").forEach(function (a) { a.classList.toggle("active", a.dataset.mnav === route || (route === "lecture" && false)); });
    var mc = $("#mistakeCount"); if (mc) { var n = mistakeCount(); mc.textContent = n; mc.classList.toggle("hot", n > 0); }
    var st = overallStats();
    var sm = $("#sideMastery"); if (sm) sm.textContent = st.avg + "%";
    var sb = $("#sideMasteryBar"); if (sb) sb.style.width = st.avg + "%";
  }
  function toggleSidebar(open) {
    document.body.classList.toggle("side-open", open);
    var sc = $("#scrim"); if (sc) sc.classList.toggle("show", open);
  }

  /* -------------------------------------------------------------- router */
  var ROUTE = { view: "home" };
  var currentChapter = null;
  function parseHash() {
    var h = (location.hash || "#/").replace(/^#\/?/, "");
    var parts = h.split("/").filter(Boolean);
    if (!parts.length) return { view: "home" };
    if (parts[0] === "lecture" && parts[1] && BY[+parts[1]]) return { view: "lecture", id: +parts[1] };
    if (parts[0] === "mock") return { view: "mock" };
    if (parts[0] === "atlas") return { view: "atlas" };
    if (parts[0] === "mistakes") return { view: "mistakes" };
    return { view: "home" };
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  var pendingScroll = null;
  var observer = null;
  function render() {
    closeTermPop();
    if (observer) { try { observer.disconnect(); } catch (e) {} observer = null; }
    if (MOCK.active && !MOCK.result) { stopMockTimer(); MOCK.active = false; MOCK.questions = []; }
    QS = null; CS = null;
    var r = parseHash();
    ROUTE = r;
    var main = $("#main");
    main.className = "main";
    if (r.view === "home") { currentChapter = null; main.innerHTML = homeHtml(); setCrumb([["总览", null]]); }
    else if (r.view === "lecture") {
      currentChapter = BY[r.id];
      S.settings.lastChapter = r.id; save();
      main.innerHTML = chapterHtml(currentChapter);
      setCrumb([["总览", "#/"], ["第 " + pad2(r.id) + " 讲", null]]);
      mountChapter(currentChapter);
    } else if (r.view === "mock") { currentChapter = null; main.innerHTML = mockShellHtml(); setCrumb([["总览", "#/"], ["全真模考", null]]); if (MOCK.active && !MOCK.result) paintExam(); }
    else if (r.view === "atlas") { currentChapter = null; main.innerHTML = atlasHtml(); setCrumb([["总览", "#/"], ["术语图谱", null]]); }
    else if (r.view === "mistakes") { currentChapter = null; main.innerHTML = mistakesHtml(); setCrumb([["总览", "#/"], ["错题本", null]]); }
    renderSidebarChapters();
    updateSidebarState(r.view === "lecture" ? "lecture" : r.view, r.view === "lecture" ? r.id : null);
    updateReadingBar();
    if (pendingScroll) {
      var target = pendingScroll; pendingScroll = null;
      setTimeout(function () { var el = document.getElementById(target); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    } else if (!(r.view === "mock" && MOCK.active && !MOCK.result)) {
      try { window.scrollTo(0, 0); } catch (e) {}
    }
  }
  function setCrumb(items) {
    var c = $("#crumb"); if (!c) return;
    c.innerHTML = items.map(function (it, i) {
      return (i ? '<span class="sep">/</span>' : "") + (it[1] ? '<a href="' + it[1] + '">' + esc(it[0]) + "</a>" : '<span class="here">' + esc(it[0]) + "</span>");
    }).join("");
  }

  /* ======================================================================
     HOME
     ====================================================================== */
  function homeHtml() {
    var st = overallStats();
    var last = BY[S.settings.lastChapter] || CHAPTERS[0];
    var bestMockTxt = S.mock.length ? st.bestMock + "%" : "—";
    var h = '<div class="wrap view-enter">';
    h += '<section class="home-hero"><div class="home-hero-grid"><div>' +
      '<div class="eyebrow">科克大学 · GL2005 · 期末冲刺版</div>' +
      '<h1>十七讲。<br><em>一小时。</em><br>不许带字典。</h1>' +
      '<p class="lede">为 <strong>Introduction to Earth Science</strong> 打造的叙事式复习图谱：每一讲都是一个自成体系的故事——为什么发生、如何运作、出题人会怎么问——配互动图解、<strong>' + TERMS.length + ' 张英文术语闪卡</strong>与 <strong>' + totalQuiz() + ' 道全英文选择题</strong>。</p>' +
      '<div class="hero-ctas"><a class="btn btn-lg" href="#/lecture/' + last.id + '">' + (st.avg > 0 ? "继续 · 第 " + pad2(last.id) + " 讲" : "开始 · 第 01 讲") + ' <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>' +
      '<a class="btn btn-ghost btn-lg" href="#/mock">开始 60 分钟模考</a></div></div>' +
      '<aside class="exam-card"><div class="eyebrow no-rule">期末考试一览</div><h3>全英文闭卷 · 单项选择题</h3><div class="exam-facts">' +
      '<div class="exam-fact"><b>60 分钟</b><span>考试时长</span></div><div class="exam-fact"><b>60 道</b><span>四选一单选题</span></div>' +
      '<div class="exam-fact"><b>全英文</b><span>题目语言</span></div><div class="exam-fact"><b>不可带</b><span>字典 / 资料</span></div></div>' +
      '<div class="exam-note"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg><span>范围：第 1–17 讲。<b>第 18 讲（岩石综合复习）不考</b>——本站每套测验与模考都已将其排除。</span></div></aside></div>' +
      '<div class="stats-row">' +
      '<div class="stat-card"><span class="k">已掌握讲次</span><span class="v">' + st.done + '<small> / ' + CHAPTERS.length + '</small></span><span class="s">掌握度 ≥ 75%</span></div>' +
      '<div class="stat-card"><span class="k">章节测验最佳</span><span class="v">' + st.qBest + '<small> / ' + st.qTotal + '</small></span><span class="s">占全部章节题 ' + st.quizPct + '%</span></div>' +
      '<div class="stat-card"><span class="k">闪卡已掌握</span><span class="v">' + st.cards + '<small> / ' + st.cardsTotal + '</small></span><span class="s">Leitner 盒 ≥ 2</span></div>' +
      '<div class="stat-card"><span class="k">模考最佳成绩</span><span class="v">' + bestMockTxt + '</span><span class="s">' + (S.mock.length ? "已保存 " + S.mock.length + " 次记录" : "尚未模考") + '</span></div>' +
      '</div></section>';
    var tNames = { 1: "地球动力学与构造", 2: "矿物与岩石", 3: "地球历史与地质灾害" };
    var tEn = { 1: "Dynamic Earth", 2: "Minerals & Rocks", 3: "Earth History & Hazards" };
    var tRange = { 1: "第 1–5 讲", 2: "第 6–13 讲", 3: "第 14–17 讲" };
    var tCn = ["", "一", "二", "三"];
    [1, 2, 3].forEach(function (t) {
      h += '<section class="theme-block" data-theme="' + t + '"><div class="theme-head"><div class="th-left"><span class="th-num">主题' + tCn[t] + "</span><h2>" + tNames[t] + '</h2><span class="th-zh">' + tEn[t] + '</span></div><span class="th-range">' + tRange[t] + "</span></div>";
      h += '<div class="ch-card-grid">';
      CHAPTERS.filter(function (c) { return c.theme === t; }).forEach(function (ch) {
        var m = mastery(ch), stt = chapterStatus(ch);
        h += '<a class="ch-card" href="#/lecture/' + ch.id + '"><div class="ch-num">' + pad2(ch.id) + "</div><div><h3>" + esc(ch.titleEn) + '</h3><p class="ch-zh zh">' + esc(ch.titleZh) + '</p><p class="ch-tag">' + esc(ch.taglineEn) + '</p><div class="ch-meta"><span>' + ch.wordCount + ' 词</span><span>' + ch.flashcards.length + ' 张闪卡</span><span>' + ch.quiz.length + ' 道选择</span>' + (stt !== "new" ? '<span class="chip ' + (stt === "mastered" ? "ok" : "") + '">' + (stt === "mastered" ? "已掌握" : "学习中") + "</span>" : "") + "</div></div>" + ringHtml(m) + "</a>";
      });
      h += "</div></section>";
    });
    h += '<div class="home-cols">' +
      '<div class="panel"><div class="eyebrow no-rule">使用说明</div><h3>怎么用这本图谱</h3><p>每一讲都按一个“循环”设计，而不是零散的知识点清单：先读故事，再用工具把考点钉牢。</p><div class="how-list">' +
      '<div class="how-step"><b>01 · 读</b><strong>故事</strong><span>现象为什么发生，一条连贯的因果线，把课件上的事实全部织进去。</span></div>' +
      '<div class="how-step"><b>02 · 看</b><strong>互动图解</strong><span>点开图解，玩到能自己画出剖面、排出顺序为止。</span></div>' +
      '<div class="how-step"><b>03 · 测</b><strong>考点 → 测验</strong><span>易混陷阱、必背清单、闪卡自评，最后用全英文选择题检验。</span></div></div>' +
      '<div class="denied-note"><svg viewBox="0 0 24 24"><path d="M12 4 3 20h18z"/><path d="M12 10v4M12 17v.5"/></svg><span><b>内置考试模式：</b>点击顶栏的 <b>中 / EN</b> 开关即可隐藏所有中文辅助行，模拟真实试卷。把英文术语练成“看到就认识”的视觉词汇。</span></div></div>' +
      '<div class="panel"><div class="eyebrow no-rule">考纲盲区</div><h3>哪些不考</h3><p><b>第 18 讲 · 岩石综合复习（岩石鉴定）</b>不进入笔试。岩石鉴定属于实践考试（10 分，单独考核）。</p>' +
      '<p>课程总分 100：实践报告 40 + 实践考试 10 + 本次期末选择题 <b>50 分</b>——一小时决定半门课。</p>' +
      '<p><b>一分钟节奏：</b>60 题 60 分钟，一道题超过 75 秒就先标记跳过，回头再看。不要留空——答错不扣分。</p></div></div>';
    h += "</div>";
    return h;
  }
  function totalQuiz() { return CHAPTERS.reduce(function (n, c) { return n + c.quiz.length; }, 0); }

  /* ======================================================================
     CHAPTER
     ====================================================================== */
  function visualHtml(ch) {
    var v = ch.visual; if (!v) return "";
    return '<div class="viz" id="figure"><div class="viz-head"><div class="viz-kicker">互动图解 · FIGURE</div><h3>' + esc(v.titleEn) + '</h3><div class="viz-zh zh">' + esc(v.titleZh) + '</div><p class="viz-lead">' + esc(v.leadEn || "") + (v.leadZh ? ' <span class="zh" style="display:inline;margin-left:6px;color:var(--ink-3)">' + esc(v.leadZh) + "</span>" : "") + '</p></div><div class="viz-body" data-viz="' + esc(v.type) + '"></div></div>';
  }
  function tableHtml(tb) {
    return '<div class="tbl-wrap"><div class="tbl-cap"><b>' + esc(tb.captionEn || "") + '</b><span class="zh">' + esc(tb.captionZh || "") + '</span></div><div class="tbl-scroll"><table class="tbl"><thead><tr>' +
      (tb.headers || []).map(function (hd) { return "<th>" + esc(hd) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      (tb.rows || []).map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></div>";
  }
  function storySectionHtml(ch, s, i) {
    var h = '<section class="story-sec" id="sec-' + i + '" data-sec="' + i + '"><div class="sec-kicker"><span class="sec-no">第 ' + pad2(i + 1) + ' 节</span><span class="sec-rule"></span></div><h2>' + esc(s.titleEn) + '</h2><div class="sec-zh zh">' + esc(s.titleZh) + '</div><div class="prose">';
    (s.paras || []).forEach(function (p) {
      h += '<div class="para"><p class="en">' + linkTerms(p.en) + '</p><p class="zh zh-note">' + esc(p.zh) + "</p></div>";
    });
    if (s.pull) h += '<div class="pull">“' + esc(s.pull.en) + '”<span class="zh">' + esc(s.pull.zh) + "</span></div>";
    if (s.aside) h += '<div class="field-note"><div class="fn-label">' + esc(s.aside.labelEn) + ' · ' + esc(s.aside.labelZh) + '</div><p>' + esc(s.aside.en) + '</p><p class="zh">' + esc(s.aside.zh) + "</p></div>";
    if (s.table) h += tableHtml(s.table);
    h += "</div></section>";
    return h;
  }
  function decoderHtml(ch) {
    var ex = ch.exam, mk = S.mustKnow[ch.id] || [];
    var h = '<div class="decoder"><div class="decoder-top"><div class="eyebrow no-rule">考点解码 · EXAM DECODER</div><p>' + esc(ex.decodeEn) + '</p><p class="zh">' + esc(ex.decodeZh) + "</p></div>";
    h += '<div class="decoder-grid"><div class="decoder-col"><h3>易混陷阱 · TRAPS</h3>';
    (ex.traps || []).forEach(function (t) {
      h += '<div class="trap"><div class="tr-pair"><span class="tr-tag">TRAP</span><div><span class="tr-en">' + esc(t.pairEn) + '</span><span class="zh">' + esc(t.pairZh) + '</span></div></div><div class="tr-fix">' + esc(t.fixEn) + '<span class="zh">' + esc(t.fixZh) + "</span></div></div>";
    });
    h += '</div><div class="decoder-col"><h3>记忆钩子 · HOOKS</h3>';
    (ex.hooks || []).forEach(function (hk, i) {
      h += '<div class="hook"><span class="hk-n">' + (i + 1) + '</span><div><span>' + esc(hk.en) + '</span><span class="zh">' + esc(hk.zh) + "</span></div></div>";
    });
    h += "</div></div>";
    h += '<div class="mustknow"><h3>必背清单 · MUST-KNOW <span id="mkCount">' + mk.length + " / " + ex.mustKnow.length + '</span></h3><div class="mk-list">';
    ex.mustKnow.forEach(function (m, i) {
      var on = mk.indexOf(i) >= 0;
      h += '<div class="mk-item' + (on ? " on" : "") + '" role="checkbox" tabindex="0" aria-checked="' + (on ? "true" : "false") + '" data-action="mk" data-i="' + i + '"><span class="mk-box"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></span><span><span class="mk-en">' + esc(m.en) + '</span><span class="mk-zh zh">' + esc(m.zh) + "</span></span></div>";
    });
    h += "</div></div></div>";
    return h;
  }
  function recallHtml(ch) {
    var h = '<div class="recall-grid">';
    (ch.recall || []).forEach(function (r, i) {
      h += '<button type="button" class="recall-card" data-action="recall"><span class="rc-q">' + esc(r.q) + '</span><span class="rc-a">' + esc(r.a) + '</span><span class="rc-hint">点击看答案</span></button>';
    });
    return h + "</div>";
  }
  function chapterHtml(ch) {
    var th = THEMES[String(ch.theme)] || { labelEn: "Theme " + ch.theme, labelZh: "" };
    var rp = Math.round(readFrac(ch) * 100);
    var tCn = ["", "一", "二", "三"];
    var h = '<div class="wrap-read view-enter" data-theme="' + ch.theme + '">';
    h += '<header class="ch-hero" data-theme="' + ch.theme + '"><div class="ch-hero-ghost">' + pad2(ch.id) + '</div>' +
      '<div class="ch-hero-top"><span class="chip theme-chip">第 ' + pad2(ch.id) + ' 讲</span><span class="chip">主题' + tCn[ch.theme] + " · " + esc(th.labelZh || th.labelEn) + '</span><span class="chip">' + esc(ch.lecturer) + "</span></div>" +
      "<h1>" + esc(ch.titleEn) + '</h1><p class="ch-hero-zh zh">' + esc(ch.titleZh) + '</p><p class="ch-tagline">' + esc(ch.taglineEn) + '</p>' +
      '<div class="ch-hero-meta"><div><b>' + esc(ch.lecturer) + "</b>讲师</div><div><b>约 " + ch.minutes + " 分钟</b>阅读</div><div><b>" + ch.flashcards.length + "</b>张闪卡</div><div><b>" + ch.quiz.length + "</b>道选择题</div><div><b>" + ch.wordCount + "</b>词</div></div>" +
      '<div class="ch-hero-progress"><span id="heroProg" style="width:' + rp + '%"></span></div></header>';
    h += '<nav class="ch-subnav" id="chSubnav" aria-label="本讲目录">' +
      '<button type="button" data-scroll="sec-0">讲解</button><button type="button" data-scroll="figure">图解</button><button type="button" data-scroll="decoder">考点</button><button type="button" data-scroll="recall">自测</button><button type="button" data-scroll="cards">闪卡</button><button type="button" data-scroll="quiz">测验</button></nav>';
    h += '<div class="big-idea"><div class="bi-icon"><svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0-4 10.5V17h8v-3.5A6 6 0 0 0 12 3Z"/><path d="M9 20h6M10 22h4"/></svg></div><div><div class="bi-label">一句话核心 · THE BIG IDEA</div><p class="en">' + esc(ch.bigIdeaEn) + '</p><p class="zh">' + esc(ch.bigIdeaZh) + "</p></div></div>";
    h += '<div class="story-wrap">';
    ch.story.forEach(function (s, i) {
      h += storySectionHtml(ch, s, i);
      if (ch.visual && +ch.visual.after === i + 1) h += visualHtml(ch);
    });
    h += "</div>";
    h += '<section class="block" id="decoder"><div class="block-head"><div><div class="eyebrow">第 02 步 · 出题人视角</div><h2>考点解码：出题人会怎么问</h2><div class="bh-sub">陷阱、记忆钩子与必背清单</div></div><span class="bh-count">' + ch.exam.traps.length + " 个陷阱 · " + ch.exam.hooks.length + " 条钩子 · " + ch.exam.mustKnow.length + " 条必背</span></div>" + decoderHtml(ch) + "</section>";
    h += '<section class="block" id="recall"><div class="block-head"><div><div class="eyebrow">第 03 步 · 主动回忆</div><h2>快速自测</h2><div class="bh-sub">先自己回答，再点开对照</div></div><span class="bh-count">' + ch.recall.length + " 道自测题</span></div>" + recallHtml(ch) + "</section>";
    h += '<section class="block" id="cards"><div class="block-head"><div><div class="eyebrow">第 04 步 · 术语闪卡</div><h2>闪卡记忆</h2><div class="bh-sub">翻卡 → 自评 → 间隔重复</div></div><span class="bh-count" id="cardsCount"></span></div><div id="cardsBlock"></div></section>';
    h += '<section class="block" id="quiz"><div class="block-head"><div><div class="eyebrow">第 05 步 · 全英文选择题</div><h2>章节测验</h2><div class="bh-sub">四选一，即时判分与解析</div></div><span class="bh-count" id="quizCount"></span></div><div id="quizBlock"></div></section>';
    var prev = BY[ch.id - 1], next = BY[ch.id + 1];
    h += '<div class="ch-foot-nav">' + (prev ? '<a class="ch-foot-link prev" href="#/lecture/' + prev.id + '"><span>← 上一讲</span><b>L' + pad2(prev.id) + " · " + esc(prev.titleEn) + "</b></a>" : "<span></span>") + (next ? '<a class="ch-foot-link next" href="#/lecture/' + next.id + '"><span>下一讲 →</span><b>L' + pad2(next.id) + " · " + esc(next.titleEn) + "</b></a>" : '<a class="ch-foot-link next" href="#/mock"><span>最后一步 →</span><b>开始 60 分钟模考</b></a>') + "</div>";
    h += "</div>";
    return h;
  }
  /* quiz + cards sessions */
  var QS = null, CS = null;
  function startQuiz(ch, order) {
    QS = { chId: ch.id, order: order || ch.quiz.map(function (_, i) { return i; }), pos: 0, selected: null, checked: false, results: [], done: false };
  }
  function startCards(ch) {
    var st = S.cards[ch.id] || {}, now = Date.now();
    var due = [], fresh = [], later = [];
    ch.flashcards.forEach(function (_, i) { var c = st[i]; if (!c) fresh.push(i); else if ((c.due || 0) <= now) due.push(i); else later.push(i); });
    due.sort(function (a, b) { return (st[a].box || 0) - (st[b].box || 0); });
    CS = { chId: ch.id, queue: due.concat(fresh, later), pos: 0, flipped: false };
  }
  function repaintQuiz(ch) {
    var el = $("#quizBlock"); if (!el) return;
    el.innerHTML = quizBlockHtml(ch);
    var cnt = $("#quizCount"); if (cnt) { var qb = S.quiz[ch.id]; cnt.textContent = ch.quiz.length + " 道选择题" + (qb && qb.best != null ? " · 最佳 " + qb.best + "/" + ch.quiz.length : ""); }
  }
  function quizBlockHtml(ch) {
    var q = QS; if (!q) return "";
    if (q.done) {
      var score = q.results.filter(function (r) { return r.correct; }).length, total = q.results.length;
      var wrong = q.order.length - score;
      var pct = Math.round(100 * score / Math.max(1, total));
      var msg = pct === 100 ? "全对！这一讲已经稳了。" : pct >= 75 ? "不错——把错题的解析再读一遍，谨防陷阱。" : pct >= 50 ? "过了一半：回到考点解码和必背清单再巩固。" : "把讲解再读一遍，然后只重做错题。";
      return '<div class="qz-wrap"><div class="qz-done"><div class="qz-tag">本章测验完成</div><div class="qz-score">' + score + '<small> / ' + total + '</small></div><p>' + msg + '</p><div class="hero-ctas">' +
        (wrong > 0 ? '<button type="button" class="btn" data-action="quiz-retry-wrong">只重做错题 (' + wrong + ')</button>' : "") +
        '<button type="button" class="btn btn-ghost" data-action="quiz-retry-all">重做全部</button><a class="btn btn-ghost" href="#/mock">去模考 →</a></div></div></div>';
    }
    var qi = q.order[q.pos], item = ch.quiz[qi];
    var segs = q.order.map(function (_, k) { var r = q.results[k]; return '<i class="' + (r ? (r.correct ? "ok" : "bad") : (k === q.pos ? "cur" : "")) + '"></i>'; }).join("");
    var correctSoFar = q.results.filter(function (r) { return r.correct; }).length;
    var h = '<div class="qz-wrap"><div class="qz-top"><div class="qz-progress">' + segs + '</div><div class="qz-meta">第 ' + (q.pos + 1) + " / " + q.order.length + " 题 · 得分 " + correctSoFar + "</div></div>";
    h += '<div class="qz-tag">选择题 · ' + esc(item.tag || "general") + "</div><div class=\"qz-q\">" + esc(item.q) + '</div><div class="qz-opts">';
    item.opts.forEach(function (o, i) {
      var cls = "qz-opt";
      if (q.checked) {
        if (i === item.ans) cls += " correct";
        else if (i === q.selected) cls += " wrong";
        else cls += " dim";
      } else if (q.selected === i) cls += " sel";
      h += '<button type="button" class="' + cls + '" data-action="quiz-opt" data-i="' + i + '"' + (q.checked ? " disabled" : "") + '><span class="key">' + "ABCD".charAt(i) + "</span><span>" + esc(o) + "</span></button>";
    });
    h += "</div>";
    if (q.checked) {
      var ok = q.selected === item.ans;
      h += '<div class="qz-explain ' + (ok ? "good" : "bad") + '"><div class="qe-verdict">' + (ok ? "✓ 回答正确" : "✗ 答错了 · 正确答案：" + "ABCD".charAt(item.ans)) + "</div><p>" + esc(item.why) + '</p><p class="zh">' + esc(item.whyZh) + "</p></div>";
    }
    h += '<div class="qz-foot"><span class="qz-kbd">快捷键：A–D / 1–4 选择 · Enter 下一题</span>' + (q.checked ? '<button type="button" class="btn btn-sm" data-action="quiz-next">' + (q.pos + 1 < q.order.length ? "下一题 →" : "查看结果 →") + "</button>" : '<span class="qz-kbd">请选择一个答案</span>') + "</div></div>";
    return h;
  }
  function answerQuiz(ch, i) {
    var q = QS; if (!q || q.checked) return;
    var qi = q.order[q.pos], item = ch.quiz[qi];
    q.selected = i; q.checked = true;
    var ok = i === item.ans;
    q.results.push({ qi: qi, chosen: i, correct: ok });
    if (ok) removeMistake(ch.id, qi); else addMistake(ch.id, qi);
    save(); repaintQuiz(ch);
    if (ok) toast("回答正确 ✓"); else toast("不对——看看解析");
    updateSidebarState("lecture", ch.id);
  }
  function nextQuiz(ch) {
    var q = QS; if (!q || !q.checked) return;
    if (q.pos + 1 < q.order.length) { q.pos++; q.selected = null; q.checked = false; repaintQuiz(ch); var el = $("#quizBlock"); if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    q.done = true;
    var score = q.results.filter(function (r) { return r.correct; }).length;
    var prev = S.quiz[ch.id] || {};
    S.quiz[ch.id] = { best: Math.max(prev.best || 0, score), last: score, lastTotal: q.results.length };
    save(); repaintQuiz(ch);
    renderSidebarChapters(); updateSidebarState("lecture", ch.id);
  }

  function repaintCards(ch) {
    var el = $("#cardsBlock"); if (!el) return;
    el.innerHTML = cardsBlockHtml(ch);
    var cnt = $("#cardsCount"); if (cnt) cnt.textContent = "已掌握 " + cardMastered(ch) + " / " + ch.flashcards.length;
  }
  function cardsBlockHtml(ch) {
    var c = CS; if (!c) return "";
    if (!c.queue.length) return '<div class="empty"><b>暂无卡片</b></div>';
    if (c.pos >= c.queue.length) {
      return '<div class="qz-wrap"><div class="qz-done"><div class="qz-tag">本轮闪卡完成</div><div class="qz-score">' + cardMastered(ch) + '<small> / ' + ch.flashcards.length + '</small></div><p>张已掌握（“良好”或“容易”累计升入第 2 盒及以上）。下次再来，“重来”和“困难”的卡片会排在前面。</p><div class="hero-ctas"><button type="button" class="btn" data-action="cards-restart">再复习一遍</button><a class="btn btn-ghost" href="#/atlas">去术语图谱 →</a></div></div></div>';
    }
    var idx = c.queue[c.pos], card = ch.flashcards[idx], st = (S.cards[ch.id] || {})[idx];
    var meter = ch.flashcards.map(function (_, i) { var s = (S.cards[ch.id] || {})[i]; return '<i class="' + (i === idx ? "cur" : (s && s.box >= 2 ? "done" : "")) + '"></i>'; }).join("");
    return '<div class="fc-stage"><div class="flashcard' + (c.flipped ? " flipped" : "") + '" data-action="flash-flip" role="button" tabindex="0" aria-label="翻面">' +
      '<div class="flashcard-inner"><div class="flash-face front"><div class="fc-tag">闪卡 · L' + pad2(ch.id) + " · " + (idx + 1) + " / " + ch.flashcards.length + "</div><div class=\"fc-term\">" + esc(card.term) + '</div><div class="fc-term-zh zh">' + esc(card.zh) + '</div><div class="fc-flip-hint">点击 / 空格翻面 ↻</div></div>' +
      '<div class="flash-face back"><div class="fc-tag">释义' + (st ? " · 第 " + (st.box + 1) + " 盒" : " · 新卡") + '</div><div class="fc-def">' + esc(card.def) + '<span class="zh">' + esc(card.defZh) + '</span></div><div class="fc-flip-hint">点击翻回 ↻</div></div></div></div>' +
      '<div class="fc-side"><div class="fc-count"><span>卡片 ' + (c.pos + 1) + " / " + c.queue.length + '</span><span>已掌握 ' + cardMastered(ch) + "/" + ch.flashcards.length + '</span></div><div class="fc-meter">' + meter + '</div>' +
      '<div class="rate-row"><button type="button" class="rate-btn again" data-action="rate" data-r="0"' + (c.flipped ? "" : " disabled") + '>重来<small>1 分钟</small></button><button type="button" class="rate-btn hard" data-action="rate" data-r="1"' + (c.flipped ? "" : " disabled") + '>困难<small>10 分钟</small></button><button type="button" class="rate-btn good" data-action="rate" data-r="2"' + (c.flipped ? "" : " disabled") + '>良好<small>1 天</small></button><button type="button" class="rate-btn easy" data-action="rate" data-r="3"' + (c.flipped ? "" : " disabled") + '>容易<small>3 天</small></button></div>' +
      '<button type="button" class="w-mini-btn" data-action="cards-restart">↻ 重新开始本轮</button>' +
      '<p class="w-note">翻面后在心里默答，再如实自评。“良好 / 容易”会把卡片升到下一盒。</p></div></div>';
  }
  function flipCard(ch) { if (!CS) return; CS.flipped = !CS.flipped; repaintCards(ch); }
  function rateCard(ch, r) {
    var c = CS; if (!c || !c.flipped) return;
    var idx = c.queue[c.pos];
    if (!S.cards[ch.id]) S.cards[ch.id] = {};
    var cur = S.cards[ch.id][idx] || { box: 0, due: 0 };
    var now = Date.now(), box = cur.box || 0, due = now;
    if (r === 0) { box = 0; due = now; c.queue.push(idx); }
    else if (r === 1) { box = Math.max(0, box - 0); due = now + 10 * 60 * 1000; }
    else if (r === 2) { box = Math.min(3, box + 1); due = now + 24 * 3600 * 1000; }
    else { box = Math.min(3, box + 2); due = now + 3 * 24 * 3600 * 1000; }
    S.cards[ch.id][idx] = { box: box, due: due };
    save(); c.pos++; c.flipped = false;
    repaintCards(ch); renderSidebarChapters(); updateSidebarState("lecture", ch.id); updateHeroProgress(ch);
  }
  function updateHeroProgress(ch) {
    var el = $("#heroProg"); if (el) el.style.width = Math.round(readFrac(ch) * 100) + "%";
  }

  function mountChapter(ch) {
    // widgets
    $$("[data-viz]", $("#main")).forEach(function (el) {
      if (window.GLWidgets && window.GLWidgets.render) window.GLWidgets.render(el, el.dataset.viz, ch.visual && ch.visual.config);
    });
    startQuiz(ch); startCards(ch);
    repaintQuiz(ch); repaintCards(ch);
    // scroll spy
    var navBtns = $$("#chSubnav button");
    navBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        var el = document.getElementById(b.dataset.scroll);
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
    var targets = [].concat($$(".story-sec", $("#main")), [$("#figure"), $("#decoder"), $("#recall"), $("#cards"), $("#quiz")]).filter(Boolean);
    function spy() {
      var y = window.scrollY + 180, activeId = targets.length ? targets[0].id : null;
      targets.forEach(function (t) { if (t.offsetTop <= y) activeId = t.id; });
      var navKey = activeId === "figure" ? "figure" : activeId && activeId.indexOf("sec-") === 0 ? "sec-0" : activeId;
      navBtns.forEach(function (b) { b.classList.toggle("active", b.dataset.scroll === navKey); });
      // mark read
      var changed = false, arr = S.readSec[ch.id] || [], set = {}; arr.forEach(function (i) { set[i] = 1; });
      $$(".story-sec", $("#main")).forEach(function (sec) { if (sec.getBoundingClientRect().bottom - sec.getBoundingClientRect().top > 0 && sec.getBoundingClientRect().top < window.innerHeight * 0.55) { var i = +sec.dataset.sec; if (!set[i]) { set[i] = 1; changed = true; } } });
      if (changed) { S.readSec[ch.id] = Object.keys(set).map(Number); save(); updateHeroProgress(ch); renderSidebarChapters(); updateSidebarState("lecture", ch.id); }
    }
    if (typeof window.IntersectionObserver === "function") {
      observer = new IntersectionObserver(function () { spy(); }, { rootMargin: "-20% 0px -60% 0px", threshold: 0 });
      targets.forEach(function (t) { observer.observe(t); });
    }
    window.removeEventListener("scroll", onChapterScroll);
    window.addEventListener("scroll", onChapterScroll, { passive: true });
    spy();
  }
  var scrollTick = false;
  function onChapterScroll() {
    if (scrollTick) return; scrollTick = true;
    requestAnimationFrame(function () {
      scrollTick = false; updateReadingBar();
      if (ROUTE.view === "lecture" && currentChapter && !observer) {
        var ch = currentChapter, changed = false, arr = S.readSec[ch.id] || [], set = {}; arr.forEach(function (i) { set[i] = 1; });
        $$(".story-sec", $("#main")).forEach(function (sec) { if (sec.getBoundingClientRect().bottom - sec.getBoundingClientRect().top > 0 && sec.getBoundingClientRect().top < window.innerHeight * 0.55) { var i = +sec.dataset.sec; if (!set[i]) { set[i] = 1; changed = true; } } });
        if (changed) { S.readSec[ch.id] = Object.keys(set).map(Number); save(); updateHeroProgress(ch); renderSidebarChapters(); updateSidebarState("lecture", ch.id); }
      }
    });
  }
  function updateReadingBar() {
    var bar = $("#readingBar"); if (!bar) return;
    var de = document.documentElement;
    var max = (de.scrollHeight - window.innerHeight);
    var pct = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
    bar.style.width = (pct * 100).toFixed(1) + "%";
  }

  /* ======================================================================
     MOCK EXAM
     ====================================================================== */
  var MOCK = { active: false, result: null, questions: [], answers: [], flags: {}, cur: 0, endsAt: 0, startAt: 0, timer: null, mode: "full", armed: false, minutes: 60 };
  var mockMode = "full";
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function drawMock(n) {
    var counts = {}, total = 0;
    CHAPTERS.forEach(function (c) { counts[c.id] = Math.floor(n / CHAPTERS.length); total += counts[c.id]; });
    var order = shuffle(CHAPTERS.map(function (c) { return c.id; }));
    var i = 0; while (total < n) { counts[order[i % order.length]]++; total++; i++; }
    var out = [];
    CHAPTERS.forEach(function (c) {
      var idxs = shuffle(c.quiz.map(function (_, k) { return k; })).slice(0, Math.min(counts[c.id], c.quiz.length));
      idxs.forEach(function (qi) { out.push({ chId: c.id, qi: qi }); });
    });
    return shuffle(out);
  }
  function mockShellHtml() {
    if (MOCK.result) return mockResultHtml();
    if (MOCK.active) return examHtml();
    var hist = S.mock || [];
    var h = '<div class="mock-shell view-enter"><div class="mock-head"><div class="eyebrow">全真模考 · MOCK EXAM</div><h1>六十分钟。六十道题。<br>不许带字典。</h1><p>题目从全部 17 讲中均衡抽取并打乱，和真题一样。计时到零自动交卷，交卷后每道题都有解析。第 18 讲永远不会出现。</p></div>';
    h += '<div class="mock-setup-grid"><div class="panel"><div class="eyebrow no-rule">选择试卷</div><div class="mock-opt" style="margin-top:14px">' +
      '<button type="button" class="mock-mode' + (mockMode === "full" ? " active" : "") + '" data-action="mock-mode" data-m="full"><span class="mm-radio"></span><span><b>完整模考 · 60 题 · 60 分钟</b><span>一分钟一题的真题节奏，考前三天最值得做。</span></span></button>' +
      '<button type="button" class="mock-mode' + (mockMode === "quick" ? " active" : "") + '" data-action="mock-mode" data-m="quick"><span class="mm-radio"></span><span><b>快速练习 · 20 题 · 20 分钟</b><span>覆盖全部主题：20 题均衡分布到 17 讲。</span></span></button>' +
      '<button type="button" class="w-mini-btn" data-action="mock-mode" data-m="wrong" style="align-self:flex-start;margin-top:2px">错题冲刺 · 只考错题本里的题 →</button>' +
      '</div><div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn-lg" data-action="mock-start">开始答题 <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><a class="btn btn-ghost" href="#/atlas">先刷术语热身</a></div></div>' +
      '<div class="panel"><div class="eyebrow no-rule">考试规则</div><h3>考试条件</h3><p>完整卷 <b>60 分钟</b>，计时归零自动交卷。每题一个答案，交卷前可随时修改。答题卡可以跳题，标记复查，<b>千万不要留空</b>。</p><p>分数参考：≥70% 一等 · 60–69% 二等一 · 50–59% 二等二 · 45–49% 三等 · 40–44% 及格。</p></div></div>';
    h += '<div class="panel" style="margin-top:18px"><div class="eyebrow no-rule">历史成绩</div><h3>往次记录</h3>';
    if (!hist.length) h += '<p style="color:var(--ink-3)">还没有记录。最近 12 次模考会保存在本机。</p>';
    else { h += '<div class="mock-history">' + hist.slice(0, 6).map(function (m) { return '<div class="mh-row"><span>' + esc(m.date) + " · " + modeName(m.mode) + " · " + fmtDur(m.seconds) + '</span><b>' + m.score + " / " + m.total + " (" + m.pct + "%)</b></div>"; }).join("") + "</div>"; }
    h += "</div></div>";
    return h;
  }
  function modeName(m) { return m === "quick" ? "快速 20 题" : m === "wrong" ? "错题冲刺" : "完整 60 题"; }
  function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + " 分 " + pad2(s) + " 秒"; }
  function startMock(mode) {
    var n = mode === "quick" ? 20 : 60;
    var qs = mode === "wrong" ? drawWrong() : drawMock(n);
    if (!qs.length) { toast("No questions to draw yet."); return; }
    MOCK = { active: true, result: null, questions: qs, answers: qs.map(function () { return -1; }), flags: {}, cur: 0, startAt: Date.now(), endsAt: Date.now() + (mode === "quick" ? 20 : mode === "wrong" ? Math.max(5, Math.ceil(qs.length)) : 60) * 60000, timer: null, mode: mode, armed: false };
    MOCK.minutes = mode === "quick" ? 20 : mode === "wrong" ? Math.max(5, Math.ceil(qs.length)) : 60;
    startMockTimer();
    paintExam();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function drawWrong() {
    var out = [];
    Object.keys(S.mistakes).forEach(function (k) { var ch = BY[+k]; if (!ch) return; Object.keys(S.mistakes[k] || {}).forEach(function (qi) { if (ch.quiz[+qi]) out.push({ chId: ch.id, qi: +qi }); }); });
    return shuffle(out);
  }
  function startMockTimer() {
    stopMockTimer();
    MOCK.timer = setInterval(function () {
      if (!MOCK.active) { stopMockTimer(); return; }
      var left = Math.max(0, MOCK.endsAt - Date.now());
      var el = $(".exam-timer-val");
      if (el) { el.textContent = fmtClock(left); var wrap = el.closest(".exam-timer"); if (wrap) wrap.classList.toggle("low", left < 5 * 60000); }
      if (left <= 0) { submitMock(true); }
    }, 250);
  }
  function stopMockTimer() { if (MOCK.timer) { clearInterval(MOCK.timer); MOCK.timer = null; } }
  function fmtClock(ms) { var s = Math.max(0, Math.round(ms / 1000)); var m = Math.floor(s / 60); return pad2(m) + ":" + pad2(s % 60); }
  function examHtml() {
    var q = MOCK.questions[MOCK.cur], ch = BY[q.chId], item = ch.quiz[q.qi];
    var answered = MOCK.answers.filter(function (a) { return a >= 0; }).length;
    var h = '<div class="mock-shell view-enter"><div class="exam-bar"><div class="exam-timer" id="examTimer"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg><span class="exam-timer-val">' + fmtClock(Math.max(0, MOCK.endsAt - Date.now())) + '</span></div><span class="exam-progress-text">已答 ' + answered + " / " + MOCK.questions.length + '</span><span class="spacer"></span><button type="button" class="btn btn-sm" data-action="mock-submit">' + (MOCK.armed ? "再次点击确认提交（还有 " + (MOCK.questions.length - answered) + " 题未答）" : "提交试卷") + "</button></div>";
    h += '<div class="exam-grid"><div class="exam-q-card"><div class="exam-q-meta"><span class="ch">第 ' + (MOCK.cur + 1) + " / " + MOCK.questions.length + " 题 · L" + pad2(ch.id) + " " + esc(ch.titleEn) + '</span><button type="button" class="flag-btn' + (MOCK.flags[MOCK.cur] ? " on" : "") + '" data-action="mock-flag"><svg viewBox="0 0 24 24"><path d="M5 21V4h13l-2.5 4.5L18 13H5"/></svg>' + (MOCK.flags[MOCK.cur] ? "已标记" : "标记复查") + "</button></div>";
    h += '<div class="qz-tag">选择题 · ' + esc(item.tag || "general") + '</div><div class="qz-q">' + esc(item.q) + '</div><div class="qz-opts">';
    item.opts.forEach(function (o, i) {
      var cls = "qz-opt" + (MOCK.answers[MOCK.cur] === i ? " sel" : "");
      h += '<button type="button" class="' + cls + '" data-action="mock-opt" data-i="' + i + '"><span class="key">' + "ABCD".charAt(i) + "</span><span>" + esc(o) + "</span></button>";
    });
    h += '</div><div class="exam-nav"><button type="button" class="btn btn-ghost btn-sm" data-action="mock-nav" data-d="-1"' + (MOCK.cur === 0 ? " disabled" : "") + ">← 上一题</button>" + (MOCK.cur + 1 < MOCK.questions.length ? '<button type="button" class="btn btn-sm" data-action="mock-nav" data-d="1">下一题 →</button>' : '<button type="button" class="btn btn-sm" data-action="mock-submit">提交试卷</button>') + "</div></div>";
    h += '<aside class="exam-palette"><h4>答题卡</h4><div class="ep-grid">' + MOCK.questions.map(function (_, i) {
      var c = "ep-cell" + (MOCK.answers[i] >= 0 ? " done" : "") + (MOCK.flags[i] ? " flag" : "") + (i === MOCK.cur ? " cur" : "");
      return '<button type="button" class="' + c + '" data-action="mock-jump" data-i="' + i + '">' + (i + 1) + "</button>";
    }).join("") + '</div><div class="ep-legend"><span>■ 已答</span><span>□ 未答</span><span>▢ 已标记</span></div><p class="w-note">按键：← → 翻题 · A–D 选择 · F 标记 · 点数字跳题。</p></aside></div></div>';
    return h;
  }
  function paintExam() {
    var main = $("#main"); if (!main) return;
    if (MOCK.result) { main.innerHTML = '<div class="wrap">' + mockResultHtml() + "</div>"; return; }
    if (!MOCK.active) { main.innerHTML = mockShellHtml(); return; }
    main.innerHTML = examHtml();
    if (ROUTE.view !== "mock") { ROUTE = { view: "mock" }; setCrumb([["总览", "#/"], ["全真模考", null]]); updateSidebarState("mock", null); }
  }
  function mockAnswer(i) { if (!MOCK.active) return; MOCK.answers[MOCK.cur] = i; MOCK.armed = false; paintExam(); }
  function mockNav(d) { var n = MOCK.cur + d; if (n < 0 || n >= MOCK.questions.length) return; MOCK.cur = n; MOCK.armed = false; paintExam(); }
  function mockJump(i) { if (i < 0 || i >= MOCK.questions.length) return; MOCK.cur = i; MOCK.armed = false; paintExam(); }
  function mockFlag() { MOCK.flags[MOCK.cur] = !MOCK.flags[MOCK.cur]; paintExam(); }
  function submitMock(auto) {
    if (!MOCK.active) return;
    var answered = MOCK.answers.filter(function (a) { return a >= 0; }).length;
    if (!auto && !MOCK.armed && answered < MOCK.questions.length) { MOCK.armed = true; paintExam(); toast("再点一次确认提交——未答题按零分计"); return; }
    stopMockTimer();
    var score = 0, byTheme = { 1: { c: 0, t: 0 }, 2: { c: 0, t: 0 }, 3: { c: 0, t: 0 } };
    var details = MOCK.questions.map(function (q, i) {
      var ch = BY[q.chId], item = ch.quiz[q.qi], chosen = MOCK.answers[i], ok = chosen === item.ans;
      if (ok) score++;
      byTheme[ch.theme].t++; if (ok) byTheme[ch.theme].c++;
      if (!ok) addMistake(ch.id, q.qi);
      return { chId: q.chId, qi: q.qi, chosen: chosen, ok: ok };
    });
    var total = MOCK.questions.length, pct = Math.round(100 * score / total);
    var seconds = Math.round((Date.now() - MOCK.startAt) / 1000);
    var rec = { date: new Date().toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" }) + " " + new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }), score: score, total: total, pct: pct, seconds: seconds, mode: MOCK.mode, byTheme: byTheme, details: details, auto: !!auto };
    S.mock.unshift({ date: rec.date, score: score, total: total, pct: pct, seconds: seconds, mode: MOCK.mode });
    if (S.mock.length > 12) S.mock.length = 12;
    saveNow();
    MOCK.result = rec; MOCK.active = false; MOCK.armed = false;
    renderSidebarChapters(); updateSidebarState("mock", null);
    paintExam();
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function bandFor(pct) {
    if (pct >= 70) return "一等荣誉 · First Class";
    if (pct >= 60) return "二等一级 · 2.1";
    if (pct >= 50) return "二等二级 · 2.2";
    if (pct >= 45) return "三等荣誉 · Third Class";
    if (pct >= 40) return "及格 · Pass";
    return "未达及格线（40%）";
  }
  function mockResultHtml() {
    var r = MOCK.result; if (!r) return "";
    var h = '<div class="mock-shell view-enter"><div class="exam-result-score"><div class="eyebrow no-rule" style="justify-content:center">' + (r.auto ? "时间到 · 自动交卷" : "模考结果") + '</div><div class="big">' + r.score + '<small> / ' + r.total + '</small></div><div><span class="chip ' + (r.pct >= 40 ? "ok" : "bad") + ' band">' + r.pct + "% · " + esc(bandFor(r.pct)) + '</span></div><p style="color:var(--ink-3);font-size:13.5px;margin-top:8px">用时 ' + fmtDur(r.seconds) + " · " + modeName(r.mode) + "</p></div>";
    var tNames = { 1: "地球动力学与构造", 2: "矿物与岩石", 3: "地球历史与地质灾害" };
    var tCn = { 1: "一", 2: "二", 3: "三" };
    h += '<div class="breakdown">' + [1, 2, 3].map(function (t) { var b = r.byTheme[t] || { c: 0, t: 0 }; var p = b.t ? Math.round(100 * b.c / b.t) : 0; return '<div class="bk-card" data-theme="' + t + '"><div class="t">主题' + tCn[t] + " · " + tNames[t] + '</div><div class="n">' + b.c + " / " + b.t + '</div><div class="meter"><span style="width:' + p + '%;background:var(--t' + t + ')"></span></div></div>'; }).join("") + "</div>";
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:22px"><button type="button" class="btn" data-action="mock-again">再考一套</button><a class="btn btn-ghost" href="#/mistakes">错题本 (' + mistakeCount() + ')</a><a class="btn btn-ghost" href="#/">返回总览</a></div>';
    h += '<div class="block-head"><div><div class="eyebrow">逐题解析</div><h2>每一题，讲清楚</h2></div><span class="bh-count">' + r.details.filter(function (d) { return !d.ok; }).length + " 题待复盘</span></div>";
    r.details.forEach(function (d, i) {
      var ch = BY[d.chId], item = ch.quiz[d.qi];
      h += '<div class="review-item ' + (d.ok ? "correct" : "wrong") + '"><div class="quiz-meta" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><span class="chip ' + (d.ok ? "ok" : "bad") + '">' + (d.ok ? "✓ 正确" : "✗ 错误") + '</span><span class="chip">第 ' + (i + 1) + " 题 · L" + pad2(ch.id) + " " + esc(ch.titleEn) + '</span><a class="chip" href="#/lecture/' + ch.id + '">打开本讲 →</a></div><div class="ri-q">' + esc(item.q) + '</div><div class="ri-a"><b>正确答案：</b>' + "ABCD".charAt(item.ans) + ". " + esc(item.opts[item.ans]) + (d.chosen >= 0 && !d.ok ? '<br><b style="color:var(--bad)">你的答案：</b>' + "ABCD".charAt(d.chosen) + ". " + esc(item.opts[d.chosen]) : d.chosen < 0 ? '<br><b style="color:var(--bad)">你的答案：</b>未作答' : "") + '</div><div class="ri-why">' + esc(item.why) + (S.settings.zh ? "<br>" + esc(item.whyZh) : "") + "</div></div>";
    });
    h += "</div>";
    return h;
  }

  /* ======================================================================
     ATLAS (GLOSSARY)
     ====================================================================== */
  var atlasFilter = 0, atlasQuery = "";
  function atlasHtml() {
    var h = '<div class="wrap view-enter"><div class="page-head"><div class="eyebrow">术语图谱 · TERM ATLAS</div><h1>' + TERMS.length + ' 个术语，一种语言：考试英语。</h1><p>课程全部闪卡，可按英文或中文搜索。先认出术语，再用释义确认——选择题的题干默认你已经认识它。</p></div>' +
      '<div class="atlas-tools"><input class="input" id="atlasInput" type="search" placeholder="搜索术语、中文名或释义…" value="' + esc(atlasQuery) + '" autocomplete="off"/>' +
      '<button type="button" class="filter-btn' + (atlasFilter === 0 ? " active" : "") + '" data-action="atlas-filter" data-t="0">全部</button>' +
      '<button type="button" class="filter-btn' + (atlasFilter === 1 ? " active" : "") + '" data-action="atlas-filter" data-t="1">主题一</button>' +
      '<button type="button" class="filter-btn' + (atlasFilter === 2 ? " active" : "") + '" data-action="atlas-filter" data-t="2">主题二</button>' +
      '<button type="button" class="filter-btn' + (atlasFilter === 3 ? " active" : "") + '" data-action="atlas-filter" data-t="3">主题三</button>' +
      '<span class="bh-count" id="atlasShown" style="margin-left:auto"></span></div><div class="atlas-grid" id="atlasGrid"></div></div>';
    return h;
  }
  function paintAtlas() {
    var grid = $("#atlasGrid"); if (!grid) return;
    var q = atlasQuery.trim().toLowerCase();
    var list = TERMS.filter(function (t) {
      if (atlasFilter && t.theme !== atlasFilter) return false;
      if (!q) return true;
      return (t.term + " " + t.zh + " " + t.def + " " + t.defZh).toLowerCase().indexOf(q) >= 0;
    });
    var shown = $("#atlasShown"); if (shown) shown.textContent = list.length + " / " + TERMS.length + " 个术语";
    if (!list.length) { grid.innerHTML = '<div class="atlas-empty">没有匹配 “' + esc(atlasQuery) + '” 的术语，换个更短的关键词试试。</div>'; return; }
    grid.innerHTML = list.map(function (t) {
      return '<div class="term-card"><div class="tc-top"><b>' + esc(t.term) + '</b><span class="tc-zh zh">' + esc(t.zh) + '</span></div><p>' + esc(t.def) + '</p>' + (S.settings.zh ? '<p class="zh" style="font-size:12.5px;color:var(--ink-3);margin:0">' + esc(t.defZh) + "</p>" : "") + '<div class="tc-src">L' + pad2(t.chId) + " · " + esc(t.chTitle) + ' · <button type="button" class="ghost-btn" data-action="speak" data-text="' + esc(t.term) + '" style="padding:0 2px">🔊</button></div></div>';
    }).join("");
  }

  /* ======================================================================
     MISTAKES
     ====================================================================== */
  function mistakesHtml() {
    var list = [];
    Object.keys(S.mistakes).forEach(function (k) { var ch = BY[+k]; if (!ch) return; Object.keys(S.mistakes[k] || {}).forEach(function (qi) { if (ch.quiz[+qi]) list.push({ chId: ch.id, qi: +qi, ts: S.mistakes[k][qi] }); }); });
    list.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var h = '<div class="wrap view-enter"><div class="page-head"><div class="eyebrow">错题本 · MISTAKE BOOK</div><h1>' + (list.length ? list.length + " 道题，等你赢回来。" : "暂时没有错题。") + '</h1><p>章节测验和模考中答错的题都会自动收进这里，附正确答案与解析。在对应章节的测验里答对，即可把它移出错题本。</p></div>';
    if (!list.length) {
      h += '<div class="empty"><b>错题本是空的。</b>做一轮章节测验或模考——答错的题会自动收录。<div style="margin-top:18px"><a class="btn" href="#/mock">开始模考</a></div></div></div>';
      return h;
    }
    h += '<div style="display:flex;gap:10px;margin-bottom:16px;flex-wrap:wrap"><button type="button" class="btn" data-action="mistakes-sprint">冲刺全部 ' + list.length + ' 题 →</button><button type="button" class="btn btn-ghost" data-action="mistakes-clear">清空错题本</button></div><div class="mistake-list">';
    list.forEach(function (m) {
      var ch = BY[m.chId], q = ch.quiz[m.qi];
      h += '<div class="mistake-card"><div class="mc-head"><span class="chip theme' + ch.theme + '">第 ' + pad2(ch.id) + " 讲 · " + esc(ch.titleEn) + '</span><span class="chip">' + esc(q.tag || "general") + '</span><a class="chip" href="#/lecture/' + ch.id + '" style="margin-left:auto">打开本讲 →</a></div><div class="mc-q">' + esc(q.q) + "</div>";
      q.opts.forEach(function (o, i) { h += '<div class="mc-opt' + (i === q.ans ? " right" : "") + '" data-k="' + "ABCD".charAt(i) + '">' + esc(o) + "</div>"; });
      h += '<div class="mc-why"><b>解析：</b>' + esc(q.why) + (S.settings.zh ? "<br>" + esc(q.whyZh) : "") + '</div><div style="margin-top:8px"><button type="button" class="ghost-btn" data-action="mistake-remove" data-ch="' + ch.id + '" data-qi="' + m.qi + '">移出错题本</button></div></div>';
    });
    h += "</div></div>";
    return h;
  }

  /* ======================================================================
     COMMAND PALETTE
     ====================================================================== */
  var PAL = { open: false, items: [], sel: 0 };
  function buildSearchIndex() {
    var idx = [];
    CHAPTERS.forEach(function (ch) {
      idx.push({ g: "讲次", title: "L" + pad2(ch.id) + " · " + ch.titleEn, sub: ch.titleZh, hint: "讲", ico: pad2(ch.id), cls: "t" + ch.theme,
        hay: (ch.titleEn + " " + ch.titleZh + " " + ch.taglineEn + " " + ch.taglineZh + " " + ch.lecturer).toLowerCase(),
        run: function () { go("#/lecture/" + ch.id); } });
      ch.story.forEach(function (s, i) {
        idx.push({ g: "小节", title: s.titleEn, sub: s.titleZh, hint: "L" + ch.id + " §" + (i + 1), ico: "§", cls: "t" + ch.theme,
          hay: (s.titleEn + " " + s.titleZh + " " + (s.paras || []).map(function (p) { return p.en; }).join(" ")).toLowerCase(),
          run: function () { pendingScroll = "sec-" + i; go("#/lecture/" + ch.id); } });
      });
      ch.exam.mustKnow.forEach(function (m, i) {
        idx.push({ g: "必背", title: m.en, sub: m.zh, hint: "L" + ch.id, ico: "✓", cls: "t" + ch.theme, hay: (m.en + " " + m.zh).toLowerCase(), run: function () { pendingScroll = "decoder"; go("#/lecture/" + ch.id); } });
      });
      ch.flashcards.forEach(function (c) {
        idx.push({ g: "术语", title: c.term, sub: c.zh, hint: "L" + ch.id, ico: "Aa", cls: "t" + ch.theme, hay: (c.term + " " + c.zh + " " + c.def + " " + c.defZh).toLowerCase(),
          run: function () { pendingScroll = "cards"; go("#/lecture/" + ch.id); } });
      });
      ch.quiz.forEach(function (q, i) {
        idx.push({ g: "题目", title: q.q, sub: "", hint: "L" + ch.id + " Q" + (i + 1), ico: "?", cls: "t" + ch.theme, hay: (q.q + " " + q.opts.join(" ")).toLowerCase(), run: function () { pendingScroll = "quiz"; go("#/lecture/" + ch.id); } });
      });
    });
    return idx;
  }
  var SEARCH_INDEX = null;
  var PAL_ACTIONS = [
    { g: "快捷操作", title: "开始完整模考（60 分钟）", sub: "60 道全英文模拟题", hint: "模考", ico: "▶", cls: "t1", hay: "start mock exam full 60 模拟考 模考 完整", run: function () { closePalette(); mockMode = "full"; go("#/mock"); } },
    { g: "快捷操作", title: "快速练习（20 分钟）", sub: "20 题快速热身", hint: "模考", ico: "▶", cls: "t1", hay: "quick drill 20 快速 模拟 模考", run: function () { closePalette(); mockMode = "quick"; go("#/mock"); } },
    { g: "快捷操作", title: "打开术语图谱", sub: "全部术语与定义", hint: TERMS.length + " 个", ico: "Aa", cls: "t2", hay: "atlas glossary terms 术语 词汇 图谱", run: function () { closePalette(); go("#/atlas"); } },
    { g: "快捷操作", title: "打开错题本", sub: "错题本", hint: mistakeCount() + " 题", ico: "✗", cls: "t3", hay: "mistakes wrong 错题 错题本", run: function () { closePalette(); go("#/mistakes"); } },
    { g: "快捷操作", title: "切换深浅色", sub: "深色 / 浅色主题", hint: "主题", ico: "◐", cls: "t3", hay: "theme dark light 深色 浅色 主题", run: function () { toggleTheme(); closePalette(); } },
    { g: "快捷操作", title: "切换中文辅助（考试模式）", sub: "隐藏 / 显示中文辅助", hint: "中 / EN", ico: "中", cls: "t2", hay: "chinese english zh 中文 英文 exam mode 考试模式", run: function () { toggleZh(); closePalette(); } }
  ];
  function paletteSearch(q) {
    if (!SEARCH_INDEX) SEARCH_INDEX = buildSearchIndex();
    q = (q || "").trim().toLowerCase();
    if (!q) {
      var out = PAL_ACTIONS.slice();
      [1, 2, 3].forEach(function (t) { var th = THEMES[String(t)]; out.push({ g: "讲次", title: "主题" + ["", "一", "二", "三"][t] + " · " + (th ? th.labelZh : ""), sub: th ? th.labelEn : "", hint: "第 " + t + " 组", ico: "T" + t, cls: "t" + t, hay: "", run: null, _theme: t }); });
      return out.slice(0, 10);
    }
    var words = q.split(/\s+/);
    function score(item) {
      var hay = item.hay || "", t = item.title.toLowerCase();
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return -1;
      var s = 1;
      if (t.indexOf(q) === 0) s += 6; else if (t.indexOf(q) >= 0) s += 3;
      if (item.hay.indexOf(q) >= 0) s += 1;
      return s;
    }
    var all = PAL_ACTIONS.concat(SEARCH_INDEX).map(function (it) { return { it: it, s: score(it) }; }).filter(function (x) { return x.s > 0; });
    all.sort(function (a, b) { return b.s - a.s; });
    return all.slice(0, 24).map(function (x) { return x.it; });
  }
  function renderPaletteResults() {
    var input = $("#paletteInput"), box = $("#paletteResults"); if (!input || !box) return;
    var items = paletteSearch(input.value);
    PAL.items = items; if (PAL.sel >= items.length) PAL.sel = 0;
    if (!items.length) { box.innerHTML = '<div class="pr-empty">没有匹配结果。试试 “Bowen”“limestone”“PETM” 或 “mock”。</div>'; return; }
    var html = "", lastG = null;
    items.forEach(function (it, i) {
      if (it.g !== lastG) { html += '<div class="pr-group">' + esc(it.g) + "</div>"; lastG = it.g; }
      html += '<button type="button" class="pr-item' + (i === PAL.sel ? " sel" : "") + '" data-pi="' + i + '"><span class="pr-ico ' + (it.cls || "") + '">' + esc(it.ico || "·") + '</span><span class="pr-main">' + esc(it.title) + (it.sub ? "<small>" + esc(it.sub) + "</small>" : "") + '</span><span class="pr-hint">' + esc(it.hint || "") + "</span></button>";
    });
    box.innerHTML = html;
  }
  function openPalette() {
    var ov = $("#paletteOverlay"); if (!ov) return;
    PAL.open = true; ov.hidden = false; PAL.sel = 0;
    var input = $("#paletteInput"); input.value = "";
    renderPaletteResults();
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 20);
  }
  function closePalette() { var ov = $("#paletteOverlay"); if (ov) ov.hidden = true; PAL.open = false; }
  function runPaletteItem(i) {
    var it = PAL.items[i]; if (!it) return;
    closePalette();
    if (it.run) it.run();
    else if (it._theme) { var first = CHAPTERS.filter(function (c) { return c.theme === it._theme; })[0]; if (first) go("#/lecture/" + first.id); }
  }

  /* ======================================================================
     EVENTS
     ====================================================================== */
  function toggleTheme() { S.settings.theme = S.settings.theme === "dark" ? "light" : "dark"; saveNow(); applyTheme(); }
  function toggleZh() { S.settings.zh = !S.settings.zh; saveNow(); applyZh(); if (ROUTE.view === "lecture" && currentChapter) { var open = $$(".recall-card.open").length; var y = window.scrollY; render(); try { window.scrollTo(0, y); } catch (e) {} void open; } else if (ROUTE.view === "atlas") paintAtlas(); }

  function onMainClick(e) {
    var termBtn = e.target.closest('[data-action="term"]');
    if (termBtn) { e.preventDefault(); openTermPop(termBtn); return; }
    var sp = e.target.closest('[data-action="speak"]');
    if (sp) { speak(sp.dataset.text || ""); return; }
    var el = e.target.closest("[data-action]");
    if (!el) return;
    var act = el.dataset.action, ch = currentChapter;
    if (act === "mk" && ch) {
      var i = +el.dataset.i, arr = S.mustKnow[ch.id] || [], p = arr.indexOf(i);
      if (p >= 0) arr.splice(p, 1); else arr.push(i);
      S.mustKnow[ch.id] = arr; save();
      el.classList.toggle("on", p < 0); el.setAttribute("aria-checked", p < 0 ? "true" : "false");
      var c = $("#mkCount"); if (c) c.textContent = arr.length + " / " + ch.exam.mustKnow.length;
      return;
    }
    if (act === "recall") { var card = el.closest(".recall-card") || el; card.classList.toggle("open"); return; }
    if (act === "flash-flip") { flipCard(ch); return; }
    if (act === "rate") { rateCard(ch, +el.dataset.r); return; }
    if (act === "cards-restart") { startCards(ch); repaintCards(ch); return; }
    if (act === "quiz-opt") { answerQuiz(ch, +el.dataset.i); return; }
    if (act === "quiz-next") { nextQuiz(ch); return; }
    if (act === "quiz-retry-wrong") { var wrongIdx = QS.results.filter(function (r) { return !r.correct; }).map(function (r) { return r.qi; }); startQuiz(ch, wrongIdx); repaintQuiz(ch); return; }
    if (act === "quiz-retry-all") { startQuiz(ch); repaintQuiz(ch); return; }
    // mock
    if (act === "mock-mode") {
      var m = el.dataset.m;
      if (m === "wrong") { var wq = drawWrong(); if (!wq.length) { toast("Mistake Book is empty — nothing to sprint."); return; } startMock("wrong"); try { if (location.hash !== "#/mock") location.hash = "#/mock"; } catch (e2) {} return; }
      mockMode = m;
      if (ROUTE.view === "mock" && !MOCK.active) $("#main").innerHTML = mockShellHtml();
      return;
    }
    if (act === "mock-start") { startMock(mockMode); return; }
    if (act === "mock-opt") { mockAnswer(+el.dataset.i); return; }
    if (act === "mock-nav") { mockNav(+el.dataset.d); return; }
    if (act === "mock-jump") { mockJump(+el.dataset.i); return; }
    if (act === "mock-flag") { mockFlag(); return; }
    if (act === "mock-submit") { submitMock(false); return; }
    if (act === "mock-again") { MOCK.result = null; MOCK.active = false; $("#main").innerHTML = mockShellHtml(); return; }
    // atlas
    if (act === "atlas-filter") { atlasFilter = +el.dataset.t; $$(".filter-btn").forEach(function (b) { b.classList.toggle("active", +b.dataset.t === atlasFilter); }); paintAtlas(); return; }
    // mistakes
    if (act === "mistake-remove") { removeMistake(+el.dataset.ch, +el.dataset.qi); saveNow(); $("#main").innerHTML = mistakesHtml(); updateSidebarState("mistakes", null); return; }
    if (act === "mistakes-clear") { S.mistakes = {}; saveNow(); $("#main").innerHTML = mistakesHtml(); updateSidebarState("mistakes", null); return; }
    if (act === "mistakes-sprint") { startMock("wrong"); try { if (location.hash !== "#/mock") location.hash = "#/mock"; else paintExam(); } catch (e3) {} return; }
  }

  function onKeydown(e) {
    var tag = (e.target && e.target.tagName) || "";
    var typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); if (PAL.open) closePalette(); else openPalette(); return; }
    if (PAL.open) {
      if (e.key === "Escape") { closePalette(); return; }
      if (e.key === "ArrowDown") { e.preventDefault(); PAL.sel = (PAL.sel + 1) % Math.max(1, PAL.items.length); renderPaletteResults(); var s = $(".pr-item.sel"); if (s && s.scrollIntoView) s.scrollIntoView({ block: "nearest" }); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); PAL.sel = (PAL.sel - 1 + PAL.items.length) % Math.max(1, PAL.items.length); renderPaletteResults(); var s2 = $(".pr-item.sel"); if (s2 && s2.scrollIntoView) s2.scrollIntoView({ block: "nearest" }); return; }
      if (e.key === "Enter") { e.preventDefault(); runPaletteItem(PAL.sel); return; }
      return;
    }
    if (e.key === "Escape") { closeTermPop(); toggleSidebar(false); return; }
    if (typing) return;
    if (ROUTE.view === "mock" && MOCK.active) {
      var k = e.key.toLowerCase();
      if (k >= "1" && k <= "4") { mockAnswer(+k - 1); e.preventDefault(); }
      else if (k >= "a" && k <= "d") { mockAnswer(k.charCodeAt(0) - 97); e.preventDefault(); }
      else if (e.key === "ArrowRight") { mockNav(1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { mockNav(-1); e.preventDefault(); }
      else if (k === "f") { mockFlag(); e.preventDefault(); }
      return;
    }
    if (ROUTE.view === "lecture" && currentChapter) {
      var ch = currentChapter;
      if (QS && !QS.done) {
        var k2 = e.key.toLowerCase();
        if (!QS.checked && ((k2 >= "1" && k2 <= "4") || (k2 >= "a" && k2 <= "d"))) { var idx = (k2 >= "1" && k2 <= "4") ? +k2 - 1 : k2.charCodeAt(0) - 97; e.preventDefault(); answerQuiz(ch, idx); return; }
        if (QS.checked && (e.key === "Enter" || e.key === "ArrowRight")) { e.preventDefault(); nextQuiz(ch); return; }
      }
      if (CS && e.key === " " && document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("flashcard")) { e.preventDefault(); flipCard(ch); }
    }
  }

  function bindChrome() {
    $("#menuBtn").addEventListener("click", function () { toggleSidebar(true); });
    var mn = $("#mnavMenu"); if (mn) mn.addEventListener("click", function () { toggleSidebar(true); });
    $("#scrim").addEventListener("click", function () { toggleSidebar(false); });
    var sc = $("#sideCloseBtn"); if (sc) sc.addEventListener("click", function () { toggleSidebar(false); });
    $("#brandBtn").addEventListener("click", function () { go("#/"); toggleSidebar(false); });
    $("#themeToggle").addEventListener("click", toggleTheme);
    $("#zhToggle").addEventListener("click", toggleZh);
    $("#searchTrigger").addEventListener("click", openPalette);
    $("#sideResetBtn").addEventListener("click", function () {
      var ok = true;
      try { if (window.confirm) ok = window.confirm("Reset all progress (reading, quiz, cards, mistakes, mock history)? Theme and language settings are kept."); } catch (e) {}
      if (!ok) return;
      var st = S.settings;
      S = defaults(); S.settings = st; saveNow(); applyTheme(); applyZh();
      toast("学习进度已重置"); render();
    });
    $("#main").addEventListener("click", onMainClick);
    document.addEventListener("click", function (e) {
      if (popTerm && !e.target.closest("#termPop") && !e.target.closest('[data-action="term"]')) closeTermPop();
    });
    window.addEventListener("scroll", function () { closeTermPop(); }, { passive: true });
    // palette
    $("#paletteOverlay").addEventListener("click", function (e) { if (e.target === this) closePalette(); });
    $("#paletteInput").addEventListener("input", function () { PAL.sel = 0; renderPaletteResults(); });
    $("#paletteResults").addEventListener("click", function (e) { var b = e.target.closest("[data-pi]"); if (b) runPaletteItem(+b.dataset.pi); });
    $("#paletteResults").addEventListener("mousemove", function (e) { var b = e.target.closest("[data-pi]"); if (b && +b.dataset.pi !== PAL.sel) { PAL.sel = +b.dataset.pi; $$(".pr-item", $("#paletteResults")).forEach(function (x) { x.classList.toggle("sel", +x.dataset.pi === PAL.sel); }); } });
    // atlas search (delegated input)
    $("#main").addEventListener("input", function (e) { if (e.target && e.target.id === "atlasInput") { atlasQuery = e.target.value; paintAtlas(); } });
    document.addEventListener("keydown", onKeydown);
    window.addEventListener("hashchange", render);
    // close sidebar on nav link click
    document.addEventListener("click", function (e) { var a = e.target.closest("a"); if (a && document.body.classList.contains("side-open")) toggleSidebar(false); });
    // keyboard on must-know checkbox
    $("#main").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { var mk = e.target.closest && e.target.closest('[data-action="mk"]'); if (mk) { e.preventDefault(); mk.click(); } var rc = e.target.closest && e.target.closest('[data-action="recall"]'); if (rc && e.key === " ") { e.preventDefault(); rc.click(); } } });
  }

  /* ------------------------------------------------------------------ boot */
  function init() {
    loadState();
    applyTheme(); applyZh();
    bindChrome();
    if (!location.hash) { try { history.replaceState(null, "", "#/"); } catch (e) { location.hash = "#/"; } }
    render();
    // keep atlas painted after render (view switch)
    var origRender = render;
    void origRender;
  }
  // after every render for atlas view, paint the grid
  var _render = render;
  render = function () { _render(); if (ROUTE.view === "atlas") paintAtlas(); };
  init();
})();
