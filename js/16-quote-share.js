        // =====================================================================
        // 9-ب. توليد ملف PDF لعرض السعر وإرساله عبر الواتساب (PDF + WhatsApp)
        // =====================================================================
        function buildQuoteSummaryText(extraHint = '') {
            const quoteNum = ensureActiveQuoteNumber();
            const customer = document.getElementById('customerNameInput').value.trim() || 'عميل نقدي / مشروع عام';
            const dateStr = new Date().toLocaleDateString('ar-EG');
            const totals = getCartTotals();

            let linesText = '';
            appState.cartLines.forEach((line, idx) => {
                const item = findItemById(line.itemId);
                if (!item) return;
                const uPrice = getLineEffectiveUnitPrice(line, item);
                const total = uPrice * Number(line.qty || 0);
                const notePart = line.note ? ` (${line.note})` : '';
                linesText += `${idx + 1}. *${item.name}*${notePart} [${item.code}]\n   الكمية: ${line.qty} ${item.unit} × ${formatNum(uPrice)} = *${formatNum(total)} ج.م*\n`;
            });

            let taxSummary = `الإجمالي قبل الضريبة: *${formatNum(totals.subtotal)} ج.م*\n`;
            if (appState.includeVat) {
                taxSummary += `ضريبة القيمة المضافة (14%): *+ ${formatNum(totals.vatAmount)} ج.م*\n`;
            }
            if (appState.includeWithholdingTax) {
                taxSummary += `خصم ضريبة الخصم والتحصيل (1%): *- ${formatNum(totals.withholdingAmount)} ج.م*\n`;
            }

            return `*عرض سعر — ${getBrand().name || 'PriceList'}*\n` +
                `رقم العرض: *${quoteNum}*\n` +
                `العميل / المشروع: *${customer}*\n` +
                `التاريخ: ${dateStr}\n` +
                `------------------------\n` +
                `${linesText}` +
                `------------------------\n` +
                `${taxSummary}` +
                `*الإجمالي النهائي: ${formatNum(totals.grandTotal)} ج.م*` +
                ((appState.quoteNotes || '').trim() ? `\n\nملاحظات: ${appState.quoteNotes.trim()}` : '') +
                (extraHint ? `\n\n${extraHint}` : '');
        }

        function buildQuotePdfHtmlElement() {
            const quoteNum = ensureActiveQuoteNumber();
            const customer = document.getElementById('customerNameInput').value.trim() || 'عميل نقدي / مشروع عام';
            const dateStr = new Date().toLocaleDateString('ar-EG');
            const totals = getCartTotals();

            const rowsHtml = appState.cartLines.map((line, idx) => {
                const item = findItemById(line.itemId);
                if (!item) return '';
                const uPrice = getLineEffectiveUnitPrice(line, item);
                const total = uPrice * Number(line.qty || 0);
                const noteHtml = line.note
                    ? `<div style="font-size:11px;color:#0369a1;margin-top:2px;font-weight:700;">ملاحظة: ${escHtml(line.note)}</div>`
                    : '';

                return `
                    <tr style="border-bottom:1px solid #e2e8f0;background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                        <td style="padding:8px 6px;text-align:center;font-weight:800;color:#64748b;">${idx + 1}</td>
                        <td style="padding:8px 6px;font-weight:800;color:#0f172a;white-space:nowrap;">${item.code}</td>
                        <td style="padding:8px 6px;color:#0f172a;">
                            <div style="font-weight:800;font-size:12.5px;">${item.name}</div>
                            <div style="font-size:10.5px;color:#64748b;">${item.unit}${item.supplier ? ' • ' + item.supplier : ''}</div>
                            ${noteHtml}
                        </td>
                        <td style="padding:8px 6px;text-align:center;font-weight:800;color:#0f172a;white-space:nowrap;">${line.qty} ${item.unit}</td>
                        <td style="padding:8px 6px;text-align:left;font-weight:700;color:#0284c7;white-space:nowrap;">${formatNum(uPrice)} ج.م</td>
                        <td style="padding:8px 6px;text-align:left;font-weight:900;color:#0f172a;white-space:nowrap;">${formatNum(total)} ج.م</td>
                    </tr>
                `;
            }).join('');

            const wrapper = document.createElement('div');
            wrapper.setAttribute('dir', 'rtl');
            wrapper.style.fontFamily = "'Cairo', sans-serif";
            wrapper.style.color = '#0f172a';
            wrapper.style.background = '#ffffff';
            wrapper.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0284c7;padding-bottom:14px;margin-bottom:18px;">
                    <div>
                        <div style="display:flex;align-items:center;gap:10px;">${getBrand().logo ? `<img src="${getBrand().logo}" style="width:48px;height:48px;border-radius:10px;object-fit:cover;">` : ''}<div style="font-size:24px;font-weight:900;color:#0284c7;line-height:1.2;">${escHtml(getBrand().name || 'PriceList')}</div></div>
                    </div>
                    <div style="text-align:left;">
                        <div style="display:inline-block;padding:5px 12px;border-radius:10px;background:#e0f2fe;color:#0369a1;font-weight:900;font-size:13px;">${quoteNum}</div>
                        <div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:6px;">التاريخ: ${dateStr}</div>
                    </div>
                </div>

                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:10px 14px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;">
                    <div style="font-size:13px;font-weight:800;">العميل / المشروع: <span style="color:#0284c7;font-weight:900;">${customer}</span></div>
                    <div style="font-size:12px;font-weight:800;color:#475569;">عدد البنود: ${totals.itemsCount}</div>
                </div>

                <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">
                    <thead>
                        <tr style="background:#0f172a;color:#ffffff;">
                            <th style="padding:8px 6px;text-align:center;width:36px;">#</th>
                            <th style="padding:8px 6px;text-align:right;">الكود</th>
                            <th style="padding:8px 6px;text-align:right;">بيان الصنف والملاحظة</th>
                            <th style="padding:8px 6px;text-align:center;">الكمية</th>
                            <th style="padding:8px 6px;text-align:left;">سعر الوحدة</th>
                            <th style="padding:8px 6px;text-align:left;">الإجمالي</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>

                <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-top:1px solid #cbd5e1;padding-top:14px;">
                    <div style="font-size:11.5px;color:#0f172a;line-height:1.8;max-width:340px;">
                        ${(appState.quoteNotes || '').trim() ? `<div style="font-weight:900;margin-bottom:2px;">ملاحظات:</div><div style="white-space:pre-wrap;font-weight:700;">${escHtml(appState.quoteNotes.trim())}</div>` : ''}
                    </div>
                    <div style="width:290px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:12px 14px;font-size:12px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-weight:700;">
                            <span>الإجمالي قبل الضريبة:</span>
                            <span>${formatNum(totals.subtotal)} ج.م</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-weight:700;color:#d97706;">
                            <span>ضريبة القيمة المضافة (14%):</span>
                            <span>+ ${formatNum(totals.vatAmount)} ج.م</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-weight:700;color:#e11d48;">
                            <span>خصم ضريبة الخصم والتحصيل (1%):</span>
                            <span>- ${formatNum(totals.withholdingAmount)} ج.م</span>
                        </div>
                        <div style="display:flex;justify-content:space-between;border-top:2px solid #0284c7;padding-top:8px;font-size:14.5px;font-weight:900;color:#0284c7;">
                            <span>الإجمالي النهائي:</span>
                            <span>${formatNum(totals.grandTotal)} ج.م</span>
                        </div>
                    </div>
                </div>
            `;
            return wrapper;
        }

        async function generateQuotePdfBlob() {
            if (!window.jspdf || !window.jspdf.jsPDF || typeof window.html2canvas !== 'function') {
                return null;
            }
            const stage = document.getElementById('pdfRenderStage');
            if (!stage) return null;

            stage.innerHTML = '';
            const contentEl = buildQuotePdfHtmlElement();
            stage.appendChild(contentEl);

            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }

            const canvas = await window.html2canvas(contentEl, {
                scale: 2,
                useCORS: true,
                backgroundColor: '#ffffff'
            });

            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const margin = 8;
            const usableWidth = pageWidth - margin * 2;
            const imgHeight = (canvas.height * usableWidth) / canvas.width;

            if (imgHeight <= pageHeight - margin * 2) {
                pdf.addImage(imgData, 'PNG', margin, margin, usableWidth, imgHeight);
            } else {
                let heightLeft = imgHeight;
                let position = margin;
                pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
                heightLeft -= (pageHeight - margin * 2);

                while (heightLeft > 0) {
                    position = heightLeft - imgHeight + margin;
                    pdf.addPage();
                    pdf.addImage(imgData, 'PNG', margin, position, usableWidth, imgHeight);
                    heightLeft -= (pageHeight - margin * 2);
                }
            }

            stage.innerHTML = '';
            return pdf.output('blob');
        }

        async function sendQuotePdfViaWhatsApp() {
            if (appState.cartLines.length === 0) {
                showToast('أضف أصنافاً أولاً إلى عرض السعر');
                return;
            }

            const btn = document.getElementById('sendQuotePdfWhatsAppBtn');
            const originalHtml = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span>⏳ جاري تجهيز PDF...</span>';
            }

            const quoteNum = ensureActiveQuoteNumber();
            const safeNum = quoteNum.replace(/[^a-zA-Z0-9_-]/g, '_');
            const fileName = `Arex_Water_Quote_${safeNum}.pdf`;

            try {
                const pdfBlob = await generateQuotePdfBlob();

                if (pdfBlob) {
                    const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

                    // محاولة المشاركة المباشرة لملف PDF عبر Web Share API إذا كان الجهاز يدعم مشاركة الملفات
                    if (navigator.canShare && navigator.share && navigator.canShare({ files: [pdfFile] })) {
                        try {
                            await navigator.share({
                                title: `عرض سعر PriceList (${quoteNum})`,
                                text: buildQuoteSummaryText('مرفق ملف عرض السعر بصيغة PDF.'),
                                files: [pdfFile]
                            });
                            showToast(`✅ تم إرسال ملف ${fileName} عبر المشاركة بنجاح`);
                            return;
                        } catch (shareErr) {
                            if (shareErr && shareErr.name === 'AbortError') {
                                showToast('تم إلغاء المشاركة');
                                return;
                            }
                        }
                    }

                    // تحميل ملف الـ PDF تلقائياً ثم فتح الواتساب بالرسالة والتدبيه لإرفاق الملف
                    const blobUrl = URL.createObjectURL(pdfBlob);
                    const downloadLink = document.createElement('a');
                    downloadLink.href = blobUrl;
                    downloadLink.download = fileName;
                    document.body.appendChild(downloadLink);
                    downloadLink.click();
                    document.body.removeChild(downloadLink);
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);

                    const waText = buildQuoteSummaryText(`📎 تم تحميل ملف PDF باسم (${fileName}) — يُرجى إرفاقه في محادثة واتساب.`);
                    const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
                    window.open(waUrl, '_blank', 'noopener,noreferrer');
                    showToast(`📄 تم تحميل ${fileName} وفتح واتساب — أرفق ملف الـ PDF في المحادثة`);
                } else {
                    // بديل احتياطي في حال عدم توفر مكتبات PDF
                    const waText = buildQuoteSummaryText('استخدم «طباعة / PDF» لحفظ نسخة PDF من عرض السعر وإرفاقها هنا.');
                    window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`, '_blank', 'noopener,noreferrer');
                    showToast('تم فتح واتساب — يمكنك حفظ نسخة PDF عبر زر «طباعة / PDF»');
                }
            } catch (err) {
                console.warn('PDF generation error:', err);
                const waText = buildQuoteSummaryText();
                window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`, '_blank', 'noopener,noreferrer');
                showToast('تم فتح واتساب — يمكنك تصدير PDF من نافذة الطباعة');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = originalHtml;
                }
            }
        }

        function shareWhatsApp() {
            if (appState.cartLines.length === 0) {
                showToast('السلة فارغة');
                return;
            }
            const text = buildQuoteSummaryText();
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }

        function exportExcelCSV() {
            if (appState.cartLines.length === 0) {
                showToast('السلة فارغة');
                return;
            }
            const quoteNum = ensureActiveQuoteNumber();
            const customer = document.getElementById('customerNameInput').value.trim() || 'عميل عام';
            const totals = getCartTotals();
            let csv = `\uFEFFرقم العرض,العميل,م,الكود,الصنف,الملاحظة,الكمية,الوحدة,سعر الوحدة,الإجمالي\n`;
            appState.cartLines.forEach((line, idx) => {
                const item = findItemById(line.itemId);
                if (!item) return;
                const uPrice = getLineEffectiveUnitPrice(line, item);
                const total = uPrice * Number(line.qty || 0);
                csv += `"${quoteNum}","${customer}",${idx + 1},"${item.code}","${item.name.replace(/"/g, '""')}","${(line.note || '').replace(/"/g, '""')}",${line.qty},"${item.unit}",${uPrice.toFixed(2)},${total.toFixed(2)}\n`;
            });
            csv += `\n,,,"الإجمالي قبل الضريبة",,,,,,${totals.subtotal.toFixed(2)}\n`;
            csv += `,,,"ضريبة القيمة المضافة 14%",,,,,,${totals.vatAmount.toFixed(2)}\n`;
            csv += `,,,"خصم ضريبة الخصم والتحصيل 1%",,,,,,-${totals.withholdingAmount.toFixed(2)}\n`;
            csv += `,,,"الإجمالي النهائي",,,,,,${totals.grandTotal.toFixed(2)}\n`;

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `عرض_سعر_${quoteNum.replace(/[^a-zA-Z0-9_-]/g, '_')}_أركس_ووتر.csv`;
            a.click();
            URL.revokeObjectURL(url);
        }
