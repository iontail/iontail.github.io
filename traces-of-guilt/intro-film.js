const timeLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function createIntroFilm({ src, poster }, title) {
  const slot = document.createElement("div");
  slot.className = "intro-film-slot";
  slot.innerHTML = `
    <div class="intro-film" role="group" aria-label="${title} 소개 영상">
      <video playsinline preload="metadata" poster="${poster}" aria-label="${title} 소개 영상"></video>
      <button type="button" class="film-start" aria-label="소개 영상 재생">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l14-8Z"/></svg>
      </button>
      <div class="film-bar">
        <span class="film-time"></span>
        <button type="button" class="film-play" aria-label="재생">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path class="film-triangle" fill="currentColor" d="M6 4v16l14-8Z"/>
            <path class="film-pause" stroke-width="4" d="M8 5v14M16 5v14"/>
          </svg>
        </button>
        <button type="button" class="film-sound" aria-label="음소거">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3Z"/>
            <path class="film-waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
            <path class="film-cross" d="m16 9 6 6m0-6-6 6"/>
          </svg><span>음소거</span>
        </button>
        <button type="button" class="film-restart" aria-label="처음부터 재생">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 .8 6"/></svg>
          <span>처음부터</span>
        </button>
        <button type="button" class="film-expand" aria-label="전체 화면">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6"/></svg>
        </button>
      </div>
      <input type="range" min="0" step="0.1" value="0" aria-label="영상 재생 위치" disabled>
      <p class="film-error" role="alert" hidden>영상을 재생할 수 없어요. <a href="${src}">원본 열기</a></p>
    </div>`;

  const frame = slot.querySelector(".intro-film");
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
  frame.querySelector(".film-restart").addEventListener("click", () => {
    video.currentTime = 0;
    resume();
  });
  sound.addEventListener("click", () => { video.muted = !video.muted; });
  video.addEventListener("volumechange", () => {
    const label = video.muted ? "소리 켜기" : "음소거";
    sound.classList.toggle("is-muted", video.muted);
    sound.setAttribute("aria-label", label);
    sound.querySelector("span").textContent = label;
  });
  expand.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  expand.addEventListener("click", async () => {
    if (document.fullscreenElement === frame) await document.exitFullscreen();
    else if (document.fullscreenEnabled) await frame.requestFullscreen();
    else video.webkitEnterFullscreen();
  });
  frame.addEventListener("fullscreenchange", () => {
    expand.setAttribute("aria-label", document.fullscreenElement === frame ? "전체 화면 종료" : "전체 화면");
  });
  video.addEventListener("error", () => { error.hidden = false; });
  video.src = src;
  return slot;
}
