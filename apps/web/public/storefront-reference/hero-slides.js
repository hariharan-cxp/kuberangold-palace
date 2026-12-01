const hero = document.querySelector(".zw-xXG_hero");
const slides = Array.from(hero.querySelectorAll(".zw-xXG_heroSlide"));
const title = hero.querySelector(".zw-xXG_heroTitle");
const description = hero.querySelector(".zw-xXG_heroSubtitle");
const link = hero.querySelector(".zw-xXG_heroCta");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let active = 0;
let timer;

function syncPlayback() {
  clearInterval(timer);
  if (!reducedMotion.matches && !document.hidden && !hero.matches(":focus-within")) {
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

hero.addEventListener("focusin", syncPlayback);
hero.addEventListener("focusout", () => requestAnimationFrame(syncPlayback));
reducedMotion.addEventListener("change", syncPlayback);
document.addEventListener("visibilitychange", syncPlayback);
syncPlayback();
