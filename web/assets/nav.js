"use strict";
// Barra de navegación: menú desplegable de prácticas y menú completo en pantallas estrechas.
(() => {
  const bar = document.querySelector(".topbar");
  if (!bar) return;
  const toggle = bar.querySelector(".nav-toggle");
  const drops = [...bar.querySelectorAll(".nav-drop")];
  const setOpen = (open) => {
    bar.classList.toggle("nav-open", open);
    toggle?.setAttribute("aria-expanded", String(open));
  };
  toggle?.addEventListener("click", () => setOpen(!bar.classList.contains("nav-open")));
  bar.querySelectorAll("nav a").forEach((a) => a.addEventListener("click", () => {
    setOpen(false);
    drops.forEach((drop) => { drop.open = false; });
  }));
  document.addEventListener("click", (event) => {
    if (!bar.contains(event.target)) {
      setOpen(false);
      drops.forEach((drop) => { drop.open = false; });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
      drops.forEach((drop) => { drop.open = false; });
    }
  });
})();
