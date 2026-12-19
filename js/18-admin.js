        // =====================================================================
        // 11. لوحة مراجعة الأدمن (Admin Review Panel)
        // =====================================================================
        function openAdminView() {
            appState.currentCatalogId = 'admin';
            hideAllMainViews();
            document.getElementById('adminView').classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            homeBtn.classList.remove('hidden');
            homeBtn.classList.add('inline-flex');

            if (appState.adminUnlocked) {
                document.getElementById('adminLockBox').classList.add('hidden');
                document.getElementById('adminDashboardBox').classList.remove('hidden');
                renderAdminItems();
            } else {
                document.getElementById('adminLockBox').classList.remove('hidden');
                document.getElementById('adminDashboardBox').classList.add('hidden');
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function unlockAdmin(e) {
            e.preventDefault();
            const pin = document.getElementById('adminPinInput').value.trim();
            if (pin === 'e20' || pin === '2026') {
                appState.adminUnlocked = true;
                document.getElementById('adminPinInput').value = '';
                document.getElementById('adminLockBox').classList.add('hidden');
                document.getElementById('adminDashboardBox').classList.remove('hidden');
                renderAdminItems();
                showToast('تم فتح لوحة مراجعة الأدمن');
            } else {
                showToast('رمز الإدارة غير صحيح');
            }
        }

        function lockAdmin() {
            appState.adminUnlocked = false;
            document.getElementById('adminLockBox').classList.remove('hidden');
            document.getElementById('adminDashboardBox').classList.add('hidden');
        }

        function renderAdminItems() {
            const list = document.getElementById('adminItemsList');
            if (!list) return;
            const visibleCustom = customItems.filter(i => i.category !== SYS_SYNC_CATEGORY);

            if (visibleCustom.length === 0) {
                list.innerHTML = `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center font-bold text-slate-500">لا توجد أصناف مضافة سحابياً للمراجعة حالياً.</div>`;
                return;
            }

            const selectableCats = getSelectableItemCatalogs();

            list.innerHTML = visibleCustom.map(item => {
                const isPending = item.status === 'pending';
                return `
                    <div id="admin-card-${item.id}" class="bg-white dark:bg-slate-900 rounded-3xl border ${isPending ? 'border-amber-400' : 'border-emerald-300 dark:border-emerald-800'} p-5 shadow-sm space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex items-center gap-2">
                                <span class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black">${item.code}</span>
                                ${isPending
                                    ? '<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black">⏳ بانتظار المراجعة والاعتماد</span>'
                                    : '<span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black">✓ معتمد ومنشور</span>'}
                            </div>
                            <span class="text-xs text-slate-400 font-bold">ID: ${item.id}</span>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div class="sm:col-span-2">
                                <label class="block text-[11px] font-extrabold text-slate-500 mb-1">اسم الصنف</label>
                                <input type="text" id="adm-name-${item.id}" value="${item.name.replace(/"/g, '&quot;')}" class="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold outline-none focus:border-sky-500">
                            </div>
                            <div>
                                <label class="block text-[11px] font-extrabold text-slate-500 mb-1">السعر (ج.م)</label>
                                <input type="number" step="0.01" id="adm-price-${item.id}" value="${item.price}" class="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-black text-sky-600 outline-none focus:border-sky-500">
                            </div>
                            <div>
                                <label class="block text-[11px] font-extrabold text-slate-500 mb-1">المورد</label>
                                <input type="text" id="adm-supplier-${item.id}" value="${(item.supplier || '').replace(/"/g, '&quot;')}" class="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold outline-none focus:border-sky-500">
                            </div>
                            <div>
                                <label class="block text-[11px] font-extrabold text-slate-500 mb-1">الكتالوج</label>
                                <select id="adm-cat-${item.id}" class="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none">
                                    ${selectableCats.map(c => `<option value="${c.id}" ${item.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                                </select>
                            </div>
                            <div>
                                <label class="block text-[11px] font-extrabold text-slate-500 mb-1">الوحدة</label>
                                <select id="adm-unit-${item.id}" class="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold outline-none">
                                    ${['بالوحدة', 'بالمتر', 'بالكيلو', 'بالبكرة', 'بالعبوة', 'بالمجموعة', 'بالجركن'].map(u => `<option value="${u}" ${item.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
                                </select>
                            </div>
                            <div class="sm:col-span-2 flex items-end gap-2">
                                <button onclick="saveAdminItem(${item.id}, 'approved')" class="flex-1 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black shadow transition">✓ اعتماد ونشر</button>
                                <button onclick="saveAdminItem(${item.id}, '${item.status}')" class="h-10 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold transition">حفظ التعديل</button>
                                <button onclick="deleteAdminItem(${item.id})" class="h-10 px-3.5 rounded-xl bg-rose-100 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold transition">حذف</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        async function saveAdminItem(itemId, nextStatus) {
            const target = customItems.find(i => Number(i.id) === Number(itemId));
            if (!target) return;

            const oldPrice = Number(target.price || 0);
            const name = document.getElementById(`adm-name-${itemId}`).value.trim();
            const price = parseFloat(document.getElementById(`adm-price-${itemId}`).value);
            const supplier = document.getElementById(`adm-supplier-${itemId}`).value.trim();
            const category = document.getElementById(`adm-cat-${itemId}`).value;
            const unit = document.getElementById(`adm-unit-${itemId}`).value;

            if (!name || isNaN(price) || price <= 0) {
                showToast('أدخل اسماً وسعراً صحيحاً');
                return;
            }

            if (Math.abs(oldPrice - price) >= 0.01) {
                recordPriceChangeHistory(target, oldPrice, price, 'تحديث سعر عبر لوحة الأدمن');
            }

            target.name = name;
            target.price = price;
            target.supplier = supplier;
            target.category = category;
            target.unit = unit;
            target.status = nextStatus;

            setCloudIndicator('syncing');
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${itemId}`, {
                    method: 'PATCH',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        name: target.name,
                        price: target.price,
                        supplier: target.supplier,
                        cat: target.category,
                        unit: target.unit,
                        status: target.status
                    })
                });
                if (!res.ok) throw new Error(`Cloud patch failed: ${res.status}`);
                syncItemsStorage();
                renderAdminItems();
                setCloudIndicator('online');
                showToast(nextStatus === 'approved' ? '✓ تم اعتماد ونشر الصنف سحابياً على كل الأجهزة' : 'تم حفظ التعديلات سحابياً');
            } catch (err) {
                console.warn('Cloud patch failed:', err);
                syncItemsStorage();
                renderAdminItems();
                setCloudIndicator('offline');
                showToast('تم الحفظ محلياً — تعذر تحديث السحابة الآن');
            }
        }

        async function deleteAdminItem(itemId) {
            customItems = customItems.filter(i => Number(i.id) !== Number(itemId));
            appState.cartLines = appState.cartLines.filter(l => String(l.itemId) !== String(itemId));
            saveCartLines();
            updateFloatingBar();
            syncItemsStorage();
            renderAdminItems();

            setCloudIndicator('syncing');
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${itemId}`, {
                    method: 'DELETE',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json'
                    }
                });
                if (!res.ok) throw new Error(`Cloud delete failed: ${res.status}`);
                setCloudIndicator('online');
                showToast('تم حذف الصنف نهائياً من السحابة');
            } catch (err) {
                console.warn('Cloud delete failed:', err);
                setCloudIndicator('offline');
                showToast('تم الحذف محلياً');
            }
        }
