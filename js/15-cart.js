        // =====================================================================
        // 9. إدارة السلة وعرض السعر (تكرار الأصناف، تعديل السعر والكمية والملاحظات)
        // =====================================================================
        function updateCartQty(itemId, delta) {
            const item = findItemById(itemId);
            if (!item) return;

            const matchingLines = appState.cartLines.filter(l => String(l.itemId) === String(itemId));
            if (matchingLines.length === 0) {
                if (delta > 0) {
                    appState.cartLines.push({
                        lineId: 'ln_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        itemId: String(item.id),
                        qty: delta,
                        customBasePrice: item.price,
                        note: ''
                    });
                }
            } else {
                const targetLine = matchingLines[matchingLines.length - 1];
                const nextQty = Number(targetLine.qty || 0) + delta;
                if (nextQty <= 0) {
                    appState.cartLines = appState.cartLines.filter(l => l.lineId !== targetLine.lineId);
                } else {
                    targetLine.qty = Number(nextQty.toFixed(3));
                }
            }

            saveCartLines();
            updateFloatingBar();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
                renderSmartCatalogBar();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
        }

        function setItemDirectCartQty(itemId, rawValue) {
            const item = findItemById(itemId);
            if (!item) return;

            const parsed = parseFloat(rawValue);
            if (isNaN(parsed) || parsed <= 0) {
                appState.cartLines = appState.cartLines.filter(l => String(l.itemId) !== String(itemId));
            } else {
                const cleanQty = Number(parsed.toFixed(3));
                const matchingLines = appState.cartLines.filter(l => String(l.itemId) === String(itemId));
                if (matchingLines.length === 0) {
                    appState.cartLines.push({
                        lineId: 'ln_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        itemId: String(item.id),
                        qty: cleanQty,
                        customBasePrice: item.price,
                        note: ''
                    });
                } else {
                    matchingLines[0].qty = cleanQty;
                    for (let i = 1; i < matchingLines.length; i++) {
                        appState.cartLines = appState.cartLines.filter(l => l.lineId !== matchingLines[i].lineId);
                    }
                }
            }

            saveCartLines();
            updateFloatingBar();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
                renderSmartCatalogBar();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
        }

        function duplicateCartLine(lineId) {
            const idx = appState.cartLines.findIndex(l => l.lineId === lineId);
            if (idx === -1) return;
            const source = appState.cartLines[idx];
            const copy = {
                lineId: 'ln_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                itemId: source.itemId,
                qty: source.qty,
                customBasePrice: source.customBasePrice,
                note: source.note || ''
            };
            appState.cartLines.splice(idx + 1, 0, copy);
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
            showToast('تم تكرار الصنف في عرض السعر لتسعيره أو تحديد ملاحظة مستقلة');
        }

        function getCartTotals() {
            let subtotal = 0;
            let itemsCount = 0;

            appState.cartLines.forEach(line => {
                const item = findItemById(line.itemId);
                if (!item) return;
                const unitPrice = getLineEffectiveUnitPrice(line, item);
                subtotal += unitPrice * Number(line.qty || 0);
                itemsCount += 1;
            });

            const vatAmount = appState.includeVat ? subtotal * 0.14 : 0;
            const withholdingAmount = appState.includeWithholdingTax ? subtotal * 0.01 : 0;
            const grandTotal = subtotal + vatAmount - withholdingAmount;
            return { subtotal, vatAmount, withholdingAmount, grandTotal, itemsCount };
        }

        function updateFloatingBar() {
            updateFloatingBarCore();
            refreshProductPageIfOpen();
        }

        function updateFloatingBarCore() {
            const totals = getCartTotals();
            const headerBadge = document.getElementById('headerCartCount');
            const headerClearBtn = document.getElementById('headerClearCartBtn');
            const floatingBar = document.getElementById('floatingCartBar');
            const floatingCount = document.getElementById('floatingCountBadge');
            const floatingTotal = document.getElementById('floatingTotalAmount');

            if (headerBadge) headerBadge.textContent = totals.itemsCount;
            if (headerClearBtn) {
                if (totals.itemsCount > 0) {
                    headerClearBtn.classList.remove('hidden');
                    headerClearBtn.classList.add('inline-flex');
                } else {
                    headerClearBtn.classList.add('hidden');
                    headerClearBtn.classList.remove('inline-flex');
                }
            }
            if (floatingCount) floatingCount.textContent = totals.itemsCount;
            if (floatingTotal) floatingTotal.textContent = `${formatNum(totals.grandTotal)} ج.م`;

            if (floatingBar) {
                if (totals.itemsCount > 0) floatingBar.classList.remove('hidden');
                else floatingBar.classList.add('hidden');
            }
        }

        function openQuoteModal() {
            ensureActiveQuoteNumber();
            const quoteVatCb = document.getElementById('quoteVatCheckbox');
            if (quoteVatCb) quoteVatCb.checked = appState.includeVat;
            const quoteWhCb = document.getElementById('quoteWithholdingCheckbox');
            if (quoteWhCb) quoteWhCb.checked = appState.includeWithholdingTax;
            document.getElementById('quoteDateLabel').textContent = 'التاريخ: ' + new Date().toLocaleDateString('ar-EG');
            renderQuoteTable();
            document.getElementById('quoteModal').classList.remove('hidden');
        }

        function closeQuoteModal() {
            document.getElementById('quoteModal').classList.add('hidden');
        }

        function renderQuoteTable() {
            const tbody = document.getElementById('quoteTableBody');
            if (!tbody) return;

            if (appState.cartLines.length === 0) {
                tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-500 font-bold">السلة فارغة — أضف أصنافاً من الكتالوجات أولاً.</td></tr>`;
            } else {
                tbody.innerHTML = appState.cartLines.map((line, index) => {
                    const item = findItemById(line.itemId);
                    if (!item) return '';
                    const unitPrice = getLineEffectiveUnitPrice(line, item);
                    const rowTotal = unitPrice * Number(line.qty || 0);
                    const isPipe = item.category === 'pipes' || item.unit === 'بالمتر';
                    const pipeHint = isPipe ? `<div class="bx-screen-only text-[11px] text-teal-600 dark:text-teal-400 font-bold mt-0.5">(${(Number(line.qty || 0) / 6).toFixed(2)} ماسورة × 6م)</div>` : '';

                    return `
                        <tr class="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td class="p-2 text-center font-extrabold text-slate-500">${index + 1}</td>
                            <td class="p-2 font-black text-slate-700 dark:text-slate-200 whitespace-nowrap">${item.code}</td>
                            <td class="p-2">
                                <div class="font-black text-slate-900 dark:text-white">${item.name}</div>
                                <div class="text-[11px] text-slate-400 font-semibold">${item.unit} • ${item.supplier || ''}</div>
                                ${line.note ? `<div class="bx-print-note">ملاحظة: ${escHtml(line.note)}</div>` : ''}
                                <input type="text" value="${(line.note || '').replace(/"/g, '&quot;')}" oninput="updateLineNote('${line.lineId}', this.value)" placeholder="ملاحظة على هذا السطر (اختياري)..." class="mt-1 w-full h-7 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-sky-500">
                            </td>
                            <td class="p-2 text-center">
                                <input type="number" step="any" min="0.01" value="${line.qty}" onchange="updateLineQty('${line.lineId}', this.value)" class="w-20 h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center font-black text-xs sm:text-sm outline-none focus:border-sky-500">
                                ${pipeHint}
                                ${stkLineHtml(item)}
                            </td>
                            <td class="p-2">
                                <input type="number" step="0.01" min="0" value="${Number(unitPrice).toFixed(2)}" onchange="updateLineUnitPrice('${line.lineId}', this.value, ${!item.taxInclusive && appState.includeVat})" class="w-28 h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-black text-sky-600 dark:text-sky-400 text-xs sm:text-sm outline-none focus:border-sky-500">
                            </td>
                            <td class="p-2 font-black text-slate-900 dark:text-white whitespace-nowrap">${formatNum(rowTotal)} ج.م</td>
                            <td class="p-2 text-center no-print whitespace-nowrap">
                                <button onclick="duplicateCartLine('${line.lineId}')" title="تكرار الصنف بسعر أو ملاحظة أخرى" class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-black text-xs mr-1">⧉</button>
                                <button onclick="removeCartLine('${line.lineId}')" title="حذف السطر" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-black text-xs">✕</button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            const totals = getCartTotals();
            document.getElementById('quoteSubtotal').textContent = `${formatNum(totals.subtotal)} ج.م`;
            document.getElementById('quoteVatTotal').textContent = `+ ${formatNum(totals.vatAmount)} ج.م`;
            document.getElementById('quoteWithholdingTotal').textContent = `- ${formatNum(totals.withholdingAmount)} ج.م`;
            document.getElementById('quoteGrandTotal').textContent = `${formatNum(totals.grandTotal)} ج.م`;
            updateQuoteNumberDisplay();
            syncQuoteNotesUI();
        }

        function updateLineQty(lineId, val) {
            const qty = parseFloat(val);
            const line = appState.cartLines.find(l => l.lineId === lineId);
            if (!line) return;
            if (isNaN(qty) || qty <= 0) {
                removeCartLine(lineId);
                return;
            }
            line.qty = qty;
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
        }

        function updateLineUnitPrice(lineId, val, isVatAddedOnDisplay) {
            const entered = parseFloat(val);
            const line = appState.cartLines.find(l => l.lineId === lineId);
            if (!line || isNaN(entered) || entered < 0) return;
            line.customBasePrice = isVatAddedOnDisplay ? (entered / 1.14) : entered;
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
        }

        function updateLineNote(lineId, val) {
            const line = appState.cartLines.find(l => l.lineId === lineId);
            if (!line) return;
            line.note = val;
            saveCartLines();
        }

        function removeCartLine(lineId) {
            appState.cartLines = appState.cartLines.filter(l => l.lineId !== lineId);
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
                renderSmartCatalogBar();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
        }

        function clearCart() {
            setQuoteNotes('');
            appState.cartLines = [];
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
                renderSmartCatalogBar();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
            showToast('تم تفريغ سلة عرض السعر');
        }

        function cancelAndClearCart() {
            if (appState.cartLines.length === 0) return;
            setQuoteNotes('');
            appState.cartLines = [];
            saveCartLines();
            updateFloatingBar();
            renderQuoteTable();
            if (appState.currentCatalogId && !['add_new', 'admin', 'my_quotes'].includes(appState.currentCatalogId)) {
                renderCatalogItems();
                renderSmartCatalogBar();
            } else if (!appState.currentCatalogId) {
                renderHomeCatalogs();
            }
            showToast('تم إلغاء وتفريغ السلة');
        }

        function printQuotationClean() {
            if (appState.cartLines.length === 0) {
                showToast('أضف أصنافاً أولاً قبل الطباعة');
                return;
            }
            ensureActiveQuoteNumber();
            updateQuoteNumberDisplay();
            const modal = document.getElementById('quoteModal');
            const wasHidden = modal.classList.contains('hidden');
            if (wasHidden) {
                renderQuoteTable();
                modal.classList.remove('hidden');
            }
            setTimeout(() => {
                window.print();
            }, 120);
        }
