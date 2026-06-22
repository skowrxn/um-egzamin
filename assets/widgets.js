/* ============================================================
   widgets.js — interactive learning modules, one set per topic
   ============================================================ */
(function () {
  "use strict";

  // ---------- tiny DOM helpers ----------
  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "style") e.style.cssText = attrs[k];
      else if (k.startsWith("on") && typeof attrs[k] === "function") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  function widget(wrap, icon, title, desc) {
    const w = el("div", { class: "widget" });
    w.appendChild(el("h3", null, `<span>${icon}</span> ${title}`));
    if (desc) w.appendChild(el("p", { class: "w-desc" }, desc));
    const body = el("div");
    w.appendChild(body);
    wrap.appendChild(w);
    return body;
  }
  function slider(parent, label, min, max, step, val, fmt, oninput) {
    const c = el("div", { class: "ctrl" });
    const lab = el("label", null, `<span>${label}</span><span class="val"></span>`);
    const valEl = lab.querySelector(".val");
    const inp = el("input", { type: "range", min, max, step, value: val });
    c.appendChild(lab); c.appendChild(inp);
    parent.appendChild(c);
    // Set the label, but do NOT fire the callback on init (the calling widget
    // runs its own render once everything is declared — avoids TDZ errors).
    valEl.textContent = fmt ? fmt(+inp.value) : inp.value;
    inp.addEventListener("input", function () { valEl.textContent = fmt ? fmt(+inp.value) : inp.value; oninput(+inp.value); });
    return inp;
  }
  function numField(label, val, attrs) {
    const f = el("div", { class: "field" });
    f.appendChild(el("label", null, label));
    const inp = el("input", Object.assign({ type: "number", value: val }, attrs || {}));
    f.appendChild(inp);
    return { wrap: f, input: inp };
  }
  function metric(k, v, barPct, color) {
    const m = el("div", { class: "metric" });
    m.innerHTML = `<div class="v" style="${color ? "color:" + color : ""}">${v}</div><div class="k">${k}</div>` +
      (barPct != null ? `<div class="bar"><span style="width:${barPct}%"></span></div>` : "");
    return m;
  }
  const fmtN = (x, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d);
  function cssvar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  const UM = {};
  window.UM_WIDGETS = UM;

  /* =====================================================================
     01 — DANE I OCENA
     ===================================================================== */
  UM["01-dane-i-ocena"] = function (wrap) {
    // --- Confusion matrix lab ---
    let body = widget(wrap, "🎯", "Laboratorium macierzy pomyłek",
      "Ustaw liczby TP / TN / FP / FN, a metryki policzą się same. Wypróbuj presety, by zobaczyć pułapkę niezbalansowanych danych.");
    const presets = el("div", { class: "pill-row" });
    body.appendChild(presets);
    const grid = el("div", { class: "grid4" });
    const fTP = numField("TP (trafione poz.)", 34, { min: 0 });
    const fFP = numField("FP (fałszywy alarm)", 50, { min: 0 });
    const fFN = numField("FN (przeoczone)", 32, { min: 0 });
    const fTN = numField("TN (trafione neg.)", 73, { min: 0 });
    grid.append(fTP.wrap, fFP.wrap, fFN.wrap, fTN.wrap);
    body.appendChild(grid);

    const cm = el("div", { class: "cm", style: "max-width:440px;margin:18px auto" });
    body.appendChild(cm);
    const metrics = el("div", { class: "grid4", style: "margin-top:6px" });
    body.appendChild(metrics);
    const note = el("div", { class: "note info" });
    body.appendChild(note);

    function recalc() {
      const TP = +fTP.input.value || 0, FP = +fFP.input.value || 0, FN = +fFN.input.value || 0, TN = +fTN.input.value || 0;
      const tot = TP + TN + FP + FN || 1;
      const acc = (TP + TN) / tot;
      const prec = TP + FP ? TP / (TP + FP) : 0;
      const rec = TP + FN ? TP / (TP + FN) : 0;
      const f1 = prec + rec ? 2 * prec * rec / (prec + rec) : 0;
      cm.innerHTML = `
        <div class="hd"></div><div class="hd">Pred: NEG</div><div class="hd">Pred: POZ</div>
        <div class="hd">Rzecz: NEG</div><div class="cell tn"><div class="big">${TN}</div><div class="lbl">TN</div></div><div class="cell fp"><div class="big">${FP}</div><div class="lbl">FP · fałszywy alarm</div></div>
        <div class="hd">Rzecz: POZ</div><div class="cell fn"><div class="big">${FN}</div><div class="lbl">FN · przeoczone</div></div><div class="cell tp"><div class="big">${TP}</div><div class="lbl">TP</div></div>`;
      metrics.innerHTML = "";
      metrics.append(
        metric("Dokładność", fmtN(acc), acc * 100),
        metric("Precyzja", fmtN(prec), prec * 100),
        metric("Czułość (recall)", fmtN(rec), rec * 100),
        metric("F1", fmtN(f1), f1 * 100));
      // interpretation
      let msg, cls = "info";
      const posRate = (TP + FN) / tot;
      if (posRate < 0.2 && acc > 0.8 && rec < 0.5) {
        msg = `⚠️ <b>Pułapka niezbalansowania!</b> Klasa pozytywna to tylko ${fmtN(posRate * 100, 0)}% danych. Dokładność wygląda wysoko (${fmtN(acc)}), ale czułość jest niska (${fmtN(rec)}) — model przeocza większość przypadków pozytywnych. To dlatego nie wolno patrzeć tylko na accuracy.`;
        cls = "warn";
      } else if (prec > 0.8 && rec < 0.5) {
        msg = `🛡️ Wysoka precyzja, niska czułość — model rzadko się myli w alarmach, ale dużo przeocza. Profil dobry dla <b>filtra spamu</b> (nie chcemy wrzucić ważnego maila do spamu).`;
        cls = "good";
      } else if (rec > 0.8 && prec < 0.5) {
        msg = `🩺 Wysoka czułość, niska precyzja — model łapie prawie wszystkie przypadki kosztem fałszywych alarmów. Profil dobry dla <b>wykrywania choroby</b> (nie chcemy przeoczyć chorego).`;
        cls = "good";
      } else {
        msg = `F1 = ${fmtN(f1)} łączy precyzję i czułość (średnia harmoniczna) — jest niskie, gdy <i>którakolwiek</i> z nich jest niska.`;
      }
      note.className = "note " + cls;
      note.innerHTML = msg;
    }
    [["Egzamin G", [34, 50, 32, 73]], ["Idealny", [90, 0, 0, 10]], ["Niezbalansowany „zawsze NEG”", [0, 0, 10, 90]], ["Filtr spamu", [40, 2, 25, 200]], ["Detektor raka", [48, 60, 2, 90]]]
      .forEach(([name, v]) => {
        const p = el("span", { class: "pill" }, name);
        p.addEventListener("click", () => { fTP.input.value = v[0]; fFP.input.value = v[1]; fFN.input.value = v[2]; fTN.input.value = v[3]; recalc(); });
        presets.appendChild(p);
      });
    [fTP, fFP, fFN, fTN].forEach(f => f.input.addEventListener("input", recalc));
    recalc();

    // --- Bias-variance / over-underfitting curve ---
    body = widget(wrap, "📈", "Przeuczenie, niedouczenie i kompromis bias–wariancja",
      "Przesuwaj złożoność modelu i obserwuj, jak rozjeżdżają się błąd na zbiorze uczącym i testującym. Szukamy „dołka” na czerwonej krzywej.");
    const cv = el("canvas", { width: 720, height: 320 });
    const wrapc = el("div", { class: "canvas-wrap" }); wrapc.appendChild(cv); body.appendChild(wrapc);
    const bvNote = el("div", { class: "note info" }); body.appendChild(bvNote);
    let complexity = 5;
    slider(body, "Złożoność modelu (np. stopień wielomianu)", 1, 15, 1, 5, v => v, v => { complexity = v; drawBV(); });
    function drawBV() {
      const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, pad = 44;
      ctx.clearRect(0, 0, W, H);
      const x0 = pad, x1 = W - 14, y0 = H - 30, y1 = 18;
      const X = c => x0 + (c - 1) / 14 * (x1 - x0);
      const Y = e => y0 - e * (y0 - y1);
      // axes
      ctx.strokeStyle = cssvar("--border-strong"); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
      ctx.fillStyle = cssvar("--text-faint"); ctx.font = "12px sans-serif";
      ctx.fillText("błąd", 6, y1 + 4); ctx.fillText("złożoność →", x1 - 80, y0 + 22);
      // error models
      const trainErr = c => 0.9 * Math.exp(-c / 3.2) + 0.03;
      const testErr = c => 0.9 * Math.exp(-c / 3.2) + 0.03 + Math.pow(Math.max(0, c - 5) / 14, 1.7) * 0.95;
      function curve(fn, color, dash) {
        ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.setLineDash(dash || []);
        ctx.beginPath();
        for (let c = 1; c <= 15; c += 0.1) { const px = X(c), py = Y(Math.min(1, fn(c))); c === 1 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      curve(trainErr, cssvar("--accent-2"));
      curve(testErr, cssvar("--bad"));
      // optimal marker (min test)
      let best = 1, bv = 9; for (let c = 1; c <= 15; c += 0.1) { const v = testErr(c); if (v < bv) { bv = v; best = c; } }
      ctx.fillStyle = cssvar("--good"); ctx.beginPath(); ctx.arc(X(best), Y(bv), 5, 0, 7); ctx.fill();
      // current marker
      const cx = X(complexity);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = cssvar("--accent"); ctx.beginPath(); ctx.moveTo(cx, y1); ctx.lineTo(cx, y0); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = cssvar("--accent"); ctx.beginPath(); ctx.arc(cx, Y(trainErr(complexity)), 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, Y(Math.min(1, testErr(complexity))), 4, 0, 7); ctx.fill();
      // legend
      ctx.font = "12px sans-serif";
      ctx.fillStyle = cssvar("--accent-2"); ctx.fillText("● błąd uczenia", x1 - 230, y1 + 6);
      ctx.fillStyle = cssvar("--bad"); ctx.fillText("● błąd testu (generalizacji)", x1 - 230, y1 + 24);
      // zone note
      let z, c;
      if (complexity <= best - 2) { z = "🟦 <b>Niedouczenie (high bias)</b>: model zbyt prosty — wysoki błąd i na uczących, i na testujących. Lekarstwo: bardziej złożony model, więcej cech, mniej regularyzacji."; c = "info"; }
      else if (complexity >= best + 2) { z = "🟥 <b>Przeuczenie (high variance)</b>: model uczy się szumu — błąd uczenia mały, ale testu rośnie. Lekarstwo: prostszy model, regularyzacja, więcej danych, mniej cech."; c = "bad"; }
      else { z = "🟩 <b>Punkt równowagi</b>: tu błąd generalizacji jest najmniejszy. To cel kompromisu bias–wariancja."; c = "good"; }
      bvNote.className = "note " + c; bvNote.innerHTML = z;
    }
    drawBV();
    new MutationObserver(() => { drawBV(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  };

  /* =====================================================================
     02 — CHARAKTERYSTYKI MODELI
     ===================================================================== */
  UM["02-charakterystyki-modeli"] = function (wrap) {
    // --- Model explorer ---
    const models = [
      { n: "Regresja liniowa", param: 1, scale: 0, expl: 2, type: "regresja", nonlin: "PolynomialFeatures", note: "Prosta, szybka, w pełni wytłumaczalna. Tylko zależności liniowe." },
      { n: "Regresja wielomianowa", param: 1, scale: 1, expl: 1, type: "regresja", nonlin: "potęgi cech", note: "Liniowa na rozszerzonych cechach. Wyższy stopień → przeuczenie." },
      { n: "Regresja logistyczna", param: 1, scale: 1, expl: 2, type: "klasyfikacja", nonlin: "sigmoid/softmax", note: "To KLASYFIKACJA. Daje prawdopodobieństwa. Regularyzacja C (mniejsze = silniejsza)." },
      { n: "KNN", param: 0, scale: 1, expl: 1, type: "oba", nonlin: "z natury lokalny", note: "Trzyma cały zbiór. Wolna predykcja, wrażliwy na skalę i klątwę wymiarowości." },
      { n: "SVM (z jądrem)", param: 1, scale: 1, expl: 0, type: "oba", nonlin: "kernel trick", note: "Najszersza „ulica” między klasami. Skaluj cechy! C: mniejsze = silniejsza regularyzacja." },
      { n: "Drzewo decyzyjne", param: 0, scale: 0, expl: 2, type: "oba", nonlin: "z natury", note: "Czytelne reguły if-then, BEZ skalowania. Skłonne do przeuczenia i niestabilne." },
      { n: "K-Means", param: 1, scale: 1, expl: 1, type: "klasteryzacja", nonlin: "—", note: "Centroidy k skupisk. Nie gwarantuje optimum (n_init=10). Diagram Woronoja." },
      { n: "DBSCAN", param: 0, scale: 1, expl: 1, type: "klasteryzacja", nonlin: "gęstościowy", note: "Sam wykrywa liczbę klastrów i anomalie, dowolny kształt. Hiperparametry eps, min_samples." }
    ];
    const body = widget(wrap, "🧭", "Eksplorator modeli",
      "Filtruj modele po cechach przekrojowych z zakresu egzaminu. Kliknij filtr, by podświetlić pasujące modele.");
    const filters = [
      { k: "Parametryczne", f: m => m.param === 1 },
      { k: "Nieparametryczne", f: m => m.param === 0 },
      { k: "Wymaga skalowania", f: m => m.scale === 1 },
      { k: "Bez skalowania", f: m => m.scale === 0 },
      { k: "Dobrze wytłumaczalne", f: m => m.expl === 2 },
      { k: "Czarne skrzynki", f: m => m.expl === 0 }
    ];
    const prow = el("div", { class: "pill-row" }); body.appendChild(prow);
    const list = el("div", { class: "grid2" }); body.appendChild(list);
    let active = null;
    function paint() {
      list.innerHTML = "";
      models.forEach(m => {
        const match = !active || active.f(m);
        const card = el("div", { class: "widget", style: "margin:0;padding:15px 16px;" + (match ? "" : "opacity:.32") });
        const explTxt = ["czarna skrzynka", "średnia", "dobra"][m.expl];
        card.innerHTML = `<div style="font-weight:700;font-size:1.02rem;margin-bottom:4px">${m.n}</div>
          <div style="font-size:.84rem;color:var(--text-soft);margin-bottom:8px">${m.note}</div>
          <div class="pill-row" style="margin:0">
            <span class="chip">${m.param ? "parametryczny" : "nieparametryczny"}</span>
            <span class="chip">${m.scale ? "skalowanie ✓" : "skalowanie ✗"}</span>
            <span class="chip">wytłumaczalność: ${explTxt}</span>
            <span class="chip">${m.type}</span>
          </div>`;
        list.appendChild(card);
      });
    }
    filters.forEach(fl => {
      const p = el("span", { class: "pill" }, fl.k);
      p.addEventListener("click", () => {
        if (active === fl) { active = null; prow.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); }
        else { active = fl; prow.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); }
        paint();
      });
      prow.appendChild(p);
    });
    paint();

    // --- KNN k slider (1D regression) ---
    const b2 = widget(wrap, "🔵", "KNN — wpływ k na gładkość",
      "KNN regresja w 1D: każda predykcja to średnia z k najbliższych sąsiadów. Małe k = poszarpana linia (przeuczenie), duże k = wygładzenie (niedouczenie).");
    const pts = [[0.05, 0.8], [0.12, 0.62], [0.2, 0.72], [0.3, 0.35], [0.38, 0.42], [0.5, 0.2], [0.58, 0.33], [0.66, 0.55], [0.74, 0.5], [0.82, 0.78], [0.9, 0.7], [0.96, 0.88], [0.25, 0.5], [0.45, 0.3], [0.7, 0.62]];
    const cvk = el("canvas", { width: 720, height: 300 });
    const wk = el("div", { class: "canvas-wrap" }); wk.appendChild(cvk); b2.appendChild(wk);
    const knote = el("div", { class: "note info" }); b2.appendChild(knote);
    let kk = 3;
    slider(b2, "Liczba sąsiadów k", 1, 11, 1, 3, v => v, v => { kk = v; drawKNN(); });
    function drawKNN() {
      const ctx = cvk.getContext("2d"), W = cvk.width, H = cvk.height, pad = 24;
      ctx.clearRect(0, 0, W, H);
      const X = x => pad + x * (W - 2 * pad), Y = y => H - pad - y * (H - 2 * pad);
      ctx.strokeStyle = cssvar("--accent"); ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = i / 200;
        const d = pts.map(p => [Math.abs(p[0] - x), p[1]]).sort((a, b) => a[0] - b[0]).slice(0, kk);
        const yv = d.reduce((s, p) => s + p[1], 0) / d.length;
        i === 0 ? ctx.moveTo(X(x), Y(yv)) : ctx.lineTo(X(x), Y(yv));
      }
      ctx.stroke();
      ctx.fillStyle = cssvar("--text-soft");
      pts.forEach(p => { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 4, 0, 7); ctx.fill(); });
      knote.className = "note " + (kk <= 2 ? "warn" : kk >= 8 ? "info" : "good");
      knote.innerHTML = kk <= 2 ? "Małe k → linia podąża za każdym punktem (też za szumem) = ryzyko <b>przeuczenia</b>."
        : kk >= 8 ? "Duże k → linia mocno wygładzona, traci szczegóły = ryzyko <b>niedouczenia</b>."
          : "Umiarkowane k → rozsądny kompromis między dopasowaniem a gładkością.";
    }
    drawKNN();
    new MutationObserver(drawKNN).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // --- Gini calculator ---
    const b3 = widget(wrap, "🌳", "Kalkulator nieczystości Giniego",
      "Wpisz liczność klas w węźle drzewa. G = 1 − Σ pₖ². G = 0 → węzeł czysty (jedna klasa).");
    const g = el("div", { class: "grid3" });
    const c1 = numField("Klasa A", 0, { min: 0 }), c2 = numField("Klasa B", 49, { min: 0 }), c3 = numField("Klasa C", 5, { min: 0 });
    g.append(c1.wrap, c2.wrap, c3.wrap); b3.appendChild(g);
    const gout = el("div", { class: "grid2", style: "margin-top:12px" }); b3.appendChild(gout);
    const gnote = el("div", { class: "note info" }); b3.appendChild(gnote);
    function gini() {
      const a = [+c1.input.value || 0, +c2.input.value || 0, +c3.input.value || 0];
      const tot = a.reduce((s, x) => s + x, 0);
      if (!tot) { gout.innerHTML = ""; gnote.innerHTML = "Wpisz dodatnie liczności."; return; }
      const ps = a.map(x => x / tot);
      const G = 1 - ps.reduce((s, p) => s + p * p, 0);
      gout.innerHTML = "";
      gout.append(metric("Gini G", fmtN(G, 3), G / 0.667 * 100), metric("Dominująca klasa", fmtN(Math.max(...ps) * 100, 1) + "%"));
      gnote.className = "note " + (G < 0.2 ? "good" : G < 0.45 ? "info" : "warn");
      gnote.innerHTML = `Składniki: ${ps.map(p => fmtN(p, 3) + "² ").join("+ ")} → G = 1 − ${fmtN(ps.reduce((s, p) => s + p * p, 0), 3)} = <b>${fmtN(G, 3)}</b>. ${G < 0.2 ? "Węzeł bardzo czysty." : "Im niżej, tym czystszy węzeł."}`;
    }
    [c1, c2, c3].forEach(f => f.input.addEventListener("input", gini)); gini();
  };

  /* =====================================================================
     03 — METODY ZESPOŁOWE
     ===================================================================== */
  UM["03-metody-zespolowe"] = function (wrap) {
    const body = widget(wrap, "🗳️", "Kalkulator głosowania (Hard vs Soft Voting)",
      "Ustaw prawdopodobieństwa klasy pozytywnej dla każdego klasyfikatora. Soft = średnia prawdopodobieństw; Hard = większość etykiet po progu 0,5.");
    const rows = el("div"); body.appendChild(rows);
    const probs = [0.46, 0.61, 0.52, 0.37, 0.48, 0.01, 0.81, 0.74];
    const out = el("div", { class: "grid3", style: "margin-top:14px" });
    const note = el("div", { class: "note info" });
    function build() {
      rows.innerHTML = "";
      probs.forEach((p, i) => {
        slider(rows, `Klasyfikator ${i + 1} — P(pozytywna)`, 0, 1, 0.01, p, v => fmtN(v), v => { probs[i] = v; recalc(); });
      });
    }
    function recalc() {
      const soft = probs.reduce((s, p) => s + p, 0) / probs.length;
      const hardPos = probs.filter(p => p >= 0.5).length, hardNeg = probs.length - hardPos;
      const softDec = soft >= 0.5 ? "POZYTYWNA (1)" : "NEGATYWNA (0)";
      const hardDec = hardPos > hardNeg ? "POZYTYWNA (1)" : hardPos < hardNeg ? "NEGATYWNA (0)" : "REMIS";
      out.innerHTML = "";
      out.append(
        metric("Soft: śr. P(poz)", fmtN(soft), soft * 100),
        metric("Soft → decyzja", softDec, null, soft >= 0.5 ? cssvar("--good") : cssvar("--bad")),
        metric("Hard: poz/neg", hardPos + " / " + hardNeg));
      const tie = Math.abs(soft - 0.5) < 1e-9 || hardPos === hardNeg;
      note.className = "note " + (tie ? "warn" : "good");
      note.innerHTML = `Soft Voting: średnia = ${fmtN(soft)} ${soft >= 0.5 ? "≥" : "<"} 0,5 → <b>${softDec}</b>. Hard Voting: ${hardPos} głosów „1” vs ${hardNeg} „0” → <b>${hardDec}</b>. ${tie ? "⚠️ To przypadek graniczny — rozstrzyga przyjęta konwencja (≥ 0,5 → pozytywna)." : "Soft uwzględnia <i>pewność</i> modeli, dlatego często bywa lepszy."}`;
    }
    build(); body.appendChild(out); body.appendChild(note); recalc();
    const reset = el("button", { class: "btn btn-ghost", style: "margin-top:12px" }, "↺ Przykład egzaminacyjny H");
    reset.addEventListener("click", () => { const d = [0.46, 0.61, 0.52, 0.37, 0.48, 0.01, 0.81, 0.74]; d.forEach((v, i) => probs[i] = v); build(); recalc(); });
    body.appendChild(reset);

    // bagging vs boosting
    const b2 = widget(wrap, "⚖️", "Bagging vs Boosting — porównanie",
      "Dwa filary metod zespołowych. Kliknij, by zobaczyć różnicę w sposobie uczenia i wpływie na bias/wariancję.");
    const tog = el("div", { class: "pill-row" });
    const panel = el("div", { class: "note info", style: "margin-top:6px" });
    const data = {
      Bagging: "🔀 <b>Równoległe</b>. Ten sam algorytm na różnych <b>losowych podpróbkach z powtórzeniami</b> (pasting = bez powtórzeń). Odpytywanie: dominanta / średnia. Głównie <b>redukuje wariancję</b> → leczy przeuczenie. Random Forest = bagging drzew + losowy podzbiór cech przy podziale. ~37% instancji zostaje jako OOB.",
      Boosting: "➡️ <b>Sekwencyjne</b>. Każdy kolejny model poprawia błędy poprzednich. AdaBoost: zwiększa wagi błędnych instancji. Gradient Boosting: uczy się na <b>resztach</b> (residuach). Głównie <b>redukuje obciążenie (bias)</b> → buduje silny model ze słabych, ale może przeuczać przy zbyt wielu estymatorach.",
      Stacking: "🧱 <b>Dwuetapowe</b>. Osobny model (blender / meta-model) uczy się, jak <b>najlepiej połączyć</b> predykcje modeli bazowych — zamiast prostego głosowania. Używa walidacji krzyżowej, by uniknąć przeuczenia."
    };
    Object.keys(data).forEach((k, i) => {
      const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, k);
      p.addEventListener("click", () => { tog.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); panel.innerHTML = data[k]; });
      tog.appendChild(p);
    });
    panel.innerHTML = data.Bagging;
    b2.appendChild(tog); b2.appendChild(panel);
  };

  /* =====================================================================
     04 — REDUKCJA WYMIARÓW
     ===================================================================== */
  UM["04-redukcja-wymiarow"] = function (wrap) {
    const evr = [0.42, 0.19, 0.12, 0.08, 0.06, 0.045, 0.03, 0.022, 0.015, 0.013];
    const body = widget(wrap, "📊", "PCA — ile składowych zachować?",
      "Każdy słupek to udział wariancji wyjaśnionej przez kolejną składową główną. Wybierz, ile zachować, i zobacz skumulowaną wariancję.");
    const cv = el("canvas", { width: 720, height: 280 });
    const wc = el("div", { class: "canvas-wrap" }); wc.appendChild(cv); body.appendChild(wc);
    const out = el("div", { class: "grid3", style: "margin-top:12px" }); body.appendChild(out);
    const note = el("div", { class: "note info" }); body.appendChild(note);
    let kComp = 3;
    slider(body, "Liczba zachowanych składowych (n_components)", 1, 10, 1, 3, v => v, v => { kComp = v; draw(); });
    function draw() {
      const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, pad = 36;
      ctx.clearRect(0, 0, W, H);
      const bw = (W - 2 * pad) / evr.length, maxv = evr[0];
      let cum = 0;
      // cumulative line points
      const cumPts = [];
      evr.forEach((v, i) => {
        cum += v;
        const x = pad + i * bw, h = v / maxv * (H - 2 * pad);
        ctx.fillStyle = i < kComp ? cssvar("--accent") : cssvar("--border-strong");
        ctx.fillRect(x + 6, H - pad - h, bw - 12, h);
        ctx.fillStyle = cssvar("--text-faint"); ctx.font = "11px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("PC" + (i + 1), x + bw / 2, H - pad + 14);
        cumPts.push([x + bw / 2, H - pad - cum * (H - 2 * pad)]);
      });
      // cumulative curve
      ctx.strokeStyle = cssvar("--accent-2"); ctx.lineWidth = 2; ctx.beginPath();
      cumPts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])); ctx.stroke();
      cumPts.forEach((p, i) => { ctx.fillStyle = i < kComp ? cssvar("--accent-2") : cssvar("--border-strong"); ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, 7); ctx.fill(); });
      ctx.textAlign = "left";
      const kept = evr.slice(0, kComp).reduce((s, v) => s + v, 0);
      out.innerHTML = "";
      out.append(metric("Zachowana wariancja", fmtN(kept * 100, 1) + "%", kept * 100),
        metric("Wymiary", kComp + " / " + evr.length),
        metric("Kompresja", fmtN((1 - kComp / evr.length) * 100, 0) + "%"));
      note.className = "note " + (kept >= 0.95 ? "good" : kept >= 0.8 ? "info" : "warn");
      note.innerHTML = kept >= 0.95
        ? `✅ Zachowujesz ${fmtN(kept * 100, 1)}% wariancji przy ${kComp} wymiarach. W scikit-learn ustawiłbyś <code>n_components=0.95</code>. Analogicznie MNIST: 784 → 154 wymiary = 95% wariancji.`
        : `Zachowujesz ${fmtN(kept * 100, 1)}% wariancji. Mniej wymiarów = szybsze uczenie i mniej pamięci, ale tracisz część sygnału — zawsze porównaj wynik z/bez redukcji.`;
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // curse of dimensionality
    const b2 = widget(wrap, "🌌", "Klątwa wymiarowości",
      "Im więcej wymiarów, tym „rzadsze” stają się dane — by równie gęsto pokryć przestrzeń, potrzeba wykładniczo więcej instancji.");
    const out2 = el("div", { class: "grid3" }); b2.appendChild(out2);
    const n2 = el("div", { class: "note info" }); b2.appendChild(n2);
    let dim = 2;
    slider(b2, "Liczba wymiarów (cech)", 1, 20, 1, 2, v => v, v => { dim = v; cd(); });
    function cd() {
      const perAxis = 10;
      const need = Math.pow(perAxis, dim);
      // distance to nearest neighbour in unit cube grows
      const frac = Math.pow(0.1, 1 / dim); // side of subcube holding 10% volume
      out2.innerHTML = "";
      out2.append(
        metric("Punktów dla gęstości 10/oś", need.toExponential(1)),
        metric("Bok kostki z 10% objętości", fmtN(frac, 2)),
        metric("Wymiary", dim));
      n2.className = "note " + (dim <= 3 ? "good" : dim <= 8 ? "info" : "warn");
      n2.innerHTML = `Aby pokryć przestrzeń tak gęsto jak siatka 10 punktów na oś, potrzeba <b>10^${dim} = ${need.toExponential(1)}</b> instancji. Dodatkowo, by zamknąć 10% objętości, kostka musi mieć bok aż <b>${fmtN(frac * 100, 0)}%</b> zakresu każdej cechy — czyli „lokalne” sąsiedztwo przestaje być lokalne. ${dim > 8 ? "To dlatego KNN i odległości słabną w wysokich wymiarach — i dlatego redukujemy wymiary." : ""}`;
    }
    cd();
  };

  /* =====================================================================
     05 — SIECI NEURONOWE I PYTORCH
     ===================================================================== */
  UM["05-sieci-neuronowe-i-pytorch"] = function (wrap) {
    // dense param calculator
    const body = widget(wrap, "🧮", "Kalkulator parametrów warstw gęstych",
      "Podaj architekturę (liczba neuronów w kolejnych warstwach). Wzór: params = wejście × n + n. To częste zadanie egzaminacyjne (Zadanie B).");
    const archIn = el("input", { type: "text", value: "8, 31, 19, 42, 35" });
    body.appendChild(el("div", { class: "field" }, "<label>Warstwy (pierwsza = wejście), oddzielone przecinkami</label>"));
    body.lastChild.appendChild(archIn);
    const tbl = el("div", { style: "overflow-x:auto;margin-top:12px" }); body.appendChild(tbl);
    const tot = el("div", { class: "metric", style: "margin-top:12px;max-width:260px" }); body.appendChild(tot);
    function calc() {
      const a = archIn.value.split(",").map(x => parseInt(x.trim())).filter(x => x > 0);
      let rows = `<table class="md" style="display:table;width:100%"><tr><th>Warstwa</th><th>we → n</th><th>wagi (we·n)</th><th>biasy (n)</th><th>parametry</th></tr>`;
      let sum = 0;
      for (let i = 1; i < a.length; i++) {
        const w = a[i - 1] * a[i], b = a[i], p = w + b; sum += p;
        rows += `<tr><td>${i}</td><td>${a[i - 1]} → ${a[i]}</td><td>${w}</td><td>${b}</td><td><b>${p}</b></td></tr>`;
      }
      rows += "</table>";
      tbl.innerHTML = a.length < 2 ? "<p style='color:var(--text-soft)'>Podaj co najmniej 2 warstwy.</p>" : rows;
      tot.innerHTML = `<div class="v">${sum.toLocaleString("pl")}</div><div class="k">parametry trenowalne razem</div>`;
    }
    archIn.addEventListener("input", calc); calc();

    // perceptron / forward pass playground
    const b2 = widget(wrap, "⚙️", "Neuron — przejście w przód (forward pass)",
      "Ustaw wejścia, wagi i bias jednego neuronu, wybierz funkcję aktywacji i zobacz, jak powstaje wynik z = Σxᵢwᵢ + b.");
    const N = 3; const xs = [0, 0, 1], ws = [0.65, 0.16, -0.77]; let bias = 0, act = "ReLU";
    const grid = el("div", { class: "grid2" }); b2.appendChild(grid);
    const xcol = el("div"), wcol = el("div");
    grid.append(xcol, wcol);
    xcol.appendChild(el("div", { class: "widget-label" }, "Wejścia xᵢ"));
    wcol.appendChild(el("div", { class: "widget-label" }, "Wagi wᵢ"));
    for (let i = 0; i < N; i++) {
      slider(xcol, "x" + (i + 1), -1, 1, 0.05, xs[i], fmtN, v => { xs[i] = v; fp(); });
      slider(wcol, "w" + (i + 1), -1, 1, 0.01, ws[i], fmtN, v => { ws[i] = v; fp(); });
    }
    slider(b2, "Bias b", -1, 1, 0.05, 0, fmtN, v => { bias = v; fp(); });
    const actRow = el("div", { class: "pill-row" });
    ["ReLU", "Sigmoid", "Tanh", "Liniowa"].forEach((a, i) => {
      const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, a);
      p.addEventListener("click", () => { actRow.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); act = a; fp(); });
      actRow.appendChild(p);
    });
    b2.appendChild(actRow);
    const fout = el("div", { class: "grid2", style: "margin-top:12px" }); b2.appendChild(fout);
    const fnote = el("div", { class: "note info" }); b2.appendChild(fnote);
    function applyAct(z) {
      if (act === "ReLU") return Math.max(0, z);
      if (act === "Sigmoid") return 1 / (1 + Math.exp(-z));
      if (act === "Tanh") return Math.tanh(z);
      return z;
    }
    function fp() {
      let z = bias; const terms = [];
      for (let i = 0; i < N; i++) { z += xs[i] * ws[i]; terms.push(`${fmtN(xs[i])}·${fmtN(ws[i])}`); }
      const y = applyAct(z);
      fout.innerHTML = "";
      fout.append(metric("z = Σxᵢwᵢ + b", fmtN(z, 3)), metric("wyjście φ(z)", fmtN(y, 3), null, cssvar("--accent")));
      fnote.className = "note info";
      fnote.innerHTML = `z = ${terms.join(" + ")} + ${fmtN(bias)} = <b>${fmtN(z, 3)}</b>, a po aktywacji <b>${act}</b> → φ(z) = <b>${fmtN(y, 3)}</b>. ${act === "ReLU" && z < 0 ? "ReLU obcina ujemne z do 0 — tu neuron „milczy”." : ""}`;
    }
    fp();
  };

  /* =====================================================================
     06 — UCZENIE SIECI
     ===================================================================== */
  UM["06-uczenie-sieci"] = function (wrap) {
    // activation plotter
    const body = widget(wrap, "📐", "Eksplorator funkcji aktywacji",
      "Wykres funkcji aktywacji wraz z pochodną (przerywana). Zwróć uwagę na nasycenie sigmoidu i „umieranie” ReLU dla z<0.");
    const cv = el("canvas", { width: 720, height: 320 });
    const wc = el("div", { class: "canvas-wrap" }); wc.appendChild(cv); body.appendChild(wc);
    const row = el("div", { class: "pill-row" }); body.appendChild(row);
    const note = el("div", { class: "note info" }); body.appendChild(note);
    let fn = "ReLU", alpha = 0.1;
    const alphaSlider = slider(body, "α (dla Leaky ReLU / ELU)", 0.01, 1, 0.01, 0.1, fmtN, v => { alpha = v; draw(); });
    const funcs = {
      Sigmoid: { f: z => 1 / (1 + Math.exp(-z)), d: z => { const s = 1 / (1 + Math.exp(-z)); return s * (1 - s); }, t: "Wynik w (0,1). <b>Nasyca się</b> dla |z| dużych → znikające gradienty. OK na wyjściu klasyfikacji binarnej." },
      Tanh: { f: z => Math.tanh(z), d: z => 1 - Math.tanh(z) ** 2, t: "Wynik w (−1,1), wycentrowana wokół 0. Też się nasyca, ale lepiej niż sigmoid." },
      ReLU: { f: z => Math.max(0, z), d: z => z > 0 ? 1 : 0, t: "Szybka, nie nasyca się dla z>0. <b>Wada — umierające neurony</b>: dla z<0 wyjście i gradient = 0." },
      "Leaky ReLU": { f: z => Math.max(alpha * z, z), d: z => z > 0 ? 1 : alpha, t: "Mała „nieszczelność” α dla z<0 → neuron nie umiera (gradient nigdy nie zeruje się całkowicie)." },
      ELU: { f: z => z >= 0 ? z : alpha * (Math.exp(z) - 1), d: z => z >= 0 ? 1 : alpha * Math.exp(z), t: "Gładka dla z<0, pomaga gradientom. Wolniejsza obliczeniowo (eksponenta)." }
    };
    Object.keys(funcs).forEach((k, i) => {
      const p = el("span", { class: "pill" + (k === "ReLU" ? " active" : "") }, k);
      p.addEventListener("click", () => { row.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); fn = k; draw(); });
      row.appendChild(p);
    });
    function draw() {
      const o = funcs[fn], ctx = cv.getContext("2d"), W = cv.width, H = cv.height, pad = 30;
      ctx.clearRect(0, 0, W, H);
      const xR = 5, yR = 2.2;
      const X = x => W / 2 + x / xR * (W / 2 - pad), Y = y => H / 2 - y / yR * (H / 2 - pad);
      ctx.strokeStyle = cssvar("--border-strong"); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), H); ctx.stroke();
      function plot(g, color, dash) {
        ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let i = 0; i <= 400; i++) { const x = -xR + 2 * xR * i / 400; const y = g(x); i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y)); }
        ctx.stroke(); ctx.setLineDash([]);
      }
      plot(o.d, cssvar("--text-faint"), [5, 4]);
      plot(o.f, cssvar("--accent"));
      ctx.fillStyle = cssvar("--text-faint"); ctx.font = "12px sans-serif";
      ctx.fillText("— funkcja", 14, 20); ctx.fillText("-- pochodna (gradient)", 14, 38);
      alphaSlider.parentElement.style.display = (fn === "Leaky ReLU" || fn === "ELU") ? "" : "none";
      note.innerHTML = "<b>" + fn + ":</b> " + o.t;
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // LR scheduler
    const b2 = widget(wrap, "📉", "Harmonogram kroku uczenia (LR scheduler)",
      "Zobacz, jak różne harmonogramy zmieniają learning rate w trakcie treningu. Maleją, by na początku szybko schodzić, a na końcu precyzyjnie dostrajać.");
    const cv2 = el("canvas", { width: 720, height: 280 });
    const wc2 = el("div", { class: "canvas-wrap" }); wc2.appendChild(cv2); b2.appendChild(wc2);
    const row2 = el("div", { class: "pill-row" }); b2.appendChild(row2);
    const n2 = el("div", { class: "note info" }); b2.appendChild(n2);
    let sched = "Wykładniczy", gamma = 0.95;
    const gs = slider(b2, "Parametr (gamma / współczynnik)", 0.8, 0.99, 0.01, 0.95, fmtN, v => { gamma = v; draw2(); });
    const sd = {
      "Wykładniczy": { f: (t, T) => Math.pow(gamma, t), t: "ExponentialLR: po każdej epoce LR ×= gamma (nieco < 1). Płynny, geometryczny spadek." },
      "Cosinusowy": { f: (t, T) => 0.5 * (1 + Math.cos(t / T * Math.PI)), t: "Cosine annealing: LR utrzymuje się wysoko przez większość treningu, potem łagodnie opada wg cosinusa." },
      "Schodkowy": { f: (t, T) => Math.pow(0.5, Math.floor(t / (T / 4))), t: "StepLR: co kilka epok LR spada skokowo (np. ×0,5). Proste i skuteczne." },
      "Warmup + spadek": { f: (t, T) => t < T * 0.15 ? t / (T * 0.15) : Math.max(0, 1 - (t - T * 0.15) / (T * 0.85)), t: "Miękki start (warmup): najpierw LR rośnie od małej wartości (chroni przed rozjechaniem na starcie), potem maleje." }
    };
    Object.keys(sd).forEach((k, i) => {
      const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, k);
      p.addEventListener("click", () => { row2.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); sched = k; draw2(); });
      row2.appendChild(p);
    });
    function draw2() {
      const ctx = cv2.getContext("2d"), W = cv2.width, H = cv2.height, pad = 34, T = 100;
      ctx.clearRect(0, 0, W, H);
      const X = t => pad + t / T * (W - 2 * pad), Y = v => H - pad - v * (H - 2 * pad);
      ctx.strokeStyle = cssvar("--border-strong"); ctx.beginPath(); ctx.moveTo(pad, pad); ctx.lineTo(pad, H - pad); ctx.lineTo(W - pad, H - pad); ctx.stroke();
      ctx.fillStyle = cssvar("--text-faint"); ctx.font = "12px sans-serif"; ctx.fillText("LR", 8, pad); ctx.fillText("epoki →", W - 70, H - pad + 18);
      ctx.strokeStyle = cssvar("--accent"); ctx.lineWidth = 2.5; ctx.beginPath();
      for (let t = 0; t <= T; t++) { const v = sd[sched].f(t, T); t === 0 ? ctx.moveTo(X(t), Y(v)) : ctx.lineTo(X(t), Y(v)); }
      ctx.stroke();
      gs.parentElement.style.display = sched === "Wykładniczy" ? "" : "none";
      n2.innerHTML = "<b>" + sched + ":</b> " + sd[sched].t;
    }
    draw2();
    new MutationObserver(draw2).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  };

  /* =====================================================================
     07 — SIECI KONWOLUCYJNE
     ===================================================================== */
  UM["07-sieci-konwolucyjne"] = function (wrap) {
    // output size calc
    const body = widget(wrap, "📏", "Kalkulator rozmiaru wyjścia konwolucji",
      "Podaj wejście, filtr, krok i padding. VALID: ⌊(W−F)/S⌋+1. SAME: ⌈W/S⌉. Liczba map cech = liczba filtrów (Zadanie F).");
    const g = el("div", { class: "grid4" });
    const fW = numField("Wejście W", 1024, { min: 1 }), fF = numField("Filtr F", 5, { min: 1 }), fS = numField("Krok S", 2, { min: 1 }), fN = numField("Liczba filtrów", 64, { min: 1 });
    g.append(fW.wrap, fF.wrap, fS.wrap, fN.wrap); body.appendChild(g);
    const pr = el("div", { class: "pill-row", style: "margin-top:10px" }); body.appendChild(pr);
    let pad = "VALID";
    ["VALID", "SAME"].forEach((p, i) => { const x = el("span", { class: "pill" + (i === 0 ? " active" : "") }, "padding " + p); x.addEventListener("click", () => { pr.querySelectorAll(".pill").forEach(y => y.classList.remove("active")); x.classList.add("active"); pad = p; calc(); }); pr.appendChild(x); });
    const out = el("div", { class: "grid3", style: "margin-top:12px" }); body.appendChild(out);
    const note = el("div", { class: "note info" }); body.appendChild(note);
    function calc() {
      const W = +fW.input.value, F = +fF.input.value, S = +fS.input.value, Nf = +fN.input.value;
      let o, formula;
      if (pad === "VALID") { o = Math.floor((W - F) / S) + 1; formula = `⌊(${W}−${F})/${S}⌋ + 1 = ⌊${W - F}/${S}⌋ + 1 = ${Math.floor((W - F) / S)} + 1 = ${o}`; }
      else { o = Math.ceil(W / S); formula = `⌈${W}/${S}⌉ = ${o}` + (S === 1 ? " (przy S=1 rozmiar się nie zmienia)" : ""); }
      out.innerHTML = "";
      out.append(metric("Rozmiar wyjścia (1 wymiar)", o > 0 ? o : "—"), metric("Mapy cech", Nf), metric("Kształt (kwadratowy obraz)", o > 0 ? `${o}×${o}×${Nf}` : "—"));
      note.className = "note " + (o > 0 ? "good" : "bad");
      note.innerHTML = o > 0 ? `Obliczenie: <b>${formula}</b>. Wyjście to <b>${o}×${o}×${Nf}</b> — czyli ${Nf} map cech o rozmiarze ${o}×${o}.` : "Filtr większy niż wejście — brak wyjścia. Zmniejsz F lub dodaj padding.";
    }
    [fW, fF, fS, fN].forEach(f => f.input.addEventListener("input", calc)); calc();

    // convolution demo
    const b2 = widget(wrap, "🔲", "Demo konwolucji 2D",
      "Kliknij piksele obrazu (0/1), wybierz filtr i zobacz mapę cech na żywo. Padding SAME, stride 1, brzegi = 0 (Zadanie E).");
    let img = [[0, 1, 0, 1, 0], [1, 0, 0, 0, 1], [1, 0, 1, 0, 1], [1, 1, 0, 1, 0], [0, 1, 0, 0, 0]];
    const filters = {
      "Poziomy [1,1,1]": [[0, 0, 0], [1, 1, 1], [0, 0, 0]],
      "Pionowy": [[0, 1, 0], [0, 1, 0], [0, 1, 0]],
      "Krawędzie": [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]],
      "Wyostrzenie": [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]
    };
    let curFilter = "Poziomy [1,1,1]";
    const fr = el("div", { class: "pill-row" }); b2.appendChild(fr);
    Object.keys(filters).forEach((k, i) => { const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, k); p.addEventListener("click", () => { fr.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); curFilter = k; render(); }); fr.appendChild(p); });
    const cols = el("div", { style: "display:flex;gap:24px;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:10px" }); b2.appendChild(cols);
    function gridEl(mat, editable, title) {
      const box = el("div", { style: "text-align:center" });
      box.appendChild(el("div", { class: "widget-label", style: "justify-content:center;margin-bottom:6px" }, title));
      const tb = el("div", { style: `display:grid;grid-template-columns:repeat(${mat[0].length},36px);gap:3px` });
      const vals = mat.flat(), mn = Math.min(...vals), mx = Math.max(...vals);
      mat.forEach((rrow, i) => rrow.forEach((v, j) => {
        const norm = mx === mn ? 0.5 : (v - mn) / (mx - mn);
        const cell = el("div", { style: `width:36px;height:36px;display:grid;place-items:center;border-radius:7px;font-weight:700;font-size:.8rem;cursor:${editable ? "pointer" : "default"};background:color-mix(in srgb, var(--accent) ${norm * 70}%, var(--bg-soft));color:${norm > 0.5 ? "#fff" : "var(--text)"}` }, v);
        if (editable) cell.addEventListener("click", () => { img[i][j] = img[i][j] ? 0 : 1; render(); });
        tb.appendChild(cell);
      }));
      box.appendChild(tb); return box;
    }
    function convolve() {
      const F = filters[curFilter], n = img.length, out = [];
      for (let i = 0; i < n; i++) { out.push([]); for (let j = 0; j < n; j++) { let s = 0; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const ii = i + u, jj = j + v; const px = (ii >= 0 && ii < n && jj >= 0 && jj < n) ? img[ii][jj] : 0; s += px * F[u + 1][v + 1]; } out[i].push(s); } }
      return out;
    }
    function render() {
      cols.innerHTML = "";
      cols.append(gridEl(img, true, "Obraz (kliknij)"), el("div", { style: "font-size:1.6rem;color:var(--accent)" }, "✱"), gridEl(filters[curFilter], false, "Filtr"), el("div", { style: "font-size:1.6rem;color:var(--accent)" }, "="), gridEl(convolve(), false, "Mapa cech"));
    }
    render();

    // IoU
    const b3 = widget(wrap, "🎯", "Intersection over Union (IoU)",
      "Metryka jakości ramki (bounding box). IoU = pole przecięcia / pole sumy. Przesuwaj ramkę przewidzianą, by zbliżyć ją do właściwej.");
    const cv3 = el("canvas", { width: 460, height: 300 });
    const wc3 = el("div", { class: "canvas-wrap", style: "max-width:480px;margin:0 auto" }); wc3.appendChild(cv3); b3.appendChild(wc3);
    const om = el("div", { class: "grid3", style: "margin-top:12px" }); b3.appendChild(om);
    const nn = el("div", { class: "note info" }); b3.appendChild(nn);
    let bx = 200, by = 120, bw = 140, bh = 110;
    const gt = [120, 90, 150, 120];
    slider(b3, "Pozycja X ramki", 20, 320, 1, 200, v => v, v => { bx = v; iou(); });
    slider(b3, "Pozycja Y ramki", 20, 200, 1, 120, v => v, v => { by = v; iou(); });
    slider(b3, "Szerokość ramki", 40, 200, 1, 140, v => v, v => { bw = v; iou(); });
    slider(b3, "Wysokość ramki", 40, 160, 1, 110, v => v, v => { bh = v; iou(); });
    function iou() {
      const ctx = cv3.getContext("2d"), W = cv3.width, H = cv3.height;
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = cssvar("--bg"); ctx.fillRect(0, 0, W, H);
      const ix1 = Math.max(gt[0], bx), iy1 = Math.max(gt[1], by), ix2 = Math.min(gt[0] + gt[2], bx + bw), iy2 = Math.min(gt[1] + gt[3], by + bh);
      const iw = Math.max(0, ix2 - ix1), ih = Math.max(0, iy2 - iy1), inter = iw * ih;
      const uni = gt[2] * gt[3] + bw * bh - inter;
      const v = uni ? inter / uni : 0;
      if (inter > 0) { ctx.fillStyle = cssvar("--accent-soft"); ctx.fillRect(ix1, iy1, iw, ih); }
      ctx.lineWidth = 2.5; ctx.strokeStyle = cssvar("--good"); ctx.strokeRect(gt[0], gt[1], gt[2], gt[3]);
      ctx.strokeStyle = cssvar("--accent"); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = cssvar("--good"); ctx.font = "12px sans-serif"; ctx.fillText("właściwa", gt[0], gt[1] - 5);
      ctx.fillStyle = cssvar("--accent"); ctx.fillText("przewidziana", bx, by - 5);
      om.innerHTML = "";
      om.append(metric("IoU", fmtN(v, 3), v * 100), metric("Przecięcie", inter.toFixed(0)), metric("Suma (union)", uni.toFixed(0)));
      nn.className = "note " + (v >= 0.7 ? "good" : v >= 0.4 ? "info" : "warn");
      nn.innerHTML = `IoU = ${inter.toFixed(0)} / ${uni.toFixed(0)} = <b>${fmtN(v, 3)}</b>. ${v >= 0.7 ? "Bardzo dobre nałożenie (zwykle próg detekcji 0,5–0,7)." : v >= 0.5 ? "Akceptowalne — typowy próg to 0,5." : "Słabe nałożenie — IoU=1 oznacza idealne pokrycie."}`;
    }
    iou();
    new MutationObserver(() => { iou(); render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  };

  /* =====================================================================
     08 — SIECI REKURENCYJNE
     ===================================================================== */
  UM["08-sieci-rekurencyjne"] = function (wrap) {
    // RNN params
    const body = widget(wrap, "🧮", "Kalkulator parametrów SimpleRNN",
      "params = n_h·n_x + n_h·n_h + n_h (wagi wejścia + wagi stanu + biasy). Liczba kroków czasowych NIE wpływa — wagi są współdzielone (Zadanie I).");
    const g = el("div", { class: "grid2" });
    const fH = numField("Neurony n_h", 7, { min: 1 }), fX = numField("Cechy wejścia n_x", 4, { min: 1 });
    g.append(fH.wrap, fX.wrap); body.appendChild(g);
    const out = el("div", { class: "grid4", style: "margin-top:12px" }); body.appendChild(out);
    const note = el("div", { class: "note info" }); body.appendChild(note);
    function calc() {
      const h = +fH.input.value, x = +fX.input.value;
      const wi = h * x, wh = h * h, b = h, tot = wi + wh + b;
      out.innerHTML = "";
      out.append(metric("Wagi wejścia", wi), metric("Wagi stanu", wh), metric("Biasy", b), metric("Razem", tot, null, cssvar("--accent")));
      note.innerHTML = `params = ${h}·${x} + ${h}·${h} + ${h} = ${wi} + ${wh} + ${b} = <b>${tot}</b>.`;
    }
    [fH, fX].forEach(f => f.input.addEventListener("input", calc)); calc();

    // seq types
    const b2 = widget(wrap, "🔀", "Cztery schematy wykorzystania RNN",
      "Kliknij typ, by zobaczyć przepływ wejście → wyjście i przykład zastosowania.");
    const types = {
      "sequence-to-sequence": { d: "Sekwencja → sekwencja. Na każdym kroku przewiduje następny element.", ex: "Predykcja szeregu czasowego (giełda).", diag: "▮▮▮▮ → ▮▮▮▮" },
      "sequence-to-vector": { d: "Sekwencja → jeden wektor. Czyta całą sekwencję i zwraca jedną reprezentację.", ex: "Analiza sentymentu (cała recenzja → ocena).", diag: "▮▮▮▮ → ▮" },
      "vector-to-sequence": { d: "Jeden wektor → sekwencja. Z jednego wejścia generuje całą sekwencję.", ex: "Opis obrazu słowami (obraz → zdanie).", diag: "▮ → ▮▮▮▮" },
      "encoder-decoder": { d: "Sekwencja → wektor → sekwencja. Najpierw „czyta” całość (encoder), potem generuje (decoder).", ex: "Tłumaczenie maszynowe — bo kolejność słów w językach się różni.", diag: "▮▮▮▮ → ◆ → ▮▮▮▮" }
    };
    const tr = el("div", { class: "pill-row" }); b2.appendChild(tr);
    const panel = el("div", { class: "note info", style: "margin-top:8px" }); b2.appendChild(panel);
    Object.keys(types).forEach((k, i) => { const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, k); p.addEventListener("click", () => { tr.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); show(k); }); tr.appendChild(p); });
    function show(k) { const t = types[k]; panel.innerHTML = `<div style="font-size:1.5rem;letter-spacing:3px;margin-bottom:8px;color:var(--accent)">${t.diag}</div><b>${k}</b> — ${t.d}<br><span style="color:var(--text-soft)">Przykład: ${t.ex}</span>`; }
    show("sequence-to-sequence");

    // windowing
    const b3 = widget(wrap, "🪟", "Okna danych dla szeregów czasowych",
      "Długi szereg dzielimy na okna o stałej długości. Każde okno to wejście, a kolejna wartość po oknie — etykieta (cel).");
    const cv = el("canvas", { width: 720, height: 220 });
    const wc = el("div", { class: "canvas-wrap" }); wc.appendChild(cv); b3.appendChild(wc);
    const n3 = el("div", { class: "note info" }); b3.appendChild(n3);
    let winLen = 4;
    const series = [3, 5, 4, 6, 8, 7, 9, 11, 10, 12, 14, 13];
    slider(b3, "Długość okna (window_length)", 2, 7, 1, 4, v => v, v => { winLen = v; draw(); });
    let winStart = 0;
    slider(b3, "Które okno (przesuwanie)", 0, 1, 1, 0, v => v, v => { winStart = v; draw(); });
    function draw() {
      const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, pad = 30;
      ctx.clearRect(0, 0, W, H);
      const n = series.length, bw = (W - 2 * pad) / n, mx = Math.max(...series);
      const maxStart = n - winLen - 1;
      const s = Math.min(winStart * maxStart, maxStart);
      const sFloor = Math.max(0, Math.round(s));
      series.forEach((v, i) => {
        const x = pad + i * bw, h = v / mx * (H - 2 * pad - 20);
        let col = cssvar("--border-strong");
        if (i >= sFloor && i < sFloor + winLen) col = cssvar("--accent");
        else if (i === sFloor + winLen) col = cssvar("--good");
        ctx.fillStyle = col; ctx.fillRect(x + 4, H - pad - h, bw - 8, h);
        ctx.fillStyle = cssvar("--text-faint"); ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(v, x + bw / 2, H - pad + 14);
      });
      ctx.textAlign = "left";
      n3.innerHTML = `<span style="color:var(--accent)">■</span> okno wejściowe (${winLen} wartości) → <span style="color:var(--good)">■</span> etykieta (następna wartość). Liczba możliwych okien = len(series) − window_length = ${series.length} − ${winLen} = <b>${series.length - winLen}</b>.`;
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  };

  /* =====================================================================
     09 — PRZETWARZANIE TEKSTU
     ===================================================================== */
  UM["09-przetwarzanie-tekstu"] = function (wrap) {
    // temperature sampling
    const body = widget(wrap, "🌡️", "Temperatura przy generowaniu tekstu",
      "Logity dzielimy przez temperaturę, potem softmax. Wyższa temperatura = bardziej płaski rozkład (kreatywniej/chaotycznie), niższa = zachowawczo.");
    const tokens = ["kot", "pies", "dom", "samochód", "szybko", "zielony", "!", "the"];
    const logits = [3.2, 2.4, 1.8, 1.1, 0.6, 0.2, -0.4, -1.0];
    const cv = el("canvas", { width: 720, height: 280 });
    const wc = el("div", { class: "canvas-wrap" }); wc.appendChild(cv); body.appendChild(wc);
    const note = el("div", { class: "note info" }); body.appendChild(note);
    let temp = 1.0;
    slider(body, "Temperatura", 0.1, 2.5, 0.05, 1.0, fmtN, v => { temp = v; draw(); });
    function softmax(arr, T) { const m = Math.max(...arr); const ex = arr.map(x => Math.exp((x - m) / T)); const s = ex.reduce((a, b) => a + b, 0); return ex.map(e => e / s); }
    function draw() {
      const probs = softmax(logits, temp);
      const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, pad = 36;
      ctx.clearRect(0, 0, W, H);
      const bw = (W - 2 * pad) / tokens.length, mx = Math.max(...probs);
      probs.forEach((p, i) => {
        const x = pad + i * bw, h = p / Math.max(mx, 0.001) * (H - 2 * pad - 24);
        ctx.fillStyle = i === 0 ? cssvar("--accent") : cssvar("--accent-2");
        ctx.globalAlpha = i === 0 ? 1 : 0.65; ctx.fillRect(x + 6, H - pad - h, bw - 12, h); ctx.globalAlpha = 1;
        ctx.fillStyle = cssvar("--text-soft"); ctx.font = "11px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(tokens[i], x + bw / 2, H - pad + 14);
        ctx.fillStyle = cssvar("--text-faint"); ctx.fillText(fmtN(p * 100, 0) + "%", x + bw / 2, H - pad - h - 6);
      });
      ctx.textAlign = "left";
      const top = probs[0];
      note.className = "note " + (temp < 0.5 ? "info" : temp > 1.6 ? "warn" : "good");
      note.innerHTML = temp < 0.5
        ? `Niska temperatura (${fmtN(temp)}): rozkład bardzo „spiczasty”, token „${tokens[0]}” dostaje ${fmtN(top * 100, 0)}%. Blisko <b>greedy decoding</b> — przewidywalnie, ale grozi powtórzeniami.`
        : temp > 1.6
          ? `Wysoka temperatura (${fmtN(temp)}): rozkład spłaszczony, nawet mało prawdopodobne tokeny mają szansę — kreatywnie, ale chaotycznie.`
          : `Temperatura ${fmtN(temp)}: zrównoważony rozkład. Token „${tokens[0]}” ma ${fmtN(top * 100, 0)}%. Sampling losuje wg tych prawdopodobieństw (torch.multinomial).`;
    }
    draw();
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // tokenization
    const b2 = widget(wrap, "✂️", "Tokenizacja — trzy poziomy",
      "Wpisz tekst i zobacz, jak rozkłada się na tokeny przy podejściu znakowym, słownym i subword (podsłowa).");
    const inp = el("input", { type: "text", value: "najszybszy kot" });
    b2.appendChild(el("div", { class: "field" }, "<label>Tekst</label>")); b2.lastChild.appendChild(inp);
    const tr = el("div", { class: "pill-row", style: "margin-top:10px" }); b2.appendChild(tr);
    let mode = "Subword";
    ["Znak po znaku", "Słowa", "Subword"].forEach((m, i) => { const p = el("span", { class: "pill" + (m === "Subword" ? " active" : "") }, m); p.addEventListener("click", () => { tr.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); mode = m; tok(); }); tr.appendChild(p); });
    const tout = el("div", { class: "tag-flow", style: "margin-top:12px" }); b2.appendChild(tout);
    const tn = el("div", { class: "note info" }); b2.appendChild(tn);
    // tiny illustrative subword dictionary
    const suffixes = ["est", "szy", "ość", "owy", "ing", "ła", "ać"];
    const prefixes = ["naj", "nie", "prze", "pod"];
    function subword(word) {
      let parts = [], w = word;
      for (const p of prefixes) if (w.startsWith(p) && w.length > p.length + 1) { parts.push(p); w = w.slice(p.length); break; }
      let suf = "";
      for (const s of suffixes) if (w.endsWith(s) && w.length > s.length + 1) { suf = s; w = w.slice(0, -s.length); break; }
      parts.push(w); if (suf) parts.push(suf);
      return parts;
    }
    function tok() {
      const text = inp.value || "";
      let toks = [];
      if (mode === "Znak po znaku") toks = [...text].map(c => c === " " ? "␣" : c);
      else if (mode === "Słowa") toks = text.split(/\s+/).filter(Boolean);
      else { text.split(/\s+/).filter(Boolean).forEach(w => { subword(w).forEach((p, i) => toks.push((i > 0 ? "##" : "") + p)); }); }
      tout.innerHTML = "";
      toks.forEach(t => tout.appendChild(el("span", { class: "chip", style: "font-size:.82rem;padding:5px 11px" }, t)));
      tn.innerHTML = `Liczba tokenów: <b>${toks.length}</b>. ${mode === "Subword" ? "Model nie musiał widzieć „najszybszy” — zna „naj” + rdzeń + „szy”. <code>##</code> oznacza kontynuację słowa (jak w WordPiece)." : mode === "Słowa" ? "Duży słownik; problem z rzadkimi/nieznanymi słowami (token &lt;unk&gt;)." : "Proste, ale pojedyncze znaki niewiele znaczą semantycznie."}`;
    }
    inp.addEventListener("input", tok); tok();
  };

  /* =====================================================================
     10 — TRANSFORMERY
     ===================================================================== */
  UM["10-transformery"] = function (wrap) {
    // attention heatmap
    const body = widget(wrap, "🔥", "Macierz uwagi — softmax i maska przyczynowa",
      "Każdy wiersz to zapytanie (query), kolumna to klucz (key). Edytuj surowe oceny podobieństwa QKᵀ; softmax (po wierszu) zamienia je w wagi uwagi. Włącz maskę, by zobaczyć dekoder, który „nie widzi przyszłości”.");
    const words = ["I", "like", "my", "cat"];
    const n = words.length;
    let scores = [[3, 1, 0, 1], [1, 3, 1, 2], [0, 1, 3, 1], [1, 2, 1, 3]];
    let causal = false, scale = 1;
    const wrapG = el("div", { style: "overflow-x:auto" }); body.appendChild(wrapG);
    const ctrlRow = el("div", { class: "pill-row" }); body.appendChild(ctrlRow);
    const maskPill = el("span", { class: "pill" }, "🔒 Maska przyczynowa (decoder)");
    maskPill.addEventListener("click", () => { causal = !causal; maskPill.classList.toggle("active", causal); render(); });
    ctrlRow.appendChild(maskPill);
    slider(body, "Skala 1/√dₖ (większa skala = ostrzejszy softmax)", 0.3, 3, 0.1, 1, fmtN, v => { scale = v; render(); });
    const note = el("div", { class: "note info" }); body.appendChild(note);
    function softmaxRow(arr) { const m = Math.max(...arr.filter(x => x > -1e8)); const ex = arr.map(x => x <= -1e8 ? 0 : Math.exp((x - m) * scale)); const s = ex.reduce((a, b) => a + b, 0) || 1; return ex.map(e => e / s); }
    function render() {
      const tb = el("table", { style: "border-collapse:separate;border-spacing:4px;margin:6px auto" });
      const head = el("tr"); head.appendChild(el("td", { style: "width:60px" }, "<span style='color:var(--text-faint);font-size:.75rem'>Q＼K</span>"));
      words.forEach(w => head.appendChild(el("td", { style: "text-align:center;font-weight:700;font-size:.82rem;color:var(--text-soft)" }, w)));
      tb.appendChild(head);
      for (let i = 0; i < n; i++) {
        const tr = el("tr");
        tr.appendChild(el("td", { style: "font-weight:700;font-size:.82rem;color:var(--text-soft)" }, words[i]));
        const masked = scores[i].map((v, j) => causal && j > i ? -1e9 : v);
        const probs = softmaxRow(masked);
        for (let j = 0; j < n; j++) {
          const isMasked = causal && j > i;
          const p = probs[j];
          const cell = el("td", { style: `width:64px;height:48px;border-radius:8px;text-align:center;vertical-align:middle;font-weight:700;font-size:.85rem;background:${isMasked ? "var(--bg-soft)" : `color-mix(in srgb, var(--accent) ${p * 90}%, var(--bg-soft))`};color:${p > 0.5 && !isMasked ? "#fff" : "var(--text)"}` });
          if (isMasked) cell.innerHTML = "—";
          else {
            const num = el("input", { type: "number", value: scores[i][j], style: "width:34px;background:transparent;border:none;color:inherit;font-weight:700;text-align:center;padding:0;font-size:.8rem" });
            num.addEventListener("input", () => { scores[i][j] = +num.value || 0; render(); });
            cell.appendChild(num);
            cell.appendChild(el("div", { style: "font-size:.68rem;opacity:.8" }, fmtN(p * 100, 0) + "%"));
          }
          tr.appendChild(cell);
        }
        tb.appendChild(tr);
      }
      wrapG.innerHTML = ""; wrapG.appendChild(tb);
      note.innerHTML = causal
        ? "🔒 <b>Masked attention (decoder):</b> pozycje „przyszłe” (powyżej przekątnej) dostają −∞ przed softmaxem → waga 0. Dzięki temu dekoder nie „podgląda” odpowiedzi."
        : "Każdy wiersz sumuje się do 100%. To <b>self-attention</b>: token aktualizuje swoją reprezentację, patrząc na wszystkie tokeny zdania. Większe oceny QKᵀ → większa uwaga.";
    }
    render();
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // model timeline
    const b2 = widget(wrap, "🕰️", "Ewolucja modeli: encoder-only vs decoder-only",
      "Kliknij model, by zobaczyć jego rolę. BERT (sam enkoder) → analiza języka; GPT (sam dekoder) → generowanie.");
    const ms = {
      "BERT (2018)": "🔵 <b>Encoder-only</b>. Bidirectional Encoder Representations from Transformers. Świetny do <b>analizy</b>: klasyfikacja zdań, NER, odpowiadanie na pytania. Pretraining: MLM (maskowanie ~15% tokenów) + NSP. base: 12 bloków, 12 głów, 768 wym.",
      "GPT-1 (2018)": "🟢 <b>Decoder-only</b>. Generative Pre-Training, przewiduje kolejny token → <b>generowanie</b>. 12 warstw dekodera, 117 mln parametrów, fine-tuning do wielu zadań.",
      "GPT-2 (2019)": "🟢 Do 1,5 mld parametrów, trenowany na WebText. <b>Zero-shot</b>: radzi sobie bez fine-tuningu (np. streszcza po „TL;DR”).",
      "GPT-3 (2020)": "🟢 ~40+ mld parametrów, 570 GB danych. Mocne <b>few-shot / one-shot</b>: uczy się z kilku przykładów podanych w samym prompcie.",
      "ChatGPT (2022)": "💬 Na GPT-3.5-turbo. Wymaga <b>fine-tuningu konwersacyjnego</b>: SFT + RLHF/DPO, bo sam model językowy tylko przewiduje token, nie umie prowadzić rozmowy ani odmawiać."
    };
    const tr = el("div", { class: "pill-row" }); b2.appendChild(tr);
    const panel = el("div", { class: "note info", style: "margin-top:8px" }); b2.appendChild(panel);
    Object.keys(ms).forEach((k, i) => { const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, k); p.addEventListener("click", () => { tr.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); panel.innerHTML = ms[k]; }); tr.appendChild(p); });
    panel.innerHTML = ms["BERT (2018)"];
  };

  /* =====================================================================
     11 — ZADANIA / QUIZ
     ===================================================================== */
  UM["11-zadania-przykladowe"] = function (wrap) {
    const quiz = [
      { q: "Klasyfikator „5/nie-5”, gdzie „5” to 10% danych, zawsze mówi „nie-5”. Jaka jest jego dokładność i czy jest użyteczny?", o: ["90% i bezużyteczny — accuracy myli przy niezbalansowaniu", "10% i dobry", "50% i przeciętny", "Nie da się policzyć"], a: 0, e: "Skoro 90% to „nie-5”, model trafia w 90% — ale czułość = 0. To sztandarowa pułapka accuracy." },
      { q: "Wzrost złożoności modelu powoduje:", o: ["↑ obciążenie, ↓ wariancja", "↑ wariancja, ↓ obciążenie", "spadek obu", "wzrost obu"], a: 1, e: "Bardziej złożony model = mniejszy bias, ale większa wariancja (ryzyko przeuczenia)." },
      { q: "Który model jest NIEPARAMETRYCZNY?", o: ["Regresja liniowa", "Regresja logistyczna", "KNN", "Sieć neuronowa"], a: 2, e: "KNN trzyma cały zbiór uczący — liczba „parametrów” rośnie z danymi. Drzewa też są nieparametryczne." },
      { q: "W SVM zmniejszenie hiperparametru C oznacza:", o: ["silniejszą regularyzację (szersza ulica)", "słabszą regularyzację", "brak wpływu", "twardy margines"], a: 0, e: "Mniejsze C = większa tolerancja naruszeń = silniejsza regularyzacja. Przy przeuczeniu zmniejsz C." },
      { q: "Soft Voting łączy modele przez:", o: ["dominantę etykiet", "uśrednienie prawdopodobieństw", "meta-model", "losowanie"], a: 1, e: "Soft = średnia prawdopodobieństw (uwzględnia pewność). Hard = dominanta etykiet. Stacking = meta-model." },
      { q: "Bagging głównie redukuje, a boosting głównie redukuje:", o: ["wariancję / obciążenie", "obciążenie / wariancję", "oba wariancję", "oba obciążenie"], a: 0, e: "Bagging/RF uśredniają → redukcja wariancji. Boosting kolejno poprawia błędy → redukcja obciążenia." },
      { q: "PCA z n_components=0.95 oznacza:", o: ["95 składowych", "tyle składowych, by zachować 95% wariancji", "95% instancji", "redukcję o 95%"], a: 1, e: "Ułamek < 1 to docelowy procent zachowanej wariancji. Dla MNIST to ~154 z 784 wymiarów." },
      { q: "Warstwa gęsta 8→31 ma ile parametrów trenowalnych?", o: ["248", "279", "39", "256"], a: 1, e: "8·31 (wagi) + 31 (biasy) = 248 + 31 = 279." },
      { q: "Co wprowadza nieliniowość w sieci neuronowej?", o: ["bias", "funkcja aktywacji", "liczba warstw", "learning rate"], a: 1, e: "Bez funkcji aktywacji cała sieć (nawet głęboka) sprowadza się do jednej funkcji liniowej." },
      { q: "Główna wada ReLU to:", o: ["nasycanie dla dużych z", "umierające neurony (z<0 → 0)", "wolne obliczenia", "wynik tylko w (0,1)"], a: 1, e: "Dla zawsze ujemnej sumy ważonej ReLU daje 0 i przestaje się uczyć. Leaky ReLU temu zapobiega." },
      { q: "Conv: wejście 1024, filtr 5, stride 2, padding VALID. Rozmiar wyjścia?", o: ["512", "510", "509", "1024"], a: 1, e: "⌊(1024−5)/2⌋+1 = ⌊1019/2⌋+1 = 509+1 = 510." },
      { q: "Liczba kroków czasowych w SimpleRNN wpływa na liczbę parametrów?", o: ["tak, rośnie liniowo", "nie — wagi są współdzielone w czasie", "tak, kwadratowo", "tylko dla LSTM"], a: 1, e: "params = n_h·n_x + n_h·n_h + n_h. Wagi współdzielone między krokami → długość sekwencji nie zmienia liczby parametrów." },
      { q: "Maska uwagi (attention mask) służy do:", o: ["przyspieszenia GPU", "ignorowania tokenów paddingu", "zwiększenia słownika", "normalizacji"], a: 1, e: "Wektor 0/1: 1 = prawdziwy token, 0 = padding. Model nie zwraca uwagi na padding. Suma jedynek = długość próbki." },
      { q: "Czym różni się masked MHA dekodera od self-attention enkodera?", o: ["używa mniej głów", "nie patrzy na tokeny przyszłe (przyczynowa)", "nie ma softmaxu", "działa na obrazach"], a: 1, e: "Masked (causal) MHA maskuje przyszłe pozycje (−∞ przed softmaxem), żeby dekoder nie „podglądał” odpowiedzi." },
      { q: "Encoder-only (BERT) jest najlepszy do:", o: ["generowania tekstu", "analizy języka (klasyfikacja, NER, QA)", "tłumaczenia obrazów", "kompresji"], a: 1, e: "BERT = sam enkoder, dwukierunkowy → analiza. GPT = sam dekoder → generowanie." }
    ];

    const body = widget(wrap, "🧠", "Quiz egzaminacyjny",
      "15 pytań z całego zakresu. Kliknij odpowiedź — od razu dostaniesz wyjaśnienie. Wynik liczy się na bieżąco.");
    const scoreEl = el("div", { class: "metric", style: "max-width:280px;margin-bottom:14px" });
    body.appendChild(scoreEl);
    const qwrap = el("div"); body.appendChild(qwrap);
    let answered = 0, correct = 0;
    function updScore() { scoreEl.innerHTML = `<div class="v">${correct} / ${answered}</div><div class="k">poprawne (odpowiedzi: ${answered}/${quiz.length})</div>`; }
    updScore();
    quiz.forEach((item, qi) => {
      const card = el("div", { class: "quiz-q" });
      card.appendChild(el("div", { class: "qtext" }, `${qi + 1}. ${item.q}`));
      const explain = el("div", { class: "quiz-explain" }, "💡 " + item.e);
      let done = false;
      item.o.forEach((opt, oi) => {
        const btn = el("button", { class: "quiz-opt" }, opt);
        btn.addEventListener("click", () => {
          if (done) return; done = true; answered++;
          const opts = card.querySelectorAll(".quiz-opt");
          opts.forEach((b, bi) => { b.classList.add("disabled"); if (bi === item.a) b.classList.add("correct"); });
          if (oi === item.a) correct++; else btn.classList.add("wrong");
          explain.classList.add("show"); updScore();
        });
        card.appendChild(btn);
      });
      card.appendChild(explain);
      qwrap.appendChild(card);
    });

    // random task generators
    const b2 = widget(wrap, "🎲", "Generator zadań obliczeniowych",
      "Wylosuj parametry i sam policz, potem odsłoń rozwiązanie krok po kroku. Dwa najczęstsze typy: parametry warstwy gęstej i rozmiar wyjścia konwolucji.");
    const tabs = el("div", { class: "pill-row" }); b2.appendChild(tabs);
    const area = el("div"); b2.appendChild(area);
    let gtype = "Parametry warstwy";
    ["Parametry warstwy", "Rozmiar konwolucji"].forEach((t, i) => { const p = el("span", { class: "pill" + (i === 0 ? " active" : "") }, t); p.addEventListener("click", () => { tabs.querySelectorAll(".pill").forEach(x => x.classList.remove("active")); p.classList.add("active"); gtype = t; gen(); }); tabs.appendChild(p); });
    function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function gen() {
      area.innerHTML = "";
      if (gtype === "Parametry warstwy") {
        const layers = [ri(4, 12)]; const L = ri(2, 4); for (let i = 0; i < L; i++) layers.push(ri(10, 50));
        const q = el("p", null, `<b>Zadanie:</b> Sieć gęsta o architekturze <code>${layers.join(" → ")}</code> (pierwsza liczba = wejście). Ile jest parametrów trenowalnych razem?`);
        area.appendChild(q);
        let sum = 0, steps = "";
        for (let i = 1; i < layers.length; i++) { const p = layers[i - 1] * layers[i] + layers[i]; sum += p; steps += `Warstwa ${i}: ${layers[i - 1]}·${layers[i]} + ${layers[i]} = ${p}<br>`; }
        addReveal(area, steps + `<b>Suma = ${sum}</b>`);
      } else {
        const W = ri(28, 256), F = [3, 5, 7][ri(0, 2)], S = [1, 2][ri(0, 1)], Nf = [16, 32, 64][ri(0, 2)];
        const q = el("p", null, `<b>Zadanie:</b> Obraz ${W}×${W}, warstwa Conv2D z ${Nf} filtrami ${F}×${F}, stride ${S}, padding VALID. Jaki kształt wyjścia?`);
        area.appendChild(q);
        const o = Math.floor((W - F) / S) + 1;
        addReveal(area, `⌊(${W}−${F})/${S}⌋ + 1 = ⌊${W - F}/${S}⌋ + 1 = ${Math.floor((W - F) / S)} + 1 = ${o}<br><b>Wyjście: ${o}×${o}×${Nf}</b>`);
      }
    }
    function addReveal(parent, html) {
      const btn = el("button", { class: "btn btn-ghost", style: "margin:8px 0" }, "👁️ Pokaż rozwiązanie");
      const sol = el("div", { class: "note good", style: "display:none" }, html);
      btn.addEventListener("click", () => { sol.style.display = sol.style.display === "none" ? "block" : "none"; });
      const again = el("button", { class: "btn btn-primary", style: "margin:8px 0 8px 8px" }, "🎲 Nowe zadanie");
      again.addEventListener("click", gen);
      parent.append(btn, again, sol);
    }
    gen();
  };

})();
