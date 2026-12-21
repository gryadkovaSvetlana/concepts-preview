/* О бренде: shelf cards, count-up figures (desktop), fact ticker (phone). */
(() => {
  const { $, $$, card, countUp } = window.V;

  /* Полка: product cards from data */
  const shelf = $("[data-shelf]");
  if (shelf) {
    shelf.innerHTML = shelf.dataset.shelf.split(",").map((id) => card(id)).join("");
    shelf.querySelectorAll(".pcard").forEach((c, i) => { c.classList.add("rv"); c.style.setProperty("--i", i); });
    window.V.reveal(shelf);
  }

  /* Цифры: count up once when the band comes into view */
  const stats = $("[data-stats]");
  const ticker = $("[data-ticker]");
  const onView = (el, fn, opts) => {
    if (!el) return;
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    new IntersectionObserver((en) => en.forEach((e) => fn(e.isIntersecting)), opts || { threshold: 0.35 }).observe(el);
  };
  let counted = false;
  onView(stats, (vis) => {
    if (!vis || counted || !stats.offsetParent) return;
    counted = true;
    $$("dt", stats).forEach((dt, i) => setTimeout(() => countUp(dt, 1300), i * 90));
  });

  /* Phone: the enlarged fact steps down the list every 2.2 s while the band is on screen */
  if (ticker) {
    const rows = $$(".bst__row", ticker), dots = $$(".bst__dots i", ticker);
    let i = 0, timer = null;
    const show = (n) => {
      i = (n + rows.length) % rows.length;
      rows.forEach((r, k) => r.classList.toggle("is-on", k === i));
      dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
    };
    onView(ticker, (vis) => {
      clearInterval(timer);
      if (vis && ticker.offsetParent) timer = setInterval(() => show(i + 1), 2200);
    }, { threshold: 0.5 });
    rows.forEach((r, k) => r.addEventListener("click", () => { show(k); clearInterval(timer); timer = setInterval(() => show(i + 1), 2200); }));
  }
})();
