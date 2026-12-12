const demo = document.getElementById("demo");
const video = demo.querySelector("video");
const fallback = demo.querySelector(".video-fallback");

document.querySelectorAll("button[aria-controls]").forEach((button) => {
  const dialog = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    dialog.showModal();
    if (dialog !== demo) return;
    if (!video.src || video.error) video.src = fallback.href;
    fallback.hidden = true;
    video.play().catch((error) => {
      if (error.name !== "AbortError") fallback.hidden = false;
    });
  });
});

demo.addEventListener("close", () => video.pause());
