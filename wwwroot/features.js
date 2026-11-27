// SavAI — Explore Features dialog (independent of chat and character scripts)
(() => {
  "use strict";
  const openButton = document.getElementById("features-button");
  const dialog = document.getElementById("features-dialog");
  const closeButton = document.getElementById("features-close");
  if (!openButton || !dialog || !closeButton) return;
  openButton.addEventListener("click", () => {
    if (!dialog.open) dialog.showModal();
  });
  closeButton.addEventListener("click", () => dialog.close());
  // Click the dimmed backdrop to dismiss; clicks inside the panel do nothing.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) {
        dialog.close();
      }
    }
  });
})();