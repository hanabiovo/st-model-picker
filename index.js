(() => {
    'use strict';

    const EXT_KEY = 'st_model_picker';
    const STORAGE_BACKUP_KEY = 'st_model_picker_backup_v1';
    const PAGE_SIZE = 120;
    const EMPTY_URL_KEY = '__no_url__';
    const LONG_PRESS_MS = 450;
    const SEARCH_PLACEHOLDER = '输入模型 ID 或关键词实时搜索（空格分隔多词）';

    const GROUP_MODES = [
        { key: 'model', label: '模型', title: '按现役主流模型系列归类（不区分版本号，长按子标签可固定到最前）' },
        { key: 'prefix', label: '前缀', title: '按模型名前缀分组（如 [前缀] / 厂商/，长按子标签可固定到最前）' },
        { key: 'vendor', label: '厂商', title: '按模型厂商/渠道分组（Claude / Gemini / GPT / DeepSeek 等，长按子标签可固定到最前）' },
        { key: 'billing', label: '计费', title: '按计费方式分组（优先读取中转站原生参数与模型备注，回退模型名识别）' },
    ];

    const VENDOR_SVGS = {
        gemini: '<svg class="smp_vlogo smp_vlogo_gemini" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12c-6.1.7-9.8 4.4-10.5 10.5C11.3 16.4 7.6 12.7 1.5 12 7.6 11.3 11.3 7.6 12 1.5Z"/></svg>',
        claude: '<svg class="smp_vlogo smp_vlogo_claude" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l1.4 6.1 5.1-3.6-2.9 5.5 6.2 1.1-5.8 2.4 4.1 4.8-5.9-2.2-.2 6.2-2-5.9-2 5.9-.2-6.2-5.9 2.2 4.1-4.8-5.8-2.4 6.2-1.1-2.9-5.5 5.1 3.6Z"/></svg>',
        openai: '<svg class="smp_vlogo smp_vlogo_openai" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3.2a4.4 4.4 0 0 1 4.1 2.9 4.4 4.4 0 0 1 3.9 6.6 4.4 4.4 0 0 1-2.2 6.4 4.4 4.4 0 0 1-5.8 1.7 4.4 4.4 0 0 1-4.1-2.9 4.4 4.4 0 0 1-3.9-6.6 4.4 4.4 0 0 1 2.2-6.4A4.4 4.4 0 0 1 12 3.2Z"/><circle cx="12" cy="12" r="2.3" fill="currentColor"/></svg>',
        deepseek: '<svg class="smp_vlogo smp_vlogo_deepseek" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 12.2c-1.1-.4-2.2-.2-3 .5-.8-2.9-3.6-5-7-5-4.3 0-7.7 3.1-7.7 6.8 0 1.4.5 2.7 1.3 3.8 1.5 1.1 3.7 1.7 6.2 1.7 4.2 0 7.1-1.9 8-4.7 1 .2 2-.2 2.7-1 .2-.3.1-.8-.5-1.1v-1ZM9.2 13.6a1.1 1.1 0 1 1 0-2.2 1.1 1.1 0 0 1 0 2.2Z"/></svg>',
        grok: '<svg class="smp_vlogo smp_vlogo_grok" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.6 3h2.9l-7.2 8.2L22 21h-5.8l-4.5-5.8L6.5 21H3.6l7.7-8.8L4 3h6l4 5.3L18.6 3Z"/></svg>',
        qwen: '<svg class="smp_vlogo smp_vlogo_qwen" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7L12 2.2Zm0 4.2L7.2 9.1v5.8L12 17.6l4.8-2.7V9.1L12 6.4Z"/></svg>',
        kimi: '<svg class="smp_vlogo smp_vlogo_kimi" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.8 3.4a8.8 8.8 0 1 0 4.8 15.1 7.2 7.2 0 1 1-4.8-15.1Z"/></svg>',
        glm: '<svg class="smp_vlogo smp_vlogo_glm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.5" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="15" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
        llama: '<svg class="smp_vlogo smp_vlogo_llama" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" d="M7.5 16.5c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5c2.2 0 3.7 1.9 4.5 4.5.8 2.6 2.3 4.5 4.5 4.5 2.5 0 4.5-2 4.5-4.5s-2-4.5-4.5-4.5c-2.2 0-3.7 1.9-4.5 4.5-.8 2.6-2.3 4.5-4.5 4.5Z"/></svg>',
        mistral: '<svg class="smp_vlogo smp_vlogo_mistral" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5h4v4H3V5Zm14 0h4v4h-4V5ZM3 10h8v4H3v-4Zm10 0h8v4h-8v-4ZM3 15h4v4H3v-4Zm7 0h4v4h-4v-4Zm7 0h4v4h-4v-4Z"/></svg>',
    };

    const DEFAULT_SETTINGS = {
        version: 3,
        activeTab: 'pinned',      // 'pinned' | 'all'
        groupMode: 'model',       // 'model' | 'prefix' | 'vendor' | 'billing'
        activeGroup: '__all__',
        hideNativeSelect: true,
        pinnedByUrl: {},          // Record<normalizedUrl, string[]>
        pinnedGroupsByMode: {},   // Record<groupMode, string[]>
        notesByUrl: {},           // Record<normalizedUrl, Record<modelId, string>>
        combos: [],               // Array<{ id, name, url, model, createdAt }>
    };

    const state = {
        settings: cloneDefaultSettings(),
        models: [],            // 当前 #model_custom_select 拉取到的模型 ID 列表
        modelMetaByUrl: {},    // Record<normalizedUrl, Record<modelId, object>>
        customSecrets: [],     // SillyTavern 原生 api_key_custom 密钥列表（仅元数据，无明文）
        currentUrl: '',        // 当前 #custom_api_url_text 的原始值
        currentModel: '',      // 当前 #custom_model_id 的值
        searchActive: false,   // 仅当用户在原生 #custom_model_id 手动输入时激活过滤
        query: '',
        isProgrammaticInput: false,
        originalDatalistId: null,
        originalPlaceholder: null,
        visibleLimit: PAGE_SIZE,
        presetsDrawerOpen: false,
        comboDraft: null,      // { mode: 'create' | 'edit', id?, name, url, model }
        noteDraft: null,       // { modelId, text }
        suppressClickUntil: 0,
        refreshing: false,
        refreshTimer: null,
        noticeTimer: null,
        drawerNoticeTimer: null,
        urlSyncTimer: null,
        mounted: false,
        observer: null,
        chatObserver: null,
        chatPatchRaf: null,
        badgePopoverTimer: null,
    };

    /** @type {Record<string, HTMLElement | null>} */
    const dom = {};

    function cloneDefaultSettings() {
        return {
            version: DEFAULT_SETTINGS.version,
            activeTab: DEFAULT_SETTINGS.activeTab,
            groupMode: DEFAULT_SETTINGS.groupMode,
            activeGroup: DEFAULT_SETTINGS.activeGroup,
            hideNativeSelect: DEFAULT_SETTINGS.hideNativeSelect,
            pinnedByUrl: {},
            pinnedGroupsByMode: {},
            notesByUrl: {},
            combos: [],
        };
    }

    function getContext() {
        return window.SillyTavern?.getContext?.() ?? null;
    }

    function normalizeUrl(raw) {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed) return EMPTY_URL_KEY;
        try {
            const parsed = new URL(trimmed);
            const path = parsed.pathname.replace(/\/+$/, '');
            return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${path}${parsed.search}`;
        } catch {
            return trimmed.replace(/\/+$/, '').toLowerCase();
        }
    }

    function formatUrlShort(raw) {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed === EMPTY_URL_KEY) return '未填写中转站地址';
        try {
            const parsed = new URL(trimmed);
            const path = parsed.pathname.replace(/\/+$/, '');
            return `${parsed.host}${path || ''}`;
        } catch {
            return trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
        }
    }

    function getUrlHostLabel(raw) {
        const trimmed = String(raw ?? '').trim();
        if (!trimmed || trimmed === EMPTY_URL_KEY) return '未命名中转站';
        try {
            return new URL(trimmed).host;
        } catch {
            return trimmed.replace(/^https?:\/\//i, '').split('/')[0] || '中转站';
        }
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function parseQueryTokens(query) {
        return String(query ?? '')
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);
    }

    function matchesTokens(text, tokens) {
        if (!tokens.length) return true;
        const lower = String(text ?? '').toLowerCase();
        return tokens.every(tok => lower.includes(tok));
    }

    function highlightText(text, tokens) {
        const raw = String(text ?? '');
        if (!tokens.length) return escapeHtml(raw);

        const lower = raw.toLowerCase();
        const ranges = [];
        for (const tok of tokens) {
            let start = 0;
            while (start < lower.length) {
                const idx = lower.indexOf(tok, start);
                if (idx === -1) break;
                ranges.push([idx, idx + tok.length]);
                start = idx + tok.length;
            }
        }
        if (!ranges.length) return escapeHtml(raw);

        ranges.sort((a, b) => a[0] - b[0]);
        const merged = [ranges[0]];
        for (let i = 1; i < ranges.length; i++) {
            const prev = merged[merged.length - 1];
            if (ranges[i][0] <= prev[1]) {
                prev[1] = Math.max(prev[1], ranges[i][1]);
            } else {
                merged.push(ranges[i]);
            }
        }

        let out = '';
        let cursor = 0;
        for (const [s, e] of merged) {
            if (s > cursor) out += escapeHtml(raw.slice(cursor, s));
            out += `<mark class="smp_hl">${escapeHtml(raw.slice(s, e))}</mark>`;
            cursor = e;
        }
        if (cursor < raw.length) out += escapeHtml(raw.slice(cursor));
        return out;
    }

    function sanitizeSettings(raw) {
        const base = cloneDefaultSettings();
        if (!raw || typeof raw !== 'object') return base;

        if (raw.activeTab === 'pinned' || raw.activeTab === 'all') {
            base.activeTab = raw.activeTab;
        }
        if (GROUP_MODES.some(m => m.key === raw.groupMode)) {
            base.groupMode = raw.groupMode;
        }
        if (typeof raw.activeGroup === 'string' && raw.activeGroup) {
            base.activeGroup = raw.activeGroup;
        }
        if (typeof raw.hideNativeSelect === 'boolean') {
            base.hideNativeSelect = raw.hideNativeSelect;
        }
        if (raw.pinnedByUrl && typeof raw.pinnedByUrl === 'object') {
            for (const [k, v] of Object.entries(raw.pinnedByUrl)) {
                if (Array.isArray(v)) {
                    const deduped = [];
                    const seen = new Set();
                    for (const item of v) {
                        const id = String(item ?? '').trim();
                        if (id && !seen.has(id)) {
                            seen.add(id);
                            deduped.push(id);
                        }
                    }
                    if (deduped.length) base.pinnedByUrl[k] = deduped;
                }
            }
        }
        if (raw.pinnedGroupsByMode && typeof raw.pinnedGroupsByMode === 'object') {
            for (const [modeKey, arr] of Object.entries(raw.pinnedGroupsByMode)) {
                if (GROUP_MODES.some(m => m.key === modeKey) && Array.isArray(arr)) {
                    const deduped = [];
                    const seen = new Set();
                    for (const item of arr) {
                        const g = String(item ?? '').trim();
                        if (g && !seen.has(g)) {
                            seen.add(g);
                            deduped.push(g);
                        }
                    }
                    if (deduped.length) base.pinnedGroupsByMode[modeKey] = deduped;
                }
            }
        }
        if (raw.notesByUrl && typeof raw.notesByUrl === 'object') {
            for (const [urlKey, map] of Object.entries(raw.notesByUrl)) {
                if (map && typeof map === 'object') {
                    const cleaned = {};
                    for (const [mId, note] of Object.entries(map)) {
                        const text = String(note ?? '').trim();
                        if (mId && text) cleaned[mId] = text;
                    }
                    if (Object.keys(cleaned).length) base.notesByUrl[urlKey] = cleaned;
                }
            }
        }
        if (Array.isArray(raw.combos)) {
            base.combos = raw.combos
                .filter(c => c && typeof c === 'object' && String(c.model ?? '').trim())
                .map((c, i) => ({
                    id: String(c.id || `cmb_${Date.now()}_${i}`),
                    name: String(c.name || '').trim() || `${getUrlHostLabel(c.url)} · ${c.model}`,
                    url: String(c.url ?? '').trim(),
                    model: String(c.model ?? '').trim(),
                    secretId: String(c.secretId ?? '').trim(),
                    secretLabel: String(c.secretLabel ?? '').trim(),
                    createdAt: Number(c.createdAt) || Date.now(),
                }));
        }
        return base;
    }

    function loadSettings() {
        const ctx = getContext();
        const extRoot = ctx?.extensionSettings;
        if (extRoot && extRoot[EXT_KEY] && typeof extRoot[EXT_KEY] === 'object') {
            state.settings = sanitizeSettings(extRoot[EXT_KEY]);
            return;
        }

        try {
            const backup = localStorage.getItem(STORAGE_BACKUP_KEY);
            if (backup) {
                state.settings = sanitizeSettings(JSON.parse(backup));
                persistSettings();
                return;
            }
        } catch {
            // ignore storage errors
        }

        state.settings = cloneDefaultSettings();
    }

    function persistSettings() {
        const ctx = getContext();
        if (ctx?.extensionSettings) {
            ctx.extensionSettings[EXT_KEY] = state.settings;
            ctx.saveSettingsDebounced?.();
        }
        try {
            localStorage.setItem(STORAGE_BACKUP_KEY, JSON.stringify(state.settings));
        } catch {
            // ignore quota errors
        }
    }

    function getCurrentUrlKey() {
        return normalizeUrl(state.currentUrl);
    }

    function getPinnedList(urlKey = getCurrentUrlKey()) {
        const list = state.settings.pinnedByUrl[urlKey];
        return Array.isArray(list) ? list : [];
    }

    function getModelNote(modelId, urlKey = getCurrentUrlKey()) {
        return state.settings.notesByUrl[urlKey]?.[modelId] || '';
    }

    function setModelNote(modelId, noteText, urlKey = getCurrentUrlKey()) {
        const id = String(modelId ?? '').trim();
        if (!id) return;
        const text = String(noteText ?? '').trim();
        if (!state.settings.notesByUrl[urlKey] || typeof state.settings.notesByUrl[urlKey] !== 'object') {
            state.settings.notesByUrl[urlKey] = {};
        }
        if (text) {
            state.settings.notesByUrl[urlKey][id] = text;
            showNotice(`已保存备注：${id}`);
        } else {
            delete state.settings.notesByUrl[urlKey][id];
            if (!Object.keys(state.settings.notesByUrl[urlKey]).length) {
                delete state.settings.notesByUrl[urlKey];
            }
            showNotice(`已清除备注：${id}`);
        }
        persistSettings();
        renderAll();
    }

    function getModelMeta(modelId, urlKey = getCurrentUrlKey()) {
        return state.modelMetaByUrl[urlKey]?.[modelId] || null;
    }

    /* ---------------- SillyTavern 原生 Secrets API（安全绑定与切换 api_key_custom） ---------------- */

    function getStRequestHeaders(options) {
        const ctx = getContext();
        if (typeof ctx?.getRequestHeaders === 'function') {
            return ctx.getRequestHeaders(options);
        }
        return options?.omitContentType ? {} : { 'Content-Type': 'application/json' };
    }

    async function fetchCustomSecrets() {
        try {
            const resp = await fetch('/api/secrets/read', {
                method: 'POST',
                headers: getStRequestHeaders({ omitContentType: true }),
            });
            if (!resp.ok) return state.customSecrets;
            const data = await resp.json();
            const list = Array.isArray(data?.api_key_custom) ? data.api_key_custom : [];
            state.customSecrets = list.map(s => ({
                id: String(s.id ?? ''),
                label: String(s.label ?? ''),
                value: String(s.value ?? ''),
                active: Boolean(s.active),
            })).filter(s => s.id);
            updateCustomKeyPlaceholder();
            return state.customSecrets;
        } catch {
            return state.customSecrets;
        }
    }

    function getActiveCustomSecret() {
        return state.customSecrets.find(s => s.active) || null;
    }

    function formatSecretOptionText(sec) {
        if (!sec) return '';
        if (sec.label && sec.value) return `${sec.label} (${sec.value})`;
        return sec.label || sec.value || sec.id;
    }

    function updateCustomKeyPlaceholder() {
        const inputEl = document.getElementById('api_key_custom');
        if (!inputEl) return;
        const active = getActiveCustomSecret();
        const viewSecretsEl = document.getElementById('viewSecrets');
        const savedText = viewSecretsEl?.getAttribute('key_saved_text') || '密钥已保存';
        const missingText = viewSecretsEl?.getAttribute('missing_key_text') || '未保存密钥';
        if (active) {
            const label = active.label || active.value;
            inputEl.setAttribute('placeholder', label ? `${savedText} (${label})` : savedText);
        } else if (state.customSecrets.length === 0) {
            inputEl.setAttribute('placeholder', missingText);
        }
    }

    async function writeCustomSecret(rawKey, label) {
        const val = String(rawKey ?? '').trim();
        if (!val) return null;
        try {
            const resp = await fetch('/api/secrets/write', {
                method: 'POST',
                headers: getStRequestHeaders(),
                body: JSON.stringify({
                    key: 'api_key_custom',
                    value: val,
                    label: String(label ?? '').trim() || undefined,
                }),
            });
            if (!resp.ok) return null;
            const data = await resp.json();
            const keyInput = document.getElementById('api_key_custom');
            if (keyInput) keyInput.value = '';
            await fetchCustomSecrets();
            const id = String(data?.id ?? '');
            const matched = state.customSecrets.find(s => s.id === id);
            return {
                id,
                label: matched ? formatSecretOptionText(matched) : (label || ''),
            };
        } catch {
            return null;
        }
    }

    async function rotateCustomSecret(secretId) {
        const id = String(secretId ?? '').trim();
        if (!id) return { ok: false, missing: false };
        try {
            await fetchCustomSecrets();
            const exists = state.customSecrets.some(s => s.id === id);
            if (!exists) return { ok: false, missing: true };

            // 清空输入框里可能残留的未提交明文 Key，避免覆盖切换后的密钥
            const keyInput = document.getElementById('api_key_custom');
            if (keyInput && keyInput.value) {
                keyInput.value = '';
                keyInput.dispatchEvent(new Event('input', { bubbles: true }));
            }

            const resp = await fetch('/api/secrets/rotate', {
                method: 'POST',
                headers: getStRequestHeaders(),
                body: JSON.stringify({ key: 'api_key_custom', id }),
            });
            if (!resp.ok) return { ok: false, missing: false };
            await fetchCustomSecrets();
            return { ok: true, missing: false };
        } catch {
            return { ok: false, missing: false };
        }
    }

    /* ---------------- 旁路采集 /api/backends/chat-completions/status 原生模型元数据 ---------------- */

    function installFetchSniffer() {
        if (window.__smpFetchSnifferInstalled || typeof window.fetch !== 'function') return;
        window.__smpFetchSnifferInstalled = true;
        const origFetch = window.fetch.bind(window);

        window.fetch = async function (...args) {
            const response = await origFetch(...args);
            try {
                const req = args[0];
                const url = typeof req === 'string' ? req : (req?.url || '');
                if (url.includes('/api/backends/chat-completions/status') && response.ok) {
                    const cloned = response.clone();
                    cloned.json().then((payload) => {
                        if (!payload || !Array.isArray(payload.data)) return;
                        const urlEl = document.getElementById('custom_api_url_text');
                        const urlKey = normalizeUrl(urlEl?.value ?? state.currentUrl);
                        const map = {};
                        for (const item of payload.data) {
                            if (item && typeof item === 'object' && item.id) {
                                map[String(item.id)] = item;
                            }
                        }
                        state.modelMetaByUrl[urlKey] = map;
                        if (state.mounted) renderAll();
                    }).catch(() => {});
                }
            } catch {
                // ignore sniffer errors
            }
            return response;
        };
    }

    /* ---------------- 自动分类逻辑（前缀 / 厂商渠道 / 计费方式） ---------------- */

    function classifyByPrefix(modelId) {
        const id = String(modelId ?? '').trim();

        // 1. 方括号/中文括号前缀，如 [太子]xxx / 【官转】xxx
        const bracketMatch = id.match(/^[\[【(（]([^\]】)）]{1,18})[\]】)）]/);
        if (bracketMatch) {
            return bracketMatch[1].trim();
        }

        // 2. 斜杠命名空间，如 anthropic/claude-3.7 / google/gemini-2.5
        const slashIdx = id.indexOf('/');
        if (slashIdx > 0 && slashIdx <= 24) {
            return id.slice(0, slashIdx).trim();
        }

        // 3. 冒号前缀，如 custom:xxx
        const colonIdx = id.indexOf(':');
        if (colonIdx > 0 && colonIdx <= 18) {
            return id.slice(0, colonIdx).trim();
        }

        // 4. 连字符/下划线首段，如 gpt-4o -> gpt, gemini-2.5 -> gemini
        const segMatch = id.match(/^([a-zA-Z0-9\u4e00-\u9fa5]{2,16})[-_.]/);
        if (segMatch) {
            return segMatch[1].toLowerCase();
        }

        return '其他';
    }

    function classifyByVendor(modelId, meta) {
        const idLower = String(modelId ?? '').toLowerCase();
        const owned = String(meta?.owned_by || meta?.provider || meta?.vendor || '').toLowerCase();
        const combined = `${idLower} ${owned}`;

        if (/claude|anthropic/.test(combined)) return 'Claude';
        if (/gemini|imagen|veo|palm|gemma|google|vertex/.test(combined)) return 'Gemini';
        if (/\bgpt\b|gpt-|chatgpt|\bo[134]\b|\bo[134]-|openai|dall-e|whisper|tts-|text-embedding/.test(combined)) return 'GPT / OpenAI';
        if (/deepseek/.test(combined)) return 'DeepSeek';
        if (/grok|xai|x-ai/.test(combined)) return 'Grok';
        if (/qwen|qwq|tongyi|alibaba/.test(combined)) return 'Qwen';
        if (/llama|meta-llama/.test(combined)) return 'Llama';
        if (/mistral|mixtral|codestral|pixtral/.test(combined)) return 'Mistral';
        if (/glm|chatglm|zhipu/.test(combined)) return 'GLM';
        if (/kimi|moonshot/.test(combined)) return 'Kimi';
        if (/doubao|volc|bytedance|skylark/.test(combined)) return '豆包';
        if (/minimax|abab/.test(combined)) return 'MiniMax';
        if (/yi-|01-ai/.test(combined)) return 'Yi';
        if (/command|cohere/.test(combined)) return 'Cohere';

        if (owned && !['custom', 'system', 'openai-compatible', 'one-api', 'new-api', 'unknown', 'default'].includes(owned)) {
            return owned;
        }
        return '其他';
    }

    function stripModelDecorators(modelId) {
        let s = String(modelId ?? '').trim();
        // 去掉中转站常见的方括号/中文括号/圆括号标签（前后都可能出现）
        s = s.replace(/[\[【(（][^\]】)）]{1,24}[\]】)）]/g, ' ');
        // 若有斜杠命名空间，保留后半段核心模型名（同时保留整体用于兜底）
        if (s.includes('/')) {
            const parts = s.split('/').filter(Boolean);
            s = parts[parts.length - 1] || s;
        }
        return s.toLowerCase().replace(/\s+/g, ' ').trim();
    }

    function classifyByModelFamily(modelId, meta) {
        const core = stripModelDecorators(modelId);
        const rawLower = String(modelId ?? '').toLowerCase();
        const owned = String(meta?.owned_by || meta?.provider || meta?.vendor || '').toLowerCase();
        const combined = `${core} ${rawLower} ${owned}`;

        // 先识别明显的非文本对话/多模态工具模型，避免混在聊天模型里
        if (/(?:^|[-_/\s])(dall-e|dalle|imagen|veo|sora|flux|midjourney|mj|sdxl|stable-diffusion|whisper|tts|text-embedding|embedding|bge-|rerank|moderation|suno|kling|runway|luma)(?:$|[-_/\s\d])/i.test(core)) {
            return '多模态 / 工具';
        }

        // Claude 系列（按档位归类，不区分版本号）
        if (/claude|anthropic|\b(opus|sonnet|haiku)\b/.test(combined)) {
            if (/opus/.test(core) || /opus/.test(rawLower)) return 'Claude Opus';
            if (/sonnet/.test(core) || /sonnet/.test(rawLower)) return 'Claude Sonnet';
            if (/haiku/.test(core) || /haiku/.test(rawLower)) return 'Claude Haiku';
            return 'Claude';
        }

        // Gemini 系列（区分 Pro / Flash / Ultra 及 4 代元素代号如 Argon / Carbon / Neon 等，不区分版本号）
        if (/gemini|gemma/.test(combined)) {
            if (/gemma/.test(core)) return 'Gemma';
            if (/flash/.test(core) || /flash/.test(rawLower)) return 'Gemini Flash';
            if (/\bpro\b|-pro\b|_pro\b/.test(core) || /gemini.*pro/.test(rawLower)) return 'Gemini Pro';
            if (/\bultra\b|-ultra\b|_ultra\b/.test(core)) return 'Gemini Ultra';

            // 识别 Gemini 代号档位（如 gemini-4-argon / gemini-4-carbon / gemini-4-neon 等）
            const codenameIgnore = new Set([
                'exp', 'experimental', 'preview', 'latest', 'stable', 'beta', 'alpha',
                'thinking', 'think', 'vision', 'audio', 'live', 'lite', 'mini', 'nano',
                'max', 'free', 'vip', 'chat', 'search', 'grounding', 'nothinking', 'high', 'medium', 'low',
            ]);
            const codeMatch = core.match(/gemini(?:[-_\s]+\d+(?:\.\d+)?)?[-_\s]+([a-z]{3,14})(?:$|[-_\s\d])/);
            if (codeMatch && !codenameIgnore.has(codeMatch[1])) {
                const tier = codeMatch[1].charAt(0).toUpperCase() + codeMatch[1].slice(1);
                return `Gemini ${tier}`;
            }
            return 'Gemini';
        }

        // OpenAI 推理 o 系列 & GPT 系列（不区分版本号）
        if (/(?:^|[-_/\s])o[134](?:$|[-_/\s.])/.test(core) && !/gpt/.test(core)) {
            return 'OpenAI o系列';
        }
        if (/codex/.test(core)) {
            return 'Codex';
        }
        if (/\bgpt\b|gpt-|chatgpt/.test(combined)) {
            return 'GPT';
        }

        // DeepSeek 系列（区分推理 R1 与对话 V 系列，不区分小版本）
        if (/deepseek/.test(combined)) {
            if (/\br1\b|r1-|reasoner/.test(core) || /deepseek.*(?:r1|reasoner)/.test(rawLower)) {
                return 'DeepSeek R1';
            }
            return 'DeepSeek';
        }

        // 其余现役主流模型（不区分版本号）
        if (/grok/.test(combined)) return 'Grok';
        if (/qwen|qwq|qvq/.test(combined)) return 'Qwen';
        if (/kimi|moonshot/.test(combined)) return 'Kimi';
        if (/glm|chatglm/.test(combined)) return 'GLM';
        if (/doubao|skylark/.test(combined)) return '豆包';
        if (/minimax|abab/.test(combined)) return 'MiniMax';
        if (/llama/.test(combined)) return 'Llama';
        if (/mistral|mixtral|codestral|pixtral|magistral/.test(combined)) return 'Mistral';
        if (/command/.test(core) || /cohere/.test(owned)) return 'Command';
        if (/(?:^|[-_/\s])yi[-_\s]|01-ai/.test(combined)) return 'Yi';
        if (/step-/.test(core) || /stepfun/.test(combined)) return '阶跃星辰';
        if (/hunyuan/.test(combined)) return '混元';
        if (/ernie/.test(combined)) return '文心';
        if (/sonar|perplexity/.test(combined)) return 'Perplexity';

        return '其他';
    }

    function classifyByBilling(modelId, meta) {
        // 1. 优先识别中转站原生参数（New API / One API / One Hub 等）
        if (meta && typeof meta === 'object') {
            const qt = meta.quota_type ?? meta.billing_type ?? meta.charge_type ?? meta.pricing_type;
            if (qt === 1 || qt === '1' || /per[_-]?call|fixed|times|count|按次/i.test(String(qt ?? ''))) {
                return '按次';
            }
            if (qt === 0 || qt === '0' || /token|usage|ratio|按量/i.test(String(qt ?? ''))) {
                return '按量';
            }
            if (typeof meta.model_price === 'number' && meta.model_price > 0) {
                return '按次';
            }
            if (typeof meta.model_ratio === 'number' && meta.model_ratio > 0) {
                return '按量';
            }
            if (meta.pricing && typeof meta.pricing === 'object') {
                const p = meta.pricing;
                if (Number(p.request) > 0 && !(Number(p.prompt) > 0 || Number(p.completion) > 0)) {
                    return '按次';
                }
                if (Number(p.prompt) === 0 && Number(p.completion) === 0 && !(Number(p.request) > 0)) {
                    return '免费';
                }
                if (Number(p.prompt) > 0 || Number(p.completion) > 0) {
                    return '按量';
                }
            }
            if (Array.isArray(meta.tags)) {
                const tagStr = meta.tags.join(' ');
                if (/按次|计次|次卡/i.test(tagStr)) return '按次';
                if (/按量|token/i.test(tagStr)) return '按量';
                if (/免费|公益|free/i.test(tagStr)) return '免费';
            }
        }

        // 2. 结合用户自建备注与模型名关键词识别
        const note = getModelNote(modelId);
        const text = `${String(modelId ?? '')} ${note}`;
        if (/按次|计次|次卡|包次|\/次|每次|per[-_]?call|\[次\]|\(次\)|【次】|-次$/i.test(text)) return '按次';
        if (/按量|计token|per[-_]?token|\[量\]|\(量\)|【量】/i.test(text)) return '按量';
        if (/公益|免费|:free\b|\bfree\b/i.test(text)) return '免费 / 公益';

        return '未标注';
    }

    function getModelGroupKey(modelId, mode) {
        const meta = getModelMeta(modelId);
        if (mode === 'model') return classifyByModelFamily(modelId, meta);
        if (mode === 'vendor') return classifyByVendor(modelId, meta);
        if (mode === 'billing') return classifyByBilling(modelId, meta);
        return classifyByPrefix(modelId);
    }

    function getPinnedGroups(mode = state.settings.groupMode) {
        const list = state.settings.pinnedGroupsByMode?.[mode];
        return Array.isArray(list) ? list : [];
    }

    function togglePinGroup(groupKey, mode = state.settings.groupMode) {
        const key = String(groupKey ?? '').trim();
        if (!key) return;
        const list = [...getPinnedGroups(mode)];
        const idx = list.indexOf(key);

        if (idx >= 0) {
            list.splice(idx, 1);
            showNotice(`已取消固定分组：${key}`);
        } else {
            list.push(key);
            showNotice(`已固定分组到前排：${key}`);
        }

        if (list.length) {
            state.settings.pinnedGroupsByMode[mode] = list;
        } else {
            delete state.settings.pinnedGroupsByMode[mode];
        }
        persistSettings();
        renderAll();
    }

    function formatGroupDisplay(groupKey, mode) {
        const key = String(groupKey ?? '');
        if (mode !== 'model' && mode !== 'vendor') {
            return { logo: '', text: key };
        }

        if (key === 'Gemini') return { logo: VENDOR_SVGS.gemini, text: 'Gemini' };
        if (key.startsWith('Gemini ')) return { logo: VENDOR_SVGS.gemini, text: key.slice(7) };
        if (key === 'Gemma') return { logo: VENDOR_SVGS.gemini, text: 'Gemma' };

        if (key === 'Claude') return { logo: VENDOR_SVGS.claude, text: 'Claude' };
        if (key.startsWith('Claude ')) return { logo: VENDOR_SVGS.claude, text: key.slice(7) };

        if (key === 'GPT' || key === 'GPT / OpenAI') return { logo: VENDOR_SVGS.openai, text: 'GPT' };
        if (key === 'OpenAI o系列') return { logo: VENDOR_SVGS.openai, text: 'o系列' };
        if (key === 'Codex') return { logo: VENDOR_SVGS.openai, text: 'Codex' };

        if (key === 'DeepSeek') return { logo: VENDOR_SVGS.deepseek, text: 'DeepSeek' };
        if (key.startsWith('DeepSeek ')) return { logo: VENDOR_SVGS.deepseek, text: key.slice(9) };

        if (key === 'Grok') return { logo: VENDOR_SVGS.grok, text: 'Grok' };
        if (key === 'Qwen') return { logo: VENDOR_SVGS.qwen, text: 'Qwen' };
        if (key === 'Kimi') return { logo: VENDOR_SVGS.kimi, text: 'Kimi' };
        if (key === 'GLM') return { logo: VENDOR_SVGS.glm, text: 'GLM' };
        if (key === 'Llama') return { logo: VENDOR_SVGS.llama, text: 'Llama' };
        if (key === 'Mistral') return { logo: VENDOR_SVGS.mistral, text: 'Mistral' };

        return { logo: '', text: key };
    }

    function getCompactBadgeForModel(modelId) {
        const raw = String(modelId ?? '').trim();
        if (!raw) return null;
        const groupKey = classifyByModelFamily(raw, null);
        const disp = formatGroupDisplay(groupKey, 'model');

        if (groupKey !== '其他' && groupKey !== '多模态 / 工具') {
            return { logo: disp.logo, text: disp.text };
        }

        // 未命中主流家族时，展示剥离中转站装饰后的短名，避免显示“其他”
        const clean = stripModelDecorators(raw) || raw;
        const shortText = clean.length > 18 ? `${clean.slice(0, 17)}…` : clean;
        return { logo: '', text: shortText };
    }

    function showMessageModelPopover(anchorEl, fullModel, apiName) {
        let pop = document.getElementById('smp_mes_popover');
        if (!pop) {
            pop = document.createElement('div');
            pop.id = 'smp_mes_popover';
            pop.className = 'smp_mes_popover smp_hidden';
            document.body.appendChild(pop);
        }

        clearTimeout(state.badgePopoverTimer);
        pop.textContent = fullModel || apiName || '';
        pop.classList.remove('smp_hidden');

        const rect = anchorEl.getBoundingClientRect();
        const popRect = pop.getBoundingClientRect();
        let left = rect.left + rect.width / 2 - popRect.width / 2;
        left = Math.max(8, Math.min(left, window.innerWidth - popRect.width - 8));
        let top = rect.top - popRect.height - 6;
        if (top < 8) top = rect.bottom + 6;

        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;

        state.badgePopoverTimer = setTimeout(() => {
            pop.classList.add('smp_hidden');
        }, 2600);
    }

    function patchMessageElementIcon(mesEl, chatList) {
        if (!mesEl) return;
        const mesIdStr = mesEl.getAttribute('mesid');
        if (mesIdStr === null) return;
        const mesData = Array.isArray(chatList) ? chatList[Number(mesIdStr)] : null;
        const extra = mesData?.extra;
        if (!extra || extra.api !== 'custom' || !extra.model) return;

        const modelId = String(extra.model).trim();
        const badgeInfo = getCompactBadgeForModel(modelId);
        if (!badgeInfo) return;

        // 1) 替换时间戳旁的问号为「厂商 Logo + 精简型号名」
        const tsIcon = mesEl.querySelector('.timestamp-icon');
        if (tsIcon && tsIcon.getAttribute('data-smp-model') !== modelId) {
            const badge = document.createElement('span');
            badge.className = 'smp_mes_badge timestamp-icon';
            badge.setAttribute('data-smp-badge', '1');
            badge.setAttribute('data-smp-model', modelId);
            badge.title = `custom - ${modelId}（点击查看完整模型名）`;
            badge.innerHTML = `${badgeInfo.logo}<span class="smp_mes_badge_text">${escapeHtml(badgeInfo.text)}</span>`;
            tsIcon.replaceWith(badge);
        }

        // 2) 替换思考折叠栏前的问号为纯厂商小 Logo（若有）
        const thinkIcon = mesEl.querySelector('.thinking-icon');
        if (thinkIcon && badgeInfo.logo && thinkIcon.getAttribute('data-smp-model') !== modelId) {
            const mini = document.createElement('span');
            mini.className = 'smp_mes_think_icon thinking-icon';
            mini.setAttribute('data-smp-badge', '1');
            mini.setAttribute('data-smp-model', modelId);
            mini.title = `custom - ${modelId}`;
            mini.innerHTML = badgeInfo.logo;
            thinkIcon.replaceWith(mini);
        }
    }

    function patchAllChatIcons() {
        const chatEl = document.getElementById('chat');
        if (!chatEl) return;
        const ctx = getContext();
        const chatList = Array.isArray(ctx?.chat) ? ctx.chat : [];
        if (!chatList.length) return;

        const nodes = chatEl.querySelectorAll('.mes[mesid]');
        for (const mesEl of nodes) {
            patchMessageElementIcon(mesEl, chatList);
        }
    }

    function schedulePatchChatIcons() {
        if (state.chatPatchRaf) return;
        state.chatPatchRaf = requestAnimationFrame(() => {
            state.chatPatchRaf = null;
            patchAllChatIcons();
        });
    }

    function bindChatIconPatcher() {
        const chatEl = document.getElementById('chat');
        if (!chatEl || state.chatObserver) return;

        state.chatObserver = new MutationObserver(() => {
            schedulePatchChatIcons();
        });
        state.chatObserver.observe(chatEl, { childList: true, subtree: true });

        chatEl.addEventListener('click', (e) => {
            const badge = e.target.closest('.smp_mes_badge[data-smp-model]');
            if (!badge) return;
            e.stopPropagation();
            showMessageModelPopover(badge, badge.getAttribute('data-smp-model'), 'custom');
        });

        document.addEventListener('pointerdown', (e) => {
            const pop = document.getElementById('smp_mes_popover');
            if (!pop || pop.classList.contains('smp_hidden')) return;
            if (!e.target.closest('.smp_mes_badge') && !e.target.closest('#smp_mes_popover')) {
                pop.classList.add('smp_hidden');
            }
        });

        const ctx = getContext();
        const eventSource = ctx?.eventSource;
        const eventTypes = ctx?.event_types || ctx?.eventTypes;
        if (eventSource && eventTypes) {
            const chatEvents = [
                eventTypes.CHAT_CHANGED,
                eventTypes.MESSAGE_RECEIVED,
                eventTypes.MESSAGE_UPDATED,
                eventTypes.MESSAGE_SWIPED,
                eventTypes.CHARACTER_MESSAGE_RENDERED,
                eventTypes.MORE_MESSAGES_LOADED,
            ].filter(Boolean);

            for (const evt of chatEvents) {
                eventSource.on(evt, () => {
                    setTimeout(schedulePatchChatIcons, 80);
                });
            }
        }

        schedulePatchChatIcons();
    }

    function buildGroups(models, mode) {
        const countMap = new Map();
        for (const id of models) {
            const key = getModelGroupKey(id, mode);
            countMap.set(key, (countMap.get(key) || 0) + 1);
        }

        const pinnedOrder = getPinnedGroups(mode);
        const pinnedIndexMap = new Map(pinnedOrder.map((k, i) => [k, i]));

        const groups = Array.from(countMap.entries()).map(([key, count]) => ({
            key,
            count,
            pinned: pinnedIndexMap.has(key),
            pinRank: pinnedIndexMap.has(key) ? pinnedIndexMap.get(key) : Infinity,
        }));
        const tailKeys = new Set(['多模态 / 工具', '其他', '未标注']);

        groups.sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            if (a.pinned && b.pinned) return a.pinRank - b.pinRank;
            const aTail = tailKeys.has(a.key) ? 1 : 0;
            const bTail = tailKeys.has(b.key) ? 1 : 0;
            if (aTail !== bTail) return aTail - bTail;
            if (b.count !== a.count) return b.count - a.count;
            return a.key.localeCompare(b.key);
        });
        return groups;
    }

    /* ---------------- 数据操作 ---------------- */

    function clearSearchFilter() {
        state.searchActive = false;
        state.query = '';
        state.visibleLimit = PAGE_SIZE;
    }

    function togglePin(modelId) {
        const id = String(modelId ?? '').trim();
        if (!id) return;
        const urlKey = getCurrentUrlKey();
        const list = [...getPinnedList(urlKey)];
        const idx = list.indexOf(id);

        if (idx >= 0) {
            list.splice(idx, 1);
            showNotice(`已取消星标：${id}`);
        } else {
            list.unshift(id);
            showNotice(`已星标置顶：${id}`);
        }

        if (list.length) {
            state.settings.pinnedByUrl[urlKey] = list;
        } else {
            delete state.settings.pinnedByUrl[urlKey];
        }
        persistSettings();
        renderAll();
    }

    function movePinned(modelId, delta) {
        const urlKey = getCurrentUrlKey();
        const list = [...getPinnedList(urlKey)];
        const idx = list.indexOf(modelId);
        const target = idx + delta;
        if (idx < 0 || target < 0 || target >= list.length) return;
        [list[idx], list[target]] = [list[target], list[idx]];
        state.settings.pinnedByUrl[urlKey] = list;
        persistSettings();
        renderAll();
    }

    function cycleGroupMode() {
        const idx = GROUP_MODES.findIndex(m => m.key === state.settings.groupMode);
        const next = GROUP_MODES[(idx + 1) % GROUP_MODES.length];
        state.settings.groupMode = next.key;
        state.settings.activeGroup = '__all__';
        state.visibleLimit = PAGE_SIZE;
        persistSettings();
        showNotice(`分类方式已切换：按${next.label}`);
        renderAll();
    }

    function openNoteDraft(modelId) {
        const id = String(modelId ?? '').trim();
        if (!id) return;
        state.noteDraft = {
            modelId: id,
            text: getModelNote(id),
        };
        renderNoteEditor();
        requestAnimationFrame(() => {
            const input = dom.noteEditor?.querySelector('#smp_note_input');
            input?.focus();
            input?.select();
        });
    }

    function closeNoteDraft() {
        state.noteDraft = null;
        renderNoteEditor();
    }

    function saveNoteFromDraft() {
        if (!state.noteDraft) return;
        const input = dom.noteEditor?.querySelector('#smp_note_input');
        const text = String(input?.value ?? '');
        const modelId = state.noteDraft.modelId;
        state.noteDraft = null;
        setModelNote(modelId, text);
    }

    async function saveComboFromDraft() {
        if (!state.comboDraft) return;
        const nameInput = dom.presetsDrawer?.querySelector('#smp_combo_name');
        const urlInput = dom.presetsDrawer?.querySelector('#smp_combo_url');
        const modelInput = dom.presetsDrawer?.querySelector('#smp_combo_model');
        const secretSelect = dom.presetsDrawer?.querySelector('#smp_combo_secret_select');
        const newKeyInput = dom.presetsDrawer?.querySelector('#smp_combo_new_key');

        const url = String(urlInput?.value ?? state.comboDraft.url ?? '').trim();
        const model = String(modelInput?.value ?? state.comboDraft.model ?? '').trim();
        const name = String(nameInput?.value ?? '').trim() || `${getUrlHostLabel(url)} · ${model}`;

        if (!model) {
            showDrawerNotice('请先填写或选择一个模型 ID');
            return;
        }

        let secretId = String(secretSelect?.value ?? state.comboDraft.secretId ?? '').trim();
        let secretLabel = '';

        // 如果表单里填了新 Key，或原生 #api_key_custom 输入框里有未保存的新 Key 且选择了“使用当前输入框新密钥”
        const typedNewKey = String(newKeyInput?.value ?? '').trim();
        const nativeKeyVal = String(document.getElementById('api_key_custom')?.value ?? '').trim();

        if (typedNewKey) {
            const written = await writeCustomSecret(typedNewKey, name);
            if (written?.id) {
                secretId = written.id;
                secretLabel = written.label;
            }
        } else if (secretId === '__native_input__' && nativeKeyVal) {
            const written = await writeCustomSecret(nativeKeyVal, name);
            if (written?.id) {
                secretId = written.id;
                secretLabel = written.label;
            } else {
                secretId = '';
            }
        } else if (secretId === '__native_input__') {
            secretId = '';
        }

        if (secretId && !secretLabel) {
            const found = state.customSecrets.find(s => s.id === secretId);
            secretLabel = found ? formatSecretOptionText(found) : (state.comboDraft.secretLabel || '');
        }

        if (state.comboDraft.mode === 'edit' && state.comboDraft.id) {
            const target = state.settings.combos.find(c => c.id === state.comboDraft.id);
            if (target) {
                target.name = name;
                target.url = url;
                target.model = model;
                target.secretId = secretId;
                target.secretLabel = secretLabel;
                showDrawerNotice(`已更新预设：${name}`);
            }
        } else {
            const normUrl = normalizeUrl(url);
            const existing = state.settings.combos.find(
                c => normalizeUrl(c.url) === normUrl && c.model === model
            );
            if (existing) {
                existing.name = name;
                existing.url = url;
                existing.secretId = secretId;
                existing.secretLabel = secretLabel;
                showDrawerNotice(`已更新同配置预设：${name}`);
            } else {
                state.settings.combos.unshift({
                    id: `cmb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    name,
                    url,
                    model,
                    secretId,
                    secretLabel,
                    createdAt: Date.now(),
                });
                showDrawerNotice(`已保存预设：${name}`);
            }
        }

        state.comboDraft = null;
        persistSettings();
        renderAll();
    }

    function deleteCombo(comboId) {
        const idx = state.settings.combos.findIndex(c => c.id === comboId);
        if (idx < 0) return;
        const [removed] = state.settings.combos.splice(idx, 1);
        persistSettings();
        showDrawerNotice(`已删除预设：${removed.name}`);
        renderAll();
    }

    function moveCombo(comboId, delta) {
        const idx = state.settings.combos.findIndex(c => c.id === comboId);
        const target = idx + delta;
        if (idx < 0 || target < 0 || target >= state.settings.combos.length) return;
        const arr = state.settings.combos;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        persistSettings();
        renderAll();
    }

    async function openComboDraft(options) {
        state.presetsDrawerOpen = true;
        await fetchCustomSecrets();

        const url = String(options.url ?? state.currentUrl ?? '').trim();
        const model = String(options.model ?? state.currentModel ?? '').trim();
        const defaultName = options.name || (model ? `${getUrlHostLabel(url)} · ${model}` : '');
        const nativeKeyVal = String(document.getElementById('api_key_custom')?.value ?? '').trim();
        const activeSecret = getActiveCustomSecret();

        let secretId = String(options.secretId ?? '').trim();
        if (!secretId && options.mode !== 'edit') {
            secretId = nativeKeyVal ? '__native_input__' : (activeSecret?.id || '');
        }

        state.comboDraft = {
            mode: options.mode || 'create',
            id: options.id || null,
            name: defaultName,
            url,
            model,
            secretId,
            secretLabel: String(options.secretLabel ?? '').trim(),
        };
        renderPresetsDrawer();
        requestAnimationFrame(() => {
            const input = dom.presetsDrawer?.querySelector('#smp_combo_name');
            input?.focus();
            input?.select();
        });
    }

    function closeComboDraft() {
        state.comboDraft = null;
        renderPresetsDrawer();
    }

    function triggerRefreshModels() {
        const stConnect = document.getElementById('api_button_openai');
        if (!stConnect) {
            showNotice('未找到酒馆 Connect 按钮');
            return;
        }
        setRefreshing(true);
        showNotice('正在拉取最新模型列表...');
        stConnect.click();
    }

    function setRefreshing(active) {
        state.refreshing = active;
        clearTimeout(state.refreshTimer);
        if (dom.refreshBtn) {
            dom.refreshBtn.classList.toggle('smp_spinning', active);
            dom.refreshBtn.disabled = active;
        }
        if (active) {
            state.refreshTimer = setTimeout(() => {
                setRefreshing(false);
            }, 12000);
        }
    }

    function applyModel(modelId) {
        const id = String(modelId ?? '').trim();
        if (!id) return;

        const $select = window.jQuery?.('#model_custom_select');
        const $input = window.jQuery?.('#custom_model_id');

        state.isProgrammaticInput = true;
        try {
            const hasOption = state.models.includes(id);
            if ($select?.length && hasOption) {
                $select.val(id).trigger('change');
            } else if ($input?.length) {
                $input.val(id).trigger('input').trigger('change');
                if ($select?.length) {
                    $select.val('');
                }
            } else {
                const inputEl = document.getElementById('custom_model_id');
                if (inputEl) {
                    inputEl.value = id;
                    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        } finally {
            state.isProgrammaticInput = false;
        }

        state.currentModel = id;
        clearSearchFilter();
        showNotice(`已切换模型：${id}`);
        renderAll();
    }

    async function applyCombo(combo) {
        if (!combo) return;
        const prevUrlKey = normalizeUrl(state.currentUrl);
        const nextUrlKey = normalizeUrl(combo.url);
        const urlChanged = prevUrlKey !== nextUrlKey;

        const $url = window.jQuery?.('#custom_api_url_text');
        const $model = window.jQuery?.('#custom_model_id');
        const $select = window.jQuery?.('#model_custom_select');

        let keySwitched = false;
        let keyMissing = false;
        if (combo.secretId) {
            const res = await rotateCustomSecret(combo.secretId);
            keySwitched = res.ok;
            keyMissing = res.missing;
        }

        state.isProgrammaticInput = true;
        try {
            if ($url?.length) {
                $url.val(combo.url).trigger('input').trigger('change');
            } else {
                const urlEl = document.getElementById('custom_api_url_text');
                if (urlEl) {
                    urlEl.value = combo.url;
                    urlEl.dispatchEvent(new Event('input', { bubbles: true }));
                    urlEl.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }

            state.currentUrl = combo.url;

            if (!urlChanged && $select?.length && state.models.includes(combo.model)) {
                $select.val(combo.model).trigger('change');
            } else if ($model?.length) {
                $model.val(combo.model).trigger('input').trigger('change');
            } else {
                const modelEl = document.getElementById('custom_model_id');
                if (modelEl) {
                    modelEl.value = combo.model;
                    modelEl.dispatchEvent(new Event('input', { bubbles: true }));
                    modelEl.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        } finally {
            state.isProgrammaticInput = false;
        }

        state.currentModel = combo.model;
        clearSearchFilter();
        renderAll();

        if (keyMissing) {
            showDrawerNotice(`已切换「${combo.name}」，但绑定的密钥已被删除，请点编辑重新绑定`);
        } else if (urlChanged || keySwitched) {
            const keyTip = keySwitched ? '（已同步密钥并自动刷新模型）' : '（未绑定密钥，如需切换 Key 请点编辑绑定）';
            showDrawerNotice(`已切换「${combo.name}」${keyTip}`, !keySwitched);
            if (keySwitched) {
                setTimeout(() => triggerRefreshModels(), 150);
            }
        } else {
            showDrawerNotice(`已切换「${combo.name}」`);
        }
    }

    function readModelsFromNativeSelect() {
        const selectEl = document.getElementById('model_custom_select');
        if (!selectEl) return [];
        const list = [];
        const seen = new Set();
        for (const opt of selectEl.options) {
            const val = String(opt.value ?? '').trim();
            if (val && !seen.has(val)) {
                seen.add(val);
                list.push(val);
            }
        }
        return list;
    }

    function syncFromDom() {
        const urlEl = document.getElementById('custom_api_url_text');
        const modelEl = document.getElementById('custom_model_id');
        const nextUrl = String(urlEl?.value ?? '');
        const nextModel = String(modelEl?.value ?? '');
        const nextModels = readModelsFromNativeSelect();

        const modelsChanged =
            nextModels.length !== state.models.length ||
            nextModels.some((m, i) => m !== state.models[i]);
        const urlChanged = normalizeUrl(nextUrl) !== normalizeUrl(state.currentUrl) || nextUrl !== state.currentUrl;
        const modelChanged = nextModel !== state.currentModel;

        state.currentUrl = nextUrl;
        state.currentModel = nextModel;
        state.models = nextModels;

        if (modelsChanged && state.refreshing) {
            setRefreshing(false);
            showNotice(`已刷新，共 ${nextModels.length} 个模型`);
        }

        if (modelsChanged || urlChanged) {
            state.visibleLimit = PAGE_SIZE;
            if (urlChanged) {
                state.settings.activeGroup = '__all__';
            }
        }
        if (modelsChanged || urlChanged || modelChanged) {
            renderAll();
        }
    }

    function applyNativeControlsVisibility() {
        const selectEl = document.getElementById('model_custom_select');
        const modelInputEl = document.getElementById('custom_model_id');
        const hideNative = Boolean(state.settings.hideNativeSelect);

        if (selectEl) {
            const wrapper = selectEl.closest('.flex-container') || selectEl;
            wrapper.classList.toggle('smp_native_hidden', hideNative);
        }

        if (modelInputEl) {
            if (state.originalPlaceholder === null) {
                state.originalPlaceholder = modelInputEl.getAttribute('placeholder') || '';
            }
            if (hideNative) {
                const currentList = modelInputEl.getAttribute('list');
                if (currentList) {
                    state.originalDatalistId = currentList;
                    modelInputEl.removeAttribute('list');
                }
                modelInputEl.setAttribute('placeholder', SEARCH_PLACEHOLDER);
            } else {
                if (state.originalDatalistId && !modelInputEl.getAttribute('list')) {
                    modelInputEl.setAttribute('list', state.originalDatalistId);
                }
                modelInputEl.setAttribute('placeholder', state.originalPlaceholder);
            }
        }

        if (dom.nativeToggleBtn) {
            dom.nativeToggleBtn.classList.toggle('smp_btn_active', !hideNative);
            dom.nativeToggleBtn.textContent = hideNative ? '原生菜单' : '隐藏原生';
            dom.nativeToggleBtn.title = hideNative
                ? '显示酒馆原生模型下拉菜单'
                : '隐藏酒馆原生模型下拉菜单';
        }
    }

    function showNotice(text, withConnectAction = false) {
        if (!dom.notice) return;
        clearTimeout(state.noticeTimer);
        renderNoticeInto(dom.notice, text, withConnectAction);
        state.noticeTimer = setTimeout(() => {
            dom.notice?.classList.add('smp_hidden');
        }, withConnectAction ? 4500 : 2200);
    }

    function showDrawerNotice(text, withConnectAction = false) {
        const el = dom.presetsDrawer?.querySelector('#smp_drawer_notice');
        if (!el) {
            showNotice(text, withConnectAction);
            return;
        }
        clearTimeout(state.drawerNoticeTimer);
        renderNoticeInto(el, text, withConnectAction);
        state.drawerNoticeTimer = setTimeout(() => {
            el.classList.add('smp_hidden');
        }, withConnectAction ? 4500 : 2400);
    }

    function renderNoticeInto(el, text, withConnectAction) {
        el.innerHTML = '';
        el.classList.toggle('smp_notice_interactive', Boolean(withConnectAction));
        const span = document.createElement('span');
        span.className = 'smp_notice_text';
        span.textContent = text;
        el.appendChild(span);

        if (withConnectAction) {
            const connectBtn = document.createElement('button');
            connectBtn.type = 'button';
            connectBtn.className = 'smp_notice_action';
            connectBtn.textContent = '立即刷新';
            connectBtn.addEventListener('click', () => {
                triggerRefreshModels();
                el.classList.add('smp_hidden');
            });
            el.appendChild(connectBtn);
        }

        el.classList.remove('smp_hidden');
    }

    function getFilteredData() {
        const activeQuery = state.searchActive ? state.query : '';
        const tokens = parseQueryTokens(activeQuery);
        const pinned = getPinnedList();
        const pinnedSet = new Set(pinned);
        const onlineSet = new Set(state.models);
        const groupMode = state.settings.groupMode;

        const matchModel = (id) => {
            if (!tokens.length) return true;
            const note = getModelNote(id);
            return matchesTokens(note ? `${id} ${note}` : id, tokens);
        };

        // 1) 星标 tab：当前中转站星标模型
        const pinnedItems = pinned
            .filter(matchModel)
            .map(id => ({
                id,
                pinned: true,
                online: onlineSet.has(id),
                note: getModelNote(id),
            }));

        // 2) 全部分组统计（基于当前搜索过滤后的全部在线模型）
        const matchedOnlineModels = state.models.filter(matchModel);
        const groups = buildGroups(matchedOnlineModels, groupMode);

        // 若当前选中的分组已不存在，自动回退到 __all__
        let activeGroup = state.settings.activeGroup;
        if (activeGroup !== '__all__' && !groups.some(g => g.key === activeGroup)) {
            activeGroup = '__all__';
        }

        // 3) 全部 tab 列表（星标置顶 + 按分组过滤）
        const inGroup = (id) => activeGroup === '__all__' || getModelGroupKey(id, groupMode) === activeGroup;
        const allPinnedOnline = pinned.filter(id => onlineSet.has(id) && matchModel(id) && inGroup(id));
        const allUnpinnedOnline = state.models.filter(id => !pinnedSet.has(id) && matchModel(id) && inGroup(id));
        const allItems = [
            ...allPinnedOnline.map(id => ({ id, pinned: true, online: true, note: getModelNote(id) })),
            ...allUnpinnedOnline.map(id => ({ id, pinned: false, online: true, note: getModelNote(id) })),
        ];

        return {
            tokens,
            activeQuery,
            pinnedItems,
            allItems,
            allPinnedCount: allPinnedOnline.length,
            groups,
            activeGroup,
            totalPinned: pinned.length,
            totalAll: state.models.length,
            matchedAllCount: matchedOnlineModels.length,
        };
    }

    /* ---------------- 渲染 ---------------- */

    function renderNoteEditor() {
        if (!dom.noteEditor) return;
        if (!state.noteDraft) {
            dom.noteEditor.classList.add('smp_hidden');
            dom.noteEditor.innerHTML = '';
            return;
        }
        dom.noteEditor.classList.remove('smp_hidden');
        dom.noteEditor.innerHTML = `
            <div class="smp_editor_head">
                <span class="smp_editor_title">
                    <i class="fa-regular fa-note-sticky"></i> 模型备注
                </span>
                <span class="smp_note_target smp_mono" title="${escapeHtml(state.noteDraft.modelId)}">${escapeHtml(state.noteDraft.modelId)}</span>
                <button type="button" class="smp_icon_btn" data-action="close-note" title="关闭">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="smp_note_input_row">
                <input id="smp_note_input" type="text" class="smp_editor_input" placeholder="例如：0.2/次 · 稳定不截断（留空保存即清除）" value="${escapeHtml(state.noteDraft.text)}" maxlength="80" autocomplete="off">
                <button type="button" class="smp_btn smp_btn_primary" data-action="save-note">保存</button>
            </div>
        `;
    }

    function renderFilterBar(data) {
        if (!dom.filterBar) return;
        if (!data.tokens.length) {
            dom.filterBar.classList.add('smp_hidden');
            dom.filterBar.innerHTML = '';
            return;
        }
        dom.filterBar.classList.remove('smp_hidden');
        dom.filterBar.innerHTML = `
            <span class="smp_filter_text">
                <i class="fa-solid fa-magnifying-glass"></i>
                正在按「${escapeHtml(data.activeQuery.trim())}」筛选
            </span>
            <button type="button" class="smp_filter_clear" data-action="clear-filter">显示全部</button>
        `;
    }

    function renderPresetsDrawer() {
        if (dom.presetsBtn) {
            const count = state.settings.combos.length;
            dom.presetsBtn.classList.toggle('smp_presets_btn_open', state.presetsDrawerOpen);
            dom.presetsBtn.innerHTML = `
                <i class="fa-solid fa-bookmark"></i>
                <span>已保存的 API 预设</span>
                ${count > 0 ? `<span class="smp_tab_badge">${count}</span>` : ''}
                <i class="fa-solid fa-chevron-${state.presetsDrawerOpen ? 'up' : 'down'} smp_chevron"></i>
            `;
        }

        if (!dom.presetsDrawer) return;
        dom.presetsDrawer.classList.toggle('smp_hidden', !state.presetsDrawerOpen);
        if (!state.presetsDrawerOpen) return;

        const nativeKeyVal = String(document.getElementById('api_key_custom')?.value ?? '').trim();
        let secretOptionsHtml = '<option value="">不绑定密钥（保持当前 Key）</option>';
        if (nativeKeyVal) {
            secretOptionsHtml += `<option value="__native_input__" ${state.comboDraft?.secretId === '__native_input__' ? 'selected' : ''}>使用当前输入框里的未保存新密钥</option>`;
        }
        for (const sec of state.customSecrets) {
            const labelText = `${formatSecretOptionText(sec)}${sec.active ? ' [当前生效]' : ''}`;
            const selected = state.comboDraft?.secretId === sec.id ? 'selected' : '';
            secretOptionsHtml += `<option value="${escapeHtml(sec.id)}" ${selected}>${escapeHtml(labelText)}</option>`;
        }

        const combos = state.settings.combos;
        const draftHtml = state.comboDraft
            ? `
                <div class="smp_combo_editor">
                    <div class="smp_editor_head">
                        <span class="smp_editor_title">${state.comboDraft.mode === 'edit' ? '编辑 API 预设' : '保存当前 API 配置'}</span>
                        <button type="button" class="smp_icon_btn" data-action="close-draft" title="关闭">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <div class="smp_editor_fields">
                        <input id="smp_combo_name" type="text" class="smp_editor_input" placeholder="预设名称（如：主力站 · Claude 3.7）" value="${escapeHtml(state.comboDraft.name)}" autocomplete="off">
                        <input id="smp_combo_url" type="text" class="smp_editor_input smp_mono" placeholder="中转站 Base URL" value="${escapeHtml(state.comboDraft.url)}" autocomplete="off">
                        <input id="smp_combo_model" type="text" class="smp_editor_input smp_mono" placeholder="模型 ID" value="${escapeHtml(state.comboDraft.model)}" autocomplete="off">
                        <select id="smp_combo_secret_select" class="smp_editor_input" title="绑定酒馆密钥管理中的 API Key">
                            ${secretOptionsHtml}
                        </select>
                        <input id="smp_combo_new_key" type="password" class="smp_editor_input smp_mono" placeholder="或直接粘贴新 API Key（可选，存入酒馆安全密钥库）" value="" autocomplete="new-password">
                    </div>
                    <div class="smp_editor_actions">
                        <button type="button" class="smp_btn smp_btn_primary" data-action="save-draft">保存预设</button>
                        <button type="button" class="smp_btn" data-action="close-draft">取消</button>
                    </div>
                </div>
            `
            : '';

        const listHtml = combos.length
            ? combos.map((combo, idx) => renderComboRow(combo, idx, combos.length)).join('')
            : `
                <div class="smp_empty">
                    <div>还没有保存任何 API 预设</div>
                    <div class="smp_empty_sub">可将常用的「中转站地址 + 特定模型」存为预设，一键直达</div>
                </div>
            `;

        dom.presetsDrawer.innerHTML = `
            <div class="smp_drawer_header">
                <button type="button" class="smp_btn smp_btn_primary smp_btn_full" data-action="open-new-combo">
                    <i class="fa-solid fa-plus"></i> 保存当前中转站与模型为预设
                </button>
            </div>
            ${draftHtml}
            <div id="smp_drawer_notice" class="smp_notice smp_hidden"></div>
            <div class="smp_drawer_list">${listHtml}</div>
        `;
    }

    function renderAll() {
        if (!state.mounted || !dom.panel) return;

        const data = getFilteredData();
        const isSearching = data.tokens.length > 0;
        const isAllTab = state.settings.activeTab === 'all';

        // 固定主 Tab（★ 与 全部）
        const pinBadge = isSearching ? `${data.pinnedItems.length}/${data.totalPinned}` : String(data.totalPinned);
        const allBadge = isSearching ? `${data.matchedAllCount}/${data.totalAll}` : String(data.totalAll);

        if (dom.pinTabBtn) {
            dom.pinTabBtn.classList.toggle('smp_tab_active', !isAllTab);
            const b = dom.pinTabBtn.querySelector('.smp_tab_badge');
            if (b) b.textContent = pinBadge;
        }
        if (dom.allTabBtn) {
            dom.allTabBtn.classList.toggle('smp_tab_active', isAllTab && data.activeGroup === '__all__');
            dom.allTabBtn.classList.toggle('smp_tab_expanded', isAllTab);
            const b = dom.allTabBtn.querySelector('.smp_tab_badge');
            if (b) b.textContent = allBadge;
        }

        // 右侧弹开的分类子 Tab（仅「全部」Tab 激活时展开）
        if (dom.subtabsScroll) {
            dom.subtabsScroll.classList.toggle('smp_hidden', !isAllTab || data.groups.length === 0);
            if (isAllTab && data.groups.length > 0) {
                dom.subtabsScroll.innerHTML = data.groups
                    .map(g => {
                        const disp = formatGroupDisplay(g.key, state.settings.groupMode);
                        const classes = [
                            'smp_subtab',
                            data.activeGroup === g.key ? 'smp_subtab_active' : '',
                            g.pinned ? 'smp_subtab_pinned' : '',
                        ].filter(Boolean).join(' ');
                        const tip = `${g.key}（${g.count}）· 长按${g.pinned ? '取消固定' : '固定到最前'}`;
                        return `
                            <button type="button" class="${classes}" data-action="select-group" data-group="${escapeHtml(g.key)}" title="${escapeHtml(tip)}">
                                ${disp.logo}
                                <span class="smp_subtab_label">${escapeHtml(disp.text)}</span>
                                <span class="smp_tab_badge">${g.count}</span>
                            </button>
                        `;
                    })
                    .join('');
            } else {
                dom.subtabsScroll.innerHTML = '';
            }
        }

        // 最右侧分类模式切换按钮（纯文字「按模型」「按前缀」「按厂商」「按计费」）
        if (dom.groupModeBtn) {
            dom.groupModeBtn.classList.toggle('smp_hidden', !isAllTab);
            const modeObj = GROUP_MODES.find(m => m.key === state.settings.groupMode) || GROUP_MODES[0];
            dom.groupModeBtn.textContent = `按${modeObj.label}`;
            dom.groupModeBtn.title = `${modeObj.title}（点击切换分类方式）`;
        }

        // 底部轻状态栏（中转站域名 + 原生菜单开关）
        if (dom.urlBadge) {
            dom.urlBadge.textContent = formatUrlShort(state.currentUrl);
            dom.urlBadge.title = state.currentUrl ? `当前中转站：${state.currentUrl}` : '尚未填写 Custom Endpoint (Base URL)';
        }

        if (dom.clearInputBtn) {
            dom.clearInputBtn.disabled = !state.currentModel;
        }

        renderFilterBar(data);
        renderNoteEditor();
        renderList(data);
        renderPresetsDrawer();
        applyNativeControlsVisibility();
    }

    function renderModelRow(item, tokens, options = {}) {
        const isSelected = item.id === state.currentModel;
        const showReorder = Boolean(options.showReorder);
        const index = options.index ?? 0;
        const total = options.total ?? 0;

        const offlineTag = !item.online
            ? '<span class="smp_tag smp_tag_muted" title="当前列表未拉取到此模型，点击仍可直接填入模型 ID">离线</span>'
            : '';

        const noteHtml = item.note
            ? `<div class="smp_model_note" title="长按或右键可编辑备注">${highlightText(item.note, tokens)}</div>`
            : '';

        const reorderHtml = showReorder
            ? `
                <button type="button" class="smp_row_btn" data-action="pin-up" data-model="${escapeHtml(item.id)}" title="上移" ${index === 0 ? 'disabled' : ''}>
                    <i class="fa-solid fa-chevron-up"></i>
                </button>
                <button type="button" class="smp_row_btn" data-action="pin-down" data-model="${escapeHtml(item.id)}" title="下移" ${index === total - 1 ? 'disabled' : ''}>
                    <i class="fa-solid fa-chevron-down"></i>
                </button>
            `
            : '';

        return `
            <div class="smp_row ${isSelected ? 'smp_row_active' : ''}" data-action="select-model" data-model="${escapeHtml(item.id)}" title="${escapeHtml(item.id)}（长按可添加备注）">
                <button type="button" class="smp_star_btn ${item.pinned ? 'smp_starred' : ''}" data-action="toggle-pin" data-model="${escapeHtml(item.id)}" title="${item.pinned ? '取消星标' : '星标置顶（当前中转站）'}">
                    <i class="${item.pinned ? 'fa-solid' : 'fa-regular'} fa-star"></i>
                </button>
                <div class="smp_row_body">
                    <div class="smp_row_main">
                        <span class="smp_model_name">${highlightText(item.id, tokens)}</span>
                        ${offlineTag}
                        ${isSelected ? '<span class="smp_tag smp_tag_active">当前</span>' : ''}
                    </div>
                    ${noteHtml}
                </div>
                <div class="smp_row_actions">
                    ${reorderHtml}
                    <button type="button" class="smp_row_btn" data-action="save-model-combo" data-model="${escapeHtml(item.id)}" title="将「当前中转站 + 此模型」存为 API 预设">
                        <i class="fa-regular fa-bookmark"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderComboRow(combo, index, total) {
        const isCurrent =
            normalizeUrl(combo.url) === normalizeUrl(state.currentUrl) &&
            combo.model === state.currentModel;

        const matchedSecret = combo.secretId ? state.customSecrets.find(s => s.id === combo.secretId) : null;
        const keyBadgeText = matchedSecret
            ? formatSecretOptionText(matchedSecret)
            : (combo.secretId ? (combo.secretLabel || '已绑定密钥') : '');
        const keyHtml = keyBadgeText
            ? `<span class="smp_combo_key" title="已绑定酒馆密钥：${escapeHtml(keyBadgeText)}"><i class="fa-solid fa-key"></i> ${escapeHtml(keyBadgeText)}</span>`
            : `<span class="smp_combo_key smp_combo_key_none" title="未绑定密钥，点右侧编辑按钮可关联"><i class="fa-solid fa-key"></i> 未绑 Key</span>`;

        return `
            <div class="smp_combo_card ${isCurrent ? 'smp_row_active' : ''}" data-action="apply-combo" data-combo-id="${escapeHtml(combo.id)}">
                <div class="smp_combo_main">
                    <div class="smp_combo_top">
                        <span class="smp_combo_name">${escapeHtml(combo.name)}</span>
                        ${isCurrent ? '<span class="smp_tag smp_tag_active">当前</span>' : ''}
                    </div>
                    <div class="smp_combo_meta">
                        <span class="smp_combo_model" title="${escapeHtml(combo.model)}">
                            <i class="fa-solid fa-microchip"></i> ${escapeHtml(combo.model)}
                        </span>
                        <span class="smp_combo_url" title="${escapeHtml(combo.url || '未填写地址')}">
                            <i class="fa-solid fa-link"></i> ${escapeHtml(formatUrlShort(combo.url))}
                        </span>
                        ${keyHtml}
                    </div>
                </div>
                <div class="smp_row_actions smp_combo_actions">
                    <button type="button" class="smp_row_btn" data-action="combo-up" data-combo-id="${escapeHtml(combo.id)}" title="上移" ${index === 0 ? 'disabled' : ''}>
                        <i class="fa-solid fa-chevron-up"></i>
                    </button>
                    <button type="button" class="smp_row_btn" data-action="combo-down" data-combo-id="${escapeHtml(combo.id)}" title="下移" ${index === total - 1 ? 'disabled' : ''}>
                        <i class="fa-solid fa-chevron-down"></i>
                    </button>
                    <button type="button" class="smp_row_btn" data-action="edit-combo" data-combo-id="${escapeHtml(combo.id)}" title="编辑预设">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" class="smp_row_btn smp_row_btn_danger" data-action="delete-combo" data-combo-id="${escapeHtml(combo.id)}" title="删除预设">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderList(data) {
        if (!dom.list) return;
        const tab = state.settings.activeTab;
        const tokens = data.tokens;

        if (tab === 'pinned') {
            if (!data.pinnedItems.length) {
                if (tokens.length && data.matchedAllCount > 0) {
                    dom.list.innerHTML = `
                        <div class="smp_empty">
                            <div>星标中没有匹配「${escapeHtml(data.activeQuery.trim())}」的模型</div>
                            <button type="button" class="smp_btn" data-action="switch-tab" data-tab="all">
                                在「全部」中查看 ${data.matchedAllCount} 个匹配结果
                            </button>
                        </div>
                    `;
                } else if (tokens.length) {
                    dom.list.innerHTML = `<div class="smp_empty">没有匹配的星标模型</div>`;
                } else {
                    dom.list.innerHTML = `
                        <div class="smp_empty">
                            <div>当前中转站还没有星标模型</div>
                            <div class="smp_empty_sub">切换到「全部」给常用模型点亮星星，就会自动置顶到这里</div>
                            ${data.totalAll > 0 ? `<button type="button" class="smp_btn" data-action="switch-tab" data-tab="all">去「全部 (${data.totalAll})」挑选</button>` : ''}
                        </div>
                    `;
                }
                return;
            }

            const total = data.pinnedItems.length;
            dom.list.innerHTML = data.pinnedItems
                .map((item, idx) => renderModelRow(item, tokens, {
                    showReorder: !tokens.length && total > 1,
                    index: idx,
                    total,
                }))
                .join('');
            return;
        }

        // tab === 'all'
        if (!data.allItems.length) {
            if (!data.totalAll) {
                dom.list.innerHTML = `
                    <div class="smp_empty">
                        <div>尚未拉取到可用模型列表</div>
                        <div class="smp_empty_sub">可点击上方输入框左侧的刷新按钮拉取模型</div>
                    </div>
                `;
            } else {
                dom.list.innerHTML = `<div class="smp_empty">没有匹配「${escapeHtml(data.activeQuery.trim())}」的模型</div>`;
            }
            return;
        }

        const slice = data.allItems.slice(0, state.visibleLimit);
        const parts = [];
        let dividerInserted = false;

        slice.forEach((item, idx) => {
            if (data.allPinnedCount > 0 && idx === data.allPinnedCount && !dividerInserted) {
                dividerInserted = true;
                parts.push('<div class="smp_divider"><span>其余模型</span></div>');
            }
            parts.push(renderModelRow(item, tokens));
        });

        const remaining = data.allItems.length - slice.length;
        if (remaining > 0) {
            parts.push(`
                <button type="button" class="smp_load_more" data-action="load-more">
                    展开更多模型（剩余 ${remaining} 个）
                </button>
            `);
        }

        dom.list.innerHTML = parts.join('');
    }

    /* ---------------- DOM 构造与挂载 ---------------- */

    function createPanelElement() {
        const panel = document.createElement('div');
        panel.id = 'smp_panel';
        panel.className = 'smp_panel';
        panel.innerHTML = `
            <div class="smp_tabs_bar">
                <div class="smp_tabs_primary" role="tablist">
                    <button type="button" id="smp_tab_pinned" class="smp_tab smp_tab_star_only" data-tab="pinned" role="tab" title="当前中转站星标模型">
                        <i class="fa-solid fa-star"></i>
                        <span class="smp_tab_badge">0</span>
                    </button>
                    <button type="button" id="smp_tab_all" class="smp_tab" data-tab="all" role="tab" title="全部模型（展开自动分类标签）">
                        <span>全部</span>
                        <span class="smp_tab_badge">0</span>
                    </button>
                </div>
                <div id="smp_subtabs_scroll" class="smp_subtabs_scroll smp_hidden"></div>
                <button type="button" id="smp_group_mode_btn" class="smp_mode_btn smp_hidden" title="切换分类方式"></button>
            </div>
            <div id="smp_filter_bar" class="smp_filter_bar smp_hidden"></div>
            <div id="smp_note_editor" class="smp_combo_editor smp_hidden"></div>
            <div id="smp_notice" class="smp_notice smp_hidden"></div>
            <div id="smp_list" class="smp_list"></div>
            <div class="smp_footer">
                <span id="smp_url_badge" class="smp_url_badge" title=""></span>
                <span class="smp_footer_tip">长按模型可记备注</span>
                <button type="button" id="smp_native_toggle" class="smp_text_btn" title="显示/隐藏原生下拉菜单">原生菜单</button>
            </div>
        `;
        return panel;
    }

    function mountInputControls() {
        const modelInput = document.getElementById('custom_model_id');
        if (!modelInput) return;
        const container = modelInput.closest('.flex-container');
        if (!container) return;

        container.classList.add('smp_model_input_row');

        if (!document.getElementById('smp_refresh_models_btn')) {
            const refreshBtn = document.createElement('button');
            refreshBtn.type = 'button';
            refreshBtn.id = 'smp_refresh_models_btn';
            refreshBtn.className = 'smp_refresh_btn';
            refreshBtn.title = '手动拉取 / 刷新最新模型列表';
            refreshBtn.innerHTML = '<i class="fa-solid fa-rotate"></i>';
            refreshBtn.addEventListener('click', (e) => {
                e.preventDefault();
                triggerRefreshModels();
            });
            container.insertBefore(refreshBtn, modelInput);
            dom.refreshBtn = refreshBtn;
        }

        if (!document.getElementById('smp_clear_model_btn')) {
            const clearBtn = document.createElement('button');
            clearBtn.type = 'button';
            clearBtn.id = 'smp_clear_model_btn';
            clearBtn.className = 'smp_refresh_btn smp_clear_input_btn';
            clearBtn.title = '清空模型名 / 清除搜索';
            clearBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            clearBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const $input = window.jQuery?.('#custom_model_id');
                state.isProgrammaticInput = true;
                try {
                    if ($input?.length) {
                        $input.val('').trigger('input').trigger('change');
                    } else {
                        modelInput.value = '';
                        modelInput.dispatchEvent(new Event('input', { bubbles: true }));
                        modelInput.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                } finally {
                    state.isProgrammaticInput = false;
                }
                state.currentModel = '';
                clearSearchFilter();
                renderAll();
                modelInput.focus();
            });
            modelInput.insertAdjacentElement('afterend', clearBtn);
            dom.clearInputBtn = clearBtn;
        }
    }

    function mountApiPresetsHeader() {
        if (document.getElementById('smp_presets_btn')) return;
        const titleEl = document.getElementById('title_api');
        if (!titleEl || !titleEl.parentNode) return;

        const row = document.createElement('div');
        row.className = 'smp_api_title_row';
        titleEl.parentNode.insertBefore(row, titleEl);
        row.appendChild(titleEl);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'smp_presets_btn';
        btn.className = 'smp_presets_btn';
        btn.title = '查看和切换已保存的中转站-模型预设';
        row.appendChild(btn);

        const drawer = document.createElement('div');
        drawer.id = 'smp_presets_drawer';
        drawer.className = 'smp_presets_drawer smp_hidden';
        row.parentNode.insertBefore(drawer, row.nextSibling);

        dom.presetsBtn = btn;
        dom.presetsDrawer = drawer;

        btn.addEventListener('click', async () => {
            state.presetsDrawerOpen = !state.presetsDrawerOpen;
            if (!state.presetsDrawerOpen) {
                state.comboDraft = null;
                renderPresetsDrawer();
                return;
            }
            renderPresetsDrawer();
            await fetchCustomSecrets();
            if (state.presetsDrawerOpen) renderPresetsDrawer();
        });

        drawer.addEventListener('click', (e) => {
            const actionEl = e.target.closest('[data-action]');
            if (!actionEl) return;
            const action = actionEl.dataset.action;

            if (action === 'open-new-combo') {
                if (state.comboDraft && state.comboDraft.mode === 'create') {
                    closeComboDraft();
                    return;
                }
                openComboDraft({
                    mode: 'create',
                    url: state.currentUrl,
                    model: state.currentModel,
                });
                return;
            }
            if (action === 'close-draft') {
                closeComboDraft();
                return;
            }
            if (action === 'save-draft') {
                saveComboFromDraft();
                return;
            }
            if (action === 'combo-up') {
                e.stopPropagation();
                moveCombo(actionEl.dataset.comboId, -1);
                return;
            }
            if (action === 'combo-down') {
                e.stopPropagation();
                moveCombo(actionEl.dataset.comboId, 1);
                return;
            }
            if (action === 'edit-combo') {
                e.stopPropagation();
                const combo = state.settings.combos.find(c => c.id === actionEl.dataset.comboId);
                if (combo) {
                    openComboDraft({
                        mode: 'edit',
                        id: combo.id,
                        name: combo.name,
                        url: combo.url,
                        model: combo.model,
                        secretId: combo.secretId || '',
                        secretLabel: combo.secretLabel || '',
                    });
                }
                return;
            }
            if (action === 'delete-combo') {
                e.stopPropagation();
                deleteCombo(actionEl.dataset.comboId);
                return;
            }
            if (action === 'apply-combo') {
                const combo = state.settings.combos.find(c => c.id === actionEl.dataset.comboId);
                if (combo) applyCombo(combo);
            }
        });

        drawer.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && state.comboDraft) {
                e.preventDefault();
                saveComboFromDraft();
            } else if (e.key === 'Escape' && state.comboDraft) {
                e.preventDefault();
                closeComboDraft();
            }
        });
    }

    function bindLongPressForNotes() {
        let timer = null;
        let startX = 0;
        let startY = 0;
        let targetModel = null;
        let activePointerId = null;
        let activeTouchPointer = false;
        let longPressTriggered = false;
        let lastNonMousePointerAt = 0;
        let suppressContextMenuUntil = 0;

        const cancel = () => {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            targetModel = null;
        };

        const resetPointer = (e) => {
            if (activePointerId !== null && e?.pointerId === activePointerId) {
                if (longPressTriggered) {
                    state.suppressClickUntil = Date.now() + 420;
                }
                activePointerId = null;
                longPressTriggered = false;
            }
            if (e && e.pointerType && e.pointerType !== 'mouse') {
                activeTouchPointer = false;
                lastNonMousePointerAt = Date.now();
            }
            cancel();
        };

        dom.list.addEventListener('pointerdown', (e) => {
            if (e.pointerType && e.pointerType !== 'mouse') {
                activeTouchPointer = true;
                lastNonMousePointerAt = Date.now();
            } else if (e.pointerType === 'mouse') {
                activeTouchPointer = false;
            }
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            if (e.target.closest('button')) return;
            const row = e.target.closest('.smp_row[data-model]');
            if (!row) return;

            cancel();
            activePointerId = e.pointerId;
            longPressTriggered = false;
            startX = e.clientX;
            startY = e.clientY;
            targetModel = row.dataset.model;
            timer = setTimeout(() => {
                const modelId = targetModel;
                cancel();
                longPressTriggered = true;
                const now = Date.now();
                state.suppressClickUntil = now + 420;
                suppressContextMenuUntil = now + 1000;
                openNoteDraft(modelId);
            }, LONG_PRESS_MS);
        });

        dom.list.addEventListener('pointermove', (e) => {
            if (!timer) return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
                cancel();
            }
        });

        dom.list.addEventListener('pointerup', resetPointer);
        dom.list.addEventListener('pointercancel', resetPointer);
        dom.list.addEventListener('pointerleave', (e) => {
            if (e.pointerType === 'mouse') {
                resetPointer(e);
            } else {
                activeTouchPointer = false;
                cancel();
            }
        });

        // 桌面端顺手支持右键打开备注编辑（移动端长按触发的 contextmenu 仅屏蔽系统菜单，避免重复触发）
        dom.list.addEventListener('contextmenu', (e) => {
            const row = e.target.closest('.smp_row[data-model]');
            if (!row || e.target.closest('button')) return;
            e.preventDefault();

            const now = Date.now();
            const isMouseContextMenu = e.pointerType === 'mouse';
            const isTouchLike = !isMouseContextMenu && (
                (e.pointerType && e.pointerType !== 'mouse')
                || activeTouchPointer
                || now < suppressContextMenuUntil
                || (now - lastNonMousePointerAt < 1000)
            );
            if (isTouchLike) return;

            cancel();
            openNoteDraft(row.dataset.model);
        });
    }

    function bindLongPressForSubtabs() {
        let timer = null;
        let startX = 0;
        let startY = 0;
        let targetGroup = null;
        let activePointerId = null;
        let activeTouchPointer = false;
        let longPressTriggered = false;
        let lastNonMousePointerAt = 0;
        let suppressContextMenuUntil = 0;

        const cancel = () => {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            targetGroup = null;
        };

        const resetPointer = (e) => {
            if (activePointerId !== null && e?.pointerId === activePointerId) {
                if (longPressTriggered) {
                    state.suppressClickUntil = Date.now() + 420;
                }
                activePointerId = null;
                longPressTriggered = false;
            }
            if (e && e.pointerType && e.pointerType !== 'mouse') {
                activeTouchPointer = false;
                lastNonMousePointerAt = Date.now();
            }
            cancel();
        };

        dom.subtabsScroll.addEventListener('pointerdown', (e) => {
            if (e.pointerType && e.pointerType !== 'mouse') {
                activeTouchPointer = true;
                lastNonMousePointerAt = Date.now();
            } else if (e.pointerType === 'mouse') {
                activeTouchPointer = false;
            }
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            const tab = e.target.closest('.smp_subtab[data-group]');
            if (!tab) return;

            cancel();
            activePointerId = e.pointerId;
            longPressTriggered = false;
            startX = e.clientX;
            startY = e.clientY;
            targetGroup = tab.dataset.group;
            timer = setTimeout(() => {
                const groupKey = targetGroup;
                cancel();
                longPressTriggered = true;
                const now = Date.now();
                state.suppressClickUntil = now + 420;
                suppressContextMenuUntil = now + 1000;
                togglePinGroup(groupKey);
            }, LONG_PRESS_MS);
        });

        dom.subtabsScroll.addEventListener('pointermove', (e) => {
            if (!timer) return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
                cancel();
            }
        });

        dom.subtabsScroll.addEventListener('pointerup', resetPointer);
        dom.subtabsScroll.addEventListener('pointercancel', resetPointer);
        dom.subtabsScroll.addEventListener('pointerleave', (e) => {
            if (e.pointerType === 'mouse') {
                resetPointer(e);
            } else {
                activeTouchPointer = false;
                cancel();
            }
        });

        // 桌面端顺手支持右键固定/取消固定子 Tab（移动端长按触发的 contextmenu 仅屏蔽系统菜单，避免叠加两次）
        dom.subtabsScroll.addEventListener('contextmenu', (e) => {
            const tab = e.target.closest('.smp_subtab[data-group]');
            if (!tab) return;
            e.preventDefault();

            const now = Date.now();
            const isMouseContextMenu = e.pointerType === 'mouse';
            const isTouchLike = !isMouseContextMenu && (
                (e.pointerType && e.pointerType !== 'mouse')
                || activeTouchPointer
                || now < suppressContextMenuUntil
                || (now - lastNonMousePointerAt < 1000)
            );
            if (isTouchLike) return;

            cancel();
            togglePinGroup(tab.dataset.group);
        });
    }

    function bindPanelEvents() {
        dom.nativeToggleBtn.addEventListener('click', () => {
            state.settings.hideNativeSelect = !state.settings.hideNativeSelect;
            persistSettings();
            applyNativeControlsVisibility();
        });

        dom.groupModeBtn.addEventListener('click', () => {
            cycleGroupMode();
        });

        // 子 Tab 行鼠标滚轮横向滚动
        dom.subtabsScroll.addEventListener('wheel', (e) => {
            if (dom.subtabsScroll.scrollWidth > dom.subtabsScroll.clientWidth && Math.abs(e.deltaY) > 0) {
                dom.subtabsScroll.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        }, { passive: false });

        bindLongPressForNotes();
        bindLongPressForSubtabs();

        dom.panel.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.smp_tab[data-tab]');
            if (tabBtn) {
                const nextTab = tabBtn.dataset.tab;
                if (nextTab === 'all') {
                    if (state.settings.activeTab === 'all' && state.settings.activeGroup !== '__all__') {
                        state.settings.activeGroup = '__all__';
                    } else {
                        state.settings.activeTab = 'all';
                    }
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                } else if (nextTab === 'pinned') {
                    state.settings.activeTab = 'pinned';
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                }
                return;
            }

            const actionEl = e.target.closest('[data-action]');
            if (!actionEl) return;

            const action = actionEl.dataset.action;

            if (action === 'select-group') {
                if (Date.now() < state.suppressClickUntil) return;
                const groupKey = actionEl.dataset.group;
                if (groupKey) {
                    state.settings.activeGroup =
                        state.settings.activeGroup === groupKey ? '__all__' : groupKey;
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                }
                return;
            }
            if (action === 'clear-filter') {
                clearSearchFilter();
                renderAll();
                return;
            }
            if (action === 'toggle-pin') {
                e.stopPropagation();
                togglePin(actionEl.dataset.model);
                return;
            }
            if (action === 'pin-up') {
                e.stopPropagation();
                movePinned(actionEl.dataset.model, -1);
                return;
            }
            if (action === 'pin-down') {
                e.stopPropagation();
                movePinned(actionEl.dataset.model, 1);
                return;
            }
            if (action === 'save-model-combo') {
                e.stopPropagation();
                openComboDraft({
                    mode: 'create',
                    url: state.currentUrl,
                    model: actionEl.dataset.model,
                });
                return;
            }
            if (action === 'select-model') {
                if (Date.now() < state.suppressClickUntil) return;
                applyModel(actionEl.dataset.model);
                return;
            }
            if (action === 'load-more') {
                state.visibleLimit += PAGE_SIZE;
                renderAll();
                return;
            }
            if (action === 'switch-tab') {
                const nextTab = actionEl.dataset.tab;
                if (nextTab === 'all' || nextTab === 'pinned') {
                    state.settings.activeTab = nextTab;
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                }
                return;
            }
            if (action === 'close-note') {
                closeNoteDraft();
                return;
            }
            if (action === 'save-note') {
                saveNoteFromDraft();
            }
        });

        dom.noteEditor.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveNoteFromDraft();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closeNoteDraft();
            }
        });
    }

    function bindSillyTavernHooks() {
        const selectEl = document.getElementById('model_custom_select');
        const urlEl = document.getElementById('custom_api_url_text');
        const modelEl = document.getElementById('custom_model_id');

        if (selectEl) {
            state.observer = new MutationObserver(() => {
                syncFromDom();
            });
            state.observer.observe(selectEl, { childList: true });

            selectEl.addEventListener('change', () => {
                syncFromDom();
            });
        }

        if (urlEl) {
            const onUrlChange = () => {
                clearTimeout(state.urlSyncTimer);
                state.urlSyncTimer = setTimeout(syncFromDom, 120);
            };
            urlEl.addEventListener('input', onUrlChange);
            urlEl.addEventListener('change', syncFromDom);
        }

        if (modelEl) {
            modelEl.addEventListener('input', (e) => {
                const val = String(modelEl.value ?? '');
                state.currentModel = val;

                if (state.isProgrammaticInput || !e.isTrusted) {
                    renderAll();
                    return;
                }

                const trimmed = val.trim();
                state.query = val;
                state.searchActive = trimmed.length > 0;
                state.visibleLimit = PAGE_SIZE;
                renderAll();
            });

            modelEl.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && state.searchActive) {
                    e.preventDefault();
                    clearSearchFilter();
                    renderAll();
                } else if (e.key === 'Enter' && state.searchActive) {
                    const firstRow = dom.list?.querySelector('[data-action="select-model"]');
                    if (firstRow) {
                        e.preventDefault();
                        firstRow.click();
                    }
                }
            });

            modelEl.addEventListener('change', syncFromDom);
        }

        const ctx = getContext();
        const eventSource = ctx?.eventSource;
        const eventTypes = ctx?.event_types || ctx?.eventTypes;
        if (eventSource && eventTypes) {
            const refreshEvents = [
                eventTypes.SETTINGS_LOADED,
                eventTypes.SETTINGS_UPDATED,
                eventTypes.CONNECTION_PROFILE_LOADED,
                eventTypes.OAI_PRESET_CHANGED_AFTER,
            ].filter(Boolean);

            for (const evt of refreshEvents) {
                eventSource.on(evt, () => {
                    setTimeout(syncFromDom, 50);
                });
            }
        }
    }

    function mountPanel() {
        if (state.mounted || document.getElementById('smp_panel')) return true;
        const selectEl = document.getElementById('model_custom_select');
        if (!selectEl) return false;

        loadSettings();
        installFetchSniffer();

        const panel = createPanelElement();
        const selectWrapper = selectEl.closest('.flex-container') || selectEl;
        selectWrapper.parentNode.insertBefore(panel, selectWrapper);

        dom.panel = panel;
        dom.pinTabBtn = panel.querySelector('#smp_tab_pinned');
        dom.allTabBtn = panel.querySelector('#smp_tab_all');
        dom.subtabsScroll = panel.querySelector('#smp_subtabs_scroll');
        dom.groupModeBtn = panel.querySelector('#smp_group_mode_btn');
        dom.nativeToggleBtn = panel.querySelector('#smp_native_toggle');
        dom.urlBadge = panel.querySelector('#smp_url_badge');
        dom.filterBar = panel.querySelector('#smp_filter_bar');
        dom.noteEditor = panel.querySelector('#smp_note_editor');
        dom.notice = panel.querySelector('#smp_notice');
        dom.list = panel.querySelector('#smp_list');

        mountInputControls();
        mountApiPresetsHeader();

        state.mounted = true;

        bindPanelEvents();
        bindSillyTavernHooks();
        bindChatIconPatcher();

        state.currentUrl = String(document.getElementById('custom_api_url_text')?.value ?? '');
        state.currentModel = String(document.getElementById('custom_model_id')?.value ?? '');
        state.models = readModelsFromNativeSelect();
        if (state.settings.activeTab === 'pinned' && getPinnedList().length === 0 && state.models.length > 0) {
            state.settings.activeTab = 'all';
        }

        renderAll();
        return true;
    }

    function initWithRetry(attemptsLeft = 25) {
        if (mountPanel()) return;
        if (attemptsLeft <= 0) return;
        setTimeout(() => initWithRetry(attemptsLeft - 1), 300);
    }

    installFetchSniffer();

    if (window.jQuery) {
        window.jQuery(() => initWithRetry());
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initWithRetry());
    } else {
        initWithRetry();
    }
})();
