/* ============================================================
   Arc Line Energy — About section with project PDFs
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    var objectUrls = [];

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }

    function formatSize(bytes) {
        bytes = Number(bytes) || 0;
        if (!bytes) return '';
        if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function releaseUrls() {
        objectUrls.forEach(function (url) {
            try { URL.revokeObjectURL(url); } catch (e) {}
        });
        objectUrls = [];
    }

    function renderProjects() {
        var grid = document.getElementById('projects-grid');
        var section = document.getElementById('about');
        var navLink = document.getElementById('about-link');
        if (!grid || !section) return;

        releaseUrls();

        var projects = Store.getProjects();
        if (!projects.length) {
            section.hidden = true;
            if (navLink) navLink.hidden = true;
            grid.innerHTML = '';
            return;
        }

        section.hidden = false;
        if (navLink) navLink.hidden = false;

        grid.innerHTML = projects.map(function (p) {
            var size = formatSize(p.fileSize);
            return '<article class="project-card">' +
                '<div class="project-file"><span>PDF</span></div>' +
                '<div class="project-body">' +
                '<h3>' + esc(p.title || 'Untitled project') + '</h3>' +
                (p.description ? '<p>' + esc(p.description) + '</p>' : '') +
                '<div class="project-meta"><span>' + esc(p.fileName || 'Project file') + '</span>' +
                (size ? '<span>' + esc(size) + '</span>' : '') + '</div>' +
                '<a class="project-link" href="#" data-project-pdf="' + esc(p.id) + '" target="_blank" rel="noopener">View PDF</a>' +
                '</div></article>';
        }).join('');

        grid.querySelectorAll('[data-project-pdf]').forEach(function (link) {
            var id = link.getAttribute('data-project-pdf');
            link.addEventListener('click', function (e) {
                if (!link.getAttribute('href') || link.getAttribute('href') === '#') e.preventDefault();
            });
            Store.getProjectFileURL(id).then(function (url) {
                if (!url) {
                    link.textContent = 'PDF unavailable';
                    link.removeAttribute('target');
                    return;
                }
                objectUrls.push(url);
                link.href = url;
            }).catch(function () {
                link.textContent = 'PDF unavailable';
                link.removeAttribute('target');
            });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderProjects);
    else renderProjects();

    Store.onChange(function (e) {
        var key = e && e.detail ? e.detail.key : '';
        if (!key || key === 'projects' || key === 'sync') renderProjects();
    });
})();
