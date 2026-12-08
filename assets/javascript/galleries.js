"use strict";
// Progressive enhancement: the main image remains visible without JavaScript.
for (const gallery of document.querySelectorAll("[data-gallery]")) {
  const mainImage = gallery.querySelector(".venue-gallery-main-image");
  const caption = gallery.querySelector(".venue-gallery-main-caption");
  const buttons = [...gallery.querySelectorAll(".venue-gallery-thumbnail-button")];
  if (!mainImage || !caption || buttons.length === 0) continue;
  let selected = buttons.find(button => button.getAttribute("aria-pressed") === "true") || buttons[0];
  function display(button) {
    mainImage.src = button.dataset.fullImage;
    mainImage.alt = button.dataset.imageAlt;
    caption.textContent = button.dataset.caption;
  }
  function select(button) {
    selected = button;
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    display(button);
  }
  for (const button of buttons) {
    button.addEventListener("click", () => select(button));
    button.addEventListener("mouseenter", () => display(button));
    button.addEventListener("mouseleave", () => display(selected));
    button.addEventListener("focus", () => display(button));
    button.addEventListener("blur", () => display(selected));
  }
}
