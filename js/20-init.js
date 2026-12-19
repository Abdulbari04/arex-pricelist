        // =====================================================================
        // 12. التشغيل الأولي
        // =====================================================================
        (function initApp() {
            setupPwaSupport();
            rebuildCatalogsList();
            ensureActiveQuoteNumber();
            updateThemeLabel();
            updateAdminBadges();
            updateQuoteUserBadge();
            renderHomeCatalogs();
            updateFloatingBar();
            applyBranding();
            Promise.resolve(fetchCloudProducts(false)).catch(function () {}).then(function () { if (window.__hideBoot) window.__hideBoot(); });
            startChatPolling();
            setTimeout(() => {
                startTenSecondInstallNotification();
            }, 400);
        })();
    
