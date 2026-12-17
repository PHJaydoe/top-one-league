/* Top One League · Season 02 cinematic entry. No dependencies or data changes. */
(() => {
  "use strict";
  const key = "tol-intro-season-02-v1";
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;
  try {
    if (sessionStorage.getItem(key)) return;
  } catch (_) { /* Private browsing may disallow storage. Still permit skipping. */ }

  const dialog = document.createElement("dialog");
  if (typeof dialog.showModal !== "function") return;
  dialog.id = "tol-cinematic-intro";
  dialog.setAttribute("aria-label", "Top One League Season 2 animated introduction");
  dialog.innerHTML = `
    <div class="tol-intro-ambient" aria-hidden="true"></div>
    <div class="tol-intro-camera" aria-hidden="true">
      <img class="tol-intro-mountain" src="assets/mountain.webp" alt="" fetchpriority="high" draggable="false">
      <div class="tol-intro-tierwash"></div>
    </div>
    <div class="tol-intro-shade" aria-hidden="true"></div>
    <div class="tol-intro-grain" aria-hidden="true"></div>
    <div class="tol-intro-frame" aria-hidden="true">
      <span class="tol-intro-kicker">TOP ONE LEAGUE<span>SEASON 02</span></span>
      <span class="tol-intro-trace"></span>
      <div class="tol-intro-tiers">
        <span class="tol-intro-step tol-intro-step-c"><b>C</b><small>TIER</small></span>
        <span class="tol-intro-step tol-intro-step-b"><b>B</b><small>TIER</small></span>
        <span class="tol-intro-step tol-intro-step-a"><b>A</b><small>TIER</small></span>
        <span class="tol-intro-step tol-intro-step-s"><b>S</b><small>TIER</small></span>
      </div>
      <div class="tol-intro-title">
        <div class="tol-intro-emblem">TO<span>L</span></div>
        <div class="tol-intro-league">TOP ONE LEAGUE</div>
        <div class="tol-intro-divider"></div>
        <div class="tol-intro-tagline">EVERY LEVEL <span>MATTERS.</span></div>
      </div>
      <div class="tol-intro-progress"></div>
    </div>
    <button class="tol-intro-skip" type="button" autofocus>Skip intro <span aria-hidden="true">»</span></button>`;

  let closed = false;
  let timer;
  let removeTimer;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finish = (immediate = false) => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    try { sessionStorage.setItem(key, "1"); } catch (_) {}
    if (motion.removeEventListener) motion.removeEventListener("change", onMotion);
    else if (motion.removeListener) motion.removeListener(onMotion);
    const remove = () => {
      clearTimeout(removeTimer);
      if (dialog.open) dialog.close();
      dialog.remove();
      document.documentElement.classList.remove("tol-intro-scrolllock");
    };
    if (immediate) remove();
    else {
      dialog.classList.add("tol-intro-leaving");
      removeTimer = setTimeout(remove, 280);
    }
  };
  const onMotion = e => { if (e.matches) finish(true); };
  dialog.querySelector(".tol-intro-skip").addEventListener("click", () => finish(true));
  dialog.addEventListener("cancel", e => { e.preventDefault(); finish(true); });
  // A user navigating to a different hash while the overlay is open should
  // immediately reach that content, not wait for the cinematic.
  window.addEventListener("hashchange", () => finish(true), { once: true });
  document.body.appendChild(dialog);
  try {
    dialog.showModal();
  } catch (_) {
    dialog.remove();
    return;
  }
  document.documentElement.classList.add("tol-intro-scrolllock");
  try { sessionStorage.setItem(key, "1"); } catch (_) {}
  if (motion.addEventListener) motion.addEventListener("change", onMotion);
  else if (motion.addListener) motion.addListener(onMotion);

  // Begin on the next paint; site scripts, stats and images load normally.
  requestAnimationFrame(() => {
    if (!closed) dialog.classList.add("tol-intro-playing");
  });
  timer = setTimeout(() => finish(), 4950);
  // If a poster is missing, reveal the wordmark rather than a blank graphic.
  dialog.querySelector(".tol-intro-mountain").addEventListener("error", () => {
    dialog.classList.add("tol-intro-no-art");
  }, { once: true });
})();
