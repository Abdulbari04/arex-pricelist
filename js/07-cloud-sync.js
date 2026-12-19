        // =====================================================================
        // 5. المزامنة السحابية الفورية مع Supabase
        // =====================================================================
        function setCloudIndicator(status) {
            const dot = document.getElementById('cloudStatusDot');
            const text = document.getElementById('cloudStatusText');
            const icon = document.getElementById('cloudSyncIcon');
            if (!dot || !text) return;

            if (status === 'syncing') {
                dot.className = 'w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400 animate-ping shrink-0';
                text.textContent = 'جاري المزامنة...';
                if (icon) icon.classList.add('animate-spin');
            } else if (status === 'offline') {
                dot.className = 'w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500 shrink-0';
                text.textContent = 'وضع محلي';
                if (icon) icon.classList.remove('animate-spin');
            } else {
                dot.className = 'w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0';
                text.textContent = 'متصل سحابياً';
                if (icon) icon.classList.remove('animate-spin');
            }
        }

        function mergeByKey(cloudArr, localArr, keyFn) {
            const map = new Map();
            (Array.isArray(localArr) ? localArr : []).forEach(item => {
                if (!item) return;
                const k = keyFn(item);
                if (k) map.set(k, item);
            });
            (Array.isArray(cloudArr) ? cloudArr : []).forEach(item => {
                if (!item) return;
                const k = keyFn(item);
                if (k) map.set(k, item);
            });
            return Array.from(map.values());
        }

        async function fetchCloudProducts(manualNotify = false) {
            setCloudIndicator('syncing');
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=*&code=not.like.SYS_CHAT_*&code=not.like.SYS_STK_*&order=id.desc`, {
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json'
                    }
                });
                if (!res.ok) throw new Error(`Cloud fetch failed: ${res.status}`);
                const rows = await res.json();

                const productRows = rows.filter(r => r && r.cat !== SYS_SYNC_CATEGORY);
                const sysRows = rows.filter(r => r && r.cat === SYS_SYNC_CATEGORY);

                customItems = productRows.map(r => ({
                    id: Number(r.id),
                    category: r.cat || 'fittings',
                    code: r.code || '',
                    name: r.name || '',
                    supplier: r.supplier || 'عام',
                    price: Number(r.price || 0),
                    unit: r.unit || 'بالوحدة',
                    taxInclusive: Boolean(r.is_inclusive),
                    status: r.status || 'pending',
                    createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('ar-EG') : '',
                    createdTs: r.created_at ? (Date.parse(r.created_at) || 0) : 0,
                    updatedTs: r.updated_at ? (Date.parse(r.updated_at) || 0) : 0
                }));
                // لا نسمح للمزامنة بإرجاع سعر عدّلناه ولم تؤكده السحابة بعد
                customItems.forEach(it => {
                    const ov = pendingPriceOverrides[String(it.id)];
                    if (ov === undefined) return;
                    if (Math.abs(Number(it.price) - Number(ov)) < 0.005) {
                        delete pendingPriceOverrides[String(it.id)];
                    }
                });
                savePendingPriceOverrides();
                applyPendingPriceOverrides();

                const cloudUsers = [];
                const cloudPersonalQuotes = [];
                const cloudPublicQuotes = [];
                const cloudCatalogs = [];
                const cloudItemOv = {};

                sysRows.forEach(r => {
                    try {
                        const parsed = decodeSysPayload(r.name);
                        if (!parsed || typeof parsed !== 'object') return;
                        const codeStr = String(r.code || '');
                        if (codeStr.startsWith(SYS_PREFIX.USER) && parsed.password) {
                            cloudUsers.push(parsed);
                        } else if (codeStr.startsWith(SYS_PREFIX.PERSONAL_QUOTE) && parsed.id) {
                            cloudPersonalQuotes.push(parsed);
                        } else if (codeStr.startsWith(SYS_PREFIX.PUBLIC_QUOTE) && parsed.id) {
                            cloudPublicQuotes.push(parsed);
                        } else if (codeStr.startsWith(SYS_PREFIX.CUSTOM_CATALOG) && parsed.id && parsed.name) {
                            cloudCatalogs.push(parsed);
                        } else if (codeStr.startsWith('SYS_IOV_') && parsed._syncKey) {
                            cloudItemOv[String(parsed._syncKey)] = parsed;
                        }
                    } catch (parseErr) {
                        console.warn('Skip malformed system record:', r.code, parseErr);
                    }
                });

                if (typeof mergeItemOverridesFromCloud === 'function') mergeItemOverridesFromCloud(cloudItemOv);
                customCatalogs = mergeByKey(cloudCatalogs, customCatalogs, c => String(c.id));
                customItems.forEach(item => {
                    if (item.category && !customCatalogs.some(c => c.id === item.category) && !baseCatalogs.some(b => b.id === item.category) && !systemSpecialCatalogs.some(s => s.id === item.category)) {
                        customCatalogs.push({
                            id: item.category,
                            name: item.category,
                            colorKey: 'sky'
                        });
                    }
                });
                localStorage.setItem('arex_custom_catalogs_v1', JSON.stringify(customCatalogs));
                rebuildCatalogsList();

                appState.quoteUsers = mergeByKey(cloudUsers, appState.quoteUsers, u => String(u.password || u.id));
                localStorage.setItem('arex_quote_users_v1', JSON.stringify(appState.quoteUsers));

                if (appState.currentQuoteUser) {
                    const refreshedUser = appState.quoteUsers.find(u => String(u.password) === String(appState.currentQuoteUser.password) || String(u.id) === String(appState.currentQuoteUser.id));
                    if (refreshedUser && appState.currentQuoteUser.brandName !== undefined && refreshedUser.brandName === undefined) {
                        refreshedUser.brandName = appState.currentQuoteUser.brandName;
                        refreshedUser.brandLogo = appState.currentQuoteUser.brandLogo;
                    }
                    if (refreshedUser) {
                        appState.currentQuoteUser = refreshedUser;
                        sessionStorage.setItem('arex_active_quote_user_v1', JSON.stringify(refreshedUser));
                    }
                }

                appState.savedQuotes = mergeByKey(cloudPersonalQuotes, appState.savedQuotes, q => `${q.userId || 'anon'}_${q.id}`);
                localStorage.setItem('arex_saved_quotes_v1', JSON.stringify(appState.savedQuotes));

                appState.publicQuotes = mergeByKey(cloudPublicQuotes, appState.publicQuotes, q => String(q.id));
                localStorage.setItem('arex_public_quotes_v1', JSON.stringify(appState.publicQuotes));

                updateQuoteUserBadge();
                syncItemsStorage();

                if (appState.currentCatalogId === 'my_quotes') {
                    if (!document.getElementById('publicQuotesSection').classList.contains('hidden')) {
                        renderPublicQuotesList();
                    } else if (appState.currentQuoteUser) {
                        document.getElementById('activeQuoteUserName').textContent = appState.currentQuoteUser.name;
                        renderSavedQuotesList();
                    }
                }
                if (appState.adminUnlocked) renderAdminItems();
                if (appState.currentCatalogId === 'add_new') renderRecentAddedList();

                setCloudIndicator('online');
                if (manualNotify) showToast(`☁️ تمت المزامنة الشاملة بنجاح (${customItems.length} صنف، ${appState.quoteUsers.length} حساب، ${appState.publicQuotes.length} عرض عام)`);
            } catch (err) {
                console.info('السحابة غير متاحة الآن، يتم استخدام البيانات المحفوظة محلياً:', err && err.message);
                setCloudIndicator('offline');
                if (manualNotify) showToast('تعذر الاتصال بالسحابة حالياً — يتم عرض البيانات المحفوظة محلياً');
            }
        }
