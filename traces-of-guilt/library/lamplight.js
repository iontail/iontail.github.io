const room = document.querySelector("main .library");
const painting = room.querySelector(".library-scene");
const lamp = room.querySelector(".reading-lamp");
const hands = room.querySelectorAll(".mantel-clock i");
const canvas = room.querySelector(".lamp-dust");
const ctx = canvas.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const motes = Array.from({ length: 145 }, () => ({
  x: Math.random(), y: Math.random(), depth: Math.random()
}));
let frame;
let timer;

function setClock() {
  const now = new Date();
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  hands[0].style.transform = `rotate(${now.getHours() * 30 + minutes / 2}deg)`;
  hands[1].style.transform = `rotate(${minutes * 6}deg)`;
  hands[2].style.transform = `rotate(${now.getSeconds() * 6}deg)`;
}

function shift(x, y) {
  painting.style.translate = `${-x * 3}px ${-y * 1.4}px`;
  lamp.style.translate = `calc(-50% - ${x * 9}px) ${-y * 4}px`;
}

room.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || reduced.matches) return;
  shift(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1);
});
room.addEventListener("pointerleave", () => shift(0, 0));

let lastPaint = 0;
function scatter(now) {
  frame = requestAnimationFrame(scatter);
  if (now - lastPaint < 1000 / 30 - 1) return;
  lastPaint = now;
  const { width, height } = canvas;
  const light = lamp.getBoundingClientRect();
  const source = (light.left + light.width / 2) / canvas.clientWidth;
  const t = now / 1000;
  ctx.clearRect(0, 0, width, height);
  for (const { x, y, depth } of motes) {
    const u = (x + t * .006 + .016 * Math.sin(t * .55 + y * 42)) % 1;
    const v = (y + t * (.011 + depth * .02)) % 1;
    const warm = 1 - Math.abs(u - source) / (.085 + v * .4);
    const cool = 1 - Math.abs(u - .97 + v * .5) / .15;
    const strength = Math.max(warm, cool) * Math.sin(v * Math.PI);
    if (strength < .04) continue;
    ctx.globalAlpha = strength * (.14 + .48 * depth);
    ctx.fillStyle = warm > cool ? "#ffdf9f" : "#b9e2dc";
    ctx.beginPath();
    ctx.arc(u * width, (.17 + v * .55) * height, .45 + depth * .94, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sync() {
  clearInterval(timer);
  cancelAnimationFrame(frame);
  if (room.hidden || document.hidden) return;
  setClock();
  if (reduced.matches) {
    shift(0, 0);
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }
  timer = setInterval(setClock, 1000);
  if (ctx) frame = requestAnimationFrame(scatter);
}

new ResizeObserver(() => {
  if (room.hidden) return;
  const scale = Math.min(1, 1600 / room.clientWidth);
  canvas.width = room.clientWidth * scale;
  canvas.height = room.clientHeight * scale;
}).observe(room);
new MutationObserver(sync).observe(room, { attributes: true, attributeFilter: ["hidden"] });
document.addEventListener("visibilitychange", sync);
reduced.addEventListener("change", sync);
sync();
