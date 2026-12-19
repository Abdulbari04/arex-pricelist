        // =====================================================================
        // إدارة الصنف: تعديل الاسم • تعطيل/تفعيل • حذف (عند رصيد صفر) — مشتركة سحابياً لكل المستخدمين
        // =====================================================================
        let itemOverrides = JSON.parse(localStorage.getItem('arex_item_overrides_v1') || '{}');

        function saveItemOverrides() {
            localStorage.setItem('arex_item_overrides_v1', JSON.stringify(itemOverrides));
        }

        function applyItemOverrides() {
            const baseIds = new Set(baseItems.map(b => String(b.id)));
            [...customItems, ...baseItems].forEach(it => {
                if (!it) return;
                if (it._name0 === undefined) it._name0 = it.name;
                const ov = itemOverrides[String(it.id)];
                it.name = (ov && ov.n) ? ov.n : it._name0;
                it.disabled = !!(ov && ov.off);
                it.deleted = !!(ov && ov.del);
                if (ov && Number(ov.p) > 0 && baseIds.has(String(it.id))) it.price = Number(ov.p);
            });
        }

        function mergeItemOverridesFromCloud(cloudMap) {
            const merged = {};
            Object.keys(cloudMap).forEach(k => {
                const c = cloudMap[k];
                merged[k] = { n: c.n, off: !!c.off, del: !!c.del, p: c.p, pt: c.pt || 0, t: c.t || c._updatedAt || 0 };
            });
            // التعديلات المحلية التي لم تتأكد من السحابة تبقى كما هي
            Object.keys(itemOverrides).forEach(k => {
                if (itemOverrides[k] && itemOverrides[k]._pending) merged[k] = itemOverrides[k];
            });
            itemOverrides = merged;
            saveItemOverrides();
        }

        async function setItemOverride(itemId, patch) {
            const key = String(itemId);
            const ov = Object.assign({}, itemOverrides[key] || {}, patch, { t: Date.now(), _pending: true });
            if (patch && patch.p !== undefined && patch.pt === undefined) ov.pt = ov.t;   // وقت آخر تعديل للسعر (يُزامَن سحابياً)
            itemOverrides[key] = ov;
            saveItemOverrides();
            applyItemOverrides();
            const payload = { n: ov.n || '', off: !!ov.off, del: !!ov.del, p: ov.p || 0, pt: ov.pt || 0, t: ov.t };
            let ok = false;
            try { ok = await upsertSystemRecordToCloud('SYS_IOV_', key, payload); } catch (_) { ok = false; }
            if (ok) {
                if (itemOverrides[key] && itemOverrides[key].t === ov.t) { delete itemOverrides[key]._pending; saveItemOverrides(); }
            }
            return ok;
        }

        // retry pending overrides when back online
        window.addEventListener('online', () => {
            Object.keys(itemOverrides).forEach(k => {
                const ov = itemOverrides[k];
                if (ov && ov._pending) setItemOverride(k, {});
            });
        });

        applyItemOverrides();
        itemsData = [...customItems, ...baseItems].filter(i => !i.deleted);

        function buildItemManageHtml(item) {
            const info = (typeof stkInfo === 'function') ? stkInfo(item.id) : null;
            const bal = info ? info.balance : 0;
            const canDelete = Math.abs(bal) < 1e-9;
            const id = escHtml(item.id);
            return '<div class="itm-manage">' +
                '<h3>⚙️ إدارة الصنف</h3>' +
                (typeof stkBadgeHtml === 'function' ? stkBadgeHtml(item) : '') +
                '<button type="button" class="itm-btn" onclick="openStockItemLog(\'' + id + '\')">🧾 عرض حركات المخزن لهذا الصنف</button>' +
                '<label class="itm-label" for="itmNameInput">اسم الصنف (يتغير في الكتالوج والمخزن وعروض الأسعار)</label>' +
                '<input id="itmNameInput" class="itm-input" type="text" maxlength="140" value="' + escHtml(item.name) + '">' +
                '<button type="button" class="itm-btn itm-blue" onclick="saveItemName(\'' + id + '\')">💾 حفظ الاسم</button>' +
                '<div class="itm-row">' +
                    '<button type="button" class="itm-btn" onclick="toggleItemDisabled(\'' + id + '\')">' + (item.disabled ? '✅ تفعيل الصنف' : '⛔ تعطيل الصنف') + '</button>' +
                    '<button type="button" class="itm-btn itm-red" ' + (canDelete ? '' : 'disabled') + ' onclick="deleteItemSafely(\'' + id + '\')">🗑️ حذف الصنف</button>' +
                '</div>' +
                '<p class="itm-note">' + (canDelete ? 'الرصيد صفر — يمكن حذف الصنف.' : 'لا يمكن الحذف إلا عندما يكون رصيد المخزن صفر (الرصيد الحالي: ' + stkNum(bal) + ').') + ' التعطيل يخفي الصنف من الكتالوج وعرض السعر مع بقاء بياناته.</p>' +
            '</div>';
        }

        async function saveItemName(itemId) {
            const item = findItemById(itemId); if (!item) return;
            const v = (document.getElementById('itmNameInput').value || '').trim();
            if (!v) { showToast('اكتب اسم الصنف'); return; }
            if (v === item.name) { showToast('الاسم لم يتغير'); return; }
            const isCustom = customItems.some(c => String(c.id) === String(item.id));
            setItemOverride(item.id, { n: v });          // يُطبَّق فوراً ويُرفع سحابياً في الخلفية
            if (isCustom) {
                fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${item.id}`, {
                    method: 'PATCH',
                    headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
                    body: JSON.stringify({ name: v })
                }).catch(() => {});
            }
            syncItemsStorage();
            if (typeof stkDone === 'function') stkDone('تم حفظ الاسم'); else showToast('✅ تم حفظ الاسم');
        }

        async function toggleItemDisabled(itemId) {
            const item = findItemById(itemId); if (!item) return;
            const off = !item.disabled;
            if (off && !(await uiConfirm('تعطيل الصنف سيخفيه من الكتالوج والبحث وعرض السعر، وتبقى بياناته محفوظة ويمكن تفعيله لاحقاً.\n\nهل تريد التعطيل؟', { ok: 'تعطيل', danger: true }))) return;
            if (off) {
                appState.cartLines = appState.cartLines.filter(l => String(l.itemId) !== String(item.id));
                saveCartLines(); if (typeof updateFloatingBar === 'function') updateFloatingBar();
            }
            setItemOverride(item.id, { off });
            syncItemsStorage();
            if (typeof stkDone === 'function') stkDone(off ? 'تم تعطيل الصنف' : 'تم تفعيل الصنف'); else showToast(off ? '⛔ تم تعطيل الصنف' : '✅ تم تفعيل الصنف');
        }

        async function deleteItemSafely(itemId) {
            const item = findItemById(itemId); if (!item) return;
            const info = stkInfo(item.id);
            const bal = info ? info.balance : 0;
            if (Math.abs(bal) > 1e-9) { showToast('⛔ لا يمكن حذف الصنف — رصيده ' + stkNum(bal)); return; }
            if (!(await uiConfirm('حذف الصنف «' + item.name + '» نهائياً؟\nسيبقى سجل حركاته في المخازن.', { ok: 'حذف', danger: true }))) return;
            appState.cartLines = appState.cartLines.filter(l => String(l.itemId) !== String(item.id));
            saveCartLines(); if (typeof updateFloatingBar === 'function') updateFloatingBar();
            const isCustom = customItems.some(c => String(c.id) === String(item.id));
            setItemOverride(item.id, { del: true });
            if (isCustom) {
                customItems = customItems.filter(c => String(c.id) !== String(item.id));
                fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${item.id}`, {
                    method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }
                }).catch(() => {});
            }
            appState.currentProductId = null;
            syncItemsStorage();
            closeProductPage();
            if (typeof stkDone === 'function') stkDone('تم حذف الصنف', 'delete'); else showToast('🗑️ تم حذف الصنف');
        }

        function openStockItemLog(itemId) {
            if (typeof openStock === 'function') { openStock('log'); stkOpenItemLog(itemId); }
        }
