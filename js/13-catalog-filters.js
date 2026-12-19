        function toggleFavFilter() {
            appState.onlyFavorites = !appState.onlyFavorites;
            const btn = document.getElementById('favFilterBtn');
            if (btn) btn.classList.toggle('bx-on', appState.onlyFavorites);
            renderCatalogItems();
        }

        function toggleFilterPanel() {
            const panel = document.getElementById('bxFilterPanel');
            const btn = document.getElementById('bxFilterBtn');
            if (!panel) return;
            panel.classList.toggle('hidden');
            if (btn) btn.classList.toggle('bx-on', !panel.classList.contains('hidden'));
        }

        function setCatalogSort(mode) {
            appState.sortMode = mode || 'relevance';
            renderCatalogItems();
        }

        function setPriceRange(key) {
            appState.priceRange = key || 'all';
            document.querySelectorAll('#bxPriceChips .bx-chip').forEach(ch => {
                ch.classList.toggle('bx-on', ch.dataset.range === appState.priceRange);
            });
            renderCatalogItems();
        }

        function bxPriceInRange(price, key) {
            switch (key) {
                case 'lt500': return price < 500;
                case '500_2000': return price >= 500 && price <= 2000;
                case '2000_10000': return price > 2000 && price <= 10000;
                case 'gt10000': return price > 10000;
                default: return true;
            }
        }

        function bxMoney(n) {
            const v = Number(n || 0);
            return v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
        }

        function toggleVatMode() {
            appState.includeVat = document.getElementById('includeVatToggle').checked;
            const quoteVatCb = document.getElementById('quoteVatCheckbox');
            if (quoteVatCb) quoteVatCb.checked = appState.includeVat;
            renderCatalogItems();
            updateFloatingBar();
            if (!document.getElementById('quoteModal').classList.contains('hidden')) {
                renderQuoteTable();
            }
        }

        function toggleQuoteVatCheckbox(checked) {
            appState.includeVat = Boolean(checked);
            const catalogVatCb = document.getElementById('includeVatToggle');
            if (catalogVatCb) catalogVatCb.checked = appState.includeVat;
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
            }
            updateFloatingBar();
            renderQuoteTable();
        }

        function toggleWithholdingTaxCheckbox(checked) {
            appState.includeWithholdingTax = Boolean(checked);
            updateFloatingBar();
            renderQuoteTable();
        }

        function toggleFavoriteItem(itemId) {
            const idStr = String(itemId);
            const idx = appState.favorites.indexOf(idStr);
            if (idx === -1) appState.favorites.push(idStr);
            else appState.favorites.splice(idx, 1);
            localStorage.setItem('arex_favorites_v3', JSON.stringify(appState.favorites));
            renderCatalogItems();
        }
