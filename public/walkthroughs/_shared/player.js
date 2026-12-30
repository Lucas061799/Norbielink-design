// Shared player for walkthrough pages.
// A page declares:
//   <article id="walkthrough" data-title="..." data-eyebrow="...">
//     <section class="scene" data-caption="..."> …mock HTML… </section>
//     <section class="scene" data-caption="..."> … </section>
//     ...
//   </article>
// This script wires chapter list, prev/next, progress bar, and plays
// `audio/NN.mp4` for the active chapter (NN = 01..NN, 2-digit padded).
// Audio files are optional — a missing file just stays silent.
(function () {
  const article = document.getElementById("walkthrough");
  if (!article) return;
  const scenes = Array.from(article.querySelectorAll(".scene"));
  if (scenes.length === 0) return;

  const nav = document.getElementById("nav-list");
  const captionEl = document.getElementById("caption");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");
  const counter = document.getElementById("counter");
  const progress = document.getElementById("progress");
  const audio = document.getElementById("audio");

  let idx = 0;

  function pad(n) { return String(n).padStart(2, "0"); }

  function render() {
    scenes.forEach((s, i) => s.classList.toggle("on", i === idx));
    if (captionEl) captionEl.innerHTML = scenes[idx].dataset.caption || "";
    if (counter) counter.textContent = `${idx + 1} / ${scenes.length}`;
    if (progress) progress.style.width = `${((idx + 1) / scenes.length) * 100}%`;
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.textContent = idx === scenes.length - 1 ? "Back to top" : "Next ›";

    // Chapter nav highlight
    if (nav) {
      nav.querySelectorAll("button").forEach((b, i) =>
        b.setAttribute("aria-current", i === idx ? "true" : "false"));
    }

    // Swap audio src; audio element is optional. Missing files are OK.
    if (audio) {
      const src = `audio/${pad(idx + 1)}.mp4`;
      if (audio.getAttribute("src") !== src) {
        audio.setAttribute("src", src);
        audio.load();
      }
      // Auto-play when user has already interacted (first click unlocks).
      if (window.__wtPlayed) audio.play().catch(() => {});
    }
  }

  function go(i) {
    idx = (i + scenes.length) % scenes.length;
    render();
  }

  // Build chapter nav from each scene's data-title (falls back to its index).
  if (nav) {
    nav.innerHTML = scenes.map((s, i) => {
      const title = s.dataset.title || `Chapter ${i + 1}`;
      return `<li><button type="button" data-i="${i}"><span class="idx">${pad(i + 1)}</span><span>${title}</span></button></li>`;
    }).join("");
    nav.addEventListener("click", e => {
      const btn = e.target.closest("button[data-i]");
      if (!btn) return;
      window.__wtPlayed = true;
      go(parseInt(btn.dataset.i, 10));
    });
  }

  if (prevBtn) prevBtn.addEventListener("click", () => {
    window.__wtPlayed = true;
    if (idx > 0) go(idx - 1);
  });
  if (nextBtn) nextBtn.addEventListener("click", () => {
    window.__wtPlayed = true;
    if (idx === scenes.length - 1) go(0); else go(idx + 1);
  });

  // When audio finishes a chapter, auto-advance (if not last).
  if (audio) {
    audio.addEventListener("ended", () => {
      if (idx < scenes.length - 1) go(idx + 1);
    });
  }

  // Keyboard: ←/→ to navigate.
  document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { e.preventDefault(); if (idx > 0) { window.__wtPlayed = true; go(idx - 1); } }
    else if (e.key === "ArrowRight") { e.preventDefault(); window.__wtPlayed = true; go((idx + 1) % scenes.length); }
  });

  render();
})();
