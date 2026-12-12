/* ============================================================
   Arc Line Energy — minimal site interactions
   Just the mobile menu and smooth anchor scrolling.
   ============================================================ */
(function () {
    'use strict';

    // Mobile menu
    var menuToggle = document.getElementById('menu-toggle');
    var nav = document.getElementById('main-nav');

    if (menuToggle && nav) {
        menuToggle.addEventListener('click', function () {
            var open = nav.classList.toggle('open');
            menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        nav.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                nav.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
            });
        });
    }

    // Smooth anchor scrolling with header offset
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
        link.addEventListener('click', function (e) {
            var id = link.getAttribute('href');
            if (!id || id.length < 2) return;
            var target = document.querySelector(id);
            if (!target) return;
            e.preventDefault();
            var top = target.getBoundingClientRect().top + window.pageYOffset - 76;
            window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        });
    });
})();
