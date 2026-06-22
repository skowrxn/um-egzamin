/* ============================================================
   app.js — shared logic: nav, theme, markdown render, TOC,
   progress tracking, widget injection
   ============================================================ */
(function () {
  "use strict";

  // ----- Safe storage (file:// / private mode can block localStorage) -----
  const store = (function () {
    try {
      const t = "__um_test__";
      window.localStorage.setItem(t, t);
      window.localStorage.removeItem(t);
      return window.localStorage;
    } catch (e) {
      const mem = {};
      return {
        getItem: k => (k in mem ? mem[k] : null),
        setItem: (k, v) => { mem[k] = String(v); },
        removeItem: k => { delete mem[k]; }
      };
    }
  })();

  // ----- Topic metadata (single source of truth) -----
  const TOPICS = [
    { id: "01-dane-i-ocena", n: "01", icon: "📊", title: "Dane i ocena modeli",
      sub: "Cechy, instancje, zbiory, metryki klasyfikacji i regresji, przeuczenie, entropia krzyżowa.",
      tags: ["macierz pomyłek", "F1", "bias-variance"] },
    { id: "02-charakterystyki-modeli", n: "02", icon: "🧩", title: "Charakterystyki modeli",
      sub: "Regresja, KNN, SVM, drzewa, K-Means, DBSCAN. Parametryczne vs nieparametryczne, regularyzacja.",
      tags: ["KNN", "SVM", "drzewa", "Gini"] },
    { id: "03-metody-zespolowe", n: "03", icon: "🤝", title: "Metody zespołowe",
      sub: "Voting, bagging, pasting, random forest, boosting, stacking — zasady uczenia i odpytywania.",
      tags: ["bagging", "boosting", "voting"] },
    { id: "04-redukcja-wymiarow", n: "04", icon: "📉", title: "Redukcja wymiarów",
      sub: "PCA, LLE, projekcja, rozmaitość. Cele, metody, wpływ na uczenie i ograniczenia.",
      tags: ["PCA", "klątwa wymiarowości"] },
    { id: "05-sieci-neuronowe-i-pytorch", n: "05", icon: "🧠", title: "Sieci neuronowe i PyTorch",
      sub: "Perceptron, MLP, backpropagation, liczba parametrów. Tensory, autograd, pętla treningu.",
      tags: ["perceptron", "autograd", "DataLoader"] },
    { id: "06-uczenie-sieci", n: "06", icon: "⚡", title: "Uczenie sieci",
      sub: "Gradienty, inicjalizacja wag, funkcje aktywacji, optymalizatory, harmonogram kroku uczenia.",
      tags: ["ReLU", "Adam", "dropout"] },
    { id: "07-sieci-konwolucyjne", n: "07", icon: "🖼️", title: "Sieci konwolucyjne (CNN)",
      sub: "Konwolucje, padding/stride, pooling, architektury, transfer learning, lokalizacja, IoU.",
      tags: ["padding", "stride", "transfer learning"] },
    { id: "08-sieci-rekurencyjne", n: "08", icon: "🔁", title: "Sieci rekurencyjne (RNN)",
      sub: "RNN, LSTM, GRU, BPTT, typy seq2seq, przygotowanie danych dla szeregów czasowych.",
      tags: ["LSTM", "GRU", "seq2seq"] },
    { id: "09-przetwarzanie-tekstu", n: "09", icon: "📝", title: "Przetwarzanie tekstu (NLP)",
      sub: "Tokenizacja, osadzenia, generowanie tekstu, sentyment, Hugging Face, mechanizm uwagi.",
      tags: ["tokeny", "embeddings", "attention"] },
    { id: "10-transformery", n: "10", icon: "🤖", title: "Transformery i czatboty",
      sub: "Architektura, MHA, self/cross-attention, encoder/decoder-only, GPT/BERT, RLHF/DPO.",
      tags: ["self-attention", "BERT", "GPT"] },
    { id: "11-zadania-przykladowe", n: "11", icon: "✍️", title: "Zadania przykładowe",
      sub: "Rozwiązane krok po kroku zadania obliczeniowe + interaktywny quiz egzaminacyjny.",
      tags: ["quiz", "obliczenia"] }
  ];
  window.TOPICS = TOPICS;

  // ----- Theme -----
  const root = document.documentElement;
  const savedTheme = store.getItem("um-theme");
  if (savedTheme) root.setAttribute("data-theme", savedTheme);
  else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)
    root.setAttribute("data-theme", "dark");

  function toggleTheme() {
    const cur = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", cur);
    store.setItem("um-theme", cur);
    const b = document.getElementById("themeBtn");
    if (b) b.textContent = cur === "dark" ? "☀️" : "🌙";
  }
  window.umToggleTheme = toggleTheme;

  // ----- Progress tracking -----
  const PKEY = "um-progress";
  function getProgress() { try { return JSON.parse(store.getItem(PKEY) || "{}"); } catch (e) { return {}; } }
  function setDone(id, done) { const p = getProgress(); if (done) p[id] = 1; else delete p[id]; store.setItem(PKEY, JSON.stringify(p)); }
  function isDone(id) { return !!getProgress()[id]; }
  window.umProgress = { get: getProgress, set: setDone, is: isDone, total: TOPICS.length };

  function renderProgressBar() {
    const el = document.getElementById("progressBar");
    if (!el) return;
    const done = Object.keys(getProgress()).filter(k => TOPICS.some(t => t.id === k)).length;
    const pct = Math.round((done / TOPICS.length) * 100);
    el.innerHTML = `<span title="Opanowane działy">${done}/${TOPICS.length}</span>
      <span class="progress-track"><span style="width:${pct}%"></span></span>`;
  }
  window.umRenderProgress = renderProgressBar;

  // ----- Build top bar -----
  function buildTopbar(active) {
    const bar = document.createElement("header");
    bar.className = "topbar";
    bar.innerHTML = `
      <div class="topbar-inner">
        <button class="icon-btn menu-toggle" id="menuBtn" aria-label="Menu">☰</button>
        <a class="brand" href="index.html">
          <span class="logo">UM</span>
          <span>Notatki ML<small>interaktywny kurs na egzamin</small></span>
        </a>
        <div class="spacer"></div>
        <nav class="nav-links">
          <a href="index.html" class="hide-mobile">Start</a>
          <a href="zakres.html" class="hide-mobile">Zakres</a>
          <a href="11-zadania-przykladowe.html" class="hide-mobile">Zadania</a>
        </nav>
        <div class="progress-wrap" id="progressBar"></div>
        <button class="icon-btn" id="themeBtn" aria-label="Motyw" onclick="umToggleTheme()"></button>
      </div>`;
    document.body.prepend(bar);
    const b = document.getElementById("themeBtn");
    b.textContent = root.getAttribute("data-theme") === "dark" ? "☀️" : "🌙";
    document.getElementById("menuBtn").addEventListener("click", () => document.body.classList.toggle("nav-open"));
    renderProgressBar();
  }
  window.umBuildTopbar = buildTopbar;

  // ----- Sidebar topic nav -----
  function buildSideNav(activeId) {
    const prog = getProgress();
    return `<h4>Działy</h4><ul class="side-nav">` + TOPICS.map(t =>
      `<li><a href="${t.id}.html" class="${t.id === activeId ? "current" : ""}">
        <span class="num">${t.n}</span><span>${t.title}</span>${prog[t.id] ? " ✅" : ""}</a></li>`
    ).join("") + `</ul>`;
  }
  window.umSideNav = buildSideNav;

  // ----- Markdown rendering with KaTeX -----
  function renderMath(el) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false,
          strict: false
        });
      } catch (e) { console.warn("KaTeX:", e); }
    }
  }

  // Protect math from markdown mangling: extract $...$ and $$...$$ first.
  function renderMarkdown(md) {
    const math = [];
    let s = md.replace(/\$\$([\s\S]+?)\$\$/g, (m) => { math.push(m); return `@@MATH${math.length - 1}@@`; });
    s = s.replace(/\$([^\$\n]+?)\$/g, (m) => { math.push(m); return `@@MATH${math.length - 1}@@`; });
    if (window.marked) window.marked.setOptions({ breaks: false, gfm: true });
    let html = window.marked ? window.marked.parse(s) : s;
    html = html.replace(/@@MATH(\d+)@@/g, (m, i) => math[+i]);
    return html;
  }
  window.umRenderMarkdown = renderMarkdown;

  // ----- Slugify for TOC anchors -----
  function slug(t) {
    return t.toLowerCase().replace(/[`*_$\\{}]/g, "").replace(/[^a-z0-9ąćęłńóśźż]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function buildTOC(container, tocEl) {
    // ignore headings that belong to interactive widgets
    const heads = Array.from(container.querySelectorAll("h2, h3")).filter(h => !h.closest(".widget"));
    if (!tocEl) return;
    let html = "";
    heads.forEach(h => {
      const id = slug(h.textContent) || "h" + Math.random().toString(36).slice(2, 7);
      h.id = id;
      const sub = h.tagName === "H3" ? " sub" : "";
      html += `<li class="${sub.trim()}"><a href="#${id}">${h.textContent}</a></li>`;
    });
    tocEl.innerHTML = html;

    // scrollspy
    const links = tocEl.querySelectorAll("a");
    const map = {};
    links.forEach(a => map[a.getAttribute("href").slice(1)] = a);
    if (!("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          links.forEach(l => l.classList.remove("active"));
          if (map[e.target.id]) map[e.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    heads.forEach(h => obs.observe(h));
  }

  // ----- Insert widgets inline at the right section -----
  // UM_WIDGETS[topicId] is an array of { after, build } where `after` is a
  // case-insensitive substring of a heading, "__top__" or "__end__".
  function placeWidgets(topicId, mdEl) {
    const entries = window.UM_WIDGETS && window.UM_WIDGETS[topicId];
    if (!entries) return;
    const heads = Array.from(mdEl.querySelectorAll("h2, h3"));
    entries.forEach(entry => {
      const mount = document.createElement("div");
      mount.className = "widget-mount";
      if (entry.after === "__top__" || entry.after == null) {
        mdEl.insertBefore(mount, mdEl.firstChild);
      } else if (entry.after === "__end__") {
        mdEl.appendChild(mount);
      } else {
        const key = entry.after.toLowerCase();
        const h = heads.find(x => x.textContent.toLowerCase().indexOf(key) !== -1);
        if (!h) { mdEl.appendChild(mount); }
        else {
          const level = +h.tagName[1];
          let node = h.nextSibling, boundary = null;
          while (node) {
            if (node.nodeType === 1 && /^H[2-6]$/.test(node.tagName) && +node.tagName[1] <= level) { boundary = node; break; }
            node = node.nextSibling;
          }
          if (boundary) mdEl.insertBefore(mount, boundary); else mdEl.appendChild(mount);
        }
      }
      try { entry.build(mount); } catch (e) { console.error("widget error", topicId, e); }
    });
  }

  // ----- Initialise a topic page -----
  function initTopicPage(topicId) {
    const topic = TOPICS.find(t => t.id === topicId);
    const idx = TOPICS.indexOf(topic);
    buildTopbar(topicId);

    // sidebar
    const side = document.getElementById("sidebar");
    side.innerHTML = `<div id="tocWrap"><h4>Na tej stronie</h4><ul class="toc" id="toc"></ul></div>` + buildSideNav(topicId);

    // page head
    const head = document.getElementById("pageHead");
    head.innerHTML = `
      <span class="eyebrow">${topic.icon} Dział ${topic.n}</span>
      <h1>${topic.title}</h1>
      <p class="lead">${topic.sub}</p>`;

    // markdown content
    const md = (window.MD_CONTENT && window.MD_CONTENT[topicId]) || "_Brak treści._";
    const mdEl = document.getElementById("mdContent");
    // strip the first H1 (we show it in page head)
    const body = md.replace(/^#\s+.*\n/, "");
    mdEl.innerHTML = renderMarkdown(body);

    // place interactive widgets inline, next to the relevant sections
    placeWidgets(topicId, mdEl);

    renderMath(mdEl);
    if (window.UM_enhanceContent) window.UM_enhanceContent(topicId, mdEl);

    buildTOC(mdEl, document.getElementById("toc"));

    // read toggle
    const rt = document.getElementById("readToggle");
    if (rt) {
      function paint() {
        const d = isDone(topicId);
        rt.classList.toggle("done", d);
        rt.innerHTML = d ? "✅ Opanowane — kliknij, by cofnąć" : "📌 Oznacz ten dział jako opanowany";
      }
      paint();
      rt.addEventListener("click", () => { setDone(topicId, !isDone(topicId)); paint(); renderProgressBar(); });
    }

    // pager
    const pager = document.getElementById("pager");
    if (pager) {
      const prev = TOPICS[idx - 1], next = TOPICS[idx + 1];
      pager.innerHTML =
        (prev ? `<a href="${prev.id}.html"><div class="dir">← Poprzedni</div><div class="ttl">${prev.n} · ${prev.title}</div></a>` : `<a href="index.html"><div class="dir">←</div><div class="ttl">Strona główna</div></a>`) +
        (next ? `<a class="next" href="${next.id}.html"><div class="dir">Następny →</div><div class="ttl">${next.n} · ${next.title}</div></a>` : `<a class="next" href="11-zadania-przykladowe.html"><div class="dir">→</div><div class="ttl">Zadania i quiz</div></a>`);
    }

    // close mobile nav on link click
    document.querySelectorAll(".side-nav a, .toc a").forEach(a =>
      a.addEventListener("click", () => document.body.classList.remove("nav-open")));
    const scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.addEventListener("click", () => document.body.classList.remove("nav-open"));
    document.body.appendChild(scrim);
  }
  window.umInitTopicPage = initTopicPage;

  window.umRenderMath = renderMath;
})();
