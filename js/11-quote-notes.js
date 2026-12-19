        // =====================================================================
        // ملاحظات عرض السعر (تظهر في الطباعة وملف PDF والواتساب)
        // =====================================================================
        appState.quoteNotes = localStorage.getItem('arex_quote_notes_v1') || '';

        function syncQuoteNotesUI() {
            const ta = document.getElementById('quoteGeneralNotes');
            if (ta && ta.value !== appState.quoteNotes) ta.value = appState.quoteNotes;
            const pr = document.getElementById('quoteNotesPrint');
            if (pr) {
                const txt = (appState.quoteNotes || '').trim();
                pr.textContent = txt ? ('ملاحظات: ' + txt) : '';
                pr.classList.toggle('has', !!txt);
            }
        }

        function setQuoteNotes(val) {
            appState.quoteNotes = String(val || '');
            localStorage.setItem('arex_quote_notes_v1', appState.quoteNotes);
            syncQuoteNotesUI();
        }

        function onQuoteNotesInput(val) {
            appState.quoteNotes = String(val || '');
            localStorage.setItem('arex_quote_notes_v1', appState.quoteNotes);
            syncQuoteNotesUI();
        }

        window.addEventListener('beforeprint', () => {
            const modal = document.getElementById('quoteModal');
            if (modal && !modal.classList.contains('hidden')) renderQuoteTable();
            syncQuoteNotesUI();
        });
