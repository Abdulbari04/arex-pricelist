        // =====================================================================
        // 1. إعدادات الربط السحابي مع Supabase (متوافقة مع مفتاح sb_publishable)
        // =====================================================================
        const SUPABASE_URL = 'https://elvnmorzifhsonjqqopl.supabase.co';
        const SUPABASE_KEY = 'sb_publishable_hYUH9prwqZQQzobmDj9jUw_C6TkADSL';
        const SUPABASE_TABLE = 'custom_products';
        const SYS_SYNC_CATEGORY = '__sys_sync__';
        const SYS_PREFIX = {
            USER: 'SYS_USR_',
            PERSONAL_QUOTE: 'SYS_PQ_',
            PUBLIC_QUOTE: 'SYS_PUBQ_',
            CUSTOM_CATALOG: 'SYS_CAT_'
        };
