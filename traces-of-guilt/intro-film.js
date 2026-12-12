const timeLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function createIntroFilm({ src, poster }, title) {
  const slot = document.createElement("div");
  slot.className = "intro-film-slot";
  const mount = document.createElement("div");
  mount.className = "film-mount";
  slot.append(mount);
  mount.innerHTML = `
    <dialog open class="intro-film" aria-label="${title} 소개 영상">
      <video playsinline preload="metadata" poster="${poster}" aria-label="${title} 소개 영상"></video>
      <button type="button" class="film-start" aria-label="소개 영상 재생">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l14-8Z"/></svg>
      </button>
      <div class="film-bar">
        <button type="button" class="film-play" aria-label="재생">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path class="film-triangle" fill="currentColor" d="M6 4v16l14-8Z"/>
            <path class="film-pause" stroke-width="4" d="M8 5v14M16 5v14"/>
          </svg>
        </button>
        <span class="film-time"></span>
        <button type="button" class="film-sound" aria-label="음소거">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3Z"/>
            <path class="film-waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
            <path class="film-cross" d="m16 9 6 6m0-6-6 6"/>
          </svg><span>음소거</span>
        </button>
        <button type="button" class="film-expand" aria-label="영상 확대" aria-expanded="false">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="film-enlarge" d="M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6"/>
            <path class="film-reduce" d="M20 10h-6V4m0 6 6-6M10 20v-6H4m6 0-6 6"/></svg>
        </button>
      </div>
      <input type="range" min="0" step="0.1" value="0" aria-label="영상 재생 위치" disabled>
      <p class="film-error" role="alert" hidden>영상을 재생할 수 없어요. <a href="${src}">원본 열기</a></p>
    </dialog>`;

  const frame = mount.querySelector(".intro-film");
  const video = frame.querySelector("video");
  const start = frame.querySelector(".film-start");
  const play = frame.querySelector(".film-play");
  const sound = frame.querySelector(".film-sound");
  const expand = frame.querySelector(".film-expand");
  const seek = frame.querySelector("input");
  const clock = frame.querySelector(".film-time");
  const error = frame.querySelector(".film-error");

  function updateTime() {
    if (!Number.isFinite(video.duration) || !video.duration) return;
    seek.disabled = false;
    seek.max = video.duration;
    seek.value = video.currentTime;
    seek.style.setProperty("--played", `${100 * video.currentTime / video.duration}%`);
    clock.textContent = `${timeLabel(video.currentTime)} / ${timeLabel(video.duration)}`;
    seek.setAttribute("aria-valuetext", clock.textContent);
  }

  let hideControls;
  function revealControls() {
    clearTimeout(hideControls);
    frame.classList.add("show-controls");
    hideControls = setTimeout(() => frame.classList.remove("show-controls"), 1400);
  }

  frame.addEventListener("pointermove", revealControls);
  frame.addEventListener("pointerdown", revealControls);

  function updatePlayback() {
    frame.classList.toggle("is-playing", !video.paused);
    play.setAttribute("aria-label", video.paused ? "재생" : "일시정지");
    if (!video.paused) {
      if (document.activeElement === start) play.focus({ preventScroll: true });
      frame.classList.remove("show-controls");
    }
    start.hidden = !video.paused;
  }

  function resume() {
    error.hidden = true;
    video.play().catch(reason => {
      if (reason.name !== "AbortError") error.hidden = false;
    });
  }

  function toggle() {
    if (video.paused) resume();
    else video.pause();
  }
  for (const target of [video, start, play]) target.addEventListener("click", toggle);
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, updatePlayback);
  for (const event of ["durationchange", "timeupdate"]) video.addEventListener(event, updateTime);
  seek.addEventListener("input", () => {
    video.currentTime = seek.valueAsNumber;
    updateTime();
  });
  sound.addEventListener("click", () => { video.muted = !video.muted; });
  video.addEventListener("volumechange", () => {
    const label = video.muted ? "소리 켜기" : "음소거";
    sound.classList.toggle("is-muted", video.muted);
    sound.setAttribute("aria-label", label);
    sound.querySelector("span").textContent = label;
  });

  let zoom;
  function setExpanded(expanded) {
    const before = frame.getBoundingClientRect();
    zoom?.cancel();
    if (expanded && !frame.matches(":modal")) {
      frame.close();
      frame.showModal();
    }
    frame.classList.toggle("is-shrinking", !expanded);
    expand.setAttribute("aria-expanded", String(expanded));
    expand.setAttribute("aria-label", expanded ? "원래 크기로" : "영상 확대");
    expand.focus({ preventScroll: true });
    revealControls();

    const large = frame.getBoundingClientRect();
    const small = mount.getBoundingClientRect();
    function transform(rect) {
      return `translate(${rect.left - large.left}px, ${rect.top - large.top}px) scale(${rect.width / large.width})`;
    }
    zoom = frame.animate([
      { transform: transform(before) },
      { transform: expanded ? "none" : transform(small) }
    ], {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : expanded ? 440 : 320,
      easing: "cubic-bezier(.2,.75,.2,1)"
    });
    zoom.onfinish = () => {
      zoom = null;
      if (!expanded && frame.isConnected) {
        frame.close();
        frame.show();
        frame.classList.remove("is-shrinking");
        expand.focus({ preventScroll: true });
      }
    };
  }

  expand.addEventListener("click", () => setExpanded(expand.getAttribute("aria-expanded") !== "true"));
  frame.addEventListener("cancel", event => {
    event.preventDefault();
    setExpanded(false);
  });
  frame.addEventListener("click", event => {
    if (event.target === frame && frame.matches(":modal")) setExpanded(false);
  });
  video.addEventListener("error", () => { error.hidden = false; });
  video.src = src;
  return slot;
}
