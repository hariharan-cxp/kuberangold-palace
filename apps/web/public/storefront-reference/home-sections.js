function syncViewport() {
  document.documentElement.style.setProperty("--palace-vh", window.parent.innerHeight / 100 + "px");
}

window.parent.addEventListener("resize", syncViewport);
window.addEventListener("pagehide", () => window.parent.removeEventListener("resize", syncViewport));
syncViewport();
