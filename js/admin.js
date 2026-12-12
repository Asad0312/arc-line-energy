/* ============================================================
   Arc Line Energy — admin panel logic
   ============================================================ */
(function () {
    'use strict';

    var Store = window.ArcStore;
    if (!Store) return;

    var titles = {
        dashboard: ['Dashboard', 'Arc Line Energy store overview'],
        products: ['Products', 'Add, edit ya delete products'],
        'product-form': ['Product Editor', 'Naya product ya existing product edit karein'],
        brands: ['Brands', 'Partner brand logos jo website par show honge'],
        projects: ['About', 'About section ke project PDFs manage karein'],
        orders: ['Notifications', 'Cart alerts aur service bookings from your customers'],
        customers: ['Customers', 'Signup customers, phone numbers aur WhatsApp contact'],
        settings: ['Settings', 'Admin password aur WhatsApp configuration']
    };
    var currentTab = 'dashboard';
    var editingId = null;
    var editingBrandId = null;
    var editingProjectId = null;

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (m) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
        });
    }
    function toast(message, warn) {
        var wrap = document.getElementById('admin-toasts');
        if (!wrap) return;
        var el = document.createElement('div');
        el.className = 'arc-toast' + (warn ? ' warn' : '');
        el.textContent = message;
        wrap.appendChild(el);
        setTimeout(function () { el.remove(); }, 4000);
    }

    function placeholder(category) {
        return Store.categoryImage ? Store.categoryImage(category) : '';
    }

    function formatSize(bytes) {
        bytes = Number(bytes) || 0;
        if (!bytes) return '';
        if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }

    function showApp() {
        document.getElementById('admin-login').hidden = true;
        document.getElementById('admin-app').hidden = false;
        renderAll();
    }

    function switchTab(tab) {
        currentTab = tab;
        document.querySelectorAll('.admin-tab').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
        });
        document.querySelectorAll('.admin-panel').forEach(function (panel) {
            panel.hidden = panel.getAttribute('data-panel') !== tab;
        });
        var meta = titles[tab] || titles.dashboard;
        document.getElementById('page-title').textContent = meta[0];
        document.getElementById('page-subtitle').textContent = meta[1];
        if (tab === 'settings') fillSettings();
        if (tab === 'brands') renderBrands();
        if (tab === 'projects') renderProjects();
        renderAll();
    }

    function renderStats() {
        var box = document.getElementById('admin-stats');
        if (!box) return;
        var products = Store.getProducts();
        var orders = Store.getOrders();
        var customers = Store.getUsers();
        var unread = orders.filter(function (o) { return !o.read; }).length;
        var total = orders.reduce(function (sum, o) { return sum + (Number(o.total) || 0); }, 0);
        box.innerHTML = [
            stat('Total Products', products.length),
            stat('Customers', customers.length),
            stat('Bookings & Alerts', orders.length),
            stat('Unread', unread, 'alert'),
            stat('Cart Value (Rs)', Store.money(total))
        ].join('');
        var sideUnread = document.getElementById('side-unread');
        var ordersUnread = document.getElementById('orders-unread');
        if (sideUnread) sideUnread.textContent = unread;
        if (ordersUnread) ordersUnread.textContent = unread;
    }
    function stat(label, value, cls) {
        return '<div class="stat-box' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><strong>' + esc(value) + '</strong></div>';
    }

    function renderProducts() {
        var tbody = document.getElementById('product-rows');
        if (!tbody) return;
        var products = Store.getProducts();
        if (!products.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Koi product nahi hai. Add Product se naya product banayein.</td></tr>';
            return;
        }
        tbody.innerHTML = products.map(function (p) {
            var out = Number(p.stock) <= 0;
            return '<tr><td><div class="admin-product-cell"><img src="' + esc(p.image || '') + '" alt="">' +
                '<div><strong>' + esc(p.name) + '</strong><small>#' + esc(String(p.id).slice(-5)) + '</small></div></div></td>' +
                '<td>' + esc(p.category || '-') + '</td><td>Rs ' + Store.money(p.price) + '</td>' +
                '<td class="stock-pill' + (out ? ' out' : '') + '">' + esc(p.stock) + '</td>' +
                '<td><div class="table-actions">' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-edit-product="' + esc(p.id) + '">Edit</button>' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-delete-product="' + esc(p.id) + '">Delete</button>' +
                '</div></td></tr>';
        }).join('');
    }

    function renderBrands() {
        var list = document.getElementById('brand-list');
        if (!list) return;
        var brands = Store.getBrands();
        var count = document.getElementById('brand-count');
        if (count) count.textContent = brands.length;
        if (!brands.length) {
            list.innerHTML = '<p class="brand-empty">Abhi koi brand logo nahi hai. Left form se brand add karein.</p>';
            return;
        }
        list.innerHTML = brands.map(function (b) {
            var site = b.website ? b.website.replace(/^https?:\/\//i, '') : '';
            return '<article class="admin-brand-item">' +
                '<div class="admin-brand-logo">' +
                (b.logo ? '<img src="' + esc(b.logo) + '" alt="' + esc(b.name) + '">' : '<span>No logo</span>') +
                '</div>' +
                '<div class="admin-brand-body"><strong>' + esc(b.name || 'Untitled') + '</strong>' +
                (b.website ? '<a href="' + esc(b.website) + '" target="_blank" rel="noopener">' + esc(site) + '</a>' : '<span class="brand-no-site">No website</span>') +
                '<div class="table-actions">' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-edit-brand="' + esc(b.id) + '">Edit</button>' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-delete-brand="' + esc(b.id) + '">Delete</button>' +
                '</div></div></article>';
        }).join('');
    }

    function resetBrandForm() {
        var form = document.getElementById('brand-form');
        if (!form) return;
        form.reset();
        editingBrandId = null;
        document.getElementById('brand-id').value = '';
        document.getElementById('brand-form-title').textContent = 'Add Brand';
        document.getElementById('cancel-brand-edit').hidden = true;
        document.getElementById('brand-form-error').textContent = '';
        var preview = document.getElementById('brand-logo-preview');
        preview.hidden = true;
        preview.src = '';
        document.getElementById('brand-logo-preview-empty').hidden = false;
    }

    function renderProjects() {
        var list = document.getElementById('project-list');
        if (!list) return;
        var projects = Store.getProjects();
        var count = document.getElementById('project-count');
        if (count) count.textContent = projects.length;
        if (!projects.length) {
            list.innerHTML = '<p class="brand-empty">Abhi koi About project PDF nahi hai. Left form se project add karein.</p>';
            return;
        }
        list.innerHTML = projects.map(function (p) {
            var size = formatSize(p.fileSize);
            return '<article class="admin-project-item">' +
                '<div class="admin-project-icon">PDF</div>' +
                '<div class="admin-project-body">' +
                '<strong>' + esc(p.title || 'Untitled project') + '</strong>' +
                (p.description ? '<p>' + esc(p.description) + '</p>' : '') +
                '<small>' + esc(p.fileName || 'No file') + (size ? ' · ' + esc(size) : '') + '</small>' +
                '<div class="table-actions">' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-edit-project="' + esc(p.id) + '">Edit</button>' +
                '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-delete-project="' + esc(p.id) + '">Delete</button>' +
                '</div></div></article>';
        }).join('');
    }

    function resetProjectForm() {
        var form = document.getElementById('project-form');
        if (!form) return;
        form.reset();
        editingProjectId = null;
        form.querySelector('[name="id"]').value = '';
        document.getElementById('project-form-title').textContent = 'Add About Project';
        document.getElementById('cancel-project-edit').hidden = true;
        document.getElementById('project-form-error').textContent = '';
        var current = document.getElementById('project-current-file');
        current.hidden = true;
        current.textContent = '';
    }

    function editProject(id) {
        var p = Store.getProject(id);
        if (!p) return;
        editingProjectId = id;
        var form = document.getElementById('project-form');
        form.querySelector('[name="id"]').value = p.id;
        form.querySelector('[name="title"]').value = p.title || '';
        form.querySelector('[name="description"]').value = p.description || '';
        document.getElementById('project-form-title').textContent = 'Edit About Project';
        document.getElementById('cancel-project-edit').hidden = false;
        var current = document.getElementById('project-current-file');
        current.textContent = 'Current PDF: ' + (p.fileName || 'file') + (p.fileSize ? ' (' + formatSize(p.fileSize) + ')' : '');
        current.hidden = false;
        document.getElementById('project-form-error').textContent = '';
        switchTab('projects');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function editBrand(id) {
        var b = Store.getBrand(id);
        if (!b) return;
        editingBrandId = id;
        var form = document.getElementById('brand-form');
        form.id.value = b.id;
        form.name.value = b.name || '';
        form.website.value = b.website || '';
        form.logoUrl.value = (b.logo || '').indexOf('data:') === 0 ? '' : (b.logo || '');
        document.getElementById('brand-form-title').textContent = 'Edit Brand';
        document.getElementById('cancel-brand-edit').hidden = false;
        var preview = document.getElementById('brand-logo-preview');
        preview.src = b.logo || '';
        preview.hidden = !b.logo;
        document.getElementById('brand-logo-preview-empty').hidden = !!b.logo;
        switchTab('brands');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function orderCard(o) {
        var url = Store.whatsappURL(Store.orderMessage(o));
        var isService = o.type === 'service';
        var body;

        if (isService) {
            var customer = o.customer || {};
            var details = [];
            if (customer.phone) details.push('📞 ' + esc(customer.phone));
            if (customer.address) details.push('📍 ' + esc(customer.address));
            if (customer.date) details.push('📅 ' + esc(customer.date) + (customer.time ? ' · ' + esc(customer.time) : ''));
            if (customer.notes) details.push('📝 ' + esc(customer.notes));
            body = '<div class="order-service">' +
                '<strong>' + esc(o.service && o.service.title ? o.service.title : 'Service') + '</strong>' +
                details.map(function (line) { return '<span>' + line + '</span>'; }).join('') +
                '</div>';
        } else {
            var items = (o.items || []).map(function (item) {
                return '<span>• ' + esc(item.qty) + 'x ' + esc(item.name) + ' — Rs ' + Store.money(item.price * item.qty) + '</span>';
            }).join('');
            body = '<div class="order-items">' + items + '</div>' +
                '<div class="order-total">Total: Rs ' + Store.money(o.total) + '</div>';
        }

        return '<article class="order-card' + (o.read ? '' : ' unread') + '">' +
            '<div class="order-head"><strong><span class="order-tag' + (isService ? ' service' : '') + '">' +
            (isService ? 'Service' : 'Cart') + '</span> #' + esc(String(o.id).slice(-6).toUpperCase()) + '</strong>' +
            '<small>' + esc(new Date(o.createdAt).toLocaleString('en-PK')) + '</small></div>' +
            '<p class="order-customer">👤 ' + esc(o.customer.name) + ' — ' + esc(o.customer.email) +
            (o.customer.phone ? '<br>📞 ' + esc(o.customer.phone) : '') + '</p>' +
            body +
            '<div class="order-actions">' +
            (url ? '<a class="arc-btn arc-btn-sm arc-btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener">WhatsApp par bhejein</a>' : '') +
            '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-retry-webhook="' + esc(o.id) + '">Retry webhook</button>' +
            (o.read ? '' : '<button type="button" class="arc-btn arc-btn-sm arc-btn-ghost" data-read-order="' + esc(o.id) + '">Mark as read</button>') +
            '<span class="order-status' + (o.whatsappSent ? '' : ' pending') + '">' +
            (o.whatsappSent ? '✓ WhatsApp sent' : 'Webhook pending / not set') + '</span>' +
            '</div></article>';
    }

    function renderOrders() {
        var list = document.getElementById('orders-list');
        var dash = document.getElementById('dashboard-orders');
        var orders = Store.getOrders();
        if (list) {
            list.innerHTML = orders.length ? orders.map(orderCard).join('') :
                '<p class="orders-empty">Abhi koi cart notification ya service booking nahi hai. Jab koi user product add karega ya service book karega, yahan dikh jayega.</p>';
        }
        if (dash) {
            dash.innerHTML = orders.length ? orders.slice(0, 3).map(orderCard).join('') :
                '<p class="orders-empty" style="padding:20px">Koi notification nahi mila abhi tak.</p>';
        }
    }

    function customerWhatsapp(user) {
        var digits = String(user.phone || '').replace(/[^0-9]/g, '');
        if (!digits) return '';
        if (digits.charAt(0) === '0') digits = '92' + digits.slice(1);
        else if (digits.length === 10 && digits.charAt(0) === '3') digits = '92' + digits;
        var text = 'Assalam o Alaikum ' + user.name + ', Arc Line Energy se raabta kar rahe hain.';
        return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text);
    }

    function renderCustomers() {
        var tbody = document.getElementById('customer-rows');
        if (!tbody) return;
        var users = Store.getUsers().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        var count = document.getElementById('customer-count');
        if (count) count.textContent = users.length;
        if (!users.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Abhi koi customer signup nahi hua. Jab user account banayega, uska naam, phone aur email yahan show hoga.</td></tr>';
            return;
        }
        tbody.innerHTML = users.map(function (u) {
            var wa = customerWhatsapp(u);
            return '<tr>' +
                '<td><strong>' + esc(u.name) + '</strong><br><small>#' + esc(String(u.id).slice(-5)) + '</small></td>' +
                '<td>' + (u.phone ? '<span class="customer-phone">' + esc(u.phone) + '</span>' : '<span class="customer-no-phone">Not provided</span>') + '</td>' +
                '<td>' + esc(u.email) + '</td>' +
                '<td>' + esc(new Date(u.createdAt || Date.now()).toLocaleDateString('en-PK')) + '</td>' +
                '<td>' + (wa ? '<a class="arc-btn arc-btn-sm arc-btn-primary" href="' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a>' : '—') + '</td>' +
                '</tr>';
        }).join('');
    }

    function renderAll() {
        renderStats();
        renderProducts();
        renderBrands();
        renderProjects();
        renderOrders();
        renderCustomers();
    }

    function fillSettings() {
        var s = Store.getSettings();
        var pass = document.getElementById('settings-password');
        var wa = document.getElementById('settings-wa');
        var webhook = document.getElementById('settings-webhook');
        if (pass) pass.value = s.adminPassword;
        if (wa) wa.value = s.whatsappNumber;
        if (webhook) webhook.value = s.whatsappWebhook;
        var testWebhook = document.getElementById('test-webhook');
        if (testWebhook) testWebhook.style.display = s.whatsappWebhook ? 'inline-flex' : 'none';
    }

    function resetProductForm() {
        var form = document.getElementById('product-form');
        form.reset();
        editingId = null;
        document.getElementById('product-id').value = '';
        document.getElementById('product-form-title').textContent = 'Add New Product';
        document.getElementById('save-product-btn').textContent = 'Save Product';
        document.getElementById('cancel-edit').hidden = true;
        document.getElementById('product-form-error').textContent = '';
        var preview = document.getElementById('image-preview');
        preview.hidden = true;
        preview.src = '';
        document.getElementById('image-preview-empty').hidden = false;
    }

    function editProduct(id) {
        var p = Store.getProduct(id);
        if (!p) return;
        editingId = id;
        var form = document.getElementById('product-form');
        form.id.value = p.id;
        form.name.value = p.name || '';
        form.category.value = p.category || 'Other';
        form.price.value = p.price || 0;
        form.stock.value = p.stock || 0;
        form.badge.value = p.badge || '';
        form.description.value = p.description || '';
        form.imageUrl.value = (p.image || '').indexOf('data:') === 0 ? '' : (p.image || '');
        document.getElementById('product-form-title').textContent = 'Edit Product';
        document.getElementById('save-product-btn').textContent = 'Update Product';
        document.getElementById('cancel-edit').hidden = false;
        var preview = document.getElementById('image-preview');
        preview.src = p.image || '';
        preview.hidden = !p.image;
        document.getElementById('image-preview-empty').hidden = !!p.image;
        switchTab('product-form');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function compressImage(file, maxSize, type) {
        maxSize = maxSize || 1200;
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () {
                var img = new Image();
                img.onload = function () {
                    var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
                    var canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(img.width * scale));
                    canvas.height = Math.max(1, Math.round(img.height * scale));
                    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
                    if (type === 'image/png') resolve(canvas.toDataURL('image/png'));
                    else resolve(canvas.toDataURL('image/jpeg', 0.8));
                };
                img.onerror = reject;
                img.src = reader.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    function handleProductSubmit(e) {
        e.preventDefault();
        var form = e.target;
        var data = new FormData(form);
        var file = form.imageFile.files && form.imageFile.files[0];
        var error = document.getElementById('product-form-error');
        error.textContent = '';

        function save(image) {
            var payload = {
                name: String(data.get('name') || '').trim(),
                category: data.get('category') || 'Other',
                price: Number(data.get('price')) || 0,
                stock: Number(data.get('stock')) || 0,
                badge: String(data.get('badge') || '').trim(),
                description: String(data.get('description') || '').trim(),
                image: image || placeholder(data.get('category'))
            };
            if (!payload.name) { error.textContent = 'Product name required hai.'; return; }
            try {
                if (editingId) Store.updateProduct(editingId, payload);
                else Store.addProduct(payload);
                toast(editingId ? 'Product updated! Landing page par bhi change ho gaya.' : 'Product added! Landing page par dikh jayega.');
                resetProductForm();
                switchTab('products');
            } catch (err) {
                error.textContent = 'Save nahi ho paya. Image bahut badi ho sakti hai (browser storage limit).';
            }
        }

        if (file) {
            compressImage(file).then(save).catch(function () { error.textContent = 'Image read nahi ho payi.'; });
        } else {
            var url = String(data.get('imageUrl') || '').trim();
            var existing = editingId ? (Store.getProduct(editingId) || {}).image : null;
            save(url || existing || placeholder(data.get('category')));
        }
    }

    function handleBrandSubmit(e) {
        e.preventDefault();
        var form = e.target;
        var data = new FormData(form);
        var file = form.logoFile.files && form.logoFile.files[0];
        var error = document.getElementById('brand-form-error');
        error.textContent = '';

        var name = String(data.get('name') || '').trim();
        if (!name) { error.textContent = 'Brand name required hai.'; return; }

        var website = String(data.get('website') || '').trim();
        if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;

        function save(logo) {
            try {
                if (editingBrandId) {
                    var existing = (Store.getBrand(editingBrandId) || {}).logo;
                    Store.updateBrand(editingBrandId, { name: name, website: website, logo: logo || existing || '' });
                    toast('Brand updated! Website par bhi update ho gaya.');
                } else {
                    if (!logo) { error.textContent = 'Logo upload karein ya logo URL daalein.'; return; }
                    Store.addBrand({ name: name, website: website, logo: logo });
                    toast('Brand added! Website par show ho raha hai.');
                }
                resetBrandForm();
                renderBrands();
            } catch (err) {
                error.textContent = 'Save nahi ho paya. Logo file bahut badi ho sakti hai (browser storage limit).';
            }
        }

        if (file) {
            compressImage(file, 500, 'image/png').then(save).catch(function () { error.textContent = 'Logo read nahi ho paya.'; });
        } else {
            save(String(data.get('logoUrl') || '').trim());
        }
    }

    function handleProjectSubmit(e) {
        e.preventDefault();
        var form = e.target;
        var data = new FormData(form);
        var fileInput = form.querySelector('[name="pdfFile"]');
        var file = fileInput.files && fileInput.files[0];
        var error = document.getElementById('project-form-error');
        error.textContent = '';

        var title = String(data.get('title') || '').trim();
        if (!title) { error.textContent = 'Project name required hai.'; return; }
        if (!editingProjectId && !file) { error.textContent = 'PDF file upload karein.'; return; }
        if (file) {
            var isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
            if (!isPdf) { error.textContent = 'Sirf PDF file upload karein.'; return; }
            if (file.size > 25 * 1024 * 1024) { error.textContent = 'PDF 25MB se choti honi chahiye.'; return; }
        }

        var payload = { title: title, description: String(data.get('description') || '').trim() };
        var save = editingProjectId ? Store.updateProject(editingProjectId, payload, file) : Store.addProject(payload, file);

        save.then(function () {
            toast(editingProjectId ? 'About project update ho gaya.' : 'About project add ho gaya! Website ke About section me show ho raha hai.');
            resetProjectForm();
            renderProjects();
            switchTab('projects');
        }).catch(function () {
            error.textContent = 'PDF save nahi ho payi. File choti karein ya dobara try karein.';
        });
    }

    function handleClick(e) {
        var target = e.target;

        var tab = target.closest('.admin-tab');
        if (tab) { switchTab(tab.getAttribute('data-tab')); return; }
        var go = target.closest('[data-go]');
        if (go) { switchTab(go.getAttribute('data-go')); return; }

        if (target.closest('#admin-logout')) { Store.adminLogout(); location.reload(); return; }
        if (target.closest('#top-refresh')) { renderAll(); toast('Refreshed.'); return; }

        var edit = target.closest('[data-edit-product]');
        if (edit) { editProduct(edit.getAttribute('data-edit-product')); return; }
        var del = target.closest('[data-delete-product]');
        if (del) {
            var id = del.getAttribute('data-delete-product');
            var p = Store.getProduct(id);
            if (p && confirm('"' + p.name + '" delete karein?')) {
                Store.deleteProduct(id);
                toast('Product deleted.');
                renderAll();
            }
            return;
        }
        if (target.closest('#cancel-edit') || target.closest('#reset-product-form')) { resetProductForm(); return; }

        var editBrandBtn = target.closest('[data-edit-brand]');
        if (editBrandBtn) { editBrand(editBrandBtn.getAttribute('data-edit-brand')); return; }
        var delBrandBtn = target.closest('[data-delete-brand]');
        if (delBrandBtn) {
            var brandId = delBrandBtn.getAttribute('data-delete-brand');
            var brand = Store.getBrand(brandId);
            if (brand && confirm('"' + brand.name + '" brand delete karein?')) {
                Store.deleteBrand(brandId);
                toast('Brand deleted.');
                renderBrands();
            }
            return;
        }
        if (target.closest('#cancel-brand-edit') || target.closest('#reset-brand-form')) { resetBrandForm(); return; }

        var editProjectBtn = target.closest('[data-edit-project]');
        if (editProjectBtn) { editProject(editProjectBtn.getAttribute('data-edit-project')); return; }
        var delProjectBtn = target.closest('[data-delete-project]');
        if (delProjectBtn) {
            var projectId = delProjectBtn.getAttribute('data-delete-project');
            var project = Store.getProject(projectId);
            if (project && confirm('"' + project.title + '" About project delete karein?')) {
                Store.deleteProject(projectId).then(function () {
                    toast('Project deleted.');
                    renderProjects();
                });
            }
            return;
        }
        if (target.closest('#cancel-project-edit') || target.closest('#reset-project-form')) { resetProjectForm(); return; }

        var read = target.closest('[data-read-order]');
        if (read) { Store.markOrderRead(read.getAttribute('data-read-order')); renderAll(); return; }
        if (target.closest('#mark-all-read')) { Store.markAllRead(); renderAll(); toast('Sab notifications read ho gayin.'); return; }
        if (target.closest('#clear-orders')) {
            if (confirm('Sab notifications delete karein?')) { Store.clearOrders(); renderAll(); toast('Notifications clear ho gayin.'); }
            return;
        }
        var retry = target.closest('[data-retry-webhook]');
        if (retry) {
            var order = Store.getOrders().find(function (o) { return o.id === retry.getAttribute('data-retry-webhook'); });
            if (!order) return;
            if (!Store.getSettings().whatsappWebhook) { toast('Pehle Settings me webhook URL daalein.', true); return; }
            toast('Webhook retry bheja ja raha hai...');
            Store.sendWebhook(order).then(function (ok) { toast(ok ? 'Webhook bhej diya gaya.' : 'Webhook fail hua. WhatsApp link use karein.', !ok); });
            return;
        }

        if (target.closest('#test-whatsapp')) {
            var url = Store.whatsappURL('✅ Test message from Arc Line Energy admin panel.');
            if (url) window.open(url, '_blank', 'noopener');
            else toast('Pehle WhatsApp number set karein.', true);
            return;
        }
        if (target.closest('#test-webhook')) {
            Store.sendWebhook({
                id: 'TEST-' + Date.now(), customer: { name: 'Test', email: 'test@example.com' },
                items: [{ name: 'Test Product', qty: 1, price: 100 }], total: 100, createdAt: Date.now()
            }).then(function (ok) { toast(ok ? 'Test webhook successful!' : 'Webhook fail hua. URL/API check karein.', !ok); });
            return;
        }
        if (target.closest('#reset-data')) {
            if (!confirm('Sab data delete kar ke reset karein?')) return;
            Object.keys(Store.keys).forEach(function (key) { localStorage.removeItem(Store.keys[key]); });
            sessionStorage.removeItem(Store.keys.admin);
            Promise.resolve(Store.clearProjectFiles ? Store.clearProjectFiles() : false).then(function () {
                location.reload();
            });
        }
    }

    function init() {
        if (!Store.isAdmin()) {
            document.getElementById('admin-login').hidden = false;
        } else {
            showApp();
        }

        document.getElementById('admin-login-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var password = new FormData(e.target).get('password');
            if (Store.adminLogin(password)) {
                showApp();
                toast('Admin panel me welcome!');
            } else {
                document.getElementById('admin-login-error').textContent = 'Galat password. Try again.';
            }
        });
        document.getElementById('product-form').addEventListener('submit', handleProductSubmit);
        document.getElementById('brand-form').addEventListener('submit', handleBrandSubmit);
        document.getElementById('project-form').addEventListener('submit', handleProjectSubmit);
        document.getElementById('settings-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var data = new FormData(e.target);
            Store.saveSettings({
                adminPassword: String(data.get('adminPassword') || 'admin123'),
                whatsappNumber: String(data.get('whatsappNumber') || '').replace(/[^0-9]/g, ''),
                whatsappWebhook: String(data.get('whatsappWebhook') || '').trim()
            });
            fillSettings();
            toast('Settings save ho gayin.');
        });
        var fileInput = document.getElementById('product-image-file');
        fileInput.addEventListener('change', function () {
            var file = fileInput.files && fileInput.files[0];
            var preview = document.getElementById('image-preview');
            var empty = document.getElementById('image-preview-empty');
            if (!file) { preview.hidden = true; empty.hidden = false; return; }
            compressImage(file).then(function (dataUrl) {
                preview.src = dataUrl;
                preview.hidden = false;
                empty.hidden = true;
            });
        });
        var brandFileInput = document.getElementById('brand-logo-file');
        brandFileInput.addEventListener('change', function () {
            var file = brandFileInput.files && brandFileInput.files[0];
            var preview = document.getElementById('brand-logo-preview');
            var empty = document.getElementById('brand-logo-preview-empty');
            if (!file) { preview.hidden = true; empty.hidden = false; return; }
            compressImage(file, 500, 'image/png').then(function (dataUrl) {
                preview.src = dataUrl;
                preview.hidden = false;
                empty.hidden = true;
            });
        });
        var projectFileInput = document.getElementById('project-pdf-file');
        projectFileInput.addEventListener('change', function () {
            var file = projectFileInput.files && projectFileInput.files[0];
            var current = document.getElementById('project-current-file');
            if (!file) return;
            current.textContent = 'Selected PDF: ' + file.name + ' (' + formatSize(file.size) + ')';
            current.hidden = false;
        });
        document.addEventListener('click', handleClick);
        Store.onChange(function () { if (Store.isAdmin()) renderAll(); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
