        // =====================================================================
        // 11-ب. بحث الشاشة الرئيسية + صفحة الصنف الكاملة
        // =====================================================================
        function escHtml(v) {
            return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        function safeHttpUrl(u) {
            const s = String(u || '').trim();
            return /^https?:\/\//i.test(s) ? s : '#';
        }

const BX_ICONS = {"cart": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"9\" cy=\"20\" r=\"1.4\"/><circle cx=\"18\" cy=\"20\" r=\"1.4\"/><path d=\"M2 3h3l2.7 11.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 7H6\"/></svg>", "mark": "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"__F__\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linejoin=\"round\"><path d=\"M6 3h12v18l-6-4.5L6 21z\"/></svg>", "globe": "<svg width=\"17\" height=\"17\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.3\" stroke-linecap=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18\"/></svg>", "clock": "<svg width=\"17\" height=\"17\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>", "down": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 7l6 6 4-4 8 8\"/><path d=\"M15 17h6v-6\"/></svg>", "up": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 17l6-6 4 4 8-8\"/><path d=\"M15 7h6v6\"/></svg>", "eq": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\"><path d=\"M5 9h14M5 15h14\"/></svg>", "truck": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 6h11v10H3zM14 10h4l3 3v3h-7\"/><circle cx=\"7.5\" cy=\"17.5\" r=\"1.8\"/><circle cx=\"17.5\" cy=\"17.5\" r=\"1.8\"/></svg>", "edit": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h4L19 9l-4-4L4 16z\"/><path d=\"M13 7l4 4\"/></svg>", "chart": "<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v18h18\"/><path d=\"M7 15l4-4 3 3 5-6\"/></svg>"};

        function bxBurstSvg() {
            let pts = [];
            const n = 14;
            for (let i = 0; i < n * 2; i++) {
                const r = i % 2 === 0 ? 48 : 38;
                const a = (Math.PI * i) / n;
                pts.push((50 + r * Math.sin(a)).toFixed(1) + ',' + (50 - r * Math.cos(a)).toFixed(1));
            }
            return '<svg viewBox="0 0 100 100"><polygon points="' + pts.join(' ') + '" fill="#e11d48"/></svg>';
        }

        function bxSparkline(history) {
            const pts = history.map(h => Number(h.price)).reverse();
            if (pts.length < 2) return '';
            const min = Math.min(...pts), max = Math.max(...pts);
            const w = 100, h = 30, pad = 3;
            const y = v => (max === min ? h / 2 : pad + (h - pad * 2) * (1 - (v - min) / (max - min)));
            const step = (w - 4) / (pts.length - 1);
            let d = '';
            pts.forEach((v, i) => {
                const x = 2 + step * i;
                d += (i === 0 ? 'M' : 'H' + x.toFixed(1) + ' V') + (i === 0 ? x.toFixed(1) + ',' : '') + y(v).toFixed(1) + ' ';
            });
            const lastX = 2 + step * (pts.length - 1);
            return '<svg class="bx-spark" viewBox="0 0 100 30" preserveAspectRatio="none">' +
                '<path d="' + d + 'V' + h + ' H2 Z" fill="#e5e7eb" opacity=".75"/>' +
                '<path d="' + d + '" fill="none" stroke="#111827" stroke-width="1.6" vector-effect="non-scaling-stroke"/>' +
                '<circle cx="' + lastX.toFixed(1) + '" cy="' + y(pts[pts.length - 1]).toFixed(1) + '" r="1.8" fill="#111827"/></svg>';
        }

        function bxCartRow(item, qty, isPipe) {
            const id = escHtml(item.id);
            if (qty <= 0) {
                const label = 'أضف لعرض السعر';
                return '<button type="button" onclick="updateCartQty(\'' + id + '\', ' + (isPipe ? 6 : 1) + ')" class="bx-btn bx-btn-y">' + BX_ICONS.cart + '<span>' + label + '</span></button>';
            }
            const pipes = isPipe ? '<div class="bx-pipes" style="margin-bottom:8px">' +
                '<button type="button" onclick="updateCartQty(\'' + id + '\', -6)">-6م</button>' +
                '<button type="button" onclick="updateCartQty(\'' + id + '\', -1)">-1م</button>' +
                '<button type="button" onclick="updateCartQty(\'' + id + '\', 1)">+1م</button>' +
                '<button type="button" class="pri" onclick="updateCartQty(\'' + id + '\', 6)">+عود</button></div>' : '';
            const step = '<div class="bx-step">' +
                '<button type="button" onclick="updateCartQty(\'' + id + '\', -1)" style="background:#ffe4e6;color:#be123c">-</button>' +
                '<input type="number" step="any" min="0" value="' + qty + '" aria-label="الكمية" onchange="setItemDirectCartQty(\'' + id + '\', this.value)" onkeydown="if(event.key===\'Enter\'){this.blur();}">' +
                '<span class="u">' + escHtml(item.unit) + '</span>' +
                '<button type="button" onclick="updateCartQty(\'' + id + '\', 1)" style="background:#facc15;color:#111827">+</button></div>';
            return (isPipe ? '<div style="flex:1;min-width:0">' + pipes + step + '</div>' : step);
        }

        function bxCardHtml(item) {
            const id = escHtml(item.id);
            const effPrice = getEffectivePrice(item);
            const isFav = appState.favorites.includes(String(item.id));
            const qty = getItemTotalCartQty(item.id);
            const isPending = item.status === 'pending';
            const isPipe = item.category === 'pipes' || item.unit === 'بالمتر';
            const catObj = catalogs.find(c => c.id === item.category);
            const catName = catObj ? catObj.name : '';

            const web = getWebPriceInfo(item);
            const webEff = (!item.taxInclusive && appState.includeVat) ? web.webPrice * 1.14 : web.webPrice;
            const pct = effPrice > 0 ? ((webEff - effPrice) / effPrice) * 100 : 0;
            const absPct = Math.abs(pct).toFixed(0);

            let cmp;
            if (pct >= 0.5) cmp = '<div class="bx-tag bx-green">' + BX_ICONS.down + '<span class="t">أرخص ' + absPct + '% من السوق</span></div>';
            else if (pct <= -0.5) cmp = '<div class="bx-tag bx-red">' + BX_ICONS.up + '<span class="t">السوق أرخص ' + absPct + '%</span></div>';
            else cmp = '<div class="bx-tag bx-gray">' + BX_ICONS.eq + '<span class="t">مطابق لسعر الإنترنت</span></div>';

            const burst = pct >= 1 ? '<div class="bx-burst">' + bxBurstSvg() + '<span>-' + absPct + '%</span></div>' : '';
            const oldPrice = pct >= 1 ? '<span class="bx-old">' + bxMoney(webEff) + ' ج.م</span>' : '';

            const histReal = (appState.priceHistoryMap[String(item.id)] || []);
            let sparkBlock;
            if (histReal.length >= 2) {
                const avg = histReal.reduce((s, h) => s + Number(h.price || 0), 0) / histReal.length;
                sparkBlock = bxSparkline(histReal) + '<div class="bx-avg">متوسط السجل: ' + formatNum(avg) + ' ج.م</div>';
            } else {
                sparkBlock = '<div class="bx-avg" style="border-top:2px dashed #cbd5e1;padding-top:8px">لا يوجد سجل تعديلات للسعر بعد</div>';
            }

            const pill = qty > 0
                ? '<div class="bx-pill" style="background:#0284c7">✓ في العرض: ' + qty + ' ' + escHtml(item.unit) + '</div>'
                : (isPending ? '<div class="bx-pill" style="background:#d97706">⏳ تحت المراجعة</div>' : '');

            return '<div class="bx-card bx-compact' + (qty > 0 ? ' bx-incart' : '') + '">' +
                '<div class="bx-img" onclick="openProductPage(\'' + id + '\')" title="فتح صفحة الصنف">' +
                    '<div class="bx-art">' + getProductMiniSvg(item.category) + '</div>' +
                    burst + pill +
                    '<button type="button" class="bx-round' + (isFav ? ' on' : '') + '" style="bottom:10px;left:10px" title="مفضلة" aria-label="مفضلة" onclick="event.stopPropagation();toggleFavoriteItem(\'' + id + '\')">' + BX_ICONS.mark.replace('__F__', isFav ? 'currentColor' : 'none') + '</button>' +
                    '<button type="button" class="bx-ico" style="bottom:12px;right:54px" title="سجل الأسعار" aria-label="سجل الأسعار" onclick="event.stopPropagation();openPriceHistoryModal(\'' + id + '\')">' + BX_ICONS.clock + '</button>' +
                    '<button type="button" class="bx-ico" style="bottom:12px;right:12px" title="سعر الإنترنت" aria-label="سعر الإنترنت" onclick="event.stopPropagation();openWebPriceModal(\'' + id + '\')">' + BX_ICONS.globe + '</button>' +
                '</div>' +
                '<div class="bx-body">' +
                    '<div class="bx-name" onclick="openProductPage(\'' + id + '\')" title="' + escHtml(item.name) + '">' + escHtml(item.name) + '</div>' +
                    '<div class="bx-sup">🏭 ' + escHtml(item.supplier || 'غير محدد') + '</div>' +
                    stkBadgeHtml(item) +
                    priceDateHtml(item) +
                    supplierPricesHtml(item) +
                    '<div class="bx-prow"><span class="bx-price">' + bxMoney(effPrice) + ' ج.م</span></div>' +
                    '<div class="bx-actions">' + bxCartRow(item, qty, isPipe) + '</div>' +
                '</div></div>';
        }

        function buildCartControlsHtml(item, inCartQty, isPipe) {
            const isInCart = inCartQty > 0;
            if (isPipe) {
                if (isInCart) {
                    const pipesCount = (inCartQty / 6).toFixed(inCartQty % 6 === 0 ? 0 : 1);
                    return `
                        <div class="mt-3 pt-2.5 border-t border-sky-200/80 dark:border-sky-800/70 space-y-2">
                            <div class="flex items-center justify-between gap-2 text-xs sm:text-sm font-black text-sky-800 dark:text-sky-200 bg-white dark:bg-slate-900 border border-sky-300 dark:border-sky-700 px-2.5 py-1.5 rounded-xl">
                                <span>${pipesCount} ماسورة</span>
                                <div class="flex items-center gap-1">
                                    <span>=</span>
                                    <input type="number" step="any" min="0" value="${inCartQty}" aria-label="الكمية بالمتر" title="اكتب الكمية بالمتر مباشرة" onchange="setItemDirectCartQty('${item.id}', this.value)" onkeydown="if(event.key==='Enter'){this.blur();}" class="w-16 h-7 px-1.5 rounded-lg bg-sky-50 dark:bg-slate-800 border-2 border-sky-500 text-center font-black text-xs sm:text-sm text-sky-700 dark:text-sky-300 outline-none focus:ring-2 focus:ring-sky-500">
                                    <span>متر</span>
                                </div>
                            </div>
                            <div class="grid grid-cols-4 gap-1.5">
                                <button onclick="updateCartQty('${item.id}', -6)" class="py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-black">-6م</button>
                                <button onclick="updateCartQty('${item.id}', -1)" class="py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-black">-1م</button>
                                <button onclick="updateCartQty('${item.id}', 1)" class="py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 text-xs sm:text-sm font-black">+1م</button>
                                <button onclick="updateCartQty('${item.id}', 6)" class="py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-black">+عود</button>
                            </div>
                        </div>
                    `;
                }
                return `
                    <div class="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
                        <button onclick="updateCartQty('${item.id}', 1)" class="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-sky-600 hover:text-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-extrabold transition">+ 1 متر</button>
                        <button onclick="updateCartQty('${item.id}', 6)" class="py-2 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-black shadow-sm transition">+ ماسورة (6م)</button>
                    </div>
                `;
            }
            if (isInCart) {
                return `
                    <div class="mt-3 pt-2.5 border-t border-sky-200/80 dark:border-sky-800/70 flex items-center justify-between gap-2">
                        <button onclick="updateCartQty('${item.id}', -1)" class="w-9 h-9 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 font-black text-lg flex items-center justify-center shrink-0">-</button>
                        <div class="flex items-center justify-center gap-1.5 flex-1 min-w-0">
                            <input type="number" step="any" min="0" value="${inCartQty}" aria-label="الكمية" title="اكتب الكمية يدوياً واضغط Enter" onchange="setItemDirectCartQty('${item.id}', this.value)" onkeydown="if(event.key==='Enter'){this.blur();}" class="w-20 h-9 px-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-sky-500 text-center font-black text-sm text-sky-700 dark:text-sky-300 outline-none focus:ring-2 focus:ring-sky-500">
                            <span class="text-xs font-extrabold text-sky-800 dark:text-sky-200 truncate">${escHtml(item.unit)}</span>
                        </div>
                        <button onclick="updateCartQty('${item.id}', 1)" class="w-9 h-9 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-lg flex items-center justify-center shrink-0">+</button>
                    </div>
                `;
            }
            return `
                <button onclick="updateCartQty('${item.id}', 1)" class="mt-3 w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-sky-600 hover:text-white dark:bg-slate-800 dark:hover:bg-sky-600 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-extrabold transition">
                    + أضف لعرض السعر
                </button>
            `;
        }

        // ---------- بحث الشاشة الرئيسية (النتائج تظهر مكانها بدون الدخول للكتالوج) ----------
        function clearHomeSearch() {
            const input = document.getElementById('homeGlobalSearch');
            const box = document.getElementById('homeSearchResults');
            if (input) input.value = '';
            if (box) {
                box.classList.add('hidden');
                box.innerHTML = '';
            }
        }

        function handleHomeSearch(query) {
            const box = document.getElementById('homeSearchResults');
            if (!box) return;
            const q = String(query || '').trim().toLowerCase();
            if (!q) {
                box.classList.add('hidden');
                box.innerHTML = '';
                return;
            }

            const matches = itemsData.filter(i =>
                i.category !== SYS_SYNC_CATEGORY && !i.disabled && (
                    String(i.name || '').toLowerCase().includes(q) ||
                    String(i.code || '').toLowerCase().includes(q) ||
                    String(i.supplier || '').toLowerCase().includes(q)
                )
            );

            box.classList.remove('hidden');
            if (!matches.length) {
                box.innerHTML = `<div class="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs sm:text-sm font-bold text-slate-500">لا توجد أصناف مطابقة لبحثك.</div>`;
                return;
            }

            buildSupplierGroups();
            // تجميع النتائج: الصنف المتكرر عند أكثر من مورد يظهر مرة واحدة وتحته سطر لكل مورد
            const groups = []; const seen = {};
            matches.forEach(it => {
                const k = supGroupKey(it);
                if (seen[k] === undefined) { seen[k] = groups.length; groups.push([]); }
                groups[seen[k]].push(it);
            });
            const rowHtml = item => {
                const qty = getItemTotalCartQty(item.id);
                const info = stkInfo(item.id);
                const bal = info ? info.balance : 0;
                const st = info ? info.status : 'zero';
                const stNote = st === 'out' ? ' • نفد' : (st === 'low' ? ' • منخفض' : '');
                return `
                    <div class="flex items-center gap-2 py-1.5">
                        <button type="button" onclick="openProductPage('${item.id}')" class="flex-1 min-w-0 text-right">
                            <span class="block text-[11px] sm:text-xs font-bold text-slate-600 dark:text-slate-300">🏭 <b class="font-black text-slate-800 dark:text-slate-100">${escHtml(item.supplier || 'غير محدد')}</b> <span class="text-slate-300 dark:text-slate-600">•</span> ${escHtml(item.code)}</span>
                            <span class="hs-stock ${st}">📦 المتاح: <b>${stkNum(bal)}</b> ${escHtml(item.unit || '')}${stNote}</span>
                            <span class="hs-date">📅 ${getItemPriceDateText(item)}</span>
                        </button>
                        <div class="text-left shrink-0">
                            <div class="text-sm sm:text-base font-black text-sky-600 dark:text-sky-400">${formatNum(getEffectivePrice(item))}</div>
                            <div class="text-[10px] font-bold text-slate-400">ج.م ${escHtml(item.unit)}</div>
                        </div>
                        <button type="button" onclick="quickAddFromHomeSearch('${item.id}')" title="أضف لعرض السعر" aria-label="أضف لعرض السعر" class="relative w-8 h-8 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-black flex items-center justify-center shrink-0">
                            +
                            ${qty > 0 ? `<span class="absolute -top-1.5 -left-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center">✓</span>` : ''}
                        </button>
                    </div>`;
            };
            const rows = groups.slice(0, 8).map(grp => {
                const min = Math.min(...grp.map(i => getEffectivePrice(i)));
                const multi = grp.length > 1;
                const body = grp.slice().sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b)).map(rowHtml).join('<div class="border-t border-dashed border-slate-200 dark:border-slate-700"></div>');
                return `
                    <div class="p-2.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                        <div class="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">${escHtml(grp[0].name)}${multi ? ` <span class="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black">${grp.length} موردين • الأرخص ${formatNum(min)}</span>` : ''}</div>
                        ${body}
                    </div>`;
            }).join('');

            box.innerHTML = `
                <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-md overflow-hidden">
                    ${rows}
                    <button type="button" onclick="openCatalog('all', document.getElementById('homeGlobalSearch').value.trim())" class="w-full py-2.5 px-3 bg-slate-50 hover:bg-sky-600 hover:text-white dark:bg-slate-800 dark:hover:bg-sky-600 text-sky-700 dark:text-sky-300 text-xs sm:text-sm font-black transition">
                        عرض كل النتائج (${matches.length}) في الكتالوج ←
                    </button>
                </div>
            `;
        }

        function quickAddFromHomeSearch(itemId) {
            const item = findItemById(itemId);
            if (!item) return;
            const isPipe = item.category === 'pipes' || item.unit === 'بالمتر';
            updateCartQty(itemId, isPipe ? 6 : 1);
            showToast(isPipe ? `➕ أُضيف عود (6 م): ${item.name}` : `➕ أُضيف: ${item.name}`);
            const input = document.getElementById('homeGlobalSearch');
            if (input) handleHomeSearch(input.value);
        }

        // ---------- صفحة الصنف الكاملة ----------
        function openProductPage(itemId) {
            const item = findItemById(itemId);
            if (!item) return;

            const productView = document.getElementById('productView');
            const alreadyOnProduct = productView && !productView.classList.contains('hidden');
            if (!alreadyOnProduct) {
                const catalogVisible = !document.getElementById('catalogView').classList.contains('hidden');
                appState.productReturn = catalogVisible ? 'catalog' : 'home';
                appState.productReturnScroll = window.scrollY;
            }

            hideAllMainViews();
            appState.currentProductId = String(item.id);
            productView.classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            homeBtn.classList.remove('hidden');
            homeBtn.classList.add('inline-flex');
            renderProductPage();
            window.scrollTo({ top: 0 });
        }

        function closeProductPage() {
            const ret = appState.productReturn;
            const y = appState.productReturnScroll || 0;
            const homeBtn = document.getElementById('homeNavBtn');
            hideAllMainViews();

            const catalogOk = ret === 'catalog' && appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId);
            if (catalogOk) {
                document.getElementById('catalogView').classList.remove('hidden');
                homeBtn.classList.remove('hidden');
                homeBtn.classList.add('inline-flex');
                renderSmartCatalogBar();
                renderCatalogItems();
            } else {
                appState.currentCatalogId = null;
                document.getElementById('homeView').classList.remove('hidden');
                homeBtn.classList.add('hidden');
                homeBtn.classList.remove('inline-flex');
                renderHomeCatalogs();
            }
            setTimeout(() => window.scrollTo({ top: y }), 0);
        }

        function refreshProductPageIfOpen() {
            if (!appState.currentProductId) return;
            const v = document.getElementById('productView');
            if (!v || v.classList.contains('hidden')) return;
            renderProductPage();
        }

        function renderProductPage() {
            const box = document.getElementById('productPageContent');
            if (!box) return;
            const item = findItemById(appState.currentProductId);
            if (!item) {
                closeProductPage();
                return;
            }

            const esc = escHtml;
            const catObj = catalogs.find(c => c.id === item.category);
            const catName = catObj ? catObj.name : (item.category || '');
            const isPipe = item.category === 'pipes' || item.unit === 'بالمتر';
            const isPending = item.status === 'pending';
            const isFav = appState.favorites.includes(String(item.id));
            const inCartQty = getItemTotalCartQty(item.id);
            const isBaseItem = baseItems.some(b => String(b.id) === String(item.id));

            const base = Number(item.price || 0);
            const priceExVat = item.taxInclusive ? base / 1.14 : base;
            const priceIncVat = item.taxInclusive ? base : base * 1.14;
            const effPrice = getEffectivePrice(item);

            // سعر الإنترنت
            const web = getWebPriceInfo(item);
            const webEff = (!item.taxInclusive && appState.includeVat) ? web.webPrice * 1.14 : web.webPrice;
            const diff = webEff - effPrice;
            const diffPct = effPrice > 0 ? ((diff / effPrice) * 100).toFixed(1) : '0.0';
            let diffBadge = '<span class="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black">مطابق لسعر الكتالوج</span>';
            if (diff > 0.009) {
                diffBadge = `<span class="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-black">الإنترنت أعلى بـ ${formatNum(diff)} ج.م (+${diffPct}%)</span>`;
            } else if (diff < -0.009) {
                diffBadge = `<span class="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-black">الإنترنت أقل بـ ${formatNum(Math.abs(diff))} ج.م (${diffPct}%)</span>`;
            }

            // سجل الأسعار
            const hasRealHistory = (appState.priceHistoryMap[String(item.id)] || []).length > 0;
            const history = getItemPriceHistory(item);
            const historyHtml = history.map((entry, idx) => {
                const effVal = (!item.taxInclusive && appState.includeVat) ? entry.price * 1.14 : entry.price;
                const older = history[idx + 1];
                let badge = '<span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[11px] font-bold">سعر أساسي</span>';
                if (older && older.price > 0) {
                    const pct = (((entry.price - older.price) / older.price) * 100).toFixed(1);
                    if (pct > 0) badge = `<span class="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-black">▲ +${pct}%</span>`;
                    else if (pct < 0) badge = `<span class="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-[11px] font-black">▼ ${pct}%</span>`;
                }
                return `
                    <div class="p-3 rounded-2xl border ${entry.isCurrent ? 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800' : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70'} flex items-center justify-between gap-3">
                        <div class="min-w-0">
                            <div class="flex items-center gap-2">
                                <span class="text-xs sm:text-sm font-black text-slate-900 dark:text-white">${esc(entry.date)}</span>
                                ${entry.isCurrent ? '<span class="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-black">الحالي</span>' : ''}
                            </div>
                            <p class="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5 break-words">${esc(entry.ref)}</p>
                        </div>
                        <div class="text-left shrink-0">
                            <div class="text-sm sm:text-base font-black ${entry.isCurrent ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-slate-200'}">${formatNum(effVal)} <span class="text-xs">ج.م</span></div>
                            <div class="mt-0.5">${badge}</div>
                        </div>
                    </div>
                `;
            }).join('');

            // بيانات الصنف
            const fields = [
                ['كود الصنف', `<span class="font-black">${esc(item.code)}</span>`],
                ['اسم الصنف', esc(item.name)],
                ['الكتالوج', `<button type="button" data-cat="${esc(item.category)}" onclick="openCatalog(this.dataset.cat)" class="font-black text-sky-600 dark:text-sky-400 hover:underline">${esc(catName)}</button>`],
                ['وحدة البيع', esc(item.unit)],
                ['المورد', item.supplier
                    ? `<button type="button" data-supplier="${esc(item.supplier)}" data-cat="${esc(item.category)}" onclick="goToSupplierInCatalog(this.dataset.supplier, this.dataset.cat)" class="font-black text-amber-600 dark:text-amber-400 hover:underline text-right">${esc(item.supplier)}</button>`
                    : 'غير محدد'],
                ['حالة الضريبة', item.taxInclusive ? 'السعر المسجل شامل ضريبة 14%' : 'السعر المسجل غير شامل الضريبة'],
                ['تاريخ السعر', `<span class="font-black">${getItemPriceDateText(item)}</span> <span class="text-xs text-slate-400">(${priceAgeText(getItemPriceTs(item))})</span>`],
                ...(getSupplierGroup(item) ? [['أسعار الموردين لنفس الصنف', supplierPricesHtml(item, false)]] : []),
                ...(item.createdAt ? [['تاريخ الإضافة', esc(item.createdAt)]] : []),
                ['حالة الصنف', isPending ? '⏳ تحت المراجعة' : '✓ معتمد'],
                ['مصدر الصنف', isBaseItem ? 'قائمة الأصناف الأساسية' : 'مضاف سحابياً'],
                ['المعرّف (ID)', esc(item.id)]
            ];
            const fieldsHtml = fields.map(([label, value]) => `
                <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 min-w-0">
                    <div class="text-[11px] font-extrabold text-slate-400">${label}</div>
                    <div class="text-sm font-bold text-slate-900 dark:text-white mt-0.5 break-words">${value}</div>
                </div>
            `).join('');

            const pipeBox = isPipe ? `
                <div class="px-3 py-2 rounded-xl bg-teal-50/90 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/70 flex items-center justify-between text-xs sm:text-sm font-extrabold text-teal-800 dark:text-teal-300">
                    <span>سعر الماسورة (عود 6 م):</span>
                    <span class="font-black text-sm sm:text-base">${formatNum(effPrice * 6)} ج.م</span>
                </div>
            ` : '';

            const iconBtn = 'h-10 px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-black transition';

            box.innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <button type="button" onclick="closeProductPage()" class="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:border-sky-400 transition">
                        <span>→</span><span>رجوع</span>
                    </button>
                    <span class="text-xs font-bold text-slate-400">صفحة الصنف</span>
                </div>

                <div class="bg-white dark:bg-slate-900 rounded-3xl border ${isPending ? 'border-amber-400' : 'border-slate-200/80 dark:border-slate-800'} p-4 sm:p-6 shadow-sm">
                    <div class="flex items-start gap-3 sm:gap-4">
                        <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shrink-0 overflow-hidden">
                            ${getProductMiniSvg(item.category)}
                        </div>
                        <div class="flex-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-extrabold text-slate-600 dark:text-slate-300">${esc(item.code)}</span>
                                <span class="px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-[11px] font-extrabold text-sky-700 dark:text-sky-300">${esc(item.unit)}</span>
                                ${catName ? `<span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-extrabold text-slate-600 dark:text-slate-300">${esc(catName)}</span>` : ''}
                                ${isPending ? '<span class="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-[11px] font-black text-amber-800 dark:text-amber-300">⏳ تحت المراجعة</span>' : ''}
                            </div>
                            <h2 class="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-1.5 leading-snug break-words">${esc(item.name)}</h2>
                            <p class="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mt-1">المورد: ${esc(item.supplier || 'غير محدد')}</p>
                        </div>
                        <button type="button" onclick="toggleFavoriteItem('${item.id}'); renderProductPage();" title="مفضلة" aria-label="مفضلة" class="text-2xl leading-none ${isFav ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'} hover:scale-110 transition shrink-0">★</button>
                    </div>
                </div>

                <div class="bg-white dark:bg-slate-900 rounded-3xl border ${inCartQty > 0 ? 'border-sky-500 ring-2 ring-sky-500/15' : 'border-slate-200/80 dark:border-slate-800'} p-4 sm:p-6 shadow-sm space-y-3.5">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="text-xs font-bold text-slate-500 dark:text-slate-400">السعر (${esc(item.unit)})</div>
                            <div class="text-3xl sm:text-4xl font-black text-sky-600 dark:text-sky-400">${formatNum(effPrice)} <span class="text-sm font-extrabold text-slate-500">ج.م</span></div>
                            <div class="text-[11px] font-bold text-slate-400 mt-0.5">${item.taxInclusive || appState.includeVat ? 'شامل ضريبة 14%' : 'غير شامل الضريبة'}</div>
                        </div>
                        <label class="h-10 px-3 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/80 flex items-center gap-2 cursor-pointer select-none">
                            <input type="checkbox" ${appState.includeVat ? 'checked' : ''} onchange="toggleQuoteVatCheckbox(this.checked)" class="w-4 h-4 accent-sky-600 rounded">
                            <span class="text-xs sm:text-sm font-extrabold text-sky-800 dark:text-sky-300 whitespace-nowrap">شامل 14%</span>
                        </label>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5 text-xs sm:text-sm font-bold">
                        <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
                            <div class="text-[11px] text-slate-400 font-extrabold">قبل الضريبة</div>
                            <div class="font-black text-slate-900 dark:text-white">${formatNum(priceExVat)} ج.م</div>
                        </div>
                        <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
                            <div class="text-[11px] text-slate-400 font-extrabold">بعد ضريبة 14%</div>
                            <div class="font-black text-slate-900 dark:text-white">${formatNum(priceIncVat)} ج.م</div>
                        </div>
                    </div>

                    ${pipeBox}
                    ${item.disabled ? '<div class="itm-warn">⛔ الصنف معطّل — فعّله من «إدارة الصنف» ليظهر في الكتالوج ويُضاف لعرض السعر</div>' : buildCartControlsHtml(item, inCartQty, isPipe)}
                    ${inCartQty > 0 ? `<button type="button" onclick="openQuoteModal()" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 text-white text-xs sm:text-sm font-black transition">📄 معاينة عرض السعر</button>` : ''}

                    <div class="flex flex-wrap gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button type="button" onclick="openEditPriceModal('${item.id}')" class="${iconBtn} bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 border-amber-200/80 dark:border-amber-800/80 text-amber-800 dark:text-amber-300"><span>✏️</span><span>تعديل السعر</span></button>
                        <button type="button" onclick="openWebPriceModal('${item.id}')" class="${iconBtn} bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 border-sky-200/80 dark:border-sky-800/80 text-sky-800 dark:text-sky-300"><span>🌐</span><span>سعر الإنترنت</span></button>
                        <button type="button" onclick="openPriceHistoryModal('${item.id}')" class="${iconBtn} bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"><span>🕒</span><span>سجل الأسعار</span></button>
                    </div>
                </div>

                ${buildItemManageHtml(item)}

                <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-3">
                    <h3 class="text-sm sm:text-base font-black text-slate-900 dark:text-white">📋 بيانات الصنف</h3>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${fieldsHtml}</div>
                </div>

                <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="text-sm sm:text-base font-black text-slate-900 dark:text-white">🌐 سعر الإنترنت ومصدر الشركة</h3>
                        ${web.isCustom ? '<span class="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-black">مُعدّل محلياً</span>' : '<span class="px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 text-[10px] font-black">مرجع السوق المصري</span>'}
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div class="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
                            <div class="text-[11px] font-extrabold text-sky-700 dark:text-sky-300">سعر الإنترنت</div>
                            <div class="text-xl sm:text-2xl font-black text-sky-700 dark:text-sky-300">${formatNum(webEff)} <span class="text-xs font-extrabold">ج.م</span></div>
                            <div class="mt-1.5">${diffBadge}</div>
                        </div>
                        <div class="p-3 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/70 min-w-0">
                            <div class="text-[11px] font-extrabold text-teal-800 dark:text-teal-300">🏢 الشركة / المصدر</div>
                            <div class="text-sm font-black text-slate-900 dark:text-white mt-0.5 break-words">${esc(web.company)}</div>
                            ${web.note ? `<p class="text-xs text-slate-600 dark:text-slate-400 font-semibold mt-1 break-words">${esc(web.note)}</p>` : ''}
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <a href="${esc(safeHttpUrl(web.sourceUrl))}" target="_blank" rel="noopener noreferrer" class="${iconBtn} bg-sky-600 hover:bg-sky-700 border-sky-600 text-white">🔗 فتح المصدر</a>
                        <a href="${esc(safeHttpUrl(web.googleSearchUrl))}" target="_blank" rel="noopener noreferrer" class="${iconBtn} bg-slate-800 hover:bg-slate-900 border-slate-800 text-white">🔍 بحث جوجل</a>
                        <button type="button" onclick="openWebPriceModal('${item.id}')" class="${iconBtn} bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">✏️ تخصيص البيانات</button>
                    </div>
                </div>

                <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm space-y-3">
                    <h3 class="text-sm sm:text-base font-black text-slate-900 dark:text-white">🕒 سجل تاريخ الأسعار (${history.length})</h3>
                    ${hasRealHistory ? '' : '<p class="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2">لم يُسجَّل أي تعديل فعلي على هذا الصنف بعد — الأسعار السابقة المعروضة تقديرية فقط.</p>'}
                    <div class="space-y-2">${historyHtml}</div>
                </div>
            `;
        }

        ['closeWebPriceModal', 'closeEditPriceModal', 'closePriceHistoryModal'].forEach(fn => {
            const orig = window[fn];
            if (typeof orig !== 'function') return;
            window[fn] = function () {
                const r = orig.apply(this, arguments);
                setTimeout(refreshProductPageIfOpen, 0);
                return r;
            };
        });
