        // =====================================================================
        // 0. تهيئة PWA (Manifest + Service Worker) وإشعار التثبيت لمدة 10 ثوانٍ
        // =====================================================================
        let deferredInstallPrompt = null;
        let installBannerTimerId = null;
        let installBannerIntervalId = null;

        function setupPwaSupport() {
            try {
                const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0284c7"/><path d="M24 14h16l-2 3v11l11 16c2 3 0 7-4 7H19c-4 0-6-4-4-7l11-16V17l-2-3z" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/></svg>`;
                const iconDataUrl = 'data:image/svg+xml,' + encodeURIComponent(iconSvg);
                const manifestObj = {
                    name: 'PriceList',
                    short_name: 'PriceList',
                    description: 'منظومة الكتالوجات وعروض الأسعار — PriceList',
                    start_url: window.location.href,
                    scope: './',
                    display: 'standalone',
                    orientation: 'any',
                    background_color: '#0f172a',
                    theme_color: '#0284c7',
                    dir: 'rtl',
                    lang: 'ar',
                    icons: [
                        {
                            src: iconDataUrl,
                            sizes: '192x192 512x512',
                            type: 'image/svg+xml',
                            purpose: 'any maskable'
                        }
                    ]
                };

                const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
                const manifestUrl = URL.createObjectURL(manifestBlob);
                const manifestLink = document.createElement('link');
                manifestLink.rel = 'manifest';
                manifestLink.href = manifestUrl;
                document.head.appendChild(manifestLink);

                if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                    const swCode = `
                        const CACHE_NAME = 'arex-water-v243';
                        self.addEventListener('install', (event) => {
                            self.skipWaiting();
                        });
                        self.addEventListener('activate', (event) => {
                            event.waitUntil(self.clients.claim());
                        });
                        self.addEventListener('fetch', (event) => {
                            if (event.request.method !== 'GET') return;
                            event.respondWith(
                                fetch(event.request).catch(() => caches.match(event.request))
                            );
                        });
                    `;
                    const swBlob = new Blob([swCode], { type: 'application/javascript' });
                    const swUrl = URL.createObjectURL(swBlob);
                    navigator.serviceWorker.register(swUrl).catch((err) => {
                        console.warn('Service Worker registration skipped:', err);
                    });
                }
            } catch (err) {
                console.warn('PWA setup error:', err);
            }
        }

        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e;
        });

        window.addEventListener('appinstalled', () => {
            deferredInstallPrompt = null;
            dismissInstallNotification();
            showToast('✅ تم تثبيت «PriceList» كبرنامج بنجاح على جهازك!');
        });

        function startTenSecondInstallNotification() {
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
            if (isStandalone) return;

            const banner = document.getElementById('installNotificationBanner');
            const badge = document.getElementById('installCountdownBadge');
            const bar = document.getElementById('installProgressBar');
            if (!banner || !badge || !bar) return;

            clearTimeout(installBannerTimerId);
            clearInterval(installBannerIntervalId);

            const durationMs = 10000;
            const startedAt = Date.now();
            banner.classList.remove('hidden');
            badge.textContent = '10 ث';
            bar.style.width = '100%';

            installBannerIntervalId = setInterval(() => {
                const elapsed = Date.now() - startedAt;
                const remainingMs = Math.max(0, durationMs - elapsed);
                const remainingSec = Math.ceil(remainingMs / 1000);
                const pct = (remainingMs / durationMs) * 100;

                badge.textContent = `${remainingSec} ث`;
                bar.style.width = `${pct}%`;

                if (remainingMs <= 0) {
                    dismissInstallNotification();
                }
            }, 100);

            installBannerTimerId = setTimeout(() => {
                dismissInstallNotification();
            }, durationMs);
        }

        function dismissInstallNotification() {
            clearTimeout(installBannerTimerId);
            clearInterval(installBannerIntervalId);
            const banner = document.getElementById('installNotificationBanner');
            if (banner) banner.classList.add('hidden');
        }

        async function triggerAppInstall() {
            if (deferredInstallPrompt) {
                const promptEvent = deferredInstallPrompt;
                deferredInstallPrompt = null;
                dismissInstallNotification();
                try {
                    promptEvent.prompt();
                    const choiceResult = await promptEvent.userChoice;
                    if (choiceResult && choiceResult.outcome === 'accepted') {
                        showToast('✅ جاري تثبيت «PriceList» وسط برامج جهازك...');
                    } else {
                        showToast('يمكنك التثبيت في أي وقت من قائمة المتصفح');
                    }
                } catch (err) {
                    openInstallGuideModal();
                }
                return;
            }
            dismissInstallNotification();
            openInstallGuideModal();
        }

        function openInstallGuideModal() {
            const modal = document.getElementById('installGuideModal');
            if (modal) modal.classList.remove('hidden');
        }

        function closeInstallGuideModal() {
            const modal = document.getElementById('installGuideModal');
            if (modal) modal.classList.add('hidden');
        }
