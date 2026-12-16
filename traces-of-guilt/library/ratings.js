function ratingRow(label, value) {
  const score = Number(value);
  const stars = Array.from({ length: 5 }, (_, i) => {
    const half = score === i + .5 ? '<use href="#rating-star" class="half" clip-path="url(#rating-half)"/>' : "";
    return `<svg viewBox="0 0 24 24" class="rating-star${i + 1 <= score ? " filled" : ""}"><use href="#rating-star"/>${half}</svg>`;
  }).join("");
  return `<div class="rating-row"><span>${label}</span>
    <span class="rating-stars">${value ? stars : "미정"}</span></div>`;
}

export function createShelfPreview(books, records) {
  const preview = books.querySelector(".shelf-preview");
  const box = preview.querySelector(".rating-position");
  const card = box.querySelector(".rating-card");
  const path = preview.querySelector("path");
  const pin = preview.querySelectorAll("circle");
  let active, frame;

  const score = value => value ? `5점 중 ${value}점` : "미정";
  for (const record of records) {
    const { completion, difficulty } = record.dataset;
    record.setAttribute("aria-description", `완성도 ${score(completion)}, 난이도 ${score(difficulty)}`);
  }

  // Follow the moving spine only while the book is being lifted.
  function connect() {
    if (!active) return;
    cancelAnimationFrame(frame);
    const spine = active.querySelector(".shelf-spine");
    const origin = preview.getBoundingClientRect();
    const panel = box.getBoundingClientRect();
    const below = panel.top >= origin.bottom;
    const left = preview.dataset.side === "left";
    const anchor = (below ? spine : active.querySelector(".spine-number")).getBoundingClientRect();
    const x = anchor.left - origin.left + anchor.width * (below ? .5 : left ? .08 : .92);
    const y = anchor.top - origin.top + anchor.height * (below ? .983 : .5);
    const endY = panel.top - origin.top;
    const direction = left ? 1 : -1;
    const bend = Math.max(0, endY - y);
    const panelX = panel.left - origin.left;
    const endX = below
      ? Math.max(panelX + 18, Math.min(x + direction * Math.min(bend * .56, 32), panelX + panel.width - 18))
      : panelX + panel.width * (left ? .7 : .3);
    const elbow = below
      ? `V${endY - bend * .56}`
      : `H${endX + direction * Math.min(bend, Math.abs(x - endX) * .66)}`;
    box.style.setProperty("--joint-x", `${endX - panelX}px`);
    path.setAttribute("d", `M${x} ${y}${elbow}L${endX} ${endY}`);
    for (const circle of pin) {
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
    }
    if (spine.getAnimations().some(a => a.transitionProperty === "transform")) {
      frame = requestAnimationFrame(connect);
    }
  }

  const resize = new ResizeObserver(connect);
  resize.observe(books.parentElement);
  resize.observe(box);

  function show(record) {
    if (record === active) return;
    active = record;
    const { completion, difficulty } = record.dataset;
    preview.dataset.side = records.indexOf(record) < records.length / 2 ? "left" : "right";
    card.innerHTML = ratingRow("완성도", completion) + ratingRow("난이도", difficulty);
    books.classList.add("is-previewing");
    preview.classList.remove("is-tracing");
    connect();
    preview.classList.add("is-tracing");
  }

  function hide() {
    active = null;
    cancelAnimationFrame(frame);
    books.classList.remove("is-previewing");
  }

  return { show, hide };
}
