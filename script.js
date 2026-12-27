"use strict";

const pageLoader = document.querySelector("#page-loader");
requestAnimationFrame(() => {
  window.setTimeout(() => {
    pageLoader.remove();
    document.body.classList.remove("is-loading");
  }, 1000);
});

const gallery = document.querySelector("#thumbs");
const originalSlides = [...gallery.querySelectorAll(".slide")];

// Append two full sets in the same order, sharing the existing image files.
for (let repetition = 0; repetition < 2; repetition += 1) {
  const fragment = document.createDocumentFragment();
  originalSlides.forEach((slide) => {
    const copy = slide.cloneNode(true);
    copy.querySelector("img").loading = "lazy";
    fragment.append(copy);
  });
  gallery.append(fragment);
}

const slides = [...gallery.querySelectorAll(".slide")];
const projectName = document.querySelector("#project-name");
const desktop = window.matchMedia("(min-width: 768px) and (hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const infoButton = document.querySelector("#info-toggle");
const infoDialog = document.querySelector("#info-dialog");
let activeSlide = null;
let drag = null;

function clearPreview() {
  activeSlide?.classList.remove("is-active");
  activeSlide = null;
  projectName.classList.remove("is-visible");
  projectName.textContent = "";
}

function showPreview(slide) {
  if (!desktop.matches || drag?.moving || infoDialog.open) return;
  if (activeSlide === slide) return;

  clearPreview();

  // Keep the enlarged image inside the screen, including the first and last photos.
  const width = slide.offsetWidth;
  const height = slide.offsetHeight;
  const scale = Math.min(4.8, (window.innerWidth - 64) / width, (window.innerHeight - 128) / height);
  const center = slide.offsetLeft - gallery.scrollLeft + width / 2;
  const halfWidth = width * scale / 2;
  const safeCenter = Math.max(halfWidth + 32, Math.min(center, window.innerWidth - halfWidth - 32));

  slide.style.setProperty("--preview-scale", Math.max(1, scale));
  slide.style.setProperty("--preview-shift", `${safeCenter - center}px`);
  slide.classList.add("is-active");
  activeSlide = slide;
  projectName.textContent = slide.querySelector("img").alt;
  projectName.classList.add("is-visible");
}

function syncLayout() {
  endPress();
  gallery.tabIndex = desktop.matches ? 0 : -1;
  slides.forEach((slide) => {
    slide.tabIndex = desktop.matches ? 0 : -1;
  });
  if (!desktop.matches) gallery.scrollLeft = 0;
}

slides.forEach((slide) => {
  slide.addEventListener("blur", () => {
    if (activeSlide === slide) clearPreview();
  });
});

// Vertical mouse wheels move the strip horizontally; horizontal trackpads stay native.
gallery.addEventListener("wheel", (event) => {
  if (!desktop.matches || event.ctrlKey) return;
  clearPreview();
  if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
  gallery.scrollLeft += event.deltaY * unit;
}, { passive: false });

gallery.addEventListener("scroll", clearPreview, { passive: true });

gallery.addEventListener("pointerdown", (event) => {
  if (!desktop.matches || event.button !== 0 || event.pointerType !== "mouse") return;
  drag = { id: event.pointerId, x: event.clientX, scroll: gallery.scrollLeft, moving: false };
  gallery.setPointerCapture(event.pointerId);
  const slide = event.target.closest(".slide");
  if (slide) showPreview(slide);
});

gallery.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const distance = event.clientX - drag.x;
  if (!drag.moving && Math.abs(distance) < 5) return;

  if (!drag.moving) {
    drag.moving = true;
    gallery.classList.add("is-dragging");
    clearPreview();
  }
  gallery.scrollLeft = drag.scroll - distance;
});

function endPress(event) {
  if (event && (!drag || event.pointerId !== drag.id)) return;
  const pointerId = drag?.id;
  drag = null;
  gallery.classList.remove("is-dragging");
  clearPreview();
  if (pointerId !== undefined && gallery.hasPointerCapture(pointerId)) {
    gallery.releasePointerCapture(pointerId);
  }
}

window.addEventListener("pointerup", endPress);
window.addEventListener("pointercancel", endPress);
gallery.addEventListener("lostpointercapture", endPress);

gallery.addEventListener("keydown", (event) => {
  if (!desktop.matches) return;
  if (event.key === "Escape") {
    endPress();
    return;
  }

  if (event.key === " " || event.key === "Enter") {
    const slide = event.target.closest(".slide");
    if (slide) {
      event.preventDefault();
      if (!event.repeat) showPreview(slide);
    }
    return;
  }

  const distance = Math.round(gallery.clientWidth * 0.7);
  const positions = {
    ArrowRight: gallery.scrollLeft + distance,
    ArrowLeft: gallery.scrollLeft - distance,
    Home: 0,
    End: gallery.scrollWidth,
  };
  if (!(event.key in positions)) return;

  event.preventDefault();
  clearPreview();
  gallery.scrollTo({ left: positions[event.key], behavior: reducedMotion.matches ? "instant" : "smooth" });
});

window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") clearPreview();
});

infoButton.addEventListener("click", () => {
  endPress();
  infoDialog.showModal();
  document.body.classList.add("has-info");
  infoButton.setAttribute("aria-expanded", "true");
});

document.querySelector("#info-close").addEventListener("click", () => infoDialog.close());
infoDialog.addEventListener("click", (event) => {
  if (event.target === infoDialog) infoDialog.close();
});
infoDialog.addEventListener("close", () => {
  document.body.classList.remove("has-info");
  infoButton.setAttribute("aria-expanded", "false");
});

desktop.addEventListener("change", syncLayout);
window.addEventListener("resize", () => endPress());
window.addEventListener("blur", () => endPress());
syncLayout();
