        // =====================================================================
        // هوية الشركة لكل مستخدم (الاسم + الشعار) — محفوظة سحابياً مع حساب المستخدم
        // =====================================================================
        const DEFAULT_LOGO_HTML = document.getElementById('brandLogoBox') ? document.getElementById('brandLogoBox').innerHTML : '';
        let brandDraftLogo = null; // null = بدون تغيير، '' = إزالة، نص = شعار جديد

        function getBrand() {
            const u = appState.currentQuoteUser;
            return {
                name: (u && u.brandName ? String(u.brandName).trim() : ''),
                logo: (u && u.brandLogo ? String(u.brandLogo) : '')
            };
        }

        function applyBranding() {
            const b = getBrand();
            const h1 = document.getElementById('brandNameH1');
            const en = document.getElementById('brandSubEn');
            const box = document.getElementById('brandLogoBox');
            if (h1) h1.textContent = b.name || 'PriceList';
            if (en) en.classList.add('hidden');
            if (box) {
                box.innerHTML = b.logo
                    ? '<img src="' + b.logo + '" alt="" style="width:100%;height:100%;object-fit:cover;">'
                    : DEFAULT_LOGO_HTML;
            }
            const pn = document.getElementById('printBrandName');
            const pl = document.getElementById('printBrandLogo');
            if (pn) pn.textContent = b.name || 'PriceList';
            if (pl) {
                if (b.logo) { pl.src = b.logo; pl.classList.remove('hidden'); }
                else { pl.removeAttribute('src'); pl.classList.add('hidden'); }
            }
            document.title = (b.name || 'PriceList') + ' - منظومة الكتالوجات وعروض الأسعار';
        }

        function renderBrandPreview(logo) {
            const prev = document.getElementById('brandPreviewBox');
            if (!prev) return;
            prev.innerHTML = logo
                ? '<img src="' + logo + '" alt="" style="width:100%;height:100%;object-fit:cover;">'
                : DEFAULT_LOGO_HTML;
        }

        function openBrandModal() {
            const u = appState.currentQuoteUser;
            if (!u) {
                showToast('سجّل الدخول من «عروضي» أولاً لتخصيص اسم الشركة والشعار الخاص بحسابك');
                openMyQuotesView('personal');
                return;
            }
            brandDraftLogo = null;
            document.getElementById('brandNameInput').value = u.brandName || '';
            document.getElementById('brandLogoFile').value = '';
            document.getElementById('brandOwnerNote').textContent = 'هذه الهوية خاصة بحسابك (' + u.name + ') وتظهر في الشريط العلوي وعروض الأسعار والطباعة، وتُحفظ سحابياً.';
            renderBrandPreview(u.brandLogo || '');
            document.getElementById('brandModal').classList.remove('hidden');
        }

        function closeBrandModal() {
            document.getElementById('brandModal').classList.add('hidden');
        }

        function clearBrandLogoDraft() {
            brandDraftLogo = '';
            document.getElementById('brandLogoFile').value = '';
            renderBrandPreview('');
        }

        function onBrandLogoPicked(input) {
            const file = input.files && input.files[0];
            if (!file) return;
            if (!/^image\//.test(file.type)) { showToast('اختر ملف صورة صالح'); return; }
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const size = 160;
                    const canvas = document.createElement('canvas');
                    canvas.width = size; canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    const ratio = Math.min(size / img.width, size / img.height);
                    const w = img.width * ratio, h = img.height * ratio;
                    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
                    let data = canvas.toDataURL('image/png');
                    if (data.length > 70000) {
                        const c2 = document.createElement('canvas');
                        c2.width = size; c2.height = size;
                        const x2 = c2.getContext('2d');
                        x2.fillStyle = '#ffffff'; x2.fillRect(0, 0, size, size);
                        x2.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
                        data = c2.toDataURL('image/jpeg', 0.82);
                    }
                    brandDraftLogo = data;
                    renderBrandPreview(data);
                };
                img.onerror = () => showToast('تعذر قراءة الصورة');
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        }

        async function saveBrandSettings(e) {
            e.preventDefault();
            const cur = appState.currentQuoteUser;
            if (!cur) { closeBrandModal(); return; }
            const user = appState.quoteUsers.find(u => String(u.id) === String(cur.id) || String(u.password) === String(cur.password)) || cur;
            user.brandName = document.getElementById('brandNameInput').value.trim().slice(0, 40);
            if (brandDraftLogo !== null) user.brandLogo = brandDraftLogo;
            if (!appState.quoteUsers.includes(user)) appState.quoteUsers.push(user);
            localStorage.setItem('arex_quote_users_v1', JSON.stringify(appState.quoteUsers));
            appState.currentQuoteUser = user;
            sessionStorage.setItem('arex_active_quote_user_v1', JSON.stringify(user));
            applyBranding();
            closeBrandModal();
            showToast('⏳ جاري حفظ هوية الشركة...');
            const ok = await syncUserAccountToCloud(user);
            showToast(ok ? '✅ تم حفظ اسم الشركة والشعار ومزامنتهما سحابياً' : '⚠️ تم الحفظ على هذا الجهاز فقط — تعذرت المزامنة السحابية');
        }
