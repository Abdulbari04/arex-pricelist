        // =====================================================================
        // 8. عرض بطاقات المنتجات بنمط Odoo Kanban + تمييز المختار للسلة
        // =====================================================================
        function getProductMiniSvg(catId) {
            const cat = catalogs.find(c => c.id === catId) || catalogs[1] || baseCatalogs[1];
            return cat.svg;
        }

        function renderCatalogItems() {
            const grid = document.getElementById('productsGrid');
            const countBadge = document.getElementById('activeCatalogCount');
            if (!grid) return;
            buildSupplierGroups();

            const searchTerm = (document.getElementById('catalogSearchInput')?.value || '').trim().toLowerCase();
            const supplierVal = document.getElementById('supplierFilter')?.value || 'all';

            const catalogProducts = itemsData.filter(i => i.category !== SYS_SYNC_CATEGORY && !i.disabled);
            let filtered = appState.currentCatalogId === 'all'
                ? [...catalogProducts]
                : catalogProducts.filter(i => i.category === appState.currentCatalogId);

            if (supplierVal !== 'all') {
                filtered = filtered.filter(i => i.supplier === supplierVal);
            }
            if (appState.onlyFavorites) {
                filtered = filtered.filter(i => appState.favorites.includes(String(i.id)));
            }
            if (searchTerm) {
                filtered = filtered.filter(i =>
                    i.name.toLowerCase().includes(searchTerm) ||
                    i.code.toLowerCase().includes(searchTerm) ||
                    (i.supplier && i.supplier.toLowerCase().includes(searchTerm))
                );
            }

            if (appState.priceRange && appState.priceRange !== 'all') {
                filtered = filtered.filter(i => bxPriceInRange(getEffectivePrice(i), appState.priceRange));
            }

            const bxDiscountPct = (i) => {
                const eff = getEffectivePrice(i);
                if (!(eff > 0)) return 0;
                const w = getWebPriceInfo(i).webPrice;
                const webEff = (!i.taxInclusive && appState.includeVat) ? w * 1.14 : w;
                return ((webEff - eff) / eff) * 100;
            };
            if (appState.sortMode === 'price_asc') filtered.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
            else if (appState.sortMode === 'price_desc') filtered.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
            else if (appState.sortMode === 'discount') filtered.sort((a, b) => bxDiscountPct(b) - bxDiscountPct(a));
            else if (appState.sortMode === 'name') filtered.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));

            if (countBadge) countBadge.textContent = `${filtered.length} منتج`;
            const favBadge = document.getElementById('favCountBadge');
            if (favBadge) favBadge.textContent = appState.favorites.length;

            if (filtered.length === 0) {
                grid.innerHTML = `
                    <div class="col-span-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center">
                        <p class="text-base font-black text-slate-600 dark:text-slate-300">لا توجد أصناف مطابقة لبحثك حالياً.</p>
                    </div>
                `;
                return;
            }

            grid.innerHTML = filtered.map(item => bxCardHtml(item)).join('');
        }
