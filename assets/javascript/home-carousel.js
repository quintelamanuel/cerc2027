"use strict";
// One smoothly moving track, with cloned end slides for seamless wraparound.
// This also permits direct touch dragging without ever exposing an edge outside
// the photograph frame. Original slides remain visible without JavaScript.
(() => {
  const carousel = document.querySelector("[data-home-carousel]");
  if (!carousel) return;

  const viewport = carousel.querySelector(".home-carousel-viewport");
  const controls = carousel.querySelector("[data-home-carousel-controls]");
  const slides = [...carousel.querySelectorAll("[data-home-slide]")];
  if (!viewport || !controls || slides.length < 2) return;
  const dots = [...controls.querySelectorAll("[data-home-carousel-dot]")];
  if (dots.length !== slides.length) return;

  const banner = carousel.closest(".home-introduction")?.querySelector(".home-introduction-content");
  const desktop = window.matchMedia("(min-width: 1200px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const autoplayDelay = 7200;
  const slideDuration = 850;
  const ease = "cubic-bezier(.22, .78, .24, 1)";
  const length = slides.length;

  // Original markup is the progressive-enhancement fallback. Once the images
  // are available, arrange them side by side and add only two boundary clones.
  const track = document.createElement("div");
  track.className = "home-carousel-track";
  function cloneSlide(slide) {
    const clone = slide.cloneNode(true);
    clone.removeAttribute("id");
    clone.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
    clone.classList.remove("is-active");
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("data-home-slide");
    return clone;
  }
  track.append(cloneSlide(slides[length - 1]));
  slides.forEach(slide => track.append(slide));
  track.append(cloneSlide(slides[0]));
  viewport.replaceChildren(track);
  viewport.classList.add("is-initialized");

  let selected = 0;
  let position = 1; // Index in the track, offset by the preceding clone.
  let moving = false;
  let drag = null;
  let autoTimer = null;
  let transitionTimer = null;
  let queuedTarget = null;

  function updateControlsPosition() {
    const offset = (desktop.matches && banner) ? Math.ceil(banner.getBoundingClientRect().height) : 0;
    carousel.style.setProperty("--home-overlay-height", `${offset}px`);
  }
  updateControlsPosition();
  if (typeof ResizeObserver !== "undefined" && banner) {
    new ResizeObserver(updateControlsPosition).observe(banner);
  }
  window.addEventListener("resize", updateControlsPosition, { passive: true });

  function setTrackPosition(nextPosition, duration = 0, dragOffset = 0) {
    track.style.transition = duration ? `transform ${duration}ms ${ease}` : "none";
    track.style.transform = dragOffset
      ? `translate3d(calc(${-nextPosition * 100}% + ${dragOffset}px), 0, 0)`
      : `translate3d(${-nextPosition * 100}%, 0, 0)`;
  }

  function syncControls() {
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === selected);
      slide.setAttribute("aria-hidden", String(i !== selected));
    });
    dots.forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === selected)));
  }

  function stopAuto() {
    window.clearTimeout(autoTimer);
    autoTimer = null;
  }
  function scheduleAuto() {
    stopAuto();
    if (document.hidden || reducedMotion.matches || moving || drag || carousel.querySelector(":focus-visible")) return;
    autoTimer = window.setTimeout(() => moveRelative(1), autoplayDelay);
  }

  function finishTransition() {
    if (!moving) return;
    moving = false;
    window.clearTimeout(transitionTimer);
    transitionTimer = null;
    // Invisible position correction: the end clone is pixel-identical to the
    // corresponding real slide. With transition disabled no reset is visible.
    if (position === 0) position = length;
    if (position === length + 1) position = 1;
    setTrackPosition(position);
    syncControls();

    if (queuedTarget !== null && queuedTarget !== selected) {
      const target = queuedTarget;
      queuedTarget = null;
      moveTo(target);
    } else {
      queuedTarget = null;
      scheduleAuto();
    }
  }
  track.addEventListener("transitionend", event => {
    if (event.target === track && event.propertyName === "transform") finishTransition();
  });

  function animateTo(nextPosition, nextSelected, fromDrag = false) {
    stopAuto();
    if (moving) {
      queuedTarget = nextSelected;
      return;
    }
    if (nextSelected === selected) {
      if (drag) return;
      scheduleAuto();
      return;
    }
    const steps = Math.abs(nextPosition - position);
    selected = nextSelected;
    syncControls();
    if (reducedMotion.matches) {
      position = nextPosition === 0 ? length : nextPosition === length + 1 ? 1 : nextPosition;
      setTrackPosition(position);
      scheduleAuto();
      return;
    }

    const duration = Math.min(1200, slideDuration + (steps - 1) * 170);
    if (!fromDrag) {
      setTrackPosition(position);
    } else {
      // A dragged image already has a translated starting position.
      track.style.transition = "none";
    }
    // Ensure the browser has committed the starting transform before applying
    // the animated end transform; prevents abrupt image replacements.
    void track.getBoundingClientRect().width;
    position = nextPosition;
    moving = true;
    setTrackPosition(position, duration);
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(finishTransition, duration + 160);
  }

  function moveRelative(direction, fromDrag = false) {
    const next = (selected + direction + length) % length;
    animateTo(position + direction, next, fromDrag);
  }

  function moveTo(target) {
    target = (target + length) % length;
    if (moving) {
      queuedTarget = target;
      return;
    }
    if (drag || selected === target) { scheduleAuto(); return; }
    // Adjacent wraparound moves through an identical end clone, not a jump.
    const targetPosition = selected === length - 1 && target === 0
      ? length + 1
      : selected === 0 && target === length - 1
        ? 0
        : target + 1;
    animateTo(targetPosition, target);
  }

  dots.forEach((dot, i) => dot.addEventListener("click", () => moveTo(i)));

  viewport.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) || moving) return;
    stopAuto();
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0,
      startTime: performance.now(), horizontal: false
    };
    if (viewport.setPointerCapture) {
      try { viewport.setPointerCapture(event.pointerId); } catch (_) {
        // Some embedded browsers do not support pointer capture for this event.
      }
    }
  });
  viewport.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.horizontal) {
      if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.horizontal = true;
      viewport.classList.add("is-dragging");
    }
    if (event.cancelable) event.preventDefault();
    const width = viewport.clientWidth;
    drag.dx = Math.max(-width, Math.min(width, dx));
    setTrackPosition(position, 0, drag.dx);
  }, { passive: false });

  function endDrag(event, cancelled = false) {
    if (!drag || drag.id !== event.pointerId) return;
    const gesture = drag;
    drag = null;
    viewport.classList.remove("is-dragging");
    const distance = Math.abs(gesture.dx);
    const elapsed = Math.max(1, performance.now() - gesture.startTime);
    const enoughDistance = distance > Math.max(40, viewport.clientWidth * .12);
    const quickFlick = distance > 25 && distance / elapsed > .35;
    if (gesture.horizontal && !cancelled && (enoughDistance || quickFlick)) {
      moveRelative(gesture.dx < 0 ? 1 : -1, true);
    } else if (gesture.horizontal && !reducedMotion.matches) {
      setTrackPosition(position, 300);
      window.setTimeout(scheduleAuto, 320);
    } else {
      setTrackPosition(position);
      scheduleAuto();
    }
  }
  viewport.addEventListener("pointerup", event => endDrag(event));
  viewport.addEventListener("pointercancel", event => endDrag(event, true));
  viewport.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      moveRelative(event.key === "ArrowLeft" ? -1 : 1);
    }
  });

  carousel.addEventListener("focusin", () => { if (carousel.querySelector(":focus-visible")) stopAuto(); });
  carousel.addEventListener("focusout", () => window.setTimeout(scheduleAuto, 0));
  document.addEventListener("visibilitychange", scheduleAuto);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener("change", scheduleAuto);

  setTrackPosition(position);
  syncControls();
  controls.classList.add("is-ready");
  scheduleAuto();
})();
