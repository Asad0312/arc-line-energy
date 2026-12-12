/* ============================================================
   Arc Line Energy — partner brand logos (managed from Admin)
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function renderBrands() {
        var grid = document.getElementById('brands-grid');
        var section = document.getElementById('brands');
        if (!grid || !section) return;

        var brands = Store.getBrands();
        var navLink = document.getElementById('brands-link');
        if (!brands.length) {
            section.hidden = true;
            if (navLink) navLink.hidden = true;
            grid.innerHTML = '';
            return;
        }

        section.hidden = false;
        if (navLink) navLink.hidden = false;
        grid.innerHTML = brands.map(function (b) {
            var logo = '<span class="brand-logo-box"><img src="' + esc(b.logo || '') + '" alt="' + esc(b.name || 'Brand') + '" loading="lazy"></span>';
            var name = '<span class="brand-name">' + esc(b.name || '') + '</span>';
            if (b.website) {
                return '<a class="brand-card" href="' + esc(b.website) + '" target="_blank" rel="noopener" title="' + esc(b.name || '') + '">' +
                    logo + name + '</a>';
            }
            return '<div class="brand-card">' + logo + name + '</div>';
        }).join('');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderBrands);
    else renderBrands();

    Store.onChange(renderBrands);
})();
