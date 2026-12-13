// Scripte für eigene Shortcodes (ascii, codeFile). Wird auf jeder Seite geladen.

/* ===== ascii-Shortcode ===== */
(function () {
  function fit(term) {
    var screen = term.querySelector('.ascii-term__screen');
    var pre = term.querySelector('pre.ascii-art');
    if (!screen || !pre) return;
    pre.style.fontSize = '13px';
    var cs = getComputedStyle(screen);
    var avail = screen.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var w = pre.scrollWidth;
    if (w > avail) pre.style.fontSize = Math.max(5, 13 * avail / w) + 'px';
  }
  function init() {
    document.querySelectorAll('.ascii-term').forEach(function (term) {
      if (term.dataset.fit === 'true') fit(term);
      var btn = term.querySelector('.ascii-term__copy');
      if (btn) btn.addEventListener('click', function () {
        var txt = term.querySelector('pre.ascii-art').innerText.replace(/\s+$/, '');
        navigator.clipboard.writeText(txt).then(function () {
          btn.textContent = 'copied!';
          setTimeout(function () { btn.textContent = 'copy'; }, 1500);
        });
      });
      if (term.classList.contains('fx-type')) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { term.classList.add('is-typing'); io.disconnect(); }
          });
        }, { threshold: .3 });
        io.observe(term);
      }
    });
  }
  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      document.querySelectorAll('.ascii-term[data-fit="true"]').forEach(fit);
    }, 120);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ===== codeFile-Shortcode ===== */
document.addEventListener('click', function (e) {
  var tgl = e.target.closest('.code-file__toggle');
  if (tgl) {
    var box = tgl.closest('.code-file');
    var open = box.classList.toggle('is-open');
    box.querySelectorAll('.code-file__toggle').forEach(function (t) {
      t.setAttribute('aria-expanded', open);
      var l = t.querySelector('span');
      if (l) l.textContent = open ? l.dataset.hide : l.dataset.show;
    });
    return;
  }
  var btn = e.target.closest('.code-file__copy');
  if (!btn) return;
  var code = btn.closest('.code-file').querySelector('pre code');
  var label = btn.querySelector('span');
  var text = code.innerText;
  // Zeilennummern (highlightjs-line-numbers) nicht mitkopieren
  var rows = code.querySelectorAll('.hljs-ln-code');
  if (rows.length) {
    text = Array.prototype.map.call(rows, function (r) { return r.innerText.replace(/\n$/, ''); }).join('\n');
  }
  navigator.clipboard.writeText(text).then(function () {
    var old = label.textContent;
    label.textContent = btn.dataset.copied || 'Copied!';
    setTimeout(function () { label.textContent = old; }, 1500);
  });
});
