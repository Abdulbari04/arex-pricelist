        // =====================================================================
        // 4-ج. إدارة حسابات «عروضي السابقة» و«🌐 عروض الجميع» + المزامنة السحابية
        // =====================================================================
        function encodeSysPayload(obj) {
            const jsonStr = JSON.stringify(obj);
            const bytes = new TextEncoder().encode(jsonStr);
            let bin = '';
            for (let i = 0; i < bytes.length; i++) {
                bin += String.fromCharCode(bytes[i]);
            }
            return btoa(bin);
        }

        function decodeSysPayload(encodedStr) {
            if (!encodedStr || typeof encodedStr !== 'string') return null;
            const clean = encodedStr.startsWith('SYSB64:') ? encodedStr.slice(7) : encodedStr;
            const bin = atob(clean);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) {
                bytes[i] = bin.charCodeAt(i);
            }
            const jsonStr = new TextDecoder().decode(bytes);
            return JSON.parse(jsonStr);
        }

        function buildSysRecordId(prefix, key) {
            const safeKey = String(key || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28);
            let hash = 2166136261;
            const full = `${prefix}_${String(key)}`;
            for (let i = 0; i < full.length; i++) {
                hash ^= full.charCodeAt(i);
                hash = Math.imul(hash, 16777619);
            }
            const positiveHash = (hash >>> 0) % 900000 + 100000;
            return Number(`${positiveHash}${safeKey.length}`);
        }

        async function upsertSystemRecordToCloud(codePrefix, uniqueKey, dataObj, numericIdHint = null) {
            const code = `${codePrefix}${String(uniqueKey || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}`;
            const payloadObj = {
                ...dataObj,
                _syncKey: String(uniqueKey),
                _updatedAt: Date.now()
            };
            const encodedName = `SYSB64:${encodeSysPayload(payloadObj)}`;
            const recordId = numericIdHint || buildSysRecordId(codePrefix, uniqueKey);

            setCloudIndicator('syncing');
            try {
                const patchRes = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?code=eq.${encodeURIComponent(code)}`, {
                    method: 'PATCH',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        name: encodedName,
                        cat: SYS_SYNC_CATEGORY,
                        unit: 'sys',
                        supplier: 'system_sync',
                        price: 0,
                        is_inclusive: false,
                        status: 'approved'
                    })
                });

                if (patchRes.ok) {
                    const patchedRows = await patchRes.json();
                    if (Array.isArray(patchedRows) && patchedRows.length > 0) {
                        setCloudIndicator('online');
                        return true;
                    }
                }

                const postRes = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        id: recordId,
                        code: code,
                        name: encodedName,
                        price: 0,
                        unit: 'sys',
                        cat: SYS_SYNC_CATEGORY,
                        supplier: 'system_sync',
                        is_inclusive: false,
                        status: 'approved'
                    })
                });

                if (!postRes.ok) throw new Error(`System upsert failed: ${postRes.status}`);
                setCloudIndicator('online');
                return true;
            } catch (err) {
                console.warn('Supabase system sync error:', err);
                setCloudIndicator('offline');
                return false;
            }
        }

        async function deleteSystemRecordFromCloud(codePrefix, uniqueKey) {
            const code = `${codePrefix}${String(uniqueKey || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40)}`;
            setCloudIndicator('syncing');
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?code=eq.${encodeURIComponent(code)}`, {
                    method: 'DELETE',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json'
                    }
                });
                if (!res.ok) throw new Error(`System delete failed: ${res.status}`);
                setCloudIndicator('online');
                return true;
            } catch (err) {
                console.warn('Supabase system delete error:', err);
                setCloudIndicator('offline');
                return false;
            }
        }

        function syncUserAccountToCloud(userObj) {
            if (!userObj || !userObj.password) return Promise.resolve(false);
            return upsertSystemRecordToCloud(SYS_PREFIX.USER, userObj.password, userObj);
        }

        function syncPersonalQuoteToCloud(quoteObj) {
            if (!quoteObj || !quoteObj.id) return Promise.resolve(false);
            const key = `${quoteObj.userId || 'anon'}_${quoteObj.id}`;
            return upsertSystemRecordToCloud(SYS_PREFIX.PERSONAL_QUOTE, key, quoteObj);
        }

        function syncPublicQuoteToCloud(quoteObj) {
            if (!quoteObj || !quoteObj.id) return Promise.resolve(false);
            return upsertSystemRecordToCloud(SYS_PREFIX.PUBLIC_QUOTE, quoteObj.id, quoteObj);
        }

        function syncCustomCatalogToCloud(catObj) {
            if (!catObj || !catObj.id) return Promise.resolve(false);
            return upsertSystemRecordToCloud(SYS_PREFIX.CUSTOM_CATALOG, catObj.id, catObj);
        }

        function updateQuoteUserBadge() {
            if (typeof applyBranding === 'function') applyBranding();
            const badge = document.getElementById('navUserBadge');
            const pubNavBadge = document.getElementById('publicQuotesNavBadge');
            const pubTabCount = document.getElementById('publicQuotesTabCount');

            if (badge) {
                if (appState.currentQuoteUser) {
                    badge.textContent = appState.currentQuoteUser.name;
                    badge.classList.remove('hidden');
                } else {
                    badge.classList.add('hidden');
                }
            }

            const pubCount = appState.publicQuotes.length;
            if (pubNavBadge) {
                if (pubCount > 0) {
                    pubNavBadge.textContent = pubCount;
                    pubNavBadge.classList.remove('hidden');
                } else {
                    pubNavBadge.classList.add('hidden');
                }
            }
            if (pubTabCount) pubTabCount.textContent = pubCount;
        }

        function switchQuotesMainSection(sectionName) {
            const personalSec = document.getElementById('personalQuotesSection');
            const publicSec = document.getElementById('publicQuotesSection');
            const personalBtn = document.getElementById('mainTabPersonalQuotesBtn');
            const publicBtn = document.getElementById('mainTabPublicQuotesBtn');

            if (sectionName === 'public') {
                personalSec.classList.add('hidden');
                publicSec.classList.remove('hidden');

                publicBtn.className = 'px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black bg-teal-600 text-white shadow-sm transition flex items-center justify-center gap-2';
                personalBtn.className = 'px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition flex items-center justify-center gap-2';

                renderPublicQuotesList();
            } else {
                publicSec.classList.add('hidden');
                personalSec.classList.remove('hidden');

                personalBtn.className = 'px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black bg-indigo-600 text-white shadow-sm transition flex items-center justify-center gap-2';
                publicBtn.className = 'px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 transition flex items-center justify-center gap-2';

                if (appState.currentQuoteUser) {
                    document.getElementById('myQuotesAuthBox').classList.add('hidden');
                    document.getElementById('myQuotesDashboardBox').classList.remove('hidden');
                    document.getElementById('activeQuoteUserName').textContent = appState.currentQuoteUser.name;
                    renderSavedQuotesList();
                } else {
                    document.getElementById('myQuotesAuthBox').classList.remove('hidden');
                    document.getElementById('myQuotesDashboardBox').classList.add('hidden');
                }
            }
        }

        function openMyQuotesView(defaultSection = 'personal') {
            appState.currentCatalogId = 'my_quotes';
            hideAllMainViews();
            document.getElementById('myQuotesView').classList.remove('hidden');
            const homeBtn = document.getElementById('homeNavBtn');
            homeBtn.classList.remove('hidden');
            homeBtn.classList.add('inline-flex');

            updateQuoteUserBadge();
            switchQuotesMainSection(defaultSection);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function switchQuoteAuthTab(tab) {
            const loginForm = document.getElementById('quoteLoginForm');
            const regForm = document.getElementById('quoteRegisterForm');
            const loginBtn = document.getElementById('tabQuoteLoginBtn');
            const regBtn = document.getElementById('tabQuoteRegisterBtn');

            const activeCls = ['bg-white', 'dark:bg-slate-900', 'text-indigo-700', 'dark:text-indigo-300', 'shadow-sm', 'font-black'];
            const inactiveCls = ['text-slate-600', 'dark:text-slate-300', 'font-extrabold'];

            if (tab === 'register') {
                loginForm.classList.add('hidden');
                regForm.classList.remove('hidden');
                regBtn.classList.add(...activeCls);
                regBtn.classList.remove(...inactiveCls);
                loginBtn.classList.remove(...activeCls);
                loginBtn.classList.add(...inactiveCls);
            } else {
                regForm.classList.add('hidden');
                loginForm.classList.remove('hidden');
                loginBtn.classList.add(...activeCls);
                loginBtn.classList.remove(...inactiveCls);
                regBtn.classList.remove(...activeCls);
                regBtn.classList.add(...inactiveCls);
            }
        }

        function handleQuoteUserLogin(e) {
            e.preventDefault();
            const pass = document.getElementById('loginQuotePassword').value.trim();
            if (!pass) return;

            const foundUser = appState.quoteUsers.find(u => u.password === pass);
            if (!foundUser) {
                showToast('رقم الباسورد غير مسجل — اضغط «تسجيل جديد» لإنشاء حساب برقم باسورد');
                return;
            }

            appState.currentQuoteUser = foundUser;
            sessionStorage.setItem('arex_active_quote_user_v1', JSON.stringify(foundUser));
            document.getElementById('loginQuotePassword').value = '';
            updateQuoteUserBadge();
            openMyQuotesView('personal');
            showToast(`👋 أهلاً بك يا ${foundUser.name}`);
        }

        function handleQuoteUserRegister(e) {
            e.preventDefault();
            const name = document.getElementById('regQuoteName').value.trim();
            const password = document.getElementById('regQuotePassword').value.trim();
            if (!name || !password) return;

            const exists = appState.quoteUsers.find(u => u.password === password);
            if (exists) {
                showToast('رقم الباسورد مستخدم بالفعل — اختر رقماً آخر أو سجّل الدخول به');
                return;
            }

            const newUser = {
                id: 'usr_' + Date.now(),
                name,
                password,
                createdAt: new Date().toLocaleDateString('ar-EG')
            };
            appState.quoteUsers.push(newUser);
            localStorage.setItem('arex_quote_users_v1', JSON.stringify(appState.quoteUsers));

            appState.currentQuoteUser = newUser;
            sessionStorage.setItem('arex_active_quote_user_v1', JSON.stringify(newUser));
            document.getElementById('regQuoteName').value = '';
            document.getElementById('regQuotePassword').value = '';
            updateQuoteUserBadge();
            openMyQuotesView('personal');
            syncUserAccountToCloud(newUser);
            showToast(`✨ تم إنشاء حسابك ومزامنته سحابياً بنجاح يا ${newUser.name}`);
        }

        function logoutQuoteUser() {
            appState.currentQuoteUser = null;
            sessionStorage.removeItem('arex_active_quote_user_v1');
            updateQuoteUserBadge();
            goHome();
            showToast('تم تسجيل الخروج من عروضي');
        }

        function saveCurrentQuoteToMyQuotes() {
            if (appState.cartLines.length === 0) {
                showToast('أضف أصنافاً أولاً إلى عرض السعر قبل الحفظ');
                return;
            }
            ensureActiveQuoteNumber();
            if (!appState.currentQuoteUser) {
                document.getElementById('quickSaveAuthModal').classList.remove('hidden');
                return;
            }
            executeSaveQuoteForUser(appState.currentQuoteUser);
        }

        function closeQuickSaveAuthModal() {
            document.getElementById('quickSaveAuthModal').classList.add('hidden');
        }

        function handleQuickSaveAuthSubmit(e) {
            e.preventDefault();
            const name = document.getElementById('quickAuthName').value.trim();
            const pass = document.getElementById('quickAuthPass').value.trim();
            if (!pass) return;

            let isNewUser = false;
            let user = appState.quoteUsers.find(u => u.password === pass);
            if (!user) {
                if (!name) {
                    showToast('رقم الباسورد غير مسجل — اكتب اسمك في الخانة الأولى لإنشاء حساب جديد');
                    return;
                }
                user = {
                    id: 'usr_' + Date.now(),
                    name,
                    password: pass,
                    createdAt: new Date().toLocaleDateString('ar-EG')
                };
                isNewUser = true;
                appState.quoteUsers.push(user);
                localStorage.setItem('arex_quote_users_v1', JSON.stringify(appState.quoteUsers));
            }

            appState.currentQuoteUser = user;
            sessionStorage.setItem('arex_active_quote_user_v1', JSON.stringify(user));
            updateQuoteUserBadge();
            closeQuickSaveAuthModal();
            if (isNewUser) {
                syncUserAccountToCloud(user);
            }
            executeSaveQuoteForUser(user);
        }

        function executeSaveQuoteForUser(user) {
            const quoteNum = ensureActiveQuoteNumber();
            const customerName = document.getElementById('customerNameInput').value.trim() || 'عميل نقدي / مشروع عام';
            const totals = getCartTotals();

            const existingIdx = appState.savedQuotes.findIndex(q => q.userId === user.id && q.id === quoteNum);
            const quoteRecord = {
                id: quoteNum,
                userId: user.id,
                userName: user.name,
                customerName,
                date: new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }),
                includeVat: appState.includeVat,
                includeWithholdingTax: appState.includeWithholdingTax,
                itemsCount: totals.itemsCount,
                grandTotal: totals.grandTotal,
                notes: (appState.quoteNotes || '').trim(),
                lines: JSON.parse(JSON.stringify(appState.cartLines))
            };

            if (existingIdx !== -1) {
                appState.savedQuotes[existingIdx] = quoteRecord;
            } else {
                appState.savedQuotes.unshift(quoteRecord);
            }
            localStorage.setItem('arex_saved_quotes_v1', JSON.stringify(appState.savedQuotes));
            syncPersonalQuoteToCloud(quoteRecord);
            if (appState.currentCatalogId === 'my_quotes' && !document.getElementById('personalQuotesSection').classList.contains('hidden')) {
                renderSavedQuotesList();
            }
            showToast(`💾 تم حفظ ومزامنة عرض السعر (${quoteNum}) في قائمة عروضي بنجاح`);
        }

        function openPublicShareModal() {
            if (appState.cartLines.length === 0) {
                showToast('أضف أصنافاً أولاً إلى عرض السعر قبل المشاركة');
                return;
            }
            const quoteNum = ensureActiveQuoteNumber();
            document.getElementById('shareModalQuoteNum').textContent = quoteNum;
            const creatorInput = document.getElementById('publicShareCreatorInput');
            if (creatorInput && appState.currentQuoteUser && !creatorInput.value.trim()) {
                creatorInput.value = appState.currentQuoteUser.name;
            }
            document.getElementById('publicShareModal').classList.remove('hidden');
        }

        function closePublicShareModal() {
            document.getElementById('publicShareModal').classList.add('hidden');
        }

        function submitPublicQuoteShare(e) {
            e.preventDefault();
            const creatorName = document.getElementById('publicShareCreatorInput').value.trim();
            const shareTitle = document.getElementById('publicShareTitleInput').value.trim();
            if (!creatorName) return;

            const quoteNum = ensureActiveQuoteNumber();
            const customerName = document.getElementById('customerNameInput').value.trim() || shareTitle || 'عميل نقدي / مشروع عام';
            const totals = getCartTotals();

            const publicRecord = {
                id: quoteNum,
                creatorName,
                shareTitle: shareTitle || customerName,
                customerName,
                date: new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }),
                includeVat: appState.includeVat,
                includeWithholdingTax: appState.includeWithholdingTax,
                itemsCount: totals.itemsCount,
                grandTotal: totals.grandTotal,
                notes: (appState.quoteNotes || '').trim(),
                lines: JSON.parse(JSON.stringify(appState.cartLines))
            };

            const existingIdx = appState.publicQuotes.findIndex(q => String(q.id) === String(quoteNum));
            if (existingIdx !== -1) {
                appState.publicQuotes[existingIdx] = publicRecord;
            } else {
                appState.publicQuotes.unshift(publicRecord);
            }
            localStorage.setItem('arex_public_quotes_v1', JSON.stringify(appState.publicQuotes));

            if (appState.currentQuoteUser) {
                executeSaveQuoteForUser(appState.currentQuoteUser);
            }

            syncPublicQuoteToCloud(publicRecord);
            updateQuoteUserBadge();
            closePublicShareModal();
            if (appState.currentCatalogId === 'my_quotes' && !document.getElementById('publicQuotesSection').classList.contains('hidden')) {
                renderPublicQuotesList();
            }
            showToast(`🌐 تم نشر ومزامنة عرض السعر (${quoteNum}) في «عروضي ← عروض الجميع» بنجاح!`);
        }

        function shareSavedQuoteToPublic(quoteId) {
            const q = appState.savedQuotes.find(item => String(item.id) === String(quoteId));
            if (!q) return;

            const publicRecord = {
                id: q.id,
                creatorName: q.userName || (appState.currentQuoteUser ? appState.currentQuoteUser.name : 'فريق PriceList'),
                shareTitle: q.customerName,
                customerName: q.customerName,
                date: new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }),
                includeVat: Boolean(q.includeVat),
                includeWithholdingTax: Boolean(q.includeWithholdingTax),
                itemsCount: q.itemsCount,
                grandTotal: q.grandTotal,
                notes: q.notes || '',
                lines: JSON.parse(JSON.stringify(q.lines || []))
            };

            const existingIdx = appState.publicQuotes.findIndex(item => String(item.id) === String(q.id));
            if (existingIdx !== -1) {
                appState.publicQuotes[existingIdx] = publicRecord;
            } else {
                appState.publicQuotes.unshift(publicRecord);
            }
            localStorage.setItem('arex_public_quotes_v1', JSON.stringify(appState.publicQuotes));
            syncPublicQuoteToCloud(publicRecord);
            updateQuoteUserBadge();
            showToast(`🌐 تم مشاركة ومزامنة العرض (${q.id}) في «عروض الجميع» بنجاح`);
        }

        function renderSavedQuotesList() {
            const grid = document.getElementById('savedQuotesGrid');
            const badge = document.getElementById('savedQuotesCountBadge');
            if (!grid || !appState.currentQuoteUser) return;

            const userQuotes = appState.savedQuotes.filter(q => q.userId === appState.currentQuoteUser.id);
            if (badge) badge.textContent = `${userQuotes.length} عرض`;

            if (userQuotes.length === 0) {
                grid.innerHTML = `
                    <div class="col-span-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
                        <div class="text-4xl">📭</div>
                        <h3 class="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">لا توجد عروض أسعار محفوظة حتى الآن</h3>
                        <p class="text-xs sm:text-sm text-slate-500 font-semibold">كوّن عرض سعر من الكتالوجات ثم اضغط «💾 حفظ في عروضي» ليظهر هنا دائماً ويتزامن سحابياً.</p>
                    </div>
                `;
                return;
            }

            grid.innerHTML = userQuotes.map(q => `
                <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4">
                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <span class="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-black">${q.id}</span>
                            <span class="text-xs text-slate-400 font-bold">${q.date}</span>
                        </div>
                        <h3 class="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-2.5">${q.customerName}</h3>
                        <div class="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                            <span>عدد البنود: <strong class="text-slate-800 dark:text-slate-200">${q.itemsCount}</strong></span>
                            <span>•</span>
                            <span>${q.includeVat ? 'شامل ضريبة 14%' : 'غير شامل الضريبة'}</span>
                            ${q.includeWithholdingTax ? '<span>•</span><span class="text-rose-600 dark:text-rose-400">خصم 1% ضريبة</span>' : ''}
                        </div>
                        <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                            <span class="text-xs font-extrabold text-slate-500">إجمالي العرض:</span>
                            <span class="text-xl font-black text-sky-600 dark:text-sky-400">${formatNum(q.grandTotal)} ج.م</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        <button onclick="loadSavedQuoteToCart('${q.id}', false, 'personal')" class="py-2 px-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black transition">📂 فتح</button>
                        <button onclick="loadSavedQuoteToCart('${q.id}', true, 'personal')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-extrabold transition">🖨️ طباعة</button>
                        <button onclick="shareSavedQuoteToPublic('${q.id}')" class="py-2 px-2 rounded-xl bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-700 dark:bg-teal-950/70 dark:text-teal-300 text-xs font-extrabold transition">🌐 للجميع</button>
                        <button onclick="deleteSavedQuote('${q.id}')" class="py-2 px-2 rounded-xl bg-rose-100 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold transition">🗑️ حذف</button>
                    </div>
                </div>
            `).join('');
        }

        function renderPublicQuotesList() {
            const grid = document.getElementById('publicQuotesGrid');
            if (!grid) return;

            const query = (document.getElementById('publicQuotesSearchInput')?.value || '').trim().toLowerCase();
            let list = [...appState.publicQuotes];

            if (query) {
                list = list.filter(q =>
                    String(q.id).toLowerCase().includes(query) ||
                    (q.customerName && q.customerName.toLowerCase().includes(query)) ||
                    (q.creatorName && q.creatorName.toLowerCase().includes(query)) ||
                    (q.shareTitle && q.shareTitle.toLowerCase().includes(query))
                );
            }

            if (list.length === 0) {
                grid.innerHTML = `
                    <div class="col-span-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
                        <div class="text-4xl">🌐</div>
                        <h3 class="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">لا توجد عروض أسعار مشتركة للجميع حالياً</h3>
                        <p class="text-xs sm:text-sm text-slate-500 font-semibold">افتح أي عرض سعر واضغط على زر <strong>«🌐 مشاركة للجميع»</strong> ليظهر هنا لجميع أعضاء الفريق.</p>
                    </div>
                `;
                return;
            }

            grid.innerHTML = list.map(q => `
                <div class="bg-white dark:bg-slate-900 rounded-3xl border border-teal-200/90 dark:border-teal-800/70 p-5 shadow-sm flex flex-col justify-between gap-4">
                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <span class="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 text-xs font-black">${q.id}</span>
                            <span class="text-xs text-slate-400 font-bold">${q.date}</span>
                        </div>
                        <h3 class="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-2.5">${q.shareTitle || q.customerName}</h3>
                        <div class="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                            <span>👤 المُعِد:</span>
                            <span class="text-teal-700 dark:text-teal-300">${q.creatorName || 'فريق PriceList'}</span>
                        </div>
                        <div class="mt-2 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                            <span>عدد البنود: <strong class="text-slate-800 dark:text-slate-200">${q.itemsCount}</strong></span>
                            <span>•</span>
                            <span>${q.includeVat ? 'شامل ضريبة 14%' : 'غير شامل الضريبة'}</span>
                            ${q.includeWithholdingTax ? '<span>•</span><span class="text-rose-600 dark:text-rose-400">خصم 1% ضريبة</span>' : ''}
                        </div>
                        <div class="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                            <span class="text-xs font-extrabold text-slate-500">إجمالي العرض:</span>
                            <span class="text-xl font-black text-teal-600 dark:text-teal-400">${formatNum(q.grandTotal)} ج.م</span>
                        </div>
                    </div>

                    <div class="grid grid-cols-3 gap-2 pt-1">
                        <button onclick="loadSavedQuoteToCart('${q.id}', false, 'public')" class="py-2 px-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition">📂 فتح وتعديل</button>
                        <button onclick="loadSavedQuoteToCart('${q.id}', true, 'public')" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-extrabold transition">🖨️ طباعة</button>
                        <button onclick="deletePublicQuote('${q.id}')" class="py-2 px-2 rounded-xl bg-rose-100 hover:bg-rose-600 hover:text-white text-rose-700 text-xs font-extrabold transition">🗑️ إزالة</button>
                    </div>
                </div>
            `).join('');
        }

        function loadSavedQuoteToCart(quoteId, autoPrint = false, source = 'personal') {
            const list = source === 'public' ? appState.publicQuotes : appState.savedQuotes;
            const q = list.find(item => String(item.id) === String(quoteId));
            if (!q) return;

            appState.cartLines = JSON.parse(JSON.stringify(q.lines || []));
            appState.includeVat = Boolean(q.includeVat);
            appState.includeWithholdingTax = Boolean(q.includeWithholdingTax);
            appState.currentQuoteNumber = String(q.id);
            localStorage.setItem('arex_active_quote_num_v1', appState.currentQuoteNumber);

            const vatCheckbox = document.getElementById('includeVatToggle');
            if (vatCheckbox) vatCheckbox.checked = appState.includeVat;
            const quoteVatCb = document.getElementById('quoteVatCheckbox');
            if (quoteVatCb) quoteVatCb.checked = appState.includeVat;
            const quoteWhCb = document.getElementById('quoteWithholdingCheckbox');
            if (quoteWhCb) quoteWhCb.checked = appState.includeWithholdingTax;

            saveCartLines();
            updateFloatingBar();
            document.getElementById('customerNameInput').value = q.customerName || '';
            setQuoteNotes(q.notes || '');
            openQuoteModal();
            showToast(`📂 تم تحميل عرض السعر (${q.id}) بنجاح`);

            if (autoPrint) {
                setTimeout(() => printQuotationClean(), 350);
            }
        }

        function deleteSavedQuote(quoteId) {
            const targetUserId = appState.currentQuoteUser ? appState.currentQuoteUser.id : '';
            const targetQuote = appState.savedQuotes.find(q => String(q.id) === String(quoteId) && (!targetUserId || q.userId === targetUserId));
            appState.savedQuotes = appState.savedQuotes.filter(q => !(String(q.id) === String(quoteId) && (!targetUserId || q.userId === targetUserId)));
            localStorage.setItem('arex_saved_quotes_v1', JSON.stringify(appState.savedQuotes));
            if (targetQuote) {
                deleteSystemRecordFromCloud(SYS_PREFIX.PERSONAL_QUOTE, `${targetQuote.userId || 'anon'}_${targetQuote.id}`);
            }
            renderSavedQuotesList();
            showToast('🗑️ تم حذف عرض السعر من قائمتك');
        }

        function deletePublicQuote(quoteId) {
            appState.publicQuotes = appState.publicQuotes.filter(q => String(q.id) !== String(quoteId));
            localStorage.setItem('arex_public_quotes_v1', JSON.stringify(appState.publicQuotes));
            deleteSystemRecordFromCloud(SYS_PREFIX.PUBLIC_QUOTE, quoteId);
            updateQuoteUserBadge();
            renderPublicQuotesList();
            showToast('🗑️ تم إزالة العرض من عروض الجميع');
        }
