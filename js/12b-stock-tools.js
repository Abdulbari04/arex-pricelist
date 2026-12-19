        // =====================================================================
        // المزامنة التلقائية + استيراد/تصدير المخازن + فحص المكررات
        // =====================================================================

        // ---------- 1) مزامنة تلقائية عند توفر الإنترنت ----------
        let stkAutoBusy = false;
        function stkPendingCount() { return stockState.moves.filter(m => !m.synced).length; }
        function itemOvPendingCount() { return Object.values(itemOverrides || {}).filter(o => o && o._pending).length; }

        async function stkAutoSync(reason) {
            if (stkAutoBusy || !navigator.onLine) return;
            const need = stkPendingCount() > 0 || itemOvPendingCount() > 0 || !stockState.loadedOnce || reason === 'online' || reason === 'visible';
            if (!need) return;
            stkAutoBusy = true;
            try {
                await stkFetch();
                Object.keys(itemOverrides || {}).forEach(k => { if (itemOverrides[k] && itemOverrides[k]._pending) setItemOverride(k, {}); });
                if ((reason === 'online' || reason === 'visible') && typeof fetchCloudProducts === 'function') {
                    try { await fetchCloudProducts(false); } catch (_) {}
                }
            } finally { stkAutoBusy = false; }
        }
        window.addEventListener('online', () => { stkSyncLine('🔄 عاد الاتصال — جاري المزامنة...'); stkAutoSync('online'); });
        window.addEventListener('offline', () => stkSyncLine('📴 لا يوجد إنترنت — ستتم المزامنة تلقائياً عند توفره'));
        document.addEventListener('visibilitychange', () => { if (!document.hidden) stkAutoSync('visible'); });
        setInterval(() => stkAutoSync('timer'), 20000);

        // ---------- 2) أدوات مساعدة ----------
        function stkNorm(s) {
            return String(s == null ? '' : s).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
        }

        function stkSaveTable(filename, headers, rows) {
            const objs = rows.map(r => { const o = {}; headers.forEach((h, i) => { o[h] = r[i]; }); return o; });
            if (typeof XLSX !== 'undefined') {
                const wb = XLSX.utils.book_new();
                const ws = XLSX.utils.json_to_sheet(objs, { header: headers });
                ws['!cols'] = headers.map(() => ({ wch: 18 }));
                XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
                XLSX.writeFile(wb, filename + '.xlsx');
                return 'xlsx';
            }
            const esc = v => { const t = String(v == null ? '' : v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
            const csv = '\uFEFF' + [headers.map(esc).join(',')].concat(rows.map(r => r.map(esc).join(','))).join('\n');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
            a.download = filename + '.csv';
            document.body.appendChild(a); a.click(); a.remove();
            return 'csv';
        }

        function csvToRows(text) {
            text = String(text || '').replace(/^\uFEFF/, '');
            const first = text.split(/\r?\n/)[0] || '';
            const delim = (first.split('\t').length > first.split(';').length && first.split('\t').length > first.split(',').length) ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
            const rows = []; let row = [], cur = '', q = false;
            for (let i = 0; i < text.length; i++) {
                const c = text[i];
                if (q) {
                    if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
                } else if (c === '"') q = true;
                else if (c === delim) { row.push(cur); cur = ''; }
                else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
                else if (c !== '\r') cur += c;
            }
            if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
            const clean = rows.filter(r => r.some(v => String(v).trim() !== ''));
            if (!clean.length) return [];
            const head = clean[0].map(h => String(h).trim());
            return clean.slice(1).map(r => { const o = {}; head.forEach((h, i) => { o[h] = r[i] === undefined ? '' : r[i]; }); return o; });
        }

        async function stkReadFileRows(file) {
            const nm = file.name.toLowerCase();
            if (/\.(xlsx|xls)$/.test(nm)) {
                if (typeof XLSX === 'undefined') throw new Error('مكتبة Excel غير محمّلة (تحتاج اتصالاً بالإنترنت). احفظ الملف بصيغة CSV وارفعه.');
                const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
                return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
            }
            return csvToRows(await file.text());
        }

        const STK_COLS = {
            code: ['الكود', 'كود', 'كود الصنف', 'رقم الصنف', 'code', 'sku'],
            name: ['الصنف', 'اسم الصنف', 'الاسم', 'البيان', 'name', 'item'],
            qty: ['الكمية', 'كمية', 'الكمية الفعلية', 'الرصيد الفعلي', 'الرصيد', 'qty', 'quantity'],
            ref: ['رقم الإذن', 'الإذن', 'إذن', 'رقم الفاتورة', 'الفاتورة', 'مرجع', 'ref'],
            party: ['الجهة', 'المورد', 'العميل', 'party', 'supplier', 'customer'],
            note: ['ملاحظات', 'ملاحظة', 'note', 'notes'],
            price: ['السعر الجديد', 'السعر', 'سعر', 'سعر الوحدة', 'price'],
            date: ['التاريخ', 'date'],
            supplier: ['المورد', 'اسم المورد', 'supplier'],
            pdate: ['تاريخ التسعير', 'تاريخ السعر', 'تاريخ التسعيرة', 'pricing date', 'price date']
        };
        function stkPickCol(row, key) {
            const keys = Object.keys(row);
            for (const alias of STK_COLS[key]) {
                const k = keys.find(x => stkNorm(x) === stkNorm(alias));
                if (k !== undefined) return row[k];
            }
            return '';
        }
        function stkNumParse(v) {
            if (typeof v === 'number') return v;
            const t = String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,،\s]/g, '').replace('٫', '.');
            return t === '' ? NaN : Number(t);
        }
        function stkFindItem(code, name, supplier) {
            const c = stkNorm(code), n = stkNorm(name), sp = stkNorm(supplier);
            const bySup = list => { if (list.length <= 1 || !sp) return list; const f = list.filter(i => stkNorm(i.supplier) === sp); return f.length ? f : list.filter(i => stkNorm(i.supplier).includes(sp) || sp.includes(stkNorm(i.supplier))); };
            if (c) { const hit = bySup(itemsData.filter(i => stkNorm(i.code) === c)); if (hit.length === 1) return { item: hit[0] }; if (hit.length > 1) return { err: 'الكود مكرر في أكثر من صنف' }; }
            if (n) { const hit = bySup(itemsData.filter(i => stkNorm(i.name) === n)); if (hit.length === 1) return { item: hit[0] }; if (hit.length > 1) return { err: 'الصنف عند أكثر من مورد — اكتب المورد أو الكود' }; }
            return { err: 'الصنف غير موجود' + ((code || name) ? ': ' + (code || name) : '') };
        }
        // تحويل خلية التاريخ (نص / رقم Excel / Date) إلى وقت محلي (12 ظهراً) — 0 لو فارغ، NaN لو غير مفهوم
        function stkParseDate(v) {
            if (v === null || v === undefined || String(v).trim() === '') return 0;
            const mk = (y, m, d) => { const t = new Date(y, m - 1, d, 12).getTime(); return (m >= 1 && m <= 12 && d >= 1 && d <= 31 && !isNaN(t)) ? t : NaN; };
            if (v instanceof Date) return mk(v.getFullYear(), v.getMonth() + 1, v.getDate());
            if (typeof v === 'number' && v > 20000 && v < 80000) { const u = new Date(Math.round((v - 25569) * 86400000)); return mk(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate()); }
            const t = String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();
            let m = t.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/); if (m) return mk(+m[1], +m[2], +m[3]);
            m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/); if (m) return mk(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
            return NaN;
        }
        function stkIsoDate(ts) { const d = new Date(ts), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

        // ---------- 3) نافذة الاستيراد والتصدير ----------
        const STK_IMPORTS = {
            opening: { title: '📦 رصيد افتتاحي', desc: 'نزّل النموذج (فيه كل المنتجات والرصيد الافتتاحي الحالي)، عدّل الكميات في Excel ثم ارفعه — يسجل النظام الفرق فقط.', cols: ['الكود', 'الصنف', 'الوحدة', 'الكمية', 'ملاحظات'] },
            in: { title: '⬇️ وارد', desc: 'إضافة كميات واردة للمخزن (فاتورة مورد، مرتجع...). اكتب الكمية للأصناف الواردة فقط.', cols: ['الكود', 'الصنف', 'الوحدة', 'الكمية', 'رقم الإذن', 'الجهة', 'ملاحظات'] },
            out: { title: '⬆️ منصرف', desc: 'صرف كميات من المخزن (بيع، تسليم...). اكتب الكمية للأصناف المصروفة فقط.', cols: ['الكود', 'الصنف', 'الوحدة', 'الكمية', 'رقم الإذن', 'الجهة', 'ملاحظات'] },
            count: { title: '🧮 جرد / تحديث الكميات المتاحة', desc: 'الكمية في الملف = الرصيد الفعلي؛ يسجل النظام الفرق كتسوية جرد.', cols: ['الكود', 'الصنف', 'الوحدة', 'الكمية الفعلية', 'ملاحظات'] },
            price: { title: '💲 تحديث الأسعار', desc: 'السعر الأساسي الجديد لكل صنف (قبل الضريبة) + المورد (لتمييز الصنف المتكرر) + تاريخ التسعير (اختياري، الافتراضي اليوم).', cols: ['الكود', 'الصنف', 'المورد', 'الوحدة', 'السعر الجديد', 'تاريخ التسعير'] }
        };
        let stkImportType = null;

        function stkToolsEnsure() { return document.getElementById('importView'); }
        function openStkTools() {
            hideAllMainViews();
            appState.currentCatalogId = null;
            stkToolsEnsure().classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            if (homeBtn) { homeBtn.classList.remove('hidden'); homeBtn.classList.add('inline-flex'); }
            if (typeof closeSideMenu === 'function') closeSideMenu();
            stkToolsMenu();
            window.scrollTo({ top: 0 });
        }
        // dest: 'stock' = صفحة المخازن • 'balances' = الأرصدة • 'products' = المنتجات • بدون = قائمة الاستيراد
        function closeStkTools(dest) {
            if (dest === 'stock') openStock('hub');
            else if (dest === 'balances') openStock('balances', null, null, { noFetch: true });
            else if (dest === 'products') openCatalog('all');
            else { stkToolsMenu(); window.scrollTo({ top: 0 }); }
        }
        function stkToolsMenu() {
            document.getElementById('stkToolsTitle').textContent = 'استيراد وتصدير';
            const imp = Object.keys(STK_IMPORTS).map(k => '<div class="stk-card"><div><h4>' + STK_IMPORTS[k].title + '</h4><small>' + STK_IMPORTS[k].desc + '</small></div>' +
                '<div class="stk-row"><button type="button" class="stk-btn sm" onclick="stkImportPick(\'' + k + '\')">📤 رفع ملف</button><button type="button" class="stk-btn sm plain" onclick="stkDownloadTemplate(\'' + k + '\')">⬇️ نموذج (كل المنتجات)</button></div></div>').join('');
            document.getElementById('stkToolsBody').innerHTML =
                '<div class="stk-label" style="font-size:14px">⬇️ تصدير</div>' +
                '<div class="stk-row"><button type="button" class="stk-btn" onclick="stkExportBalances()">📊 الأرصدة</button><button type="button" class="stk-btn" onclick="stkExportMoves()">🧾 سجل الحركات</button><button type="button" class="stk-btn" onclick="stkExportPrices()">💲 الأصناف والأسعار</button></div>' +
                '<div class="stk-label" style="font-size:14px;margin-top:6px">⬆️ استيراد من ملف <small style="font-weight:800">— زر «نموذج» يحمّل ملف Excel فيه كل المنتجات جاهزة للتعديل</small></div><div class="stk-grid2">' + imp + '</div>' +
                '<div class="stk-label" style="font-size:14px;margin-top:6px">🧹 أدوات</div>' +
                '<div class="stk-card"><div><h4>فحص الاتصال بالسحابة</h4><small>يكشف سبب خطأ «Failed to fetch» (إنترنت / Supabase متوقف / صلاحيات).</small></div><div class="stk-row"><button type="button" class="stk-btn sm blue" onclick="cloudDiagnose()">🩺 فحص الاتصال</button></div></div>' +
                '<div class="stk-card"><div><h4>فحص المنتجات المكررة</h4><small>يكشف الأصناف المتشابهة ويحذف الأقل سعراً (بعد موافقتك).</small></div><div class="stk-row"><button type="button" class="stk-btn sm blue" onclick="stkDupScan()">🔍 فحص الآن</button></div></div>';
        }

        // ----- تصدير -----
        function stkExportBalances() {
            const rows = itemsData.map(it => { const i = stkInfo(it.id) || { opening: 0, inQty: 0, outQty: 0, adj: 0, balance: 0, min: 0 }; return [it.code, it.name, it.unit, i.opening, i.inQty, i.outQty, i.adj, i.balance, i.min]; });
            const k = stkSaveTable('stock_balances_' + stkToday(), ['الكود', 'الصنف', 'الوحدة', 'رصيد افتتاحي', 'وارد', 'منصرف', 'جرد/تسوية', 'الرصيد', 'حد الطلب'], rows);
            showToast('✅ تم تصدير الأرصدة (' + k.toUpperCase() + ')');
        }
        function stkExportMoves() {
            const run = stkRunningMap();
            const rows = stockState.moves.filter(m => m.t !== 'min').slice().sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')) || (a.ts || 0) - (b.ts || 0)).map(m => {
                const lbl = m.t === 'adjust' ? 'جرد/تسوية' : (STK_TYPES[m.t] || { label: m.t }).label;
                return [m.d, lbl, m.c, stkLiveName(m), m.t === 'out' ? -m.q : m.q, run[m.id], m.ref || '', m.party || '', m.note || '', m.u || ''];
            });
            const k = stkSaveTable('stock_movements_' + stkToday(), ['التاريخ', 'النوع', 'الكود', 'الصنف', 'الكمية', 'الرصيد بعد الحركة', 'رقم الإذن', 'الجهة', 'ملاحظات', 'بواسطة'], rows);
            showToast('✅ تم تصدير سجل الحركات (' + k.toUpperCase() + ')');
        }
        function stkExportPrices() {
            const rows = itemsData.map(it => [it.code, it.name, it.unit, Number(it.price || 0), it.supplier || '', stkIsoDate(getItemPriceTs(it))]);
            const k = stkSaveTable('items_prices_' + stkToday(), ['الكود', 'الصنف', 'الوحدة', 'السعر', 'المورد', 'تاريخ التسعير'], rows);
            showToast('✅ تم تصدير الأصناف والأسعار (' + k.toUpperCase() + ')');
        }
        function stkTemplateItems() {
            const order = {}; catalogs.forEach((c, i) => { order[c.id] = i; });
            return itemsData.filter(i => i.category !== SYS_SYNC_CATEGORY && !i.disabled)
                .map((it, idx) => ({ it, idx }))
                .sort((a, b) => ((order[a.it.category] ?? 99) - (order[b.it.category] ?? 99)) || (a.idx - b.idx))
                .map(x => x.it);
        }
        function stkDownloadTemplate(type) {
            const def = STK_IMPORTS[type];
            const stats = stkCompute();
            const rows = stkTemplateItems().map(it => {
                const r = stats[String(it.id)] || {};
                const qty = type === 'opening' ? Number(r.opening || 0)
                    : type === 'count' ? Number(r.balance || 0)
                    : type === 'price' ? Number(it.price || 0) : '';
                return def.cols.map(c => c === 'الكود' ? it.code : c === 'الصنف' ? it.name : c === 'الوحدة' ? (it.unit || '') : c === 'المورد' ? (it.supplier || '') : c === 'تاريخ التسعير' ? stkIsoDate(getItemPriceTs(it))
                    : (c === 'الكمية' || c === 'الكمية الفعلية' || c === 'السعر الجديد') ? qty : '');
            });
            const k = stkSaveTable('نموذج_' + type, def.cols, rows);
            showToast('⬇️ تم تحميل النموذج بكل المنتجات (' + rows.length + ' صنف) — ' + k.toUpperCase());
        }

        // ----- استيراد -----
        function stkImportPick(type) {
            stkImportType = type;
            const inp = document.getElementById('stkImportFile'); inp.value = ''; inp.click();
        }
        async function stkImportFileChosen(input) {
            const file = input.files && input.files[0]; if (!file) return;
            const type = stkImportType; const def = STK_IMPORTS[type];
            let raw;
            try { raw = await stkReadFileRows(file); } catch (err) { showToast('⚠️ ' + err.message); return; }
            if (!raw.length) { showToast('الملف فارغ أو غير مقروء'); return; }
            const plan = []; const errors = [];
            raw.forEach((r, idx) => {
                const rowNo = idx + 2;
                const code = String(stkPickCol(r, 'code')).trim(), name = String(stkPickCol(r, 'name')).trim();
                if (!code && !name) return;
                const found = stkFindItem(code, name, String(stkPickCol(r, 'supplier')).trim());
                if (found.err) { errors.push('سطر ' + rowNo + ': ' + found.err); return; }
                const item = found.item;
                if (type === 'price') {
                    if (String(stkPickCol(r, 'price')).trim() === '') return; // سطر فارغ في نموذج كل المنتجات
                    const p = stkNumParse(stkPickCol(r, 'price'));
                    if (!(p > 0)) { errors.push('سطر ' + rowNo + ': سعر غير صحيح (' + item.code + ')'); return; }
                    const dts = stkParseDate(stkPickCol(r, 'pdate'));
                    if (isNaN(dts)) { errors.push('سطر ' + rowNo + ': تاريخ التسعير غير مفهوم (' + item.code + ') — استخدم شكل 2026-12-31'); return; }
                    const old = Number(item.price || 0), oldTs = getItemPriceTs(item);
                    const ts = dts || Date.now();
                    const priceChanged = Math.abs(old - p) >= 0.005;
                    const dateChanged = !!dts && stkIsoDate(dts) !== stkIsoDate(oldTs);
                    if (!priceChanged && !dateChanged) return;
                    plan.push({ item, price: p, old, ts, oldTs, priceChanged, rowNo });
                    return;
                }
                if (String(stkPickCol(r, 'qty')).trim() === '') return; // سطر فارغ في نموذج كل المنتجات
                const q = stkNumParse(stkPickCol(r, 'qty'));
                if (!(q >= 0) || (type !== 'count' && type !== 'opening' && !(q > 0))) { errors.push('سطر ' + rowNo + ': كمية غير صحيحة (' + item.code + ')'); return; }
                const bal = (stkInfo(item.id) || { balance: 0 }).balance;
                if (type === 'opening') {
                    // الكمية في الملف = الرصيد الافتتاحي المطلوب؛ نسجل الفرق عن الحالي فقط
                    const cur = Number((stkCompute()[String(item.id)] || {}).opening || 0);
                    const diff = q - cur; if (Math.abs(diff) < 1e-9) return;
                    plan.push({ item, qty: q, cur, diff, bal, rowNo, note: String(stkPickCol(r, 'note')) });
                } else if (type === 'count') {
                    const diff = q - bal; if (diff === 0) return;
                    plan.push({ item, qty: q, diff, bal, rowNo, note: String(stkPickCol(r, 'note')) });
                } else {
                    plan.push({ item, qty: q, bal, rowNo, ref: String(stkPickCol(r, 'ref')), party: String(stkPickCol(r, 'party')), note: String(stkPickCol(r, 'note')), d: String(stkPickCol(r, 'date')).slice(0, 10) });
                }
            });
            stkImportShowPreview(type, def, file.name, plan, errors);
        }
        let stkImportPlan = null;
        function stkImportShowPreview(type, def, fileName, plan, errors) {
            stkImportPlan = { type, plan, fileName };
            document.getElementById('stkToolsTitle').textContent = def.title;
            const negs = type === 'out' ? plan.filter(p => p.qty > p.bal).length : 0;
            const lines = plan.slice(0, 40).map(p => {
                const right = type === 'price' ? ('🏭 ' + escHtml(p.item.supplier || '—') + ' • ' + (p.priceChanged ? stkNum(p.old) + ' ← <b>' + stkNum(p.price) + '</b>' : 'السعر كما هو <b>' + stkNum(p.price) + '</b>') + ' • 📅 ' + fmtPriceDate(p.oldTs) + ' ← <b>' + fmtPriceDate(p.ts) + '</b>') :
                    type === 'opening' ? ('الافتتاحي ' + stkNum(p.cur) + ' ← <b>' + stkNum(p.qty) + '</b> (' + (p.diff > 0 ? '+' : '−') + stkNum(Math.abs(p.diff)) + ')') :
                    type === 'count' ? ('الدفتري ' + stkNum(p.bal) + ' ← الفعلي <b>' + stkNum(p.qty) + '</b> (' + (p.diff > 0 ? '+' : '−') + stkNum(Math.abs(p.diff)) + ')') :
                    ((type === 'out' ? '−' : '+') + '<b>' + stkNum(p.qty) + '</b>');
                return '<div class="stk-mv"><div class="info"><b>' + escHtml(p.item.name) + '</b><br>' + escHtml(p.item.code || '') + ' • ' + right + '</div></div>';
            }).join('');
            document.getElementById('stkToolsBody').innerHTML =
                '<div class="stk-card"><h4>معاينة: ' + escHtml(fileName) + '</h4>' +
                '<div class="stk-sum" style="grid-template-columns:repeat(2,1fr)"><div class="" style="padding:8px"><b style="color:#15803d">' + plan.length + '</b>سيتم تنفيذها</div><div class="bad" style="padding:8px"><b>' + errors.length + '</b>أسطر بها أخطاء</div></div>' +
                (negs ? '<small style="color:#be123c">⚠️ ' + negs + ' صنف سيصبح رصيده بالسالب بعد الصرف.</small>' : '') +
                (type === 'price' ? '<small>الأسعار المرفوعة تُعتبر السعر الأساسي (قبل ضريبة 14%).</small>' : '') + '</div>' +
                (plan.length ? lines + (plan.length > 40 ? '<div class="stk-empty">... و ' + (plan.length - 40) + ' صنف آخر</div>' : '') : '<div class="stk-empty">لا توجد تغييرات صالحة للتنفيذ</div>') +
                (errors.length ? '<div class="stk-card" style="border-color:#e11d48"><h4>⚠️ أخطاء (' + errors.length + ')</h4><small style="line-height:1.9">' + errors.slice(0, 15).map(escHtml).join('<br>') + (errors.length > 15 ? '<br>... والمزيد' : '') + '</small></div>' : '') +
                '<div class="stk-row"><button type="button" class="stk-btn blue" style="flex:1" ' + (plan.length ? '' : 'disabled') + ' onclick="stkImportApply()">✅ تنفيذ (' + plan.length + ')</button><button type="button" class="stk-btn plain" onclick="stkToolsMenu()">رجوع</button></div>';
        }

        function stkMoveRow(m) {
            const payload = { t: m.t, i: m.i, c: m.c, n: m.n, q: m.q, ts: m.ts, d: m.d, ref: m.ref, party: m.party, note: m.note, u: m.u, src: m.src };
            return { id: m.id, code: STK_PREFIX + m.id, name: 'SYSB64:' + encodeSysPayload(payload), price: 0, unit: 'sys', cat: SYS_SYNC_CATEGORY, supplier: 'system_sync', is_inclusive: false, status: 'approved' };
        }
        async function stkPostBatch(moves) {
            for (let i = 0; i < moves.length; i += 100) {
                const chunk = moves.slice(i, i + 100);
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                        method: 'POST',
                        headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
                        body: JSON.stringify(chunk.map(stkMoveRow))
                    });
                    if (res.ok || res.status === 409) { chunk.forEach(m => { m.synced = true; }); stkSave(); }
                } catch (_) { /* ستُعاد المحاولة تلقائياً */ }
            }
            stkSyncLine(stkPendingCount() ? ('⏳ ' + stkPendingCount() + ' حركة لم تُرفع بعد — ستُرفع تلقائياً') : '☁️ متزامن سحابياً');
        }

        function stkBulkSetPrice(item, newBase, note, ts) {
            ts = Number(ts) || Date.now();
            const old = Number(item.price || 0);
            if (Math.abs(old - newBase) < 0.005) {
                // السعر كما هو — نحدّث تاريخ التسعير فقط
                stampPriceDate(item.id, ts);
                if (!customItems.some(c => String(c.id) === String(item.id))) setItemOverride(item.id, { p: item.price, pt: ts });
                return {};
            }
            recordPriceChangeHistory(item, old, newBase, note, ts);
            item.price = newBase;
            appState.cartLines.forEach(l => { if (String(l.itemId) === String(item.id)) l.customBasePrice = newBase; });
            const custom = customItems.find(c => String(c.id) === String(item.id));
            if (custom) {
                custom.price = newBase;
                pendingPriceOverrides[String(custom.id)] = newBase;
                return { custom };
            }
            basePriceOverrides[String(item.id)] = newBase;
            localStorage.setItem('arex_base_price_overrides_v1', JSON.stringify(basePriceOverrides));
            setItemOverride(item.id, { p: newBase, pt: ts });
            return {};
        }

        async function stkImportApply() {
            if (!stkImportPlan) return;
            const { type, plan, fileName } = stkImportPlan;
            const who = await stkEnsureName();
            if (!who) { showToast('الاسم إلزامي لتسجيل الحركات'); return; }
            if (type === 'price') {
                const customs = [];
                plan.forEach(p => { const r = stkBulkSetPrice(p.item, p.price, 'تحديث أسعار من ملف: ' + fileName, p.ts); if (r && r.custom) customs.push(r.custom); });
                savePendingPriceOverrides(); saveCartLines(); syncItemsStorage(); if (typeof updateFloatingBar === 'function') updateFloatingBar();
                stkDone('تم تحديث ' + plan.length + ' سعر');
                customs.forEach(async c => {
                    try {
                        const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${c.id}`, { method: 'PATCH', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=representation' }, body: JSON.stringify({ price: c.price }) });
                        const rows = res.ok ? await res.json() : [];
                        if (Array.isArray(rows) && rows.length && Math.abs(Number(rows[0].price) - c.price) < 0.005) { delete pendingPriceOverrides[String(c.id)]; savePendingPriceOverrides(); }
                    } catch (_) {}
                });
                closeStkTools('products'); return;
            }
            const created = [];
            plan.forEach(p => {
                const t = type === 'count' ? 'adjust' : type;
                const q = (type === 'count' || type === 'opening') ? p.diff : p.qty;
                const m = {
                    id: Date.now() * 1000 + Math.floor(Math.random() * 1000) + created.length * 1000,
                    t, i: String(p.item.id), c: p.item.code || '', n: String(p.item.name || '').slice(0, 120), q: Number(q), ts: Date.now() + created.length,
                    d: (p.d && /^\d{4}-\d{2}-\d{2}$/.test(p.d)) ? p.d : stkToday(),
                    ref: (p.ref || ('استيراد ' + fileName)).slice(0, 60), party: (p.party || '').trim(), u: who, src: 'import', synced: false,
                    note: type === 'count' ? ('جرد من ملف: الفعلي ' + stkNum(p.qty) + ' | الدفتري ' + stkNum(p.bal) + (p.note ? ' | ' + p.note : '')) : (p.note || '').trim()
                };
                created.push(m);
            });
            stockState.moves.push(...created);
            stkSave();
            stkDone('تم تنفيذ ' + created.length + ' حركة');
            closeStkTools('balances');
            stkPostBatch(created);
        }

        // ---------- 4) فحص المنتجات المكررة ----------
        let stkDupPlan = null;
        function stkDupScan() {
            const groups = {};
            const live = itemsData.filter(i => !i.deleted);
            const bucket = (key, it) => { if (!key) return; (groups[key] = groups[key] || new Set()).add(it); };
            live.forEach(it => { bucket('n:' + stkNorm(it.name), it); });
            live.forEach(it => { if (stkNorm(it.code)) bucket('c:' + stkNorm(it.code), it); });
            // دمج المجموعات المتقاطعة
            const seen = new Set(); const result = [];
            Object.values(groups).filter(g => g.size > 1).forEach(g => {
                const key = [...g].map(i => String(i.id)).sort().join('|');
                if (seen.has(key)) return; seen.add(key);
                const arr = [...g];
                const sc = it => { const i = stkInfo(it.id); return (i ? i.moves : 0); };
                arr.sort((a, b) => (Number(b.price) - Number(a.price)) || (sc(b) - sc(a)));
                const keep = arr[0];
                const remove = arr.slice(1).map(it => {
                    const bal = (stkInfo(it.id) || { balance: 0 }).balance;
                    return { it, bal, ok: Math.abs(bal) < 1e-9, same: Number(it.price) === Number(keep.price) };
                });
                result.push({ keep, remove });
            });
            stkDupPlan = result;
            document.getElementById('stkToolsTitle').textContent = '🧹 المنتجات المكررة';
            const removable = result.reduce((n, g) => n + g.remove.filter(r => r.ok).length, 0);
            let html;
            if (!result.length) html = '<div class="stk-empty">✅ لا توجد منتجات مكررة</div><button type="button" class="stk-btn plain" onclick="stkToolsMenu()">رجوع</button>';
            else html = '<div class="stk-note" style="font-size:12px;font-weight:800;color:#64748b">يتم الإبقاء على الصنف الأعلى سعراً وحذف الأقل. الأصناف التي لها رصيد في المخزن لا تُحذف.</div>' +
                result.map(g => '<div class="stk-card"><h4>' + escHtml(g.keep.name) + '</h4>' +
                    '<div class="stk-mv" style="background:#dcfce7"><div class="info"><b>✅ يبقى: ' + escHtml(g.keep.code || '') + '</b><br>السعر ' + stkNum(g.keep.price) + ' ج.م</div></div>' +
                    g.remove.map(r => '<div class="stk-mv" style="background:' + (r.ok ? '#fecdd3' : '#fef3c7') + '"><div class="info"><b>' + (r.ok ? '🗑️ يُحذف: ' : '⚠️ لا يُحذف: ') + escHtml(r.it.code || '') + '</b><br>السعر ' + stkNum(r.it.price) + ' ج.م' + (r.same ? ' (نفس السعر)' : '') + (r.ok ? '' : ' — رصيده ' + stkNum(r.bal)) + '</div></div>').join('') + '</div>').join('') +
                '<div class="stk-row"><button type="button" class="stk-btn blue" style="flex:1" ' + (removable ? '' : 'disabled') + ' onclick="stkDupApply()">🗑️ حذف ' + removable + ' صنف مكرر</button><button type="button" class="stk-btn plain" onclick="stkToolsMenu()">رجوع</button></div>';
            document.getElementById('stkToolsBody').innerHTML = html;
        }
        async function stkDupApply() {
            if (!stkDupPlan) return;
            const list = []; stkDupPlan.forEach(g => g.remove.forEach(r => { if (r.ok) list.push(r.it); }));
            if (!list.length) return;
            if (!(await uiConfirm('سيتم حذف ' + list.length + ' صنف مكرر (الأقل سعراً). متابعة؟', { ok: 'حذف', danger: true }))) return;
            const ids = new Set(list.map(i => String(i.id)));
            appState.cartLines = appState.cartLines.filter(l => !ids.has(String(l.itemId)));
            saveCartLines(); if (typeof updateFloatingBar === 'function') updateFloatingBar();
            list.forEach(it => {
                setItemOverride(it.id, { del: true });
                if (customItems.some(c => String(c.id) === String(it.id))) {
                    customItems = customItems.filter(c => String(c.id) !== String(it.id));
                    fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${it.id}`, { method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' } }).catch(() => {});
                }
            });
            syncItemsStorage();
            stkDupPlan = null;
            stkDone('تم حذف ' + list.length + ' صنف مكرر', 'delete');
            closeStkTools();
        }

        // ---------- 5) فحص الاتصال بالسحابة ----------
        function stkFetchTimeout(url, opts, ms) {
            const ctl = new AbortController();
            const t = setTimeout(() => ctl.abort(), ms);
            return fetch(url, Object.assign({}, opts, { signal: ctl.signal })).finally(() => clearTimeout(t));
        }
        async function cloudDiagnose() {
            stkSyncLine('🩺 جاري فحص الاتصال...');
            const lines = [];
            let verdict = '';
            if (!navigator.onLine) {
                verdict = '📴 الجهاز غير متصل بالإنترنت. ستتم المزامنة تلقائياً عند رجوع الاتصال.';
            } else {
                let netOk = true;
                try { await stkFetchTimeout('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store' }, 7000); }
                catch (_) { netOk = false; }
                lines.push((netOk ? '✅' : '❌') + ' الإنترنت العام: ' + (netOk ? 'يعمل' : 'لا يصل من هذا المتصفح'));
                let status = null, errName = '';
                try {
                    const r = await stkFetchTimeout(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=id&limit=1`, { headers: { 'apikey': SUPABASE_KEY }, cache: 'no-store' }, 9000);
                    status = r.status;
                } catch (e) { errName = (e && e.name === 'AbortError') ? 'انتهت المهلة' : 'تعذر الوصول'; }
                if (status !== null) lines.push((status < 300 ? '✅' : '❌') + ' سيرفر Supabase: ' + (status < 300 ? 'يعمل (200)' : 'رد برمز ' + status));
                else lines.push('❌ سيرفر Supabase: ' + errName);
                if (status !== null && status < 300) verdict = '✅ الاتصال سليم. جاري إعادة المزامنة...';
                else if (status === 401 || status === 403) verdict = '🔑 السيرفر رفض الطلب (' + status + '): مفتاح الـAPI أو صلاحيات الجدول (RLS) تحتاج مراجعة في لوحة Supabase.';
                else if (status === 404) verdict = '🗂️ لم يُعثر على الجدول «' + SUPABASE_TABLE + '» (404): تأكد من اسم الجدول في Supabase.';
                else if (status !== null) verdict = '⚠️ السيرفر رد بخطأ ' + status + '. حاول لاحقاً.';
                else if (netOk) verdict = '⛔ الإنترنت يعمل لكن سيرفر Supabase لا يستجيب. السبب الأرجح: المشروع متوقف مؤقتاً (Paused) لعدم الاستخدام — ادخل لوحة Supabase واضغط Restore project. أو أن شبكتك/VPN/حاجب الإعلانات يحجب الدومين supabase.co.';
                else verdict = '📶 لا يوجد إنترنت فعلي في المتصفح الحالي (قد يكون شبكة بلا إنترنت). بدّل بين الواي فاي وبيانات الجوال وجرب.';
                if (status !== null && status < 300) { stkAutoSync('online'); }
            }
            stkSyncLine(verdict.split('.')[0]);
            uiAlert((lines.length ? lines.join('\n') + '\n\n' : '') + verdict);
        }
