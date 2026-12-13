// Only one point can be hovered at a time. Keep the popup outside both
// the chart canvas and the workout's scrolling container.
let active;

function dismiss() {
  active?.events.abort();
  active?.element.remove();
  active = undefined;
}

export const exerciseTooltip = {
  id: "exercise-tooltip",
  afterDestroy(chart) {
    if (active?.chart === chart && !active.element.matches(":hover")) dismiss();
  },
};

export function showExerciseTooltip({ chart, tooltip }) {
  const point = tooltip.getActiveElements()[0]?.element;
  if (!point) {
    if (active?.chart === chart) dismiss();
    return;
  }

  if (active?.chart !== chart) {
    dismiss();
    const element = document.createElement("div");
    element.className = "exercise-tip";
    element.setAttribute("role", "tooltip");
    element.append(document.createElement("strong"), document.createElement("p"));
    document.body.append(element);
    const events = new AbortController();
    active = { chart, element, events };
    const { signal } = events;
    element.addEventListener("pointerleave", () => {
      if (!chart.canvas.matches(":hover")) dismiss();
    }, { signal });
    window.addEventListener("resize", dismiss, { signal });
    window.addEventListener("scroll", event => {
      if (event.target !== element) dismiss();
    }, { capture: true, signal });
    window.addEventListener("pointerdown", event => {
      if (event.target !== chart.canvas && !element.contains(event.target)) dismiss();
    }, { signal });
    window.addEventListener("keydown", event => {
      if (event.key === "Escape") dismiss();
    }, { signal });
  }

  const { element } = active;
  element.firstChild.textContent = tooltip.title.join(" ");
  element.lastChild.textContent = tooltip.body.flatMap(item => item.lines).join("\n");
  element.scrollTop = 0;

  const bounds = chart.canvas.getBoundingClientRect();
  const x = bounds.left + point.x * bounds.width / chart.width;
  const y = bounds.top + point.y * bounds.height / chart.height;
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  // Keep normal popups transparent to mouse movement. An unusually long
  // workout can be scrolled inside the popup on a short screen.
  element.style.pointerEvents = element.scrollHeight > element.clientHeight ? "auto" : "none";
  const margin = 12;
  const right = document.documentElement.clientWidth - width - margin;
  const bottom = window.innerHeight - height - margin;
  const left = x + margin <= right ? x + margin : x - width - margin;
  const top = y - height - margin >= margin ? y - height - margin : y + margin;
  element.style.left = Math.max(margin, Math.min(left, right)) + "px";
  element.style.top = Math.max(margin, Math.min(top, bottom)) + "px";
}
