const content = document.querySelector("main");

if (content && window.parent !== window) {
  const reportHeight = () => {
    const height = Math.ceil(Math.max(content.scrollHeight, content.getBoundingClientRect().height));
    window.parent.postMessage({ palaceHomeHeight: height }, window.location.origin);
  };

  const syncViewport = () => {
    document.documentElement.style.setProperty("--palace-vh", window.parent.innerHeight / 100 + "px");
    reportHeight();
  };

  const observer = new ResizeObserver(reportHeight);
  observer.observe(content);
  window.addEventListener("load", reportHeight);
  window.parent.addEventListener("resize", syncViewport);
  window.addEventListener("pagehide", () => {
    observer.disconnect();
    window.parent.removeEventListener("resize", syncViewport);
  });
  syncViewport();
}
