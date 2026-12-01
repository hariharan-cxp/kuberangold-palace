
for (const rail of document.querySelectorAll(".swiper-horizontal")) {
  const track = rail.querySelector(":scope > .swiper-wrapper");
  if (!track) continue;

  for (const slide of track.querySelectorAll(":scope > .swiper-slide")) {
    if (slide.querySelector("h3") && !slide.querySelector("img")) slide.remove();
  }

  rail.classList.add("palace-native-rail");
  rail.tabIndex = 0;
  const section = rail.closest("section");
  rail.setAttribute("aria-label", "Scrollable collection items");
  let controls;
  let previous = section?.querySelector('button[aria-label^="Previous"]');
  let next = section?.querySelector('button[aria-label^="Next"]');
  if (!previous || !next) {
    controls = document.createElement("div");
    controls.className = "palace-rail-controls";
    previous = document.createElement("button");
    next = document.createElement("button");
    previous.type = next.type = "button";
    previous.setAttribute("aria-label", "Previous products");
    next.setAttribute("aria-label", "Next products");
    previous.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>';
    next.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>';
    controls.append(previous, next);
    rail.after(controls);
  }
  const progress = section?.querySelector(".ZoywTq_scrollbarProgress");
  const move = (direction) => {
    const slide = track.querySelector(".swiper-slide");
    if (slide) rail.scrollBy({ left: direction * (slide.offsetWidth + 12), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  const update = () => {
    const max = rail.scrollWidth - rail.clientWidth;
    if (controls) controls.hidden = max <= 1;
    if (previous) previous.disabled = rail.scrollLeft <= 1;
    if (next) next.disabled = rail.scrollLeft >= max - 1;
    if (progress) {
      const fraction = rail.scrollWidth ? rail.clientWidth / rail.scrollWidth : 1;
      progress.style.width = fraction * 100 + "%";
      progress.style.left = (max > 0 ? (rail.scrollLeft / max) * (1 - fraction) * 100 : 0) + "%";
      progress.style.transform = "none";
    }
  };

  previous?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  rail.addEventListener("scroll", update, { passive: true });
  const fitCards = () => {
    const width = rail.clientWidth;
    if (width > 0) {
      const columns = Math.min(5, Math.max(1, Math.floor((width + 12) / 172)));
      rail.style.setProperty("--palace-rail-card-width", (width - (columns - 1) * 12) / columns + "px");
    }
    update();
  };
  new ResizeObserver(fitCards).observe(rail);
  fitCards();
}

if (window.frameElement) {
  window.addEventListener("wheel", (event) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.parent.innerHeight : 1;
    window.parent.scrollBy(0, event.deltaY * unit);
  }, { passive: false });
}
