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
            const pendingCount = customItems.filter(i => i.category !== SYS_SYNC_CATEGORY && i.status === 'pending').length;

            grid.innerHTML = stockTileHtml() + catalogs.map(cat => {
                const isAdd = cat.isAddTile;
                const selectedFromCatCount = getCatalogSelectedCount(cat.id);
                const tileBoxStyle = isAdd
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/35 border-2 border-dashed border-emerald-400/90 dark:border-emerald-500/70'
                    : selectedFromCatCount > 0
                        ? 'bg-white dark:bg-[#242f42] border-2 border-rose-500/80 dark:border-rose-500/80'
                        : 'bg-white dark:bg-[#242f42] border border-slate-200/80 dark:border-slate-700/70';

                const labelColor = isAdd
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-800 dark:text-slate-100';

                const pendingBadgeHtml = isAdd && pendingCount > 0
                    ? `<span class="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow">${pendingCount} مراجعة</span>`
                    : '';

                const selectedRedBadgeHtml = !isAdd && selectedFromCatCount > 0
                    ? `<span title="تم اختيار ${selectedFromCatCount} صنف من هذا الكتالوج" class="absolute -top-2 -right-2 min-w-[26px] h-[26px] px-1.5 rounded-full bg-rose-600 text-white border-2 border-white dark:border-[#111827] text-xs font-black flex items-center justify-center shadow-lg animate-bounce">${selectedFromCatCount}</span>`
                    : '';

                return `
                    <button onclick="openCatalog('${cat.id}')" class="group flex flex-col items-center text-center focus:outline-none w-28 sm:w-32">
                        <div class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl ${tileBoxStyle} odoo-tile flex items-center justify-center mb-3">
                            ${pendingBadgeHtml}
                            ${selectedRedBadgeHtml}
                            ${cat.svg}
                        </div>
                        <span class="text-xs sm:text-sm font-black ${labelColor} leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">
                            ${cat.name}
                        </span>
                    </button>
                `;
            }).join('');
        }

        function stockTileHtml() {
            let alerts = 0;
            try { itemsData.forEach(it => { const i = stkInfo(it.id); if (i && i.status !== 'ok') alerts++; }); } catch (_) {}
            const badge = alerts > 0 ? `<span class="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow">${alerts} تنبيه</span>` : '';
            return `
                <button onclick="openStock('balances')" class="group flex flex-col items-center text-center focus:outline-none w-28 sm:w-32">
                    <div class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white dark:bg-[#242f42] border border-slate-200/80 dark:border-slate-700/70 odoo-tile flex items-center justify-center mb-3">
                        ${badge}
                        <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke-linejoin="round">
                            <path d="M8 22 32 10l24 12v26L32 60 8 48z" fill="#fbbf24" stroke="#111827" stroke-width="3"/>
                            <path d="M8 22l24 12 24-12M32 34v26" stroke="#111827" stroke-width="3"/>
                            <path d="M20 16l24 12" stroke="#111827" stroke-width="3"/>
                        </svg>
                    </div>
                    <span class="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 leading-snug group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">المخازن</span>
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
            bar.innerHTML = catalogs.map(cat => {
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
