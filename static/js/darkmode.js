// Dark Mode Toggle Script

// Logos mit eigener Dark-Mode-Variante (grünes Wasser)
var HW_DARK_IMAGES = {
  '/images/hackwiki_klein.png': '/images/hackwiki_klein_dark.png',
  '/images/hackwiki_404_klein.png': '/images/hackwiki_404_klein_dark.png'
};

function hwSwapLogos() {
  var dark = document.documentElement.classList.contains('dark-mode');
  document.querySelectorAll('img').forEach(function (img) {
    var light = img.dataset.lightSrc;
    if (!light) {
      var path = new URL(img.getAttribute('src') || '', location.href).pathname;
      if (!HW_DARK_IMAGES[path]) return;
      light = img.dataset.lightSrc = img.getAttribute('src');
      img.dataset.darkSrc = light.replace(path, HW_DARK_IMAGES[path]);
    }
    var want = dark ? img.dataset.darkSrc : light;
    if (img.getAttribute('src') !== want) img.setAttribute('src', want);
  });
}

document.addEventListener('DOMContentLoaded', function () {
  hwSwapLogos();

  // Es gibt mehrere Schalter (Desktop-Menü + Mobile-Navbar)
  document.querySelectorAll('.dark-mode-toggle').forEach(function (toggleBtn) {
    toggleBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      document.documentElement.classList.toggle('dark-mode');

      if (document.documentElement.classList.contains('dark-mode')) {
        localStorage.setItem('hackwiki-theme', 'dark');
      } else {
        localStorage.setItem('hackwiki-theme', 'light');
      }
      hwSwapLogos();
    });
  });
});
