const hero = document.querySelector(".zw-xXG_hero");
const slides = Array.from(hero.querySelectorAll(".zw-xXG_heroSlide"));
const title = hero.querySelector(".zw-xXG_heroTitle");
const description = hero.querySelector(".zw-xXG_heroSubtitle");
const link = hero.querySelector(".zw-xXG_heroCta");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "palace-hero-toggle";
hero.append(toggle);

let active = 0;
let playing = !reducedMotion.matches;
let timer;

function syncPlayback() {
  clearInterval(timer);
  toggle.textContent = playing ? "Ⅱ" : "▶";
  toggle.setAttribute("aria-label", playing ? "Pause hero slideshow" : "Play hero slideshow");
  if (playing && !document.hidden) {
    timer = setInterval(() => {
      slides[active].classList.remove("zw-xXG_heroSlideActive");
      slides[active].setAttribute("aria-hidden", "true");
      active = (active + 1) % slides.length;
      slides[active].classList.add("zw-xXG_heroSlideActive");
      const slide = slides[active];
      slide.setAttribute("aria-hidden", "false");
      title.textContent = slide.dataset.title;
      description.textContent = slide.dataset.description;
      link.textContent = slide.dataset.cta;
      link.href = slide.dataset.href;
    }, 6000);
  }
}

toggle.addEventListener("click", () => {
  playing = !playing;
  syncPlayback();
});
reducedMotion.addEventListener("change", () => {
  playing = !reducedMotion.matches;
  syncPlayback();
});
document.addEventListener("visibilitychange", syncPlayback);
syncPlayback();
