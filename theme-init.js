/* Sky Check : theme-init.js
   Runs in <head> before the page is drawn, so there is no flash of the wrong theme.
   Uses the saved choice; if there is none, follows the device's light/dark setting. */
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var wantsDark = saved === "dark" ||
      (saved === null && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (wantsDark) document.documentElement.setAttribute("data-theme", "dark");
  } catch (e) {}
})();
