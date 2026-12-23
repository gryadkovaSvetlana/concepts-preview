/* Главная: hero slider, popular cards, «Узнай больше» rail. Bubbles live in bubbles.js. */
(function () {
  "use strict";
  const { $, $$, card } = window.V;

  /* ---------- Hero slider (switcher 2855:1924) ---------- */
  const hero = $(".hero");
  if (hero) {
    const slides = $$(".hs", hero);
    const tabs = $$(".sw-tab", hero);
    const DUR = 6000;
    let cur = 0, t0 = performance.now(), paused = false, stopped = false, pausedAt = 0;

    const fitK = () => {
      const w = hero.clientWidth;
      // 1024 and up: photo and text scale together, exactly as in the 1920 frame. Wider than 1920 the slide grows
      // while header 96 + slide + switcher 120 still fit the window, so packs and heads are not cropped.
      // Below 1024 the text would shrink past legibility: keep ≥0.6 and anchor it left
      const k = w < 1024 ? Math.max(0.6, w / 1920) : w <= 1920 ? w / 1920 : Math.max(1, Math.min(w / 1920, (innerHeight - 216) / 864));
      const over = w - 1920 * k;
      hero.style.setProperty("--k", k);
      hero.style.setProperty("--x", Math.max(0, over / 2) + "px");
      // slide 1 of version 2 and option Б are centred: keep them on the middle line when the stage is wider than the screen;
      // option В has its text on the right, so it holds the right edge (version 1 stays on the left edge)
      $$(".hv--sunny, .hv--still", hero).forEach((v) => v.style.setProperty("--x", over / 2 + "px"));
      $$(".hv--flatlay", hero).forEach((v) => v.style.setProperty("--x", over + "px"));
      hero.style.setProperty("--km", Math.min(1.3, w / 390));
    };
    addEventListener("resize", fitK);
    fitK();

    function show(i) {
      i = (i + slides.length) % slides.length;
      if (i === cur && slides[i].classList.contains("is-active")) return;
      slides.forEach((s, n) => { s.classList.toggle("is-active", n === i); s.setAttribute("aria-hidden", String(n !== i)); });
      tabs.forEach((t, n) => { t.classList.toggle("is-active", n === i); t.setAttribute("aria-selected", String(n === i)); t.style.setProperty("--p", 0); });
      cur = i;
      t0 = performance.now();
    }
    function stop() { stopped = true; tabs.forEach((t) => t.style.setProperty("--p", 1)); }
    tabs.forEach((t, n) => t.addEventListener("click", () => { show(n); stop(); }));
    $("[data-hero-prev]", hero).addEventListener("click", () => { show(cur - 1); stop(); });
    $("[data-hero-next]", hero).addEventListener("click", () => { show(cur + 1); stop(); });
    const area = $(".hero__slides", hero);
    hero.addEventListener("mouseenter", () => { paused = true; pausedAt = performance.now(); });
    hero.addEventListener("mouseleave", () => { if (paused) { t0 += performance.now() - pausedAt; paused = false; } });
    hero.addEventListener("focusin", () => { if (!paused) { paused = true; pausedAt = performance.now(); } });
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget) && paused) { t0 += performance.now() - pausedAt; paused = false; } });
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { show(cur + 1); stop(); }
      if (e.key === "ArrowLeft") { show(cur - 1); stop(); }
    });
    // swipe
    let sx = null, sy = null;
    area.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    area.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { show(cur + (dx < 0 ? 1 : -1)); stop(); }
      sx = null;
    });
    function tick(now) {
      if (!stopped && !paused && !document.hidden) {
        const p = Math.min(1, (now - t0) / DUR);
        tabs[cur].style.setProperty("--p", p);
        if (p >= 1) show(cur + 1);
      }
      requestAnimationFrame(tick);
    }

    /* ---------- Prototype: two versions of the first screen, options of slide 1 (V.setVersion, V.setFirst in site.js · ?v=1|2&s=2|3 · ?slide=2 opens on that slide) ----------
       A version keeps the slide number: the slide replays its entrance and starts its time again.
       A letter opens slide 1 and stops the autoplay, so the options can be compared in peace. */
    const replay = (i) => { slides[i].classList.remove("is-active"); void slides[i].offsetWidth; show(i); if (stopped) stop(); };
    document.addEventListener("vit:version", () => replay(cur));
    document.addEventListener("vit:first", () => { replay(0); stop(); });
    // the other version's pictures load in the background, so the switch is instant
    addEventListener("load", () => setTimeout(() => {
      $$(innerWidth < 768 ? ".hs__m img" : ".hv img, .ho img", hero).forEach((i) => { i.loading = "eager"; });
    }, 300));

    const first = Math.min(slides.length, Math.max(1, parseInt(new URLSearchParams(location.search).get("slide"), 10) || 1)) - 1;
    show(first);
    if (first) stop();
    requestAnimationFrame(tick);
  }

  /* ---------- Популярные продукты: product cards from data ---------- */
  const prow = $("[data-popular]");
  if (prow) {
    prow.innerHTML = prow.dataset.popular.split(",").map((id) => card(id)).join("");
    prow.querySelectorAll(".pcard").forEach((c, i) => c.style.setProperty("--i", i));
  }

  /* ---------- Rails: drag to scroll with the mouse ---------- */
  $$(".rail").forEach((rail) => {
    let x0 = 0, s0 = 0, down = false, moved = false;
    rail.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || rail.scrollWidth <= rail.clientWidth + 1) return; down = true; moved = false; x0 = e.clientX; s0 = rail.scrollLeft; });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = s0 - dx;
    });
    addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => rail.classList.remove("is-drag"), 0); });
    rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener("dragstart", (e) => e.preventDefault());
    // arrows in the section head: only when the row overflows; one tile per click
    const arrows = rail.closest(".wrap")?.querySelector(".more-arrows");
    if (!arrows) return;
    const prev = arrows.querySelector("[data-rail-prev]"), next = arrows.querySelector("[data-rail-next]");
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      arrows.hidden = max <= 1;
      prev.setAttribute("aria-disabled", String(rail.scrollLeft <= 1));
      next.setAttribute("aria-disabled", String(rail.scrollLeft >= max - 1));
    };
    const step = () => rail.querySelector(".tile").getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 24);
    const nudge = (btn) => { btn.classList.remove("nudge"); void btn.offsetWidth; btn.classList.add("nudge"); };
    prev.addEventListener("click", () => { nudge(prev); rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", () => { nudge(next); rail.scrollBy({ left: step(), behavior: "smooth" }); });
    rail.addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    addEventListener("load", sync);
    sync();
  });
})();
