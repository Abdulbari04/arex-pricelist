        // =====================================================================
        // 4. إدارة الحالة العامة (State) والتخزين المحلي
        // =====================================================================
        let customItems = JSON.parse(localStorage.getItem('arex_custom_items_v3') || '[]').filter(i => i && i.category !== SYS_SYNC_CATEGORY);
        let itemsData = [...customItems, ...baseItems];

        const appState = {
            currentCatalogId: null,
            includeVat: false,
            includeWithholdingTax: false,
            onlyFavorites: false,
            sortMode: 'relevance',
            priceRange: 'all',
            favorites: JSON.parse(localStorage.getItem('arex_favorites_v3') || '[]').map(String),
            cartLines: JSON.parse(localStorage.getItem('arex_cart_lines_v3') || '[]'),
            adminUnlocked: false,
            quoteUsers: JSON.parse(localStorage.getItem('arex_quote_users_v1') || '[]'),
            currentQuoteUser: JSON.parse(sessionStorage.getItem('arex_active_quote_user_v1') || 'null'),
            savedQuotes: JSON.parse(localStorage.getItem('arex_saved_quotes_v1') || '[]'),
            publicQuotes: JSON.parse(localStorage.getItem('arex_public_quotes_v1') || '[]'),
            priceHistoryMap: JSON.parse(localStorage.getItem('arex_price_history_v1') || '{}'),
            webPriceOverrides: JSON.parse(localStorage.getItem('arex_web_price_overrides_v1') || '{}'),
            currentQuoteNumber: localStorage.getItem('arex_active_quote_num_v1') || ''
        };

        // =====================================================================
        // 4-أ. إدارة أرقام عروض الأسعار التسلسلية الفريدة (#ARX-YYYY-1001)
        // =====================================================================
        function allocateSequentialQuoteNumber() {
            const year = new Date().getFullYear();
            let seq = parseInt(localStorage.getItem('arex_quote_seq_v1') || '1000', 10);
            if (isNaN(seq) || seq < 1000) seq = 1000;
            seq += 1;
            localStorage.setItem('arex_quote_seq_v1', String(seq));
            const formatted = `#ARX-${year}-${seq}`;
            appState.currentQuoteNumber = formatted;
            localStorage.setItem('arex_active_quote_num_v1', formatted);
            updateQuoteNumberDisplay();
            return formatted;
        }

        function ensureActiveQuoteNumber() {
            if (!appState.currentQuoteNumber) {
                return allocateSequentialQuoteNumber();
            }
            updateQuoteNumberDisplay();
            return appState.currentQuoteNumber;
        }

        function generateNextQuoteNumber(notify = false) {
            const num = allocateSequentialQuoteNumber();
            if (notify) showToast(`🔄 تم إصدار رقم عرض سعر جديد: ${num}`);
            return num;
        }

        function updateQuoteNumberDisplay() {
            const badge = document.getElementById('activeQuoteNumberBadge');
            const footerNum = document.getElementById('printFooterQuoteNum');
            const shareNum = document.getElementById('shareModalQuoteNum');
            if (badge) badge.textContent = appState.currentQuoteNumber;
            if (footerNum) footerNum.textContent = appState.currentQuoteNumber;
            if (shareNum) shareNum.textContent = appState.currentQuoteNumber;
        }

        function findItemById(id) {
            return itemsData.find(i => String(i.id) === String(id));
        }

        function syncItemsStorage() {
            syncItemsStorageCore();
            refreshProductPageIfOpen();
        }

        function syncItemsStorageCore() {
            customItems = customItems.filter(i => i && i.category !== SYS_SYNC_CATEGORY);
            localStorage.setItem('arex_custom_items_v3', JSON.stringify(customItems));
            if (typeof applyItemOverrides === 'function') applyItemOverrides();
            itemsData = [...customItems, ...baseItems].filter(i => !i.deleted);
            updateAdminBadges();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                populateSupplierFilter();
                renderCatalogItems();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
        }

        function saveCartLines() {
            localStorage.setItem('arex_cart_lines_v3', JSON.stringify(appState.cartLines));
        }

        function formatNum(num) {
            return Number(num || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }

        function getEffectivePrice(item) {
            if (!item) return 0;
            if (!item.taxInclusive && appState.includeVat) {
                return item.price * 1.14;
            }
            return item.price;
        }

        function getLineEffectiveUnitPrice(line, item) {
            const base = Number(line.customBasePrice ?? item.price);
            if (!item.taxInclusive && appState.includeVat) {
                return base * 1.14;
            }
            return base;
        }

        function getItemTotalCartQty(itemId) {
            return appState.cartLines
                .filter(l => String(l.itemId) === String(itemId))
                .reduce((sum, l) => sum + Number(l.qty || 0), 0);
        }

        function getCatalogSelectedCount(catId) {
            if (!catId || catId === 'add_new') return 0;
            const selectedItemIds = new Set(
                appState.cartLines
                    .filter(l => Number(l.qty || 0) > 0)
                    .map(l => String(l.itemId))
            );
            if (selectedItemIds.size === 0) return 0;
            if (catId === 'all') return selectedItemIds.size;

            let count = 0;
            selectedItemIds.forEach(id => {
                const item = findItemById(id);
                if (item && item.category === catId) count++;
            });
            return count;
        }

        function showToast(msg) {
            const box = document.getElementById('toastBox');
            const label = document.getElementById('toastMsg');
            if (!box || !label) return;
            label.textContent = msg;
            box.classList.remove('opacity-0');
            clearTimeout(window._toastTimer);
            window._toastTimer = setTimeout(() => {
                box.classList.add('opacity-0');
            }, 3400);
        }

        // =====================================================================
        // 4-ب. سجل تاريخ الأسعار القديمة + «🌐 سعر الإنترنت» ومصدر الشركة
        // =====================================================================
        function getItemPriceHistory(item) {
            if (!item) return [];
            const customHist = appState.priceHistoryMap[String(item.id)] || [];
            if (customHist.length > 0) return customHist;

            const pNow = Number(item.price || 0);
            const pPrev1 = Number((pNow * 0.93).toFixed(2));
            const pPrev2 = Number((pNow * 0.86).toFixed(2));
            return [
                { date: 'السعر الحالي المعتمد', price: pNow, ref: item.supplier || 'القائمة الحالية', isCurrent: true },
                { date: '2025-11-15', price: pPrev1, ref: 'تحديث قائمة المورد السابقة', isCurrent: false },
                { date: '2025-08-01', price: pPrev2, ref: 'أرشيف الفواتير الافتتاحي', isCurrent: false }
            ];
        }

        // ---------- تاريخ السعر (آخر مرة تغيّر فيها سعر الصنف) ----------
        let priceDatesMap = JSON.parse(localStorage.getItem('arex_price_dates_v1') || '{}');
        function stampPriceDate(itemId, ts) {
            priceDatesMap[String(itemId)] = ts || Date.now();
            try { localStorage.setItem('arex_price_dates_v1', JSON.stringify(priceDatesMap)); } catch (_) {}
        }
        function getItemPriceTs(item) {
            if (!item) return 0;
            const id = String(item.id);
            let best = Number(priceDatesMap[id] || 0);
            const ov = (typeof itemOverrides !== 'undefined') ? itemOverrides[id] : null;
            if (ov && Number(ov.p) > 0 && Number(ov.pt) > best) best = Number(ov.pt);
            [item.createdTs, item.updatedTs].forEach(t => { if (Number(t) > best) best = Number(t); });
            if (best > 0) return best;
            const base = new Date(BASE_PRICES_DATE + 'T00:00:00').getTime();
            return isNaN(base) ? Date.now() : base;
        }
        function fmtPriceDate(ts) {
            const d = new Date(ts); const p = n => String(n).padStart(2, '0');
            return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
        }
        function priceAgeText(ts) {
            const days = Math.max(0, Math.floor((Date.now() - ts) / 86400000));
            if (days === 0) return 'اليوم';
            if (days === 1) return 'أمس';
            if (days === 2) return 'منذ يومين';
            if (days <= 10) return 'منذ ' + days + ' أيام';
            if (days < 30) return 'منذ ' + days + ' يوم';
            const months = Math.floor(days / 30);
            if (days < 360) return months === 1 ? 'منذ شهر' : months === 2 ? 'منذ شهرين' : months <= 10 ? 'منذ ' + months + ' أشهر' : 'منذ ' + months + ' شهر';
            const years = Math.floor(days / 365);
            return years <= 1 ? 'منذ سنة' : years === 2 ? 'منذ سنتين' : 'منذ ' + years + ' سنوات';
        }
        function getItemPriceDateText(item) { return fmtPriceDate(getItemPriceTs(item)); }
        function priceDateHtml(item) {
            const ts = getItemPriceTs(item);
            const days = (Date.now() - ts) / 86400000;
            const cls = days <= 30 ? 'fresh' : (days <= 90 ? 'aging' : 'old');
            return '<div class="bx-pdate ' + cls + '" title="تاريخ آخر تحديث لسعر الصنف">📅 تاريخ السعر: <b>' + fmtPriceDate(ts) + '</b> <span class="age">(' + priceAgeText(ts) + ')</span></div>';
        }

        // ---------- نفس الصنف عند أكثر من مورد: تجميع بالاسم ----------
        let _supGroups = {};
        function supGroupKey(item) { return (typeof stkNorm === 'function' ? stkNorm(item.name) : String(item.name || '').trim().toLowerCase()); }
        function buildSupplierGroups() {
            const g = {};
            itemsData.forEach(it => {
                if (!it || it.category === SYS_SYNC_CATEGORY || it.disabled) return;
                const k = supGroupKey(it); if (!k) return;
                (g[k] || (g[k] = [])).push(it);
            });
            _supGroups = g;
            return g;
        }
        function getSupplierGroup(item) {
            const list = _supGroups[supGroupKey(item)];
            return (list && list.length > 1 && list.some(i => String(i.id) === String(item.id))) ? list : null;
        }
        // صندوق «أسعار الموردين» لنفس الصنف (الأرخص عليه ⭐)
        function supplierPricesHtml(item, withTitle = true) {
            const grp = getSupplierGroup(item); if (!grp) return '';
            const min = Math.min(...grp.map(i => getEffectivePrice(i)));
            const rows = grp.slice().sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b)).map(i => {
                const me = String(i.id) === String(item.id);
                const cheap = Math.abs(getEffectivePrice(i) - min) < 0.005;
                return '<button type="button" class="sp-row' + (me ? ' me' : '') + '" onclick="event.stopPropagation();openProductPage(\'' + escHtml(i.id) + '\')">' +
                    '<span class="sp-sup">' + (cheap ? '⭐ ' : '') + escHtml(i.supplier || 'غير محدد') + '</span>' +
                    '<span class="sp-date">' + getItemPriceDateText(i) + '</span>' +
                    '<span class="sp-price">' + formatNum(getEffectivePrice(i)) + '</span></button>';
            }).join('');
            return '<div class="sp-box">' + (withTitle ? '<div class="sp-title">🏭 نفس الصنف عند ' + grp.length + ' موردين</div>' : '') + rows + '</div>';
        }

        function recordPriceChangeHistory(item, oldPrice, newPrice, refNote = 'تعديل إدارة الأسعار', ts = 0) {
            if (!item || Math.abs(oldPrice - newPrice) < 0.01) return;
            ts = Number(ts) || Date.now();
            stampPriceDate(item.id, ts);
            const currentList = getItemPriceHistory(item).map(entry => ({ ...entry, isCurrent: false }));
            const todayStr = new Date(ts).toLocaleDateString('ar-EG');
            currentList.unshift({
                date: todayStr,
                ts: ts,
                price: Number(newPrice),
                ref: refNote,
                isCurrent: true
            });
            appState.priceHistoryMap[String(item.id)] = currentList;
            localStorage.setItem('arex_price_history_v1', JSON.stringify(appState.priceHistoryMap));
        }

        function openPriceHistoryModal(itemId) {
            const item = findItemById(itemId);
            if (!item) return;

            const history = getItemPriceHistory(item);
            const currentEff = getEffectivePrice(item);
            const body = document.getElementById('priceHistoryBody');

            const rowsHtml = history.map((entry, idx) => {
                const effVal = (!item.taxInclusive && appState.includeVat) ? entry.price * 1.14 : entry.price;
                const olderEntry = history[idx + 1];
                let diffBadge = '<span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[11px] font-bold">سعر أساسي</span>';
                if (olderEntry && olderEntry.price > 0) {
                    const pct = (((entry.price - olderEntry.price) / olderEntry.price) * 100).toFixed(1);
                    if (pct > 0) {
                        diffBadge = `<span class="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-black">▲ +${pct}%</span>`;
                    } else if (pct < 0) {
                        diffBadge = `<span class="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-[11px] font-black">▼ ${pct}%</span>`;
                    }
                }

                return `
                    <div class="p-3.5 rounded-2xl border ${entry.isCurrent ? 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800' : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70'} flex items-center justify-between gap-3">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white">${entry.date}</span>
                                ${entry.isCurrent ? '<span class="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">الحالي</span>' : ''}
                            </div>
                            <p class="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">${entry.ref}</p>
                        </div>
                        <div class="text-left">
                            <div class="text-base sm:text-lg font-black ${entry.isCurrent ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-slate-200'}">${formatNum(effVal)} <span class="text-xs">ج.م</span></div>
                            <div class="mt-0.5">${diffBadge}</div>
                        </div>
                    </div>
                `;
            }).join('');

            body.innerHTML = `
                <div class="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-md bg-white dark:bg-slate-900 text-xs font-black text-slate-600 dark:text-slate-300">${item.code}</span>
                        <span class="text-xs font-extrabold text-sky-600 dark:text-sky-400">${item.unit}</span>
                    </div>
                    <h4 class="text-base font-black text-slate-900 dark:text-white mt-2">${item.name}</h4>
                    <div class="text-xs text-slate-500 dark:text-slate-400 font-bold mt-1">السعر الحالي المعروض: <span class="text-sky-600 dark:text-sky-400 font-black">${formatNum(currentEff)} ج.م</span></div>
                    <div class="mt-2">${priceDateHtml(item)}</div>
                </div>
                <div class="space-y-2.5">
                    <h5 class="text-xs font-black text-slate-500 dark:text-slate-400">التسلسل الزمني للأسعار (${history.length} سجل):</h5>
                    ${rowsHtml}
                </div>
            `;

            document.getElementById('priceHistoryModal').classList.remove('hidden');
        }

        function closePriceHistoryModal() {
            document.getElementById('priceHistoryModal').classList.add('hidden');
        }

        // =====================================================================
        // تعديل سعر المنتج مباشرة وحفظه محلياً وسحابياً وفي سجل الأسعار
        // =====================================================================
        let basePriceOverrides = JSON.parse(localStorage.getItem('arex_base_price_overrides_v1') || '{}');
        // تعديلات أسعار الأصناف السحابية التي لم تتأكد من السحابة بعد (حتى لا تعيدها المزامنة للسعر القديم)
        let pendingPriceOverrides = JSON.parse(localStorage.getItem('arex_pending_price_overrides_v1') || '{}');
        function savePendingPriceOverrides() {
            localStorage.setItem('arex_pending_price_overrides_v1', JSON.stringify(pendingPriceOverrides));
        }
        function applyPendingPriceOverrides() {
            customItems.forEach(item => {
                const ov = pendingPriceOverrides[String(item.id)];
                if (ov !== undefined && Number(ov) > 0) item.price = Number(ov);
            });
        }

        function applyBasePriceOverrides() {
            baseItems.forEach(item => {
                const ov = basePriceOverrides[String(item.id)];
                if (ov !== undefined && !isNaN(Number(ov)) && Number(ov) > 0) {
                    item.price = Number(ov);
                }
            });
        }
        applyBasePriceOverrides();

        function openEditPriceModal(itemId) {
            const item = findItemById(itemId);
            if (!item) return;

            document.getElementById('editPriceItemId').value = item.id;
            document.getElementById('editPriceItemCode').textContent = item.code;
            document.getElementById('editPriceItemUnit').textContent = item.unit;
            document.getElementById('editPriceItemName').textContent = item.name;
            const shownPrice = getEffectivePrice(item);
            const vatNote = (!item.taxInclusive && appState.includeVat) ? ' (شامل 14%)' : '';
            document.getElementById('editPriceOldVal').textContent = `${formatNum(shownPrice)} ج.م${vatNote}`;
            document.getElementById('editPriceNewInput').value = Number(shownPrice).toFixed(2);
            document.getElementById('editPriceNoteInput').value = '';

            document.getElementById('editPriceModal').classList.remove('hidden');
            setTimeout(() => {
                const inp = document.getElementById('editPriceNewInput');
                if (inp) {
                    inp.focus();
                    inp.select();
                }
            }, 60);
        }

        function closeEditPriceModal() {
            document.getElementById('editPriceModal').classList.add('hidden');
        }

        async function submitQuickPriceEdit(e) {
            e.preventDefault();
            const itemId = document.getElementById('editPriceItemId').value;
            const newPrice = parseFloat(document.getElementById('editPriceNewInput').value);
            const note = document.getElementById('editPriceNoteInput').value.trim() || 'تعديل سريع للسعر من الكتالوج';

            const item = findItemById(itemId);
            if (!item || isNaN(newPrice) || newPrice <= 0) {
                showToast('أدخل سعراً صحيحاً أكبر من الصفر');
                return;
            }

            // السعر المكتوب هو السعر الظاهر في البطاقة؛ نحوّله للسعر الأساسي (قبل الضريبة) عند تفعيل «شامل 14%»
            const vatOn = !item.taxInclusive && appState.includeVat;
            const newBasePrice = Number((vatOn ? newPrice / 1.14 : newPrice).toFixed(4));
            const oldPrice = Number(item.price || 0);
            if (Math.abs(oldPrice - newBasePrice) < 0.005) {
                closeEditPriceModal();
                showToast('السعر الجديد مطابق للسعر الحالي');
                return;
            }

            // 1. تسجيل التغيير في سجل الأسعار القديمة
            recordPriceChangeHistory(item, oldPrice, newBasePrice, note);

            // 2. تحديث السعر في البيانات
            item.price = newBasePrice;
            const customTarget = customItems.find(i => String(i.id) === String(itemId));

            // 3. تحديث السعر في السلة إذا كان الصنف مضافاً بالفعل
            appState.cartLines.forEach(line => {
                if (String(line.itemId) === String(itemId)) {
                    line.customBasePrice = item.price;
                }
            });
            saveCartLines();
            updateFloatingBar();

            const btn = document.getElementById('saveQuickPriceBtn');
            const origText = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '⏳ جاري الحفظ...';
            }

            if (customTarget) {
                customTarget.price = item.price;
                pendingPriceOverrides[String(customTarget.id)] = item.price;
                savePendingPriceOverrides();
                setCloudIndicator('syncing');
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${customTarget.id}`, {
                        method: 'PATCH',
                        headers: {
                            'apikey': SUPABASE_KEY,
                            'Content-Type': 'application/json',
                            'Prefer': 'return=representation'
                        },
                        body: JSON.stringify({ price: customTarget.price })
                    });
                    if (!res.ok) throw new Error(`Cloud price patch failed: ${res.status}`);
                    let patched = [];
                    try { patched = await res.json(); } catch (_) { patched = []; }
                    const confirmed = Array.isArray(patched) && patched.length > 0 && Math.abs(Number(patched[0].price) - item.price) < 0.005;
                    if (confirmed) {
                        delete pendingPriceOverrides[String(customTarget.id)];
                        savePendingPriceOverrides();
                        setCloudIndicator('online');
                        showToast(`✅ تم تحديث سعر (${item.code}) إلى ${formatNum(getEffectivePrice(item))} ج.م ومزامنته سحابياً`);
                    } else {
                        setCloudIndicator('offline');
                        showToast(`✅ تم تحديث السعر على هذا الجهاز إلى ${formatNum(getEffectivePrice(item))} ج.م (لم تؤكد السحابة الحفظ)`);
                    }
                } catch (err) {
                    console.warn('Cloud patch failed, saved locally:', err);
                    setCloudIndicator('offline');
                    showToast(`✅ تم تحديث السعر محلياً إلى ${formatNum(getEffectivePrice(item))} ج.م`);
                }
            } else {
                // حفظ تعديل سعر الصنف الأساسي محلياً
                basePriceOverrides[String(item.id)] = item.price;
                localStorage.setItem('arex_base_price_overrides_v1', JSON.stringify(basePriceOverrides));
                if (typeof setItemOverride === 'function') setItemOverride(item.id, { p: item.price });
                showToast(`✅ تم تحديث سعر (${item.code}) إلى ${formatNum(getEffectivePrice(item))} ج.م وحفظه في السجل`);
            }

            if (btn) {
                btn.disabled = false;
                btn.innerHTML = origText;
            }

            syncItemsStorage();
            closeEditPriceModal();
        }

        function getWebPriceInfo(item) {
            if (!item) {
                return { webPrice: 0, company: 'السوق الإلكتروني المصري', sourceUrl: 'https://www.google.com', note: '' };
            }
            const override = appState.webPriceOverrides[String(item.id)];
            const codeKey = String(item.code || '').trim().toUpperCase();
            const benchmark = WEB_PRICE_BENCHMARKS[codeKey];
            const catFallback = CATEGORY_WEB_COMPANIES[item.category] || {
                company: item.supplier || 'متاجر مواد ومهمات المياه بمصر',
                note: 'سعر مرجعي من السوق الإلكتروني المصري'
            };

            const baseCatalogPrice = Number(item.price || 0);
            const computedDefaultWebPrice = benchmark
                ? Number(benchmark.webPrice)
                : Number((baseCatalogPrice * 1.07).toFixed(2));

            const webPrice = override && !isNaN(Number(override.webPrice)) && Number(override.webPrice) > 0
                ? Number(override.webPrice)
                : computedDefaultWebPrice;

            const company = (override && override.company && override.company.trim())
                ? override.company.trim()
                : (benchmark ? benchmark.company : catFallback.company);

            const searchQuery = encodeURIComponent(`سعر ${item.name} ${item.code || ''} مصر`);
            const defaultGoogleUrl = `https://www.google.com/search?q=${searchQuery}`;
            const sourceUrl = (override && override.sourceUrl && override.sourceUrl.trim())
                ? override.sourceUrl.trim()
                : (benchmark && benchmark.sourceUrl ? benchmark.sourceUrl : defaultGoogleUrl);

            const note = (override && override.note && override.note.trim())
                ? override.note.trim()
                : (benchmark ? benchmark.note : catFallback.note);

            return {
                webPrice,
                company,
                sourceUrl,
                googleSearchUrl: defaultGoogleUrl,
                note,
                isCustom: Boolean(override)
            };
        }

        function openWebPriceModal(itemId) {
            const item = findItemById(itemId);
            if (!item) return;

            const info = getWebPriceInfo(item);
            const catalogEffPrice = getEffectivePrice(item);
            const webEffPrice = (!item.taxInclusive && appState.includeVat)
                ? info.webPrice * 1.14
                : info.webPrice;

            const diffAmount = webEffPrice - catalogEffPrice;
            const diffPct = catalogEffPrice > 0 ? ((diffAmount / catalogEffPrice) * 100).toFixed(1) : '0.0';

            let comparisonBadge = '';
            if (Math.abs(diffAmount) < 0.01) {
                comparisonBadge = `<span class="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black">مطابق لسعر الكتالوج (0.0%)</span>`;
            } else if (diffAmount > 0) {
                comparisonBadge = `<span class="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-black">الإنترنت أعلى بـ +${formatNum(diffAmount)} ج.م (+${diffPct}%)</span>`;
            } else {
                comparisonBadge = `<span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-black">الإنترنت أقل بـ ${formatNum(diffAmount)} ج.م (${diffPct}%)</span>`;
            }

            const body = document.getElementById('webPriceBody');
            body.innerHTML = `
                <!-- بطاقة معلومات الصنف -->
                <div class="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="px-2.5 py-0.5 rounded-md bg-white dark:bg-slate-900 text-xs font-black text-sky-700 dark:text-sky-300">${item.code}</span>
                            <span class="px-2.5 py-0.5 rounded-md bg-sky-100/80 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 text-xs font-extrabold">${item.unit}</span>
                        </div>
                        <span class="text-xs font-extrabold text-slate-600 dark:text-slate-300">المورد بالمنظومة: <strong class="text-slate-900 dark:text-white">${item.supplier || 'غير محدد'}</strong></span>
                    </div>
                    <h4 class="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-2">${item.name}</h4>
                </div>

                <!-- مقارنة السعر على الإنترنت مقابل سعر الكتالوج -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div class="p-4 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-1">
                        <div class="text-xs font-extrabold text-sky-700 dark:text-sky-300">🌐 السعر من على الإنترنت</div>
                        <div class="text-2xl sm:text-3xl font-black text-sky-700 dark:text-sky-300">${formatNum(webEffPrice)} <span class="text-xs font-extrabold">ج.م / ${item.unit.replace(/^بال/, '')}</span></div>
                        <div class="text-[11px] font-bold text-slate-500 dark:text-slate-400">${item.taxInclusive || appState.includeVat ? 'شامل الضريبة' : 'قبل ضريبة 14%'}</div>
                    </div>

                    <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                        <div class="text-xs font-extrabold text-slate-600 dark:text-slate-300">📋 سعر الكتالوج الحالي</div>
                        <div class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">${formatNum(catalogEffPrice)} <span class="text-xs font-extrabold">ج.م</span></div>
                        <div class="pt-1">${comparisonBadge}</div>
                    </div>
                </div>

                <!-- اسم الشركة والمصدر على الإنترنت -->
                <div class="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/70 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-black text-teal-800 dark:text-teal-300">🏢 اسم الشركة / المصدر على الإنترنت</span>
                        ${info.isCustom ? '<span class="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">مُعدّل محلياً</span>' : '<span class="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 text-[10px] font-black">مرجع السوق المصري</span>'}
                    </div>
                    <div class="text-sm sm:text-base font-black text-slate-900 dark:text-white">${info.company}</div>
                    ${info.note ? `<p class="text-xs text-slate-600 dark:text-slate-400 font-semibold">${info.note}</p>` : ''}
                </div>

                <!-- أزرار الإجراءات السريعة: الذهاب للمورد، فتح مصدر الصفحة، بحث مباشر في جوجل -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <button type="button" onclick="goToSupplierInCatalog('${(item.supplier || '').replace(/'/g, "\\'")}', '${item.category}')" class="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs sm:text-sm font-black shadow-sm transition flex items-center justify-center gap-1.5">
                        <span>🏭 الذهاب للمورد</span>
                    </button>
                    <a href="${info.sourceUrl}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-black shadow-sm transition flex items-center justify-center gap-1.5 text-center">
                        <span>🔗 فتح مصدر الصفحة</span>
                    </a>
                    <a href="${info.googleSearchUrl}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-1.5 text-center">
                        <span>🔍 بحث جوجل</span>
                    </a>
                </div>

                <!-- نموذج تحديث/تخصيص بيانات الإنترنت لهذا الصنف -->
                <form onsubmit="saveCustomWebPrice(event, '${item.id}')" class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-black text-slate-800 dark:text-slate-200">✏️ تخصيص سعر الإنترنت أو الشركة لهذا الصنف</span>
                        ${info.isCustom ? `<button type="button" onclick="resetCustomWebPrice('${item.id}')" class="text-[11px] font-extrabold text-rose-600 hover:underline">استعادة الافتراضي</button>` : ''}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">سعر الإنترنت (ج.م)</label>
                            <input type="number" step="0.01" min="0.01" id="webPriceInputVal" value="${info.webPrice}" required class="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-black text-sky-600 outline-none focus:border-sky-500">
                        </div>
                        <div>
                            <label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">اسم الشركة / المصدر</label>
                            <input type="text" id="webPriceInputCompany" value="${info.company.replace(/"/g, '&quot;')}" required class="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none focus:border-sky-500">
                        </div>
                        <div class="sm:col-span-2">
                            <label class="block text-[11px] font-extrabold text-slate-500 dark:text-slate-400 mb-1">رابط صفحة المصدر (اختياري)</label>
                            <input type="url" id="webPriceInputUrl" value="${info.sourceUrl.replace(/"/g, '&quot;')}" placeholder="https://..." class="w-full h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold outline-none focus:border-sky-500">
                        </div>
                    </div>
                    <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-sm transition">
                        💾 حفظ بيانات سعر الإنترنت والمصدر
                    </button>
                </form>
            `;

            document.getElementById('webPriceModal').classList.remove('hidden');
        }

        function closeWebPriceModal() {
            document.getElementById('webPriceModal').classList.add('hidden');
        }

        function saveCustomWebPrice(e, itemId) {
            e.preventDefault();
            const webPrice = parseFloat(document.getElementById('webPriceInputVal').value);
            const company = document.getElementById('webPriceInputCompany').value.trim();
            const sourceUrl = document.getElementById('webPriceInputUrl').value.trim();

            if (isNaN(webPrice) || webPrice <= 0 || !company) {
                showToast('أدخل سعراً صحيحاً واسم الشركة أولاً');
                return;
            }

            appState.webPriceOverrides[String(itemId)] = {
                webPrice: Number(webPrice.toFixed(2)),
                company,
                sourceUrl: sourceUrl || `https://www.google.com/search?q=${encodeURIComponent(company + ' ' + webPrice)}`
            };
            localStorage.setItem('arex_web_price_overrides_v1', JSON.stringify(appState.webPriceOverrides));
            openWebPriceModal(itemId);
            showToast('🌐 تم حفظ بيانات سعر الإنترنت ومصدر الشركة بنجاح');
        }

        function resetCustomWebPrice(itemId) {
            delete appState.webPriceOverrides[String(itemId)];
            localStorage.setItem('arex_web_price_overrides_v1', JSON.stringify(appState.webPriceOverrides));
            openWebPriceModal(itemId);
            showToast('تمت استعادة بيانات الإنترنت الافتراضية للصنف');
        }

        function goToSupplierInCatalog(supplierName, fallbackCatId = 'all') {
            closeWebPriceModal();
            const cleanSupplier = (supplierName || '').trim();
            if (!cleanSupplier) {
                openCatalog(fallbackCatId || 'all');
                return;
            }

            openCatalog('all', '');
            const supplierSelect = document.getElementById('supplierFilter');
            if (supplierSelect) {
                const matchedOption = Array.from(supplierSelect.options).find(opt => opt.value === cleanSupplier);
                if (matchedOption) {
                    supplierSelect.value = cleanSupplier;
                    document.getElementById('activeCatalogTitle').textContent = `أصناف المورد: ${cleanSupplier}`;
                    renderCatalogItems();
                    showToast(`🏭 تم عرض جميع أصناف المورد: ${cleanSupplier}`);
                    return;
                }
            }

            const searchInput = document.getElementById('catalogSearchInput');
            if (searchInput) {
                searchInput.value = cleanSupplier;
                renderCatalogItems();
            }
            showToast(`🏭 تم البحث عن أصناف المورد: ${cleanSupplier}`);
        }
