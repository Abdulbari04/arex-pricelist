        // =====================================================================
        // 10. إضافة صنف جديد + الاستيراد الجماعي (Excel / CSV) + مزامنة سحابية
        // =====================================================================
        let bulkDraftRows = [];

        function switchAddMode(mode) {
            const singleBox = document.getElementById('singleAddContainer');
            const bulkBox = document.getElementById('bulkImportContainer');
            const singleBtn = document.getElementById('tabSingleAddBtn');
            const bulkBtn = document.getElementById('tabBulkImportBtn');

            const activeCls = ['bg-white', 'dark:bg-slate-900', 'text-emerald-700', 'dark:text-emerald-400', 'shadow-sm', 'font-black'];
            const inactiveCls = ['text-slate-600', 'dark:text-slate-300', 'font-extrabold'];

            if (mode === 'bulk') {
                singleBox.classList.add('hidden');
                bulkBox.classList.remove('hidden');
                bulkBtn.classList.add(...activeCls);
                bulkBtn.classList.remove(...inactiveCls);
                singleBtn.classList.remove(...activeCls);
                singleBtn.classList.add(...inactiveCls);
            } else {
                bulkBox.classList.add('hidden');
                singleBox.classList.remove('hidden');
                singleBtn.classList.add(...activeCls);
                singleBtn.classList.remove(...inactiveCls);
                bulkBtn.classList.remove(...activeCls);
                bulkBtn.classList.add(...inactiveCls);
            }
        }

        function mapCategoryInputToId(rawCat) {
            const val = String(rawCat || '').trim().toLowerCase();
            if (!val) return 'fittings';
            const directMatch = getSelectableItemCatalogs().find(c => c.id.toLowerCase() === val || c.name.toLowerCase() === val);
            if (directMatch) return directMatch.id;
            if (val.includes('ماسور') || val.includes('upvc') || val.includes('pipe')) return 'pipes';
            if (val.includes('كوع') || val.includes('مشترك') || val.includes('بوش') || val.includes('fitting')) return 'fittings';
            if (val.includes('محبس') || val.includes('شيك') || val.includes('valve')) return 'valves';
            if (val.includes('فلانش') || val.includes('بريدة') || val.includes('جوان') || val.includes('flange')) return 'flanges';
            if (val.includes('طلمب') || val.includes('فلتر') || val.includes('سخان') || val.includes('pump')) return 'pumps';
            if (val.includes('عزل') || val.includes('كيماوي') || val.includes('لحام') || val.includes('سيكا') || val.includes('ويلدون')) return 'chemicals';
            if (val.includes('سباح') || val.includes('نظاف') || val.includes('اسكيمر') || val.includes('pool')) return 'pool';
            if (val.includes('مسمار') || val.includes('قفيز') || val.includes('تيفلون') || val.includes('hardware')) return 'hardware';
            return 'fittings';
        }

        function normalizeUnitInput(rawUnit) {
            const u = String(rawUnit || '').trim();
            if (!u) return 'بالوحدة';
            const known = ['بالوحدة', 'بالمتر', 'بالكيلو', 'بالبكرة', 'بالعبوة', 'بالمجموعة', 'بالجركن'];
            if (known.includes(u)) return u;
            if (u.includes('متر')) return 'بالمتر';
            if (u.includes('كيلو')) return 'بالكيلو';
            if (u.includes('بكر')) return 'بالبكرة';
            if (u.includes('عبو')) return 'بالعبوة';
            if (u.includes('مجموع')) return 'بالمجموعة';
            if (u.includes('جركن')) return 'بالجركن';
            return u.startsWith('بال') || u.startsWith('بالم') ? u : 'بالوحدة';
        }

        function parseBooleanInput(rawTax) {
            const t = String(rawTax ?? '').trim().toLowerCase();
            return ['true', '1', 'نعم', 'yes', 'شامل', 'شامل الضريبة', 'inclusive'].includes(t);
        }

        function downloadImportTemplate() {
            if (typeof XLSX === 'undefined') {
                showToast('مكتبة Excel قيد التحميل — حاول بعد ثوانٍ أو استخدم اللصق المباشر');
                return;
            }
            const sampleRows = [
                {
                    'الكود': 'P35',
                    'اسم الصنف': 'ماسورة 110 مم ضغط 16 بار (سعر المتر)',
                    'السعر': 189.50,
                    'الوحدة': 'بالمتر',
                    'الكتالوج': 'مواسير UPVC',
                    'المورد': 'الشوربجي (00177)',
                    'شامل الضريبة': 'لا'
                },
                {
                    'الكود': 'VA20',
                    'اسم الصنف': 'محبس بلية UPVC مقاس 63 مم',
                    'السعر': 275.00,
                    'الوحدة': 'بالوحدة',
                    'الكتالوج': 'محابس وشيك بلف',
                    'المورد': 'نايسكو (فاتورة 2)',
                    'شامل الضريبة': 'لا'
                },
                {
                    'الكود': 'CH90',
                    'اسم الصنف': 'غراء لحام مواسير ربع جالون',
                    'السعر': 690.00,
                    'الوحدة': 'بالعبوة',
                    'الكتالوج': 'عزل وكيماويات ولحام',
                    'المورد': 'مؤسسة الرضوان',
                    'شامل الضريبة': 'نعم'
                }
            ];

            const guideRows = [
                { 'الكتالوجات المعتمدة': 'مواسير UPVC | أكواع ومشتركات وبوشات | محابس وشيك بلف | فلانشات وبريدات وجوانات | طلمبات وفلاتر وسخانات | عزل وكيماويات ولحام | أدوات نظافة وكيماويات مياه | مسامير وأقفزة وتيفلون' },
                { 'الوحدات المعتمدة': 'بالوحدة | بالمتر | بالكيلو | بالبكرة | بالعبوة | بالمجموعة | بالجركن' },
                { 'شامل الضريبة': 'اكتب (نعم) إذا كان السعر شاملاً الضريبة، أو (لا) إذا كان غير شامل الضريبة' }
            ];

            const wb = XLSX.utils.book_new();
            const ws1 = XLSX.utils.json_to_sheet(sampleRows);
            const ws2 = XLSX.utils.json_to_sheet(guideRows);
            XLSX.utils.book_append_sheet(wb, ws1, 'الأصناف_الجديدة');
            XLSX.utils.book_append_sheet(wb, ws2, 'دليل_الإدخال');
            XLSX.writeFile(wb, 'نموذج_استيراد_أصناف_أركس_ووتر.xlsx');
            showToast('📄 تم تحميل نموذج Excel بنجاح');
        }

        function handleBulkFileUpload(event) {
            const file = event.target.files?.[0];
            if (!file) return;
            if (typeof XLSX === 'undefined') {
                showToast('مكتبة قراءة ملفات Excel غير متاحة حالياً');
                return;
            }

            const reader = new FileReader();
            reader.onload = function (e) {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

                    if (!jsonRows.length) {
                        showToast('الملف فارغ أو لا يحتوي على صفوف بيانات');
                        return;
                    }

                    const mapped = jsonRows.map((row, i) => {
                        const code = String(row['الكود'] ?? row['كود'] ?? row['code'] ?? row['Code'] ?? '').trim().toUpperCase();
                        const name = String(row['اسم الصنف'] ?? row['الاسم'] ?? row['الصنف'] ?? row['name'] ?? row['Name'] ?? '').trim();
                        const priceRaw = row['السعر'] ?? row['سعر'] ?? row['price'] ?? row['Price'] ?? 0;
                        const price = parseFloat(String(priceRaw).replace(/,/g, ''));
                        const unit = normalizeUnitInput(row['الوحدة'] ?? row['وحدة'] ?? row['unit'] ?? row['Unit']);
                        const catRaw = row['الكتالوج'] ?? row['كتالوج'] ?? row['القسم'] ?? row['category'] ?? row['Category'];
                        const category = mapCategoryInputToId(catRaw);
                        const supplier = String(row['المورد'] ?? row['مورد'] ?? row['supplier'] ?? row['Supplier'] ?? '').trim();
                        const taxInclusive = parseBooleanInput(row['شامل الضريبة'] ?? row['الضريبة'] ?? row['taxInclusive'] ?? '');

                        return {
                            tempId: 'blk_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 5),
                            code,
                            name,
                            price: isNaN(price) ? '' : price,
                            unit,
                            category,
                            supplier,
                            taxInclusive
                        };
                    }).filter(r => r.code || r.name || r.price !== '');

                    if (!mapped.length) {
                        showToast('لم يتم العثور على أصناف صالحة في الملف');
                        return;
                    }

                    bulkDraftRows = [...bulkDraftRows, ...mapped];
                    renderBulkPreviewTable();
                    showToast(`✅ تم قراءة ${mapped.length} صنف من الملف بنجاح`);
                } catch (err) {
                    console.error('Bulk file parse error:', err);
                    showToast('حدث خطأ أثناء قراءة الملف — تأكد من صيغة Excel/CSV');
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        }

        function parsePastedBulkRows() {
            const area = document.getElementById('bulkPasteArea');
            const rawText = (area?.value || '').trim();
            if (!rawText) {
                showToast('الصق صفوف البيانات أولاً في المربع المخصص');
                return;
            }

            const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            const parsedRows = [];

            lines.forEach((line, idx) => {
                const cols = line.includes('\t')
                    ? line.split('\t').map(c => c.trim())
                    : line.split(/[|,،]/).map(c => c.trim());

                if (cols.length < 2) return;

                const firstLower = cols[0].toLowerCase();
                const secondLower = cols[1].toLowerCase();
                if (idx === 0 && (firstLower.includes('كود') || firstLower === 'code' || secondLower.includes('اسم'))) {
                    return;
                }

                let code = '';
                let name = '';
                let price = '';
                let unit = 'بالوحدة';
                let category = 'fittings';
                let supplier = '';
                let taxInclusive = false;

                const col1Num = parseFloat(String(cols[1] || '').replace(/,/g, ''));
                const col2Num = parseFloat(String(cols[2] || '').replace(/,/g, ''));

                if (!isNaN(col1Num) && col1Num > 0 && isNaN(col2Num)) {
                    code = cols[0].toUpperCase();
                    price = col1Num;
                    name = cols[2] || '';
                    unit = normalizeUnitInput(cols[3]);
                    category = mapCategoryInputToId(cols[4]);
                    supplier = cols[5] || '';
                    taxInclusive = parseBooleanInput(cols[6]);
                } else {
                    code = cols[0].toUpperCase();
                    name = cols[1] || '';
                    price = !isNaN(col2Num) ? col2Num : '';
                    unit = normalizeUnitInput(cols[3]);
                    category = mapCategoryInputToId(cols[4]);
                    supplier = cols[5] || '';
                    taxInclusive = parseBooleanInput(cols[6]);
                }

                parsedRows.push({
                    tempId: 'pst_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 5),
                    code,
                    name,
                    price,
                    unit,
                    category,
                    supplier,
                    taxInclusive
                });
            });

            if (!parsedRows.length) {
                showToast('تعذر التعرف على صفوف صالحة — تأكد من فصل الأعمدة');
                return;
            }

            bulkDraftRows = [...bulkDraftRows, ...parsedRows];
            area.value = '';
            renderBulkPreviewTable();
            showToast(`⚡ تم تحليل وإضافة ${parsedRows.length} صنف إلى جدول المعاينة`);
        }

        function addEmptyBulkPreviewRow() {
            bulkDraftRows.push({
                tempId: 'man_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
                code: '',
                name: '',
                price: '',
                unit: 'بالوحدة',
                category: 'pipes',
                supplier: '',
                taxInclusive: false
            });
            renderBulkPreviewTable();
        }

        function updateBulkDraftField(tempId, field, value) {
            const row = bulkDraftRows.find(r => r.tempId === tempId);
            if (!row) return;
            if (field === 'code') row.code = String(value || '').trim().toUpperCase();
            else if (field === 'name') row.name = String(value || '');
            else if (field === 'price') row.price = value === '' ? '' : parseFloat(value);
            else if (field === 'unit') row.unit = value;
            else if (field === 'category') row.category = value;
            else if (field === 'supplier') row.supplier = String(value || '');
            else if (field === 'taxInclusive') row.taxInclusive = value === 'true' || value === true;
        }

        function removeBulkDraftRow(tempId) {
            bulkDraftRows = bulkDraftRows.filter(r => r.tempId !== tempId);
            renderBulkPreviewTable();
        }

        function clearBulkPreview() {
            bulkDraftRows = [];
            renderBulkPreviewTable();
        }

        function renderBulkPreviewTable() {
            const section = document.getElementById('bulkPreviewSection');
            const tbody = document.getElementById('bulkPreviewTableBody');
            const badge = document.getElementById('bulkPreviewCountBadge');
            if (!section || !tbody) return;

            if (!bulkDraftRows.length) {
                section.classList.add('hidden');
                tbody.innerHTML = '';
                return;
            }

            section.classList.remove('hidden');
            if (badge) badge.textContent = `${bulkDraftRows.length} صنف`;

            const unitsList = ['بالوحدة', 'بالمتر', 'بالكيلو', 'بالبكرة', 'بالعبوة', 'بالمجموعة', 'بالجركن'];
            const catsList = getSelectableItemCatalogs();

            tbody.innerHTML = bulkDraftRows.map((row, idx) => {
                const isValid = Boolean(row.code && row.name && row.supplier && typeof row.price === 'number' && !isNaN(row.price) && row.price > 0);
                return `
                    <tr class="${isValid ? '' : 'bg-rose-50/50 dark:bg-rose-950/20'}">
                        <td class="p-1.5 text-center font-black text-slate-400">${idx + 1}</td>
                        <td class="p-1.5">
                            <input type="text" value="${(row.code || '').replace(/"/g, '&quot;')}" oninput="updateBulkDraftField('${row.tempId}', 'code', this.value)" placeholder="P30" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-black uppercase outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5">
                            <input type="text" value="${(row.name || '').replace(/"/g, '&quot;')}" oninput="updateBulkDraftField('${row.tempId}', 'name', this.value)" placeholder="اسم الصنف" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5">
                            <input type="number" step="0.01" min="0.01" value="${row.price}" oninput="updateBulkDraftField('${row.tempId}', 'price', this.value)" placeholder="0.00" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-black text-emerald-700 dark:text-emerald-400 outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5">
                            <select onchange="updateBulkDraftField('${row.tempId}', 'unit', this.value)" class="w-full h-8 px-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none">
                                ${unitsList.map(u => `<option value="${u}" ${row.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
                            </select>
                        </td>
                        <td class="p-1.5">
                            <select onchange="updateBulkDraftField('${row.tempId}', 'category', this.value)" class="w-full h-8 px-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none">
                                ${catsList.map(c => `<option value="${c.id}" ${row.category === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                            </select>
                        </td>
                        <td class="p-1.5">
                            <input type="text" value="${(row.supplier || '').replace(/"/g, '&quot;')}" oninput="updateBulkDraftField('${row.tempId}', 'supplier', this.value)" placeholder="اسم المورد" class="w-full h-8 px-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none focus:border-emerald-500">
                        </td>
                        <td class="p-1.5">
                            <select onchange="updateBulkDraftField('${row.tempId}', 'taxInclusive', this.value)" class="w-full h-8 px-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold outline-none">
                                <option value="false" ${!row.taxInclusive ? 'selected' : ''}>غير شامل</option>
                                <option value="true" ${row.taxInclusive ? 'selected' : ''}>شامل 14%</option>
                            </select>
                        </td>
                        <td class="p-1.5 text-center">
                            <button type="button" onclick="removeBulkDraftRow('${row.tempId}')" class="w-7 h-7 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-black">✕</button>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        async function uploadBulkItemsToCloud() {
            const validRows = bulkDraftRows.filter(r =>
                r.code && String(r.code).trim() &&
                r.name && String(r.name).trim() &&
                r.supplier && String(r.supplier).trim() &&
                typeof r.price === 'number' && !isNaN(r.price) && r.price > 0
            );

            if (!validRows.length) {
                showToast('تأكد من إدخال (الكود، الاسم، السعر، المورد) بشكل صحيح لصف واحد على الأقل');
                return;
            }

            const btn = document.getElementById('confirmBulkUploadBtn');
            const originalText = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = `<span>⏳ جاري رفع ${validRows.length} صنف إلى السحابة...</span>`;
            }

            setCloudIndicator('syncing');
            const nowBase = Date.now();
            const createdItems = validRows.map((row, index) => {
                const cleanName = row.name.trim();
                return {
                    id: nowBase + index,
                    category: row.category || 'fittings',
                    code: row.code.trim().toUpperCase(),
                    name: cleanName,
                    supplier: row.supplier.trim(),
                    price: Number(row.price),
                    unit: row.unit || 'بالوحدة',
                    taxInclusive: Boolean(row.taxInclusive),
                    status: 'pending',
                    createdAt: new Date().toLocaleDateString('ar-EG'),
                    createdTs: Date.now()
                };
            });

            try {
                const payload = createdItems.map(item => ({
                    id: item.id,
                    code: item.code,
                    name: item.name,
                    price: item.price,
                    unit: item.unit,
                    cat: item.category,
                    supplier: item.supplier,
                    is_inclusive: item.taxInclusive,
                    status: 'pending'
                }));

                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error(`Bulk cloud insert failed: ${res.status}`);

                customItems.unshift(...createdItems);
                syncItemsStorage();
                renderRecentAddedList();
                bulkDraftRows = [];
                renderBulkPreviewTable();
                setCloudIndicator('online');
                showToast(`☁️ تم رفع ومزامنة ${createdItems.length} صنف سحابياً بنجاح (تحت المراجعة)`);
            } catch (err) {
                console.warn('Bulk upload error, saved locally:', err);
                customItems.unshift(...createdItems);
                syncItemsStorage();
                renderRecentAddedList();
                bulkDraftRows = [];
                renderBulkPreviewTable();
                setCloudIndicator('offline');
                showToast(`تم حفظ ${createdItems.length} صنف محلياً — سيتم مزامنتهم عند توفر الاتصال`);
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = originalText;
                }
            }
        }

        async function submitNewItem(e) {
            e.preventDefault();
            const catSelect = document.getElementById('newItemCategory');
            if (catSelect && catSelect.value === '__new_catalog__') {
                showToast('أكمل إنشاء الكتالوج الجديد أولاً أو اختر كتالوجاً من القائمة');
                return;
            }

            const btn = document.getElementById('submitNewItemBtn');
            const originalText = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span>⏳ جاري الحفظ والمزامنة سحابياً...</span>';
            }

            const rawName = document.getElementById('newItemName').value.trim();
            const note = document.getElementById('newItemNote').value.trim();
            const fullName = note ? `${rawName} (${note})` : rawName;
            const code = document.getElementById('newItemCode').value.trim().toUpperCase();
            const price = parseFloat(document.getElementById('newItemPrice').value);
            const unit = document.getElementById('newItemUnit').value;
            const category = catSelect.value;
            const supplier = document.getElementById('newItemSupplier').value.trim();
            const taxInclusive = document.getElementById('newItemTax').value === 'true';

            const newItem = {
                id: Date.now(),
                category,
                code,
                name: fullName,
                supplier,
                price,
                unit,
                taxInclusive,
                status: 'pending',
                createdAt: new Date().toLocaleDateString('ar-EG'),
                    createdTs: Date.now()
            };

            setCloudIndicator('syncing');
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                    method: 'POST',
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                    },
                    body: JSON.stringify({
                        id: newItem.id,
                        code: newItem.code,
                        name: newItem.name,
                        price: newItem.price,
                        unit: newItem.unit,
                        cat: newItem.category,
                        supplier: newItem.supplier,
                        is_inclusive: newItem.taxInclusive,
                        status: 'pending'
                    })
                });
                if (!res.ok) throw new Error(`Cloud insert failed: ${res.status}`);

                customItems.unshift(newItem);
                syncItemsStorage();
                document.getElementById('newItemForm').reset();
                renderRecentAddedList();
                setCloudIndicator('online');
                showToast('☁️ تمت إضافة ومزامنة الصنف سحابياً بنجاح (تحت المراجعة)');
            } catch (err) {
                console.warn('Cloud insert failed, saved locally:', err);
                customItems.unshift(newItem);
                syncItemsStorage();
                document.getElementById('newItemForm').reset();
                renderRecentAddedList();
                setCloudIndicator('offline');
                showToast('تم حفظ الصنف محلياً — سيتم مزامنته عند توفر الاتصال');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = originalText;
                }
            }
        }

        function renderRecentAddedList() {
            const container = document.getElementById('recentAddedContainer');
            if (!container) return;
            const visibleCustom = customItems.filter(i => i.category !== SYS_SYNC_CATEGORY);

            if (visibleCustom.length === 0) {
                container.innerHTML = `<p class="text-xs sm:text-sm text-slate-500 font-semibold">لم يتم إضافة أصناف مخصصة بعد.</p>`;
                return;
            }
            container.innerHTML = visibleCustom.map(item => {
                const statusBadge = item.status === 'pending'
                    ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-black">⏳ تحت المراجعة</span>`
                    : `<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black">✓ معتمد</span>`;
                return `
                    <div class="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="text-xs font-black text-sky-600">${item.code}</span>
                                <span class="text-sm font-black text-slate-900 dark:text-white">${item.name}</span>
                                ${statusBadge}
                            </div>
                            <div class="text-xs text-slate-500 font-bold mt-0.5">المورد: ${item.supplier} • ${formatNum(item.price)} ج.م (${item.unit})</div>
                        </div>
                        <button onclick="openCatalog('${item.category}')" class="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold transition">عرض في الكتالوج</button>
                    </div>
                `;
            }).join('');
        }
