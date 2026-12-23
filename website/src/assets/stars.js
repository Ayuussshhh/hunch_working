// Keeps every GitHub star count on the page current. The build writes the count
// into the page; this refreshes it from GitHub's public API, at most every 10 minutes.
(function () {
  var KEY = "hunch-stars";
  var els = document.querySelectorAll("[data-stars]");
  if (!els.length) return;
  function show(n) {
    if (typeof n !== "number") return;
    var text = n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
    els.forEach(function (el) { el.textContent = text; el.hidden = false; });
  }
  try {
    var cached = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (cached && Date.now() - cached.at < 600000) return show(cached.n);
  } catch (e) {}
  fetch("https://api.github.com/repos/Keystones-Lab/hunch")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) return;
      show(d.stargazers_count);
      try { sessionStorage.setItem(KEY, JSON.stringify({ n: d.stargazers_count, at: Date.now() })); } catch (e) {}
    })
    .catch(function () {});
})();
