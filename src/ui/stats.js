/** One line of real numbers under the page: what the last frame cost and what the page weighed. */
export function showNumbers(element, renderer) {
  const { triangles, calls } = renderer.info.render;
  const entries = [...performance.getEntriesByType("navigation"), ...performance.getEntriesByType("resource")];
  const bytes = entries.reduce((sum, entry) => sum + (entry.transferSize || 0), 0);
  const parts = [`${triangles.toLocaleString("en")} triangles`, `${calls} draw calls`, `pixel ratio ${renderer.getPixelRatio()}`];
  if (bytes > 0) parts.push(`${Math.round(bytes / 1024)} KB transferred`);
  element.textContent = `Last frame: ${parts.join(", ")}. Drawn on scroll, no idle render loop.`;
}
