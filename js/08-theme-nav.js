        // =====================================================================
        // 6. الوضع النهاري / الليلي
        // =====================================================================
        function updateThemeLabel() {
            const isDark = document.documentElement.classList.contains('dark');
            const icon = document.getElementById('themeIcon');
            const text = document.getElementById('themeText');
            if (icon) icon.textContent = isDark ? '☀️' : '🌙';
            if (text) text.textContent = isDark ? 'الوضع النهاري' : 'الوضع الليلي';
        }

        function toggleTheme() {
            document.documentElement.classList.toggle('dark');
            updateThemeLabel();
        }

        function updateAdminBadges() {
            const pendingCount = customItems.filter(i => i.category !== SYS_SYNC_CATEGORY && i.status === 'pending').length;
            const badge = document.getElementById('adminPendingBadge');
            if (!badge) return;
            if (pendingCount > 0) {
                badge.textContent = pendingCount;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }

        // =====================================================================
        // 7. التنقل بين الشاشات الرئيسية والكتالوجات
        // =====================================================================
        function hideAllMainViews() {
            document.getElementById('homeView').classList.add('hidden');
            document.getElementById('catalogView').classList.add('hidden');
            document.getElementById('addItemView').classList.add('hidden');
            document.getElementById('adminView').classList.add('hidden');
            document.getElementById('myQuotesView').classList.add('hidden');
            const productViewEl = document.getElementById('productView');
            if (productViewEl) productViewEl.classList.add('hidden');
            ['stockView', 'importView'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
            if (typeof stkLeave === 'function') stkLeave();
            appState.currentProductId = null;
        }

        function goHome() {
            clearHomeSearch();
            appState.currentCatalogId = null;
            hideAllMainViews();
            document.getElementById('homeView').classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            homeBtn.classList.add('hidden');
            homeBtn.classList.remove('inline-flex');
            renderHomeCatalogs();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }


        function renderHomeCatalogs() {
            const grid = document.getElementById('catalogTilesGrid');
            if (!grid) return;
            grid.innerHTML = stockTileHtml() + productsTileHtml();
        }

        const HOME_TILE_CLS = 'relative w-32 h-32 sm:w-44 sm:h-44 rounded-3xl bg-white dark:bg-[#242f42] border border-slate-200/80 dark:border-slate-700/70 odoo-tile flex items-center justify-center mb-3';
        const HOME_LABEL_CLS = 'text-sm sm:text-lg font-black text-slate-800 dark:text-slate-100 leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition';

        function stockTileHtml() {
            let alerts = 0;
            try { itemsData.forEach(it => { const i = stkInfo(it.id); if (i && i.status !== 'ok') alerts++; }); } catch (_) {}
            const badge = alerts > 0 ? `<span class="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] sm:text-xs font-black shadow">${alerts} تنبيه</span>` : '';
            return `
                <button onclick="openStock('hub')" class="group flex flex-col items-center text-center focus:outline-none w-36 sm:w-48">
                    <div class="${HOME_TILE_CLS}">
                        ${badge}
                        <svg viewBox="0 0 64 64" class="w-20 h-20 sm:w-28 sm:h-28" fill="none" stroke-linejoin="round">
                            <path d="M8 22 32 10l24 12v26L32 60 8 48z" fill="#fbbf24" stroke="#111827" stroke-width="3"/>
                            <path d="M8 22l24 12 24-12M32 34v26" stroke="#111827" stroke-width="3"/>
                            <path d="M20 16l24 12" stroke="#111827" stroke-width="3"/>
                        </svg>
                    </div>
                    <span class="${HOME_LABEL_CLS}">المخازن</span>
                </button>
            `;
        }

        function productsTileHtml() {
            const total = itemsData.filter(i => i.category !== SYS_SYNC_CATEGORY && !i.disabled).length;
            const selected = getCatalogSelectedCount('all');
            const pending = customItems.filter(i => i.category !== SYS_SYNC_CATEGORY && i.status === 'pending').length;
            const badge = selected > 0
                ? `<span title="أصناف مختارة في عرض السعر" class="absolute -top-2 -right-2 min-w-[28px] h-[28px] px-1.5 rounded-full bg-rose-600 text-white border-2 border-white dark:border-slate-900 text-xs font-black flex items-center justify-center shadow">${selected}</span>`
                : (pending > 0 ? `<span class="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] sm:text-xs font-black shadow">${pending} مراجعة</span>` : '');
            return `
                <button onclick="openCatalog('all')" class="group flex flex-col items-center text-center focus:outline-none w-36 sm:w-48">
                    <div class="${HOME_TILE_CLS}">
                        ${badge}
                        <svg viewBox="0 0 48 48" class="w-20 h-20 sm:w-28 sm:h-28" fill="none">
                            <rect x="6" y="9" width="36" height="7" rx="3.5" fill="#14b8a6"/>
                            <rect x="4" y="8" width="5" height="9" rx="2" fill="#0284c7"/>
                            <rect x="6" y="21" width="36" height="7" rx="3.5" fill="#0ea5e9"/>
                            <rect x="39" y="20" width="5" height="9" rx="2" fill="#0d9488"/>
                            <rect x="6" y="33" width="22" height="7" rx="3.5" fill="#f97316"/>
                            <circle cx="36" cy="36.5" r="4.5" fill="#6366f1"/>
                        </svg>
                    </div>
                    <span class="${HOME_LABEL_CLS}">المنتجات</span>
                    <span class="text-[11px] sm:text-xs font-extrabold text-slate-500 dark:text-slate-400 mt-0.5">${total} صنف</span>
                </button>
            `;
        }

        function openCatalog(catId, initialSearch = '') {
            if (catId === 'add_new') {
                appState.currentCatalogId = 'add_new';
                hideAllMainViews();
                document.getElementById('addItemView').classList.remove('hidden');
                const homeBtn = document.getElementById('homeNavBtn');
                homeBtn.classList.remove('hidden');
                homeBtn.classList.add('inline-flex');
                populateAllCatalogDropdowns();
                renderRecentAddedList();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            appState.currentCatalogId = catId;
            hideAllMainViews();
            document.getElementById('catalogView').classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            homeBtn.classList.remove('hidden');
            homeBtn.classList.add('inline-flex');

            const searchInput = document.getElementById('catalogSearchInput');
            if (searchInput) searchInput.value = initialSearch;

            const catObj = catalogs.find(c => c.id === catId) || catalogs[0];
            document.getElementById('activeCatalogTitle').textContent = catObj.name;

            renderSmartCatalogBar();
            populateSupplierFilter();
            renderCatalogItems();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function renderSmartCatalogBar() {
            const bar = document.getElementById('smartCatalogBar');
            if (!bar) return;
            const ordered = [...catalogs.filter(c => c.id === 'all'), ...catalogs.filter(c => c.id !== 'all')];
            bar.innerHTML = ordered.map(cat => {
                const isActive = appState.currentCatalogId === cat.id;
                const selectedCount = getCatalogSelectedCount(cat.id);
                const activeCls = isActive
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-sky-400';
                const redPill = !cat.isAddTile && selectedCount > 0
                    ? `<span class="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black">${selectedCount}</span>`
                    : '';
                return `
                    <button onclick="openCatalog('${cat.id}')" class="px-3.5 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap transition shrink-0 inline-flex items-center gap-1.5 ${activeCls}">
                        <span>${cat.name}</span>
                        ${redPill}
                    </button>
                `;
            }).join('');
        }

        function populateSupplierFilter() {
            const select = document.getElementById('supplierFilter');
            if (!select) return;
            const currentVal = select.value;
            const visibleItems = itemsData.filter(i => i.category !== SYS_SYNC_CATEGORY);
            const scopedItems = appState.currentCatalogId === 'all'
                ? visibleItems
                : visibleItems.filter(i => i.category === appState.currentCatalogId);

            const suppliers = [...new Set(scopedItems.map(i => i.supplier).filter(Boolean))];
            select.innerHTML = `<option value="all">كل الموردين (${suppliers.length})</option>` +
                suppliers.map(s => `<option value="${s}" ${currentVal === s ? 'selected' : ''}>${s}</option>`).join('');
        }


        function openSideMenu() { document.body.classList.add('bx-menu-open'); }
        function closeSideMenu() { document.body.classList.remove('bx-menu-open'); }
        document.addEventListener('click', function (e) {
            if (!document.body.classList.contains('bx-menu-open')) return;
            const box = document.getElementById('headerActions');
            if (box && box.contains(e.target) && e.target.closest('button') && !e.target.closest('.bx-drawer-head')) {
                setTimeout(closeSideMenu, 50);
            }
        });
        (function syncMenuCartBadge() {
            const src = document.getElementById('headerCartCount');
            const dst = document.getElementById('menuCartBadge');
            if (!src || !dst) return;
            const upd = () => { dst.textContent = src.textContent; };
            new MutationObserver(upd).observe(src, { childList: true, characterData: true, subtree: true });
            upd();
        })();
