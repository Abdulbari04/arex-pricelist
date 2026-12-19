        // =====================================================================
        // الشات الجماعي — الرسائل محفوظة سحابياً ومشتركة بين كل المستخدمين
        // =====================================================================
        const CHAT_CODE_PREFIX = 'SYS_CHAT_';
        const chatState = {
            messages: JSON.parse(localStorage.getItem('arex_chat_cache_v1') || '[]'),
            open: false,
            timer: null,
            lastSeen: Number(localStorage.getItem('arex_chat_last_seen_v1') || 0),
            failed: {},
            guestId: localStorage.getItem('arex_chat_guest_id_v1') || ('g_' + Math.random().toString(36).slice(2, 10))
        };
        localStorage.setItem('arex_chat_guest_id_v1', chatState.guestId);

        function chatIdentity() {
            const u = appState.currentQuoteUser;
            if (u) return { uid: String(u.id || u.password), name: u.brandName ? (u.name + ' • ' + u.brandName) : u.name };
            let nm = localStorage.getItem('arex_chat_guest_name_v1') || '';
            return { uid: chatState.guestId, name: nm };
        }

        async function chatFetch() {
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=id,code,name&code=like.${CHAT_CODE_PREFIX}*&order=id.desc&limit=150`, {
                    headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }
                });
                if (!res.ok) throw new Error('chat fetch ' + res.status);
                const rows = await res.json();
                const list = [];
                rows.forEach(r => {
                    try {
                        const m = decodeSysPayload(r.name);
                        if (m && m.text) list.push({ id: Number(r.id), code: r.code, text: String(m.text), uid: String(m.uid || ''), name: String(m.sender || 'مستخدم'), ts: Number(m.ts || 0) });
                    } catch (_) {}
                });
                list.sort((a, b) => a.id - b.id);
                // أبقِ الرسائل التي لم تصل للسحابة بعد
                const cloudIds = new Set(list.map(m => m.id));
                chatState.messages.filter(m => m.pending && !cloudIds.has(m.id)).forEach(m => list.push(m));
                chatState.messages = list;
                localStorage.setItem('arex_chat_cache_v1', JSON.stringify(list.filter(m => !m.pending).slice(-150)));
                const st = document.getElementById('chatStatusLine');
                if (st) st.textContent = 'رسائل مشتركة بين كل المستخدمين';
                chatAfterUpdate();
            } catch (err) {
                const st = document.getElementById('chatStatusLine');
                if (st) st.textContent = 'تعذر الاتصال — يتم عرض آخر الرسائل المحفوظة';
            }
        }

        function chatUnreadCount() {
            const me = chatIdentity().uid;
            return chatState.messages.filter(m => m.uid !== me && m.ts > chatState.lastSeen).length;
        }

        function chatAfterUpdate() {
            if (chatState.open) {
                const newest = chatState.messages.reduce((mx, m) => Math.max(mx, m.ts || 0), 0);
                if (newest) { chatState.lastSeen = newest; localStorage.setItem('arex_chat_last_seen_v1', String(newest)); }
                renderChat();
            }
            const badge = document.getElementById('chatUnreadBadge');
            if (badge) {
                const n = chatState.open ? 0 : chatUnreadCount();
                badge.textContent = n > 99 ? '99+' : n;
                badge.classList.toggle('hidden', n === 0);
            }
        }

        function chatTime(ts) {
            if (!ts) return '';
            return new Date(ts).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        }

        function renderChat() {
            const box = document.getElementById('chatList');
            if (!box) return;
            const me = chatIdentity().uid;
            const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
            if (chatState.messages.length === 0) {
                box.innerHTML = '<div class="text-center text-sm font-bold text-slate-500 py-10">لا توجد رسائل بعد — ابدأ المحادثة 👋</div>';
                return;
            }
            box.innerHTML = chatState.messages.map(m => {
                const mine = m.uid === me;
                const meta = '<div class="bx-msg-meta"><span>' + (mine ? 'أنت' : escHtml(m.name)) + '</span><span>' + chatTime(m.ts) + (m.pending ? ' ⏳' : '') + (chatState.failed[m.id] ? ' ⚠️' : '') + '</span></div>';
                const del = (mine && !m.pending) ? ' <button type="button" onclick="deleteChatMessage(' + m.id + ')" style="font-size:10px;font-weight:900;color:#be123c;margin-top:2px">حذف</button>' : '';
                const retry = chatState.failed[m.id] ? ' <button type="button" onclick="retryChatMessage(' + m.id + ')" style="font-size:11px;font-weight:900;color:#be123c">إعادة المحاولة</button>' : '';
                return '<div class="bx-msg ' + (mine ? 'bx-msg-me' : 'bx-msg-other') + '">' + meta + '<div>' + escHtml(m.text) + '</div>' + del + retry + '</div>';
            }).join('');
            if (nearBottom || chatState.justOpened) { box.scrollTop = box.scrollHeight; chatState.justOpened = false; }
        }

        function openChat() {
            document.getElementById('chatModal').classList.remove('hidden');
            chatState.open = true;
            chatState.justOpened = true;
            renderChat();
            chatAfterUpdate();
            chatFetch();
            const inp = document.getElementById('chatInput');
            if (inp) setTimeout(() => inp.focus(), 150);
            if (typeof closeSideMenu === 'function') closeSideMenu();
        }

        function closeChat() {
            document.getElementById('chatModal').classList.add('hidden');
            chatState.open = false;
            chatAfterUpdate();
        }

        async function postChatMessage(msg) {
            const payload = { text: msg.text, uid: msg.uid, sender: msg.name, ts: msg.ts };
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`, {
                    method: 'POST',
                    headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
                    body: JSON.stringify({
                        id: msg.id,
                        code: CHAT_CODE_PREFIX + msg.id,
                        name: 'SYSB64:' + encodeSysPayload(payload),
                        price: 0, unit: 'sys', cat: SYS_SYNC_CATEGORY, supplier: 'system_sync', is_inclusive: false, status: 'approved'
                    })
                });
                if (!res.ok) throw new Error('chat post ' + res.status);
                delete chatState.failed[msg.id];
                msg.pending = false;
                chatFetch();
            } catch (err) {
                chatState.failed[msg.id] = true;
                renderChat();
                showToast('⚠️ تعذر إرسال الرسالة — اضغط «إعادة المحاولة»');
            }
        }

        async function sendChatMessage(e) {
            e.preventDefault();
            const input = document.getElementById('chatInput');
            const text = (input.value || '').trim();
            if (!text) return;
            let ident = chatIdentity();
            if (!ident.name) {
                const nm = String((await uiPrompt('اكتب اسمك ليظهر في الشات:', '')) || '').trim().slice(0, 30);
                if (!nm) return;
                localStorage.setItem('arex_chat_guest_name_v1', nm);
                ident = chatIdentity();
            }
            const msg = { id: Date.now() * 1000 + Math.floor(Math.random() * 1000), text, uid: ident.uid, name: ident.name, ts: Date.now(), pending: true };
            chatState.messages.push(msg);
            input.value = '';
            chatState.justOpened = true;
            renderChat();
            postChatMessage(msg);
        }

        function retryChatMessage(id) {
            const msg = chatState.messages.find(m => m.id === id);
            if (!msg) return;
            delete chatState.failed[id];
            renderChat();
            postChatMessage(msg);
        }

        async function deleteChatMessage(id) {
            const msg = chatState.messages.find(m => m.id === id);
            if (!msg) return;
            chatState.messages = chatState.messages.filter(m => m.id !== id);
            renderChat();
            try {
                await fetch(`${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?code=eq.${encodeURIComponent(CHAT_CODE_PREFIX + id)}`, {
                    method: 'DELETE', headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' }
                });
            } catch (_) {}
            chatFetch();
        }

        function startChatPolling() {
            const tick = () => {
                if (document.hidden) return;
                chatFetch();
            };
            setInterval(() => { if (chatState.open) tick(); }, 7000);
            setInterval(() => { if (!chatState.open) tick(); }, 45000);
            setTimeout(tick, 1500);
        }
