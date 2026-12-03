/** Flip the fixed header to light text while a dark section is behind it. */
export function watchDarkSections(bar) {
  const dark = [...document.querySelectorAll(".pitch, .foot")];
  const behind = new Set();
  let observer;

  function observe() {
    observer?.disconnect();
    behind.clear();
    // A one-pixel line through the middle of the bar: whichever section crosses it is behind the brand.
    const line = Math.round(bar.getBoundingClientRect().height / 2);
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.isIntersecting ? behind.add(entry.target) : behind.delete(entry.target);
        bar.classList.toggle("on-dark", behind.size > 0);
      },
      { rootMargin: `-${line}px 0px -${Math.max(0, window.innerHeight - line - 1)}px 0px` },
    );
    dark.forEach((section) => observer.observe(section));
  }

  observe();
  window.addEventListener("resize", observe);
}
