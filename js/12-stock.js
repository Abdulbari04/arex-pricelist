        // =====================================================================
        // موديول المخازن: رصيد افتتاحي • وارد • صادر • جرد • حد الطلب
        // الحركات محفوظة سحابياً ومشتركة بين كل المستخدمين
        // =====================================================================
        const STK_PREFIX = 'SYS_STK_';
        const STK_TYPES = {
            opening: { label: 'رصيد افتتاحي', sign: 1 },
            in: { label: 'وارد', sign: 1 },
            out: { label: 'منصرف', sign: -1 },
            count: { label: 'جرد', sign: 0 },
            adjust: { label: 'تسوية جرد', sign: 0 },
            min: { label: 'حد الطلب', sign: 0 }
        };
        const stockState = {
            moves: JSON.parse(localStorage.getItem('arex_stock_moves_v1') || '[]'),
            tab: 'balances', logItem: null, filter: 'tracked', search: '', logType: 'all', logSearch: '',
            type: 'in', pick: null, pickQuery: '', cache: null, limit: 80, timer: null
        };

        function stkSave() {
            stockState.cache = null;
            localStorage.setItem('arex_stock_moves_v1', JSON.stringify(stockState.moves));
        }
        function stkToday() { return new Date().toISOString().slice(0, 10); }
        function stkNum(n) { const v = Number(n || 0); return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }

        function stkCompute() {
            if (stockState.cache) return stockState.cache;
            const map = {};
            const sorted = stockState.moves.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
            sorted.forEach(m => {
                const k = String(m.i);
                const r = map[k] || (map[k] = { opening: 0, inQty: 0, outQty: 0, adj: 0, min: 0, balance: 0, moves: 0, last: 0, lastBy: '', lastType: '' });
                const q = Number(m.q || 0);
                if (m.t === 'opening') r.opening += q;
                else if (m.t === 'in') r.inQty += q;
                else if (m.t === 'out') r.outQty += q;
                else if (m.t === 'adjust') r.adj += q;
                else if (m.t === 'min') r.min = q;
                if (m.t !== 'min') { r.moves++; r.last = Math.max(r.last, m.ts || 0); r.lastBy = m.u || ''; r.lastType = m.t; }
            });
            Object.values(map).forEach(r => { r.balance = r.opening + r.inQty + r.adj - r.outQty; });
            stockState.cache = map;
            return map;
        }

        function stkInfo(itemId) {
            const r = stkCompute()[String(itemId)];
            if (!r || r.moves === 0) return null;
            const status = r.balance <= 0 ? 'out' : (r.min > 0 && r.balance <= r.min ? 'low' : 'ok');
            return Object.assign({ status }, r);
        }

        function stkBadgeHtml(item) {
            const info = stkInfo(item.id);
            const bal = info ? info.balance : 0;
            const st = info ? info.status : 'zero';
            const note = st === 'out' ? ' • نفد' : (st === 'low' ? ' • منخفض' : '');
            return '<div class="stk-big ' + st + '">📦 رصيد المخزن: <b>' + stkNum(bal) + '</b> ' + escHtml(item.unit || '') + note + '</div>';
        }

        function stkLineHtml(item) {
            const info = stkInfo(item.id);
            const bal = info ? info.balance : 0;
            const min = info ? info.min : 0;
            const want = getItemTotalCartQty(item.id);
            const left = bal - want;
            const cls = left < 0 ? 'out' : (min > 0 && left <= min ? 'low' : 'ok');
            const txt = left < 0
                ? '⛔ رصيد المخزن ' + stkNum(bal) + ' — الناقص ' + stkNum(-left) + ' ' + escHtml(item.unit || '')
                : '📦 رصيد المخزن ' + stkNum(bal) + ' • المتبقي بعد العرض ' + stkNum(left) + ' ' + escHtml(item.unit || '');
            return '<div class="bx-screen-only"><span class="stk-line ' + cls + '">' + txt + '</span></div>';
        }

        // ---------- صوت + شاشة «تم» ----------
        let stkAudioCtx = null;
        function stkBeep(kind) {
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                stkAudioCtx = stkAudioCtx || new AC();
                if (stkAudioCtx.state === 'suspended') stkAudioCtx.resume();
                const tones = kind === 'delete' ? [520, 380] : [880, 1320];
                tones.forEach((f, i) => {
                    const o = stkAudioCtx.createOscillator();
                    const g = stkAudioCtx.createGain();
                    o.type = 'sine'; o.frequency.value = f;
                    const t0 = stkAudioCtx.currentTime + i * 0.14;
                    g.gain.setValueAtTime(0.0001, t0);
                    g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
                    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
                    o.connect(g); g.connect(stkAudioCtx.destination);
                    o.start(t0); o.stop(t0 + 0.18);
                });
            } catch (_) {}
            try { if (navigator.vibrate) navigator.vibrate(kind === 'delete' ? [40, 40, 40] : 60); } catch (_) {}
        }
        function stkDone(msg, kind) {
            stkBeep(kind);
            let fx = document.getElementById('stkDoneFx');
            if (!fx) {
                fx = document.createElement('div');
                fx.id = 'stkDoneFx';
                fx.className = 'stk-done';
                document.body.appendChild(fx);
            }
            fx.innerHTML = '<div class="stk-done-card' + (kind === 'delete' ? ' del' : '') + '"><div class="stk-done-ic">' + (kind === 'delete' ? '🗑️' : '✓') + '</div><div class="stk-done-t">تم</div><div class="stk-done-s">' + escHtml(msg || '') + '</div></div>';
            fx.classList.remove('show'); void fx.offsetWidth; fx.classList.add('show');
            clearTimeout(stkDone._t);
            stkDone._t = setTimeout(() => fx.classList.remove('show'), 1400);
        }

        // ---------- اسم المسؤول عن الحركة (إلزامي) ----------
        function stkWho() {
            return (localStorage.getItem('arex_stock_who_v1') || (appState.currentQuoteUser ? appState.currentQuoteUser.name : '') || '').trim();
        }
        async function stkEnsureName() {
            let n = stkWho();
            while (!n) {
                const v = await uiPrompt('اكتب اسمك لتسجيله على حركة المخزن (إلزامي):', '');
                if (v === null) return '';
                n = String(v).trim().slice(0, 40);
            }
            localStorage.setItem('arex_stock_who_v1', n);
            return n;
        }

        // ---------- التخزين السحابي ----------
        async function stkManualSync() {
            stkSyncLine('⏳ جاري المزامنة...');
            await stkFetch();
            const pend = stockState.moves.filter(m => !m.synced).length;
            if (!pend && stockState.loadedOnce && navigator.onLine) showToast('✅ كل حركات المخزن متزامنة سحابياً');
            else cloudDiagnose();
        }
        function stkSyncLine(txt) { const el = document.getElementById('stkSyncLine'); if (el) el.textContent = txt; }

        async function stkFetch() {
            try {
                const all = [];
                for (let off = 0; off < 20000; off += 1000) {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=id,name&code=like.${STK_PREFIX}*&order=id.asc&limit=1000&offset=${off}`, {
                        headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }
                    });
                    if (!res.ok) throw new Error('stock fetch ' + res.status);
                    const rows = await res.json();
                    all.push(...rows);
                    if (rows.length < 1000) break;
                }
                const cloud = [];
                all.forEach(r => {
                    try {
                        const m = decodeSysPayload(r.name);
                        if (m && m.i !== undefined && m.t) { m.id = Number(r.id); m.synced = true; cloud.push(m); }
                    } catch (_) {}
                });
                const ids = new Set(cloud.map(m => m.id));
                const pending = stockState.moves.filter(m => !m.synced && !ids.has(m.id));
                stockState.moves = cloud.concat(pending);
                stkSave();
                stockState.loadedOnce = true;
                stkSyncLine(pending.length ? ('⏳ ' + pending.length + ' حركة لم تُرفع بعد — ستُرفع تلقائياً') : '☁️ متزامن سحابياً');
                stkRefreshViews();
                if (!appState.currentCatalogId && typeof renderHomeCatalogs === 'function') renderHomeCatalogs();
                pending.forEach(stkPost);
            } catch (err) {
                stkSyncLine(navigator.onLine ? '⚠️ تعذر الوصول للسحابة — ستُعاد المحاولة تلقائياً' : '📴 لا يوجد إنترنت — ستتم المزامنة تلقائياً عند توفره');
            }
        }

        async function stkPost(m) {
            try {
                const payload = { t: m.t, i: m.i, c: m.c, n: m.n, q: m.q, ts: m.ts, d: m.d, ref: m.ref, party: m.party, note: m.note, u: m.u, src: m.src };
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                    method: 'POST',
                    headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
                    body: JSON.stringify({ id: m.id, code: STK_PREFIX + m.id, name: 'SYSB64:' + encodeSysPayload(payload), price: 0, unit: 'sys', cat: SYS_SYNC_CATEGORY, supplier: 'system_sync', is_inclusive: false, status: 'approved' })
                });
                if (!res.ok && res.status !== 409) throw new Error('stock post ' + res.status);
                m.synced = true; stkSave();
                stkSyncLine('☁️ متزامن سحابياً');
                return true;
            } catch (err) {
                stkSyncLine('⚠️ تعذر رفع بعض الحركات — ستُعاد المحاولة تلقائياً');
                return false;
            }
        }

        function stkAddMove(t, item, qty, extra = {}) {
            const m = {
                id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
                t, i: String(item.id), c: item.code || '', n: String(item.name || '').slice(0, 120),
                q: Number(qty), ts: Date.now(), d: extra.d || stkToday(),
                ref: (extra.ref || '').trim(), party: (extra.party || '').trim(), note: (extra.note || '').trim(),
                u: (extra.who || stkWho() || 'غير معروف'), src: extra.src || '', synced: false
            };
            stockState.moves.push(m);
            stkSave();
            stkPost(m);
            return m;
        }

        async function stkDeleteMove(id) {
            if (!(await stkEnsureName())) { showToast('الاسم إلزامي'); return; }
            if (!(await uiConfirm('حذف هذه الحركة نهائياً؟ سيتغير رصيد الصنف.', { ok: 'حذف', danger: true }))) return;
            stockState.moves = stockState.moves.filter(m => m.id !== id);
            stkSave(); stkRefreshViews();
            try {
                await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?code=eq.${encodeURIComponent(STK_PREFIX + id)}`, {
                    method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }
                });
            } catch (_) {}
            stkDone('تم حذف الحركة', 'delete');
        }

        // ---------- الواجهة (صفحة مستقلة: بلاطات ← أرصدة / حركة جديدة / سجل الحركات) ----------
        const STK_PAGES = {
            hub: { icon: '📦', title: 'المخازن' },
            balances: { icon: '📊', title: 'الأرصدة' },
            move: { icon: '➕', title: 'حركة جديدة' },
            log: { icon: '🧾', title: 'سجل الحركات' }
        };
        function stkViewVisible() {
            const v = document.getElementById('stockView');
            return !!v && !v.classList.contains('hidden');
        }
        function openStock(tab = 'hub', itemId = null, type = null, opts = null) {
            hideAllMainViews();
            document.getElementById('stockView').classList.remove('hidden');
            appState.currentCatalogId = null;
            const homeBtn = document.getElementById('homeNavBtn');
            if (homeBtn) { homeBtn.classList.remove('hidden'); homeBtn.classList.add('inline-flex'); }
            if (typeof closeSideMenu === 'function') closeSideMenu();
            if (itemId) { stockState.pick = findItemById(itemId) || null; }
            if (type) stockState.type = type;
            stockState.tab = 'hub';
            stkTab(tab || 'hub', true);
            if (!(opts && opts.noFetch)) stkFetch();
            clearInterval(stockState.timer);
            stockState.timer = setInterval(() => { if (!document.hidden && stkViewVisible()) stkFetch(); }, 30000);
            window.scrollTo({ top: 0 });
        }
        // يُستدعى تلقائياً عند مغادرة صفحة المخازن إلى أي صفحة أخرى
        function stkLeave() { clearInterval(stockState.timer); }
        function closeStock() {
            const v = document.getElementById('stockView'); if (v) v.classList.add('hidden');
            stkLeave();
        }
        function stkTab(tab, isBack) {
            if (!STK_PAGES[tab]) tab = 'hub';
            if (tab === 'log' && !stockState._keepItem) stockState.logItem = null;
            stockState._keepItem = false;
            const prev = stkViewVisible() ? stockState.tab : 'hub';
            stockState.backTo = (!isBack && prev && prev !== 'hub' && prev !== tab) ? prev : 'hub';
            stockState.tab = tab;
            const pg = STK_PAGES[tab];
            const ic = document.getElementById('stkPageIcon'), tt = document.getElementById('stkPageTitle');
            if (ic) ic.textContent = pg.icon;
            if (tt) tt.textContent = pg.title;
            stkRender();
            if (!isBack) window.scrollTo({ top: 0 });
        }
        function stkBack() {
            if (stockState.tab === 'hub') { goHome(); return; }
            stkTab(stockState.backTo || 'hub', true);
        }
        function stkRefreshViews() {
            if (!stkViewVisible()) return;
            // لا نعيد رسم نموذج الإدخال أثناء الكتابة
            if (stockState.tab === 'move') return;
            stkRender();
        }
        function stkRender() {
            const body = document.getElementById('stkBody');
            if (!body) return;
            if (stockState.tab === 'hub') body.innerHTML = stkHubHtml();
            else if (stockState.tab === 'balances') body.innerHTML = stkBalancesHtml();
            else if (stockState.tab === 'move') body.innerHTML = stkMoveFormHtml();
            else body.innerHTML = stkLogHtml();
        }

        function stkHubHtml() {
            let tracked = 0, low = 0, out = 0;
            itemsData.forEach(it => { const i = stkInfo(it.id); if (i) { tracked++; if (i.status === 'low') low++; if (i.status === 'out') out++; } });
            const movesCount = stockState.moves.filter(m => m.t !== 'min').length;
            const alerts = low + out;
            const tile = (tab, icon, title, sub, badge) =>
                '<button type="button" class="stk-hub-tile" onclick="stkTab(\'' + tab + '\')">' +
                    (badge ? '<span class="stk-hub-badge">' + badge + '</span>' : '') +
                    '<span class="stk-hub-ic">' + icon + '</span>' +
                    '<span class="stk-hub-t">' + title + '</span>' +
                    '<span class="stk-hub-s">' + sub + '</span></button>';
            return '<div class="stk-hub">' +
                tile('balances', '📊', 'الأرصدة', tracked + ' صنف مسجل', alerts ? alerts + ' تنبيه' : '') +
                tile('move', '➕', 'حركة جديدة', 'رصيد افتتاحي • وارد • منصرف • جرد', '') +
                tile('log', '🧾', 'سجل الحركات', movesCount + ' حركة', '') +
                '</div>';
        }

        function stkBalancesHtml() {
            const map = stkCompute();
            const q = (stockState.search || '').trim().toLowerCase();
            let tracked = 0, low = 0, out = 0;
            const rows = itemsData.map(it => ({ it, info: stkInfo(it.id) }));
            rows.forEach(r => { if (r.info) { tracked++; if (r.info.status === 'low') low++; if (r.info.status === 'out') out++; } });
            let list = rows.filter(r => {
                if (stockState.filter === 'tracked' && !r.info) return false;
                if (stockState.filter === 'low' && !(r.info && r.info.status === 'low')) return false;
                if (stockState.filter === 'out' && !(r.info && r.info.status === 'out')) return false;
                if (q && !(String(r.it.name).toLowerCase().includes(q) || String(r.it.code).toLowerCase().includes(q))) return false;
                return true;
            });
            const shown = list.slice(0, stockState.limit);
            const f = (k, t) => '<button type="button" class="stk-btn sm ' + (stockState.filter === k ? '' : 'plain') + '" onclick="stkSetFilter(\'' + k + '\')">' + t + '</button>';
            let html = '<div class="stk-sum">' +
                '<button type="button" class="' + (stockState.filter === 'tracked' ? 'on' : '') + '" onclick="stkSetFilter(\'tracked\')"><b>' + tracked + '</b>أصناف مسجلة</button>' +
                '<button type="button" class="warn ' + (stockState.filter === 'low' ? 'on' : '') + '" onclick="stkSetFilter(\'low\')"><b>' + low + '</b>منخفض</button>' +
                '<button type="button" class="bad ' + (stockState.filter === 'out' ? 'on' : '') + '" onclick="stkSetFilter(\'out\')"><b>' + out + '</b>نافد</button>' +
                '<button type="button" onclick="stkTab(\'log\')"><b>' + stockState.moves.filter(m => m.t !== 'min').length + '</b>حركة</button></div>' +
                '<input class="stk-input" type="search" placeholder="بحث بالاسم أو الكود..." value="' + escHtml(stockState.search) + '" oninput="stkSetSearch(this.value)">' +
                '<div class="stk-row">' + f('tracked', 'المسجلة') + f('low', 'منخفض') + f('out', 'نافد') + f('all', 'كل الأصناف') +
                '<button type="button" class="stk-btn sm blue" style="margin-inline-start:auto" onclick="openStkTools()">📥📤 استيراد / تصدير</button></div>';
            if (shown.length === 0) {
                html += '<div class="stk-empty">' + (tracked === 0 ? 'لا توجد أرصدة بعد — ابدأ بتسجيل «رصيد افتتاحي» من تبويب ➕ حركة جديدة' : 'لا توجد نتائج') + '</div>';
            } else {
                html += shown.map(r => {
                    const i = r.info || { opening: 0, inQty: 0, outQty: 0, adj: 0, balance: 0, min: 0, status: 'none' };
                    const cls = r.info ? i.status : '';
                    const id = escHtml(String(r.it.id)).replace(/'/g, '');
                    return '<div class="stk-card" style="cursor:pointer" onclick="stkOpenItemLog(\'' + id + '\')"><div><h4>' + escHtml(r.it.name) + (r.it.disabled ? ' <span class="stk-off">⛔ معطّل</span>' : '') + '</h4><small>' + escHtml(r.it.code || '') + ' • ' + escHtml(r.it.unit || '') + (i.min ? ' • حد الطلب ' + stkNum(i.min) : '') + '</small></div>' +
                        (r.info && i.lastBy ? '<small>آخر حركة: ' + escHtml((STK_TYPES[i.lastType] || {label: ''}).label) + ' — بواسطة ' + escHtml(i.lastBy) + '</small>' : '') + stkNumsHtml(i) +
                        '<div class="stk-row"><button type="button" class="stk-btn sm" onclick="event.stopPropagation();stkQuick(\'' + id + '\',\'in\')">+ وارد</button><button type="button" class="stk-btn sm red" onclick="event.stopPropagation();stkQuick(\'' + id + '\',\'out\')">− منصرف</button><button type="button" class="stk-btn sm plain" onclick="event.stopPropagation();stkQuick(\'' + id + '\',\'count\')">جرد</button><button type="button" class="stk-btn sm plain" onclick="event.stopPropagation();stkSetMin(\'' + id + '\')">حد الطلب</button></div></div>';
                }).join('');
                if (list.length > shown.length) html += '<button type="button" class="stk-btn plain" onclick="stockState.limit+=80;stkRender()">عرض المزيد (' + (list.length - shown.length) + ')</button>';
            }
            return html;
        }
        function stkOpenItemLog(itemId) {
            stockState.logItem = String(itemId);
            stockState.logType = 'all'; stockState.logSearch = '';
            stockState._keepItem = true;
            stkTab('log');
            window.scrollTo({ top: 0 });
        }
        function stkOpenProductPage(itemId) {
            closeStock();
            openProductPage(itemId);
        }
        function stkSetFilter(k) { stockState.filter = k; stockState.limit = 80; stkRender(); }
        function stkSetSearch(v) {
            stockState.search = v; stockState.limit = 80;
            const body = document.getElementById('stkBody');
            const pos = window.scrollY;
            stkRender();
            const inp = body.querySelector('input[type=search]');
            if (inp) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
            window.scrollTo({ top: pos });
        }
        function stkQuick(itemId, type) {
            stockState.pick = findItemById(itemId) || null;
            stockState.type = type;
            stkTab('move');
        }
        async function stkSetMin(itemId) {
            const it = findItemById(itemId); if (!it) return;
            const cur = (stkCompute()[String(it.id)] || {}).min || 0;
            const v = await uiPrompt('حد الطلب للصنف (تنبيه عند وصول الرصيد لهذا الحد أو أقل):', cur, { type: 'number' });
            if (v === null) return;
            const n = Number(v);
            if (!(n >= 0)) { showToast('اكتب رقماً صحيحاً'); return; }
            if (!(await stkEnsureName())) { showToast('الاسم إلزامي لتسجيل الحركة'); return; }
            stkAddMove('min', it, n, { note: 'تحديد حد الطلب' });
            stkRender();
            stkDone('تم حفظ حد الطلب');
        }

        function stkExportCsv() {
            let csv = '\uFEFFالكود,الصنف,الوحدة,رصيد افتتاحي,وارد,صادر,تسوية,الرصيد,حد الطلب\n';
            itemsData.forEach(it => {
                const i = stkInfo(it.id); if (!i) return;
                csv += [it.code, '"' + String(it.name).replace(/"/g, '""') + '"', it.unit, i.opening, i.inQty, i.outQty, i.adj, i.balance, i.min].join(',') + '\n';
            });
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'stock_balances_' + stkToday() + '.csv';
            document.body.appendChild(a); a.click(); a.remove();
        }

        // ----- نموذج حركة جديدة -----
        function stkMoveFormHtml() {
            const t = stockState.type;
            const seg = [['opening', 'رصيد افتتاحي', ''], ['in', 'وارد', 't-in'], ['out', 'منصرف', 't-out'], ['count', 'جرد', 't-count']]
                .map(x => '<button type="button" class="' + (t === x[0] ? 'on ' : '') + x[2] + '" onclick="stkSetType(\'' + x[0] + '\')">' + x[1] + '</button>').join('');
            const it = stockState.pick;
            const info = it ? stkInfo(it.id) : null;
            const qtyLabel = t === 'count' ? 'الكمية الفعلية بالجرد' : 'الكمية';
            const hint = t === 'opening' ? 'يُسجَّل مرة عند بداية التشغيل لكل صنف (يمكن تسجيل أكثر من مرة وتُجمع).'
                : t === 'in' ? 'إضافة للمخزن: فاتورة مورد / مرتجع عميل / تحويل.'
                : t === 'out' ? 'صرف من المخزن: بيع / تسليم عميل / هالك.'
                : 'اكتب الكمية الموجودة فعلياً وسيحسب النظام الفرق ويسجله كتسوية.';
            return '<div class="stk-seg">' + seg + '</div><div class="stk-note" style="font-size:12px;font-weight:800;color:#64748b">' + hint + '</div>' +
                '<div><span class="stk-label">الصنف</span>' + (it
                    ? '<div class="stk-chosen"><span>' + escHtml(it.name) + ' <small>(' + escHtml(it.code || '') + ')</small>' + (info ? '<br><small>الرصيد الحالي: ' + stkNum(info.balance) + ' ' + escHtml(it.unit || '') + '</small>' : '<br><small>لا يوجد رصيد مسجل</small>') + '</span><button type="button" class="stk-btn sm plain" onclick="stkClearPick()">تغيير</button></div>'
                    : '<input class="stk-input" id="stkPickInput" type="search" placeholder="ابحث باسم الصنف أو كوده..." oninput="stkPickSearch(this.value)" autocomplete="off"><div id="stkPickList"></div>') + '</div>' +
                '<div><span class="stk-label">' + qtyLabel + (it ? ' (' + escHtml(it.unit || '') + ')' : '') + '</span><input class="stk-input" id="stkQty" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></div>' +
                '<div class="stk-row" style="flex-wrap:nowrap"><div style="flex:1"><span class="stk-label">رقم الإذن / الفاتورة</span><input class="stk-input" id="stkRef" type="text" placeholder="اختياري"></div><div style="flex:1"><span class="stk-label">التاريخ</span><input class="stk-input" id="stkDate" type="date" value="' + stkToday() + '"></div></div>' +
                '<div><span class="stk-label">' + (t === 'out' ? 'العميل / الجهة' : 'المورد / الجهة') + '</span><input class="stk-input" id="stkParty" type="text" placeholder="اختياري"></div>' +
                '<div><span class="stk-label">ملاحظات</span><textarea class="stk-area" id="stkNote" placeholder="اختياري"></textarea></div>' +
                '<div><span class="stk-label">اسمك (يظهر على الحركة) *</span><input class="stk-input" id="stkWho" type="text" maxlength="40" required placeholder="اكتب اسمك" value="' + escHtml(stkWho()) + '"></div>' +
                '<button type="button" class="stk-btn blue" style="height:52px;font-size:16px" onclick="stkSubmitMove()">💾 حفظ الحركة</button>';
        }
        function stkSetType(t) { stockState.type = t; stkRender(); }
        function stkClearPick() { stockState.pick = null; stkRender(); }
        function stkPickSearch(v) {
            const q = String(v || '').trim().toLowerCase();
            const box = document.getElementById('stkPickList');
            if (!box) return;
            if (!q) { box.innerHTML = ''; return; }
            const res = itemsData.filter(it => !it.disabled && (String(it.name).toLowerCase().includes(q) || String(it.code).toLowerCase().includes(q))).slice(0, 8);
            box.innerHTML = res.length ? '<div class="stk-pick-list">' + res.map(it => '<button type="button" onclick="stkChoose(\'' + String(it.id).replace(/'/g, '') + '\')">' + escHtml(it.name) + '<small>' + escHtml(it.code || '') + '</small></button>').join('') + '</div>' : '<div class="stk-empty">لا توجد نتائج</div>';
        }
        function stkChoose(id) { stockState.pick = findItemById(id) || null; stkRender(); setTimeout(() => { const q = document.getElementById('stkQty'); if (q) q.focus(); }, 80); }

        async function stkSubmitMove() {
            const it = stockState.pick;
            if (!it) { showToast('اختر الصنف أولاً'); return; }
            const who = (document.getElementById('stkWho').value || '').trim();
            if (!who) { showToast('اكتب اسمك أولاً — الاسم إلزامي لتسجيل الحركة'); document.getElementById('stkWho').focus(); return; }
            localStorage.setItem('arex_stock_who_v1', who.slice(0, 40));
            const val = Number(document.getElementById('stkQty').value);
            const t = stockState.type;
            if (!(val >= 0) || (t !== 'count' && !(val > 0))) { showToast('اكتب كمية صحيحة'); return; }
            const extra = {
                ref: document.getElementById('stkRef').value, party: document.getElementById('stkParty').value,
                note: document.getElementById('stkNote').value, d: document.getElementById('stkDate').value || stkToday()
            };
            const bal = (stkInfo(it.id) || { balance: 0 }).balance;
            if (t === 'out' && val > bal && !(await uiConfirm('الكمية المطلوبة (' + stkNum(val) + ') أكبر من الرصيد المتاح (' + stkNum(bal) + '). هل تريد المتابعة؟'))) return;
            if (t === 'count') {
                const diff = val - bal;
                if (diff === 0) { showToast('الرصيد مطابق للجرد — لا توجد فروقات'); return; }
                stkAddMove('adjust', it, diff, Object.assign(extra, { note: ('جرد فعلي: ' + stkNum(val) + ' | الدفتري: ' + stkNum(bal) + (extra.note ? ' | ' + extra.note : '')) }));
            } else {
                stkAddMove(t, it, val, extra);
            }
            stkDone('الرصيد الآن ' + stkNum((stkInfo(it.id) || { balance: 0 }).balance) + ' ' + (it.unit || ''));
            stockState.pick = null;
            stkRender();
        }

        // ----- سجل الحركات -----
        function stkNumsHtml(i) {
            const adj = Number(i.adj || 0);
            return '<div class="stk-nums">' +
                '<div class="n-op">افتتاحي<b>' + stkNum(i.opening) + '</b></div>' +
                '<div class="n-in">وارد<b>+' + stkNum(i.inQty) + '</b></div>' +
                '<div class="n-out">منصرف<b>−' + stkNum(i.outQty) + '</b></div>' +
                '<div class="n-adj">جرد / تسوية<b>' + (adj > 0 ? '+' : (adj < 0 ? '−' : '')) + stkNum(Math.abs(adj)) + '</b></div>' +
                '<div class="bal ' + (i.status === 'zero' || !i.status ? 'out' : i.status) + '">الرصيد الحالي<b>' + stkNum(i.balance) + '</b></div></div>';
        }
        function stkRunningMap() {
            const per = {}; const out = {};
            stockState.moves.filter(m => m.t !== 'min').slice().sort((a, b) => String(a.d || '').localeCompare(String(b.d || '')) || (a.ts || 0) - (b.ts || 0)).forEach(m => {
                const k = String(m.i); const q = Number(m.q || 0);
                per[k] = (per[k] || 0) + (m.t === 'out' ? -q : q);
                out[m.id] = per[k];
            });
            return out;
        }
        function stkLiveName(m) {
            const it = findItemById(m.i);
            return it ? it.name : ((m.n || '') + ' (صنف محذوف)');
        }
        function stkLogHtml() {
            const q = (stockState.logSearch || '').trim().toLowerCase();
            const li = stockState.logItem;
            let list = stockState.moves.filter(m => m.t !== 'min' && (!li || String(m.i) === String(li))).slice().sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')) || (b.ts || 0) - (a.ts || 0));
            if (stockState.logType !== 'all') list = list.filter(m => m.t === stockState.logType || (stockState.logType === 'adjust' && m.t === 'adjust'));
            if (q) list = list.filter(m => (stkLiveName(m) + ' ' + m.c + ' ' + (m.ref || '') + ' ' + (m.party || '')).toLowerCase().includes(q));
            const opt = (v, t) => '<option value="' + v + '"' + (stockState.logType === v ? ' selected' : '') + '>' + t + '</option>';
            let head = '';
            if (li) {
                const it = findItemById(li);
                const inf = stkInfo(li) || { opening: 0, inQty: 0, outQty: 0, adj: 0, balance: 0, status: 'zero' };
                const idq = String(li).replace(/'/g, '');
                head = '<div class="stk-card"><h4>📋 حركات: ' + escHtml(it ? it.name : (list[0] ? list[0].n : 'صنف')) + '</h4>' +
                    stkNumsHtml(inf) +
                    '<div class="stk-row"><button type="button" class="stk-btn sm" onclick="stkQuick(\'' + idq + '\',\'in\')">+ وارد</button><button type="button" class="stk-btn sm red" onclick="stkQuick(\'' + idq + '\',\'out\')">− منصرف</button>' +
                    (it ? '<button type="button" class="stk-btn sm plain" onclick="stkOpenProductPage(\'' + idq + '\')">📄 صفحة الصنف</button>' : '') +
                    '<button type="button" class="stk-btn sm plain" onclick="stockState.logItem=null;stkRender()">✕ كل الحركات</button></div></div>';
            }
            let html = head + '<input class="stk-input" type="search" placeholder="بحث بالصنف أو رقم الإذن أو الجهة..." value="' + escHtml(stockState.logSearch) + '" oninput="stkLogSearch(this.value)">' +
                '<select class="stk-select" onchange="stockState.logType=this.value;stkRender()">' + opt('all', 'كل الحركات') + opt('opening', 'رصيد افتتاحي') + opt('in', 'وارد') + opt('out', 'منصرف') + opt('adjust', 'تسويات الجرد') + '</select>';
            if (!list.length) return html + '<div class="stk-empty">لا توجد حركات</div>';
            const run = stkRunningMap();
            const yr = String(new Date().getFullYear());
            const fmtD = d => { const p = String(d || '').split('-'); return p.length === 3 ? (p[2] + '/' + p[1] + (p[0] !== yr ? '/' + p[0].slice(2) : '')) : (d || ''); };
            const cols = li ? 4 : 5;
            const rowsHtml = list.slice(0, 200).map(m => {
                const label = m.t === 'adjust' ? 'جرد' : (m.t === 'out' ? 'منصرف' : (m.t === 'in' ? 'وارد' : 'افتتاحي'));
                const neg = m.t === 'out' || ((m.t === 'adjust' || m.t === 'opening') && m.q < 0);
                const qty = (m.t === 'adjust' || m.t === 'opening') ? Math.abs(m.q) : m.q;
                const it = findItemById(m.i);
                const unit = it ? (it.unit || '') : '';
                const meta = [m.ref ? 'إذن ' + m.ref : '', m.party || '', m.note || ''].filter(Boolean).map(escHtml).join(' • ');
                return '<tr class="k-' + m.t + '"><td class="dt">' + fmtD(m.d) + '</td>' +
                    '<td><span class="tg ' + m.t + '">' + label + '</span></td>' +
                    (li ? '' : '<td class="nm">' + escHtml(stkLiveName(m)) + '</td>') +
                    '<td class="q ' + (neg ? 'neg' : 'pos') + '">' + (neg ? '−' : '+') + stkNum(qty) + '<small>' + escHtml(unit) + '</small></td>' +
                    '<td class="bl">' + stkNum(run[m.id]) + '</td></tr>' +
                    '<tr class="sub"><td colspan="' + cols + '"><div class="subrow"><span class="who">👤 ' + escHtml(m.u || 'غير معروف') + (m.synced ? '' : ' ⏳') + '</span>' + (meta ? '<span class="mt">' + meta + '</span>' : '') + '<button type="button" class="x" onclick="stkDeleteMove(' + m.id + ')">✕</button></div></td></tr>';
            }).join('');
            html += '<div class="stk-tbl-wrap"><table class="stk-tbl"><thead><tr><th>التاريخ</th><th>النوع</th>' + (li ? '' : '<th>الصنف</th>') + '<th>الكمية</th><th>الرصيد</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
            if (list.length > 200) html += '<div class="stk-empty">يعرض آخر 200 حركة من ' + list.length + '</div>';
            return html;
        }
        function stkLogSearch(v) {
            stockState.logSearch = v;
            const body = document.getElementById('stkBody');
            const pos = window.scrollY;
            stkRender();
            const inp = body.querySelector('input[type=search]');
            if (inp) { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); }
            window.scrollTo({ top: pos });
        }

        // ----- صرف عرض السعر من المخزن -----
        async function stkIssueFromQuote() {
            if (appState.cartLines.length === 0) { showToast('عرض السعر فارغ'); return; }
            const quoteNum = ensureActiveQuoteNumber();
            const already = stockState.moves.some(m => m.t === 'out' && m.src === 'quote' && m.ref === quoteNum);
            if (already && !(await uiConfirm('تم صرف هذا العرض من المخزن من قبل. صرفه مرة أخرى؟'))) return;
            const agg = {};
            appState.cartLines.forEach(l => { agg[String(l.itemId)] = (agg[String(l.itemId)] || 0) + Number(l.qty || 0); });
            const short = [];
            Object.keys(agg).forEach(id => {
                const it = findItemById(id); const info = stkInfo(id);
                if (it && info && agg[id] > info.balance) short.push(it.name + ' (المتاح ' + stkNum(info.balance) + ')');
            });
            const untracked = Object.keys(agg).filter(id => !stkInfo(id)).length;
            let msg = 'سيتم صرف ' + Object.keys(agg).length + ' صنف من المخزن للعرض ' + quoteNum + '.';
            if (short.length) msg += '\n\n⚠️ أصناف الكمية المطلوبة فيها أكبر من المتاح:\n- ' + short.join('\n- ');
            if (untracked) msg += '\n\nملاحظة: ' + untracked + ' صنف ليس له رصيد مسجل وسيصبح رصيده بالسالب.';
            if (!(await stkEnsureName())) { showToast('الاسم إلزامي لتسجيل الحركة'); return; }
            if (!(await uiConfirm(msg + '\n\nهل تريد المتابعة؟', { ok: 'متابعة' }))) return;
            const customer = (document.getElementById('customerNameInput').value || '').trim();
            Object.keys(agg).forEach(id => {
                const it = findItemById(id);
                if (it && agg[id] > 0) stkAddMove('out', it, agg[id], { ref: quoteNum, party: customer, src: 'quote', note: 'صرف من عرض سعر' });
            });
            renderQuoteTable();
            stkDone('تم صرف العرض ' + quoteNum + ' من المخزن');
        }

        window.addEventListener('online', () => stkFetch());
        setTimeout(() => { stkFetch(); }, 2500);
