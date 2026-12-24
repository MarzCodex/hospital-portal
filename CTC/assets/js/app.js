/* Lightweight helpers — no framework required */
document.addEventListener("DOMContentLoaded", () => {
  // Highlight the active nav button
  const path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll("[data-nav]").forEach(el => {
    if (el.getAttribute("data-nav") === path) el.classList.add("active");
  });

  // Confirm before dangerous actions
  document.querySelectorAll("[data-confirm]").forEach(el => {
    el.addEventListener("click", e => {
      if (!confirm(el.dataset.confirm)) e.preventDefault();
    });
  });
});