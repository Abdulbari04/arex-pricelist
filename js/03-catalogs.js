        // =====================================================================
        // 2. تعريف الكتالوجات الرئيسية + الكتالوجات المخصصة الديناميكية
        // =====================================================================
        const CATALOG_THEME_COLORS = {
            sky: { hex: '#0284c7', accent: '#38bdf8', textClass: 'text-sky-600 dark:text-sky-400' },
            teal: { hex: '#0d9488', accent: '#2dd4bf', textClass: 'text-teal-600 dark:text-teal-400' },
            orange: { hex: '#ea580c', accent: '#fb923c', textClass: 'text-orange-600 dark:text-orange-400' },
            purple: { hex: '#9333ea', accent: '#c084fc', textClass: 'text-purple-600 dark:text-purple-400' },
            emerald: { hex: '#059669', accent: '#34d399', textClass: 'text-emerald-600 dark:text-emerald-400' },
            amber: { hex: '#d97706', accent: '#fbbf24', textClass: 'text-amber-600 dark:text-amber-400' },
            rose: { hex: '#e11d48', accent: '#fb7185', textClass: 'text-rose-600 dark:text-rose-400' }
        };

        function buildCustomCatalogSvg(colorKey = 'sky') {
            const theme = CATALOG_THEME_COLORS[colorKey] || CATALOG_THEME_COLORS.sky;
            return `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <path d="M8 15C8 12.7909 9.79086 11 12 11H20L23 15H36C38.2091 15 40 16.7909 40 19V33C40 35.2091 38.2091 37 36 37H12C9.79086 37 8 35.2091 8 33V15Z" fill="${theme.hex}"/>
                        <rect x="13" y="21" width="22" height="11" rx="3" fill="${theme.accent}"/>
                        <circle cx="33" cy="26.5" r="2.2" fill="#ffffff"/>
                    </svg>`;
        }

        const baseCatalogs = [
            {
                id: 'pipes',
                name: 'مواسير UPVC',
                color: 'text-teal-600 dark:text-teal-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="6" y="12" width="36" height="8" rx="4" fill="#14b8a6"/>
                        <rect x="4" y="11" width="6" height="10" rx="2" fill="#0284c7"/>
                        <rect x="6" y="28" width="36" height="8" rx="4" fill="#0ea5e9"/>
                        <rect x="38" y="27" width="6" height="10" rx="2" fill="#0d9488"/>
                      </svg>`
            },
            {
                id: 'fittings',
                name: 'أكواع ومشتركات وبوشات',
                color: 'text-orange-600 dark:text-orange-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <path d="M15 9H24V25C24 26.6569 25.3431 28 27 28H39V37H27C20.3726 37 15 31.6274 15 25V9Z" fill="#f97316"/>
                        <rect x="13" y="7" width="13" height="4.5" rx="2" fill="#0d9488"/>
                        <rect x="36.5" y="26" width="4.5" height="13" rx="2" fill="#0d9488"/>
                      </svg>`
            },
            {
                id: 'valves',
                name: 'محابس وشيك بلف',
                color: 'text-purple-600 dark:text-purple-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="8" y="23" width="32" height="9" rx="3.5" fill="#a855f7"/>
                        <circle cx="24" cy="27.5" r="8" fill="#9333ea"/>
                        <rect x="21.5" y="13" width="5" height="9" fill="#f59e0b"/>
                        <rect x="13" y="10" width="22" height="4.5" rx="2.2" fill="#f59e0b"/>
                      </svg>`
            },
            {
                id: 'flanges',
                name: 'فلانشات وبريدات وجوانات',
                color: 'text-indigo-600 dark:text-indigo-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <circle cx="24" cy="24" r="16" fill="#6366f1"/>
                        <circle cx="24" cy="24" r="6.8" fill="#f8fafc"/>
                        <circle cx="24" cy="12.5" r="1.9" fill="#ffffff"/>
                        <circle cx="24" cy="35.5" r="1.9" fill="#ffffff"/>
                        <circle cx="12.5" cy="24" r="1.9" fill="#ffffff"/>
                        <circle cx="35.5" cy="24" r="1.9" fill="#ffffff"/>
                      </svg>`
            },
            {
                id: 'pumps',
                name: 'طلمبات وفلاتر وسخانات',
                color: 'text-emerald-600 dark:text-emerald-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="9" y="17" width="20" height="16" rx="4.5" fill="#10b981"/>
                        <circle cx="19" cy="25" r="4.8" fill="#ecfdf5"/>
                        <rect x="29" y="20.5" width="10" height="9" rx="2.5" fill="#0284c7"/>
                        <rect x="16" y="11" width="6.5" height="6" rx="1.5" fill="#0284c7"/>
                      </svg>`
            },
            {
                id: 'chemicals',
                name: 'عزل وكيماويات ولحام',
                color: 'text-amber-600 dark:text-amber-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="13" y="15" width="22" height="25" rx="5" fill="#f59e0b"/>
                        <rect x="19" y="9" width="10" height="6" rx="2" fill="#d97706"/>
                        <circle cx="24" cy="27.5" r="5.5" fill="#ffffff"/>
                      </svg>`
            },
            {
                id: 'pool',
                name: 'أدوات نظافة وكيماويات مياه',
                color: 'text-cyan-600 dark:text-cyan-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="8" y="28" width="32" height="9" rx="3.5" fill="#06b6d4"/>
                        <path d="M17 28V15C17 12.2386 19.2386 10 22 10C24.7614 10 27 12.2386 27 15V17" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
                        <path d="M25 28V15C25 12.2386 27.2386 10 30 10C32.7614 10 35 12.2386 35 15V17" stroke="#f97316" stroke-width="3.5" stroke-linecap="round"/>
                      </svg>`
            },
            {
                id: 'hardware',
                name: 'مسامير وأقفزة وتيفلون',
                color: 'text-slate-600 dark:text-slate-300',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <polygon points="24,8 38,16 38,32 24,40 10,32 10,16" fill="#64748b"/>
                        <circle cx="24" cy="24" r="6" fill="#f59e0b"/>
                      </svg>`
            }
        ];

        const systemSpecialCatalogs = [
            {
                id: 'all',
                name: 'كل الأصناف',
                color: 'text-sky-600 dark:text-sky-400',
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <rect x="10" y="10" width="12" height="12" rx="3.5" fill="#f43f5e"/>
                        <rect x="26" y="10" width="12" height="12" rx="3.5" fill="#14b8a6"/>
                        <rect x="10" y="26" width="12" height="12" rx="3.5" fill="#f59e0b"/>
                        <rect x="26" y="26" width="12" height="12" rx="3.5" fill="#6366f1"/>
                      </svg>`
            },
            {
                id: 'add_new',
                name: 'إضافة صنف جديد',
                color: 'text-emerald-600 dark:text-emerald-400',
                isAddTile: true,
                svg: `<svg class="w-14 h-14 sm:w-[68px] sm:h-[68px]" viewBox="0 0 48 48" fill="none">
                        <path d="M24 12V36M12 24H36" stroke="#10b981" stroke-width="5" stroke-linecap="round"/>
                      </svg>`
            }
        ];

        let customCatalogs = JSON.parse(localStorage.getItem('arex_custom_catalogs_v1') || '[]');
        let catalogs = [];

        function rebuildCatalogsList() {
            const hydratedCustom = customCatalogs.map(cc => {
                const theme = CATALOG_THEME_COLORS[cc.colorKey] || CATALOG_THEME_COLORS.sky;
                return {
                    id: cc.id,
                    name: cc.name,
                    colorKey: cc.colorKey || 'sky',
                    color: theme.textClass,
                    isCustom: true,
                    svg: buildCustomCatalogSvg(cc.colorKey || 'sky')
                };
            });
            catalogs = [...baseCatalogs, ...hydratedCustom, ...systemSpecialCatalogs];
            populateAllCatalogDropdowns();
        }

        function getSelectableItemCatalogs() {
            return catalogs.filter(c => c.id !== 'all' && c.id !== 'add_new');
        }

        function populateAllCatalogDropdowns() {
            const selectableCats = getSelectableItemCatalogs();
            const newItemSelect = document.getElementById('newItemCategory');
            if (newItemSelect) {
                const prevVal = newItemSelect.value && newItemSelect.value !== '__new_catalog__' ? newItemSelect.value : 'pipes';
                newItemSelect.innerHTML =
                    selectableCats.map(c => `<option value="${c.id}">${c.name}</option>`).join('') +
                    `<option value="__new_catalog__">➕ إضافة كتالوج جديد...</option>`;
                if (selectableCats.some(c => c.id === prevVal)) {
                    newItemSelect.value = prevVal;
                }
            }
            if (typeof bulkDraftRows !== 'undefined' && bulkDraftRows.length > 0) {
                renderBulkPreviewTable();
            }
            if (typeof appState !== 'undefined' && appState.adminUnlocked) {
                renderAdminItems();
            }
        }

        function handleNewItemCategoryChange(val) {
            const box = document.getElementById('newCatalogInputBox');
            const nameInput = document.getElementById('customCatalogNameInput');
            if (!box) return;
            if (val === '__new_catalog__') {
                box.classList.remove('hidden');
                if (nameInput) {
                    nameInput.value = '';
                    setTimeout(() => nameInput.focus(), 50);
                }
            } else {
                box.classList.add('hidden');
            }
        }

        function cancelNewCatalogCreation() {
            const box = document.getElementById('newCatalogInputBox');
            const select = document.getElementById('newItemCategory');
            if (box) box.classList.add('hidden');
            if (select) select.value = 'pipes';
        }

        function createAndSelectCustomCatalog() {
            const nameInput = document.getElementById('customCatalogNameInput');
            const colorSelect = document.getElementById('customCatalogColorSelect');
            const rawName = (nameInput?.value || '').trim();
            const colorKey = colorSelect?.value || 'sky';

            if (!rawName) {
                showToast('اكتب اسم الكتالوج الجديد أولاً');
                if (nameInput) nameInput.focus();
                return;
            }

            const existing = catalogs.find(c => c.name.trim().toLowerCase() === rawName.toLowerCase());
            if (existing && existing.id !== 'all' && existing.id !== 'add_new') {
                document.getElementById('newItemCategory').value = existing.id;
                document.getElementById('newCatalogInputBox').classList.add('hidden');
                showToast(`الكتالوج «${existing.name}» موجود بالفعل وتم اختياره`);
                return;
            }

            const newCatId = 'cat_' + Date.now().toString(36);
            const newCatObj = {
                id: newCatId,
                name: rawName,
                colorKey: colorKey
            };
            customCatalogs.push(newCatObj);
            localStorage.setItem('arex_custom_catalogs_v1', JSON.stringify(customCatalogs));

            rebuildCatalogsList();
            document.getElementById('newItemCategory').value = newCatId;
            document.getElementById('newCatalogInputBox').classList.add('hidden');
            if (nameInput) nameInput.value = '';

            renderHomeCatalogs();
            syncCustomCatalogToCloud(newCatObj);
            showToast(`📂 تم إنشاء الكتالوج «${rawName}» ومزامنته سحابياً بنجاح!`);
        }
