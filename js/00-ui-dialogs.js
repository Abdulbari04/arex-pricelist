        // =====================================================================
        // نوافذ تأكيد/إدخال داخل التطبيق (بديل confirm/prompt المحجوبة في بعض المتصفحات المدمجة)
        // =====================================================================
        function uiDialog(kind, message, opts) {
            opts = opts || {};
            return new Promise(resolve => {
                const ov = document.createElement('div');
                ov.className = 'ui-dlg-ov';
                const isPrompt = kind === 'prompt';
                ov.innerHTML = '<div class="ui-dlg" role="dialog" aria-modal="true">' +
                    '<div class="ui-dlg-msg"></div>' +
                    (isPrompt ? '<input class="ui-dlg-input" type="' + (opts.type || 'text') + '" autocomplete="off">' : '') +
                    '<div class="ui-dlg-btns">' +
                    '<button type="button" class="ui-dlg-ok' + (opts.danger ? ' danger' : '') + '"></button>' +
                    '<button type="button" class="ui-dlg-cancel"></button></div></div>';
                ov.querySelector('.ui-dlg-msg').textContent = message;
                ov.querySelector('.ui-dlg-ok').textContent = opts.ok || (isPrompt ? 'موافق' : 'تأكيد');
                ov.querySelector('.ui-dlg-cancel').textContent = opts.cancel || 'إلغاء';
                const input = ov.querySelector('.ui-dlg-input');
                if (input) input.value = opts.value !== undefined && opts.value !== null ? opts.value : '';
                const done = (val) => { ov.remove(); resolve(val); };
                ov.querySelector('.ui-dlg-ok').onclick = () => done(isPrompt ? input.value : true);
                ov.querySelector('.ui-dlg-cancel').onclick = () => done(isPrompt ? null : false);
                ov.addEventListener('click', e => { if (e.target === ov) done(isPrompt ? null : false); });
                if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') done(input.value); });
                document.body.appendChild(ov);
                setTimeout(() => { if (input) input.focus(); else ov.querySelector('.ui-dlg-ok').focus(); }, 50);
            });
        }
        function uiConfirm(message, opts) { return uiDialog('confirm', message, opts); }
        function uiPrompt(message, value, opts) { return uiDialog('prompt', message, Object.assign({ value: value }, opts || {})); }
        function uiAlert(message, opts) { return uiDialog('confirm', message, Object.assign({ ok: 'حسناً', cancel: 'إغلاق' }, opts || {})); }
