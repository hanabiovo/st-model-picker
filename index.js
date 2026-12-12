(() => {
    'use strict';

    const EXT_KEY = 'st_model_picker';
    const STORAGE_BACKUP_KEY = 'st_model_picker_backup_v1';
    const PAGE_SIZE = 120;
    const EMPTY_URL_KEY = '__no_url__';

    const DEFAULT_SETTINGS = {
        version: 1,
        activeTab: 'pinned', // 'pinned' | 'all' | 'combos'
        hideNativeSelect: true,
        pinnedByUrl: {},     // Record<normalizedUrl, string[]>
        combos: [],          // Array<{ id, name, url, model, createdAt }>
    };

    const state = {
        settings: cloneDefaultSettings(),
        models: [],          // 当前 #model_custom_select 拉取到的模型 ID 列表
        currentUrl: '',      // 当前 #custom_api_url_text 的原始值
        currentModel: '',    // 当前 #custom_model_id 的值
        searchActive: false, // 仅当用户在原生 #custom_model_id 手动输入时激活过滤
        query: '',           // 当前生效的搜索关键字
        isProgrammaticInput: false,
        originalDatalistId: null,
        visibleLimit: PAGE_SIZE,
        comboDraft: null,    // { mode: 'create' | 'edit', id?, name, url, model }
        noticeTimer: null,
        urlSyncTimer: null,
        mounted: false,
        observer: null,
    };

    /** @type {Record<string, HTMLElement | null>} */
    const dom = {};

    function cloneDefaultSettings() {
        return {
            version: DEFAULT_SETTINGS.version,
            activeTab: DEFAULT_SETTINGS.activeTab,
            hideNativeSelect: DEFAULT_SETTINGS.hideNativeSelect,
            pinnedByUrl: {},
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

        if (['pinned', 'all', 'combos'].includes(raw.activeTab)) {
            base.activeTab = raw.activeTab;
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
        if (Array.isArray(raw.combos)) {
            base.combos = raw.combos
                .filter(c => c && typeof c === 'object' && String(c.model ?? '').trim())
                .map((c, i) => ({
                    id: String(c.id || `cmb_${Date.now()}_${i}`),
                    name: String(c.name || '').trim() || `${getUrlHostLabel(c.url)} · ${c.model}`,
                    url: String(c.url ?? '').trim(),
                    model: String(c.model ?? '').trim(),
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

    function saveComboFromDraft() {
        if (!state.comboDraft) return;
        const nameInput = dom.panel?.querySelector('#smp_combo_name');
        const urlInput = dom.panel?.querySelector('#smp_combo_url');
        const modelInput = dom.panel?.querySelector('#smp_combo_model');

        const url = String(urlInput?.value ?? state.comboDraft.url ?? '').trim();
        const model = String(modelInput?.value ?? state.comboDraft.model ?? '').trim();
        const name = String(nameInput?.value ?? '').trim() || `${getUrlHostLabel(url)} · ${model}`;

        if (!model) {
            showNotice('请先填写或选择一个模型 ID');
            return;
        }

        if (state.comboDraft.mode === 'edit' && state.comboDraft.id) {
            const target = state.settings.combos.find(c => c.id === state.comboDraft.id);
            if (target) {
                target.name = name;
                target.url = url;
                target.model = model;
                showNotice(`已更新组合：${name}`);
            }
        } else {
            const normUrl = normalizeUrl(url);
            const existing = state.settings.combos.find(
                c => normalizeUrl(c.url) === normUrl && c.model === model
            );
            if (existing) {
                existing.name = name;
                existing.url = url;
                showNotice(`已更新同配置组合：${name}`);
            } else {
                state.settings.combos.unshift({
                    id: `cmb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    name,
                    url,
                    model,
                    createdAt: Date.now(),
                });
                showNotice(`已保存组合：${name}`);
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
        showNotice(`已删除组合：${removed.name}`);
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

    function openComboDraft(options) {
        const url = String(options.url ?? state.currentUrl ?? '').trim();
        const model = String(options.model ?? state.currentModel ?? '').trim();
        const defaultName = options.name || (model ? `${getUrlHostLabel(url)} · ${model}` : '');
        state.comboDraft = {
            mode: options.mode || 'create',
            id: options.id || null,
            name: defaultName,
            url,
            model,
        };
        renderComboEditor();
        requestAnimationFrame(() => {
            const input = dom.panel?.querySelector('#smp_combo_name');
            input?.focus();
            input?.select();
        });
    }

    function closeComboDraft() {
        state.comboDraft = null;
        renderComboEditor();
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

    function applyCombo(combo) {
        if (!combo) return;
        const prevUrlKey = normalizeUrl(state.currentUrl);
        const nextUrlKey = normalizeUrl(combo.url);
        const urlChanged = prevUrlKey !== nextUrlKey;

        const $url = window.jQuery?.('#custom_api_url_text');
        const $model = window.jQuery?.('#custom_model_id');
        const $select = window.jQuery?.('#model_custom_select');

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
        if (urlChanged) {
            showNotice(`已切换组合「${combo.name}」（如需拉取新站列表请点 Connect）`, true);
        } else {
            showNotice(`已切换组合「${combo.name}」`);
        }
        renderAll();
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

        if (modelsChanged || urlChanged) {
            state.visibleLimit = PAGE_SIZE;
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

        // 禁用原生 datalist 弹窗，避免遮挡下方 Tab 面板；切回原生时自动恢复
        if (modelInputEl) {
            if (hideNative) {
                const currentList = modelInputEl.getAttribute('list');
                if (currentList) {
                    state.originalDatalistId = currentList;
                    modelInputEl.removeAttribute('list');
                }
            } else if (state.originalDatalistId && !modelInputEl.getAttribute('list')) {
                modelInputEl.setAttribute('list', state.originalDatalistId);
            }
        }

        if (dom.nativeToggleBtn) {
            dom.nativeToggleBtn.classList.toggle('smp_btn_active', !hideNative);
            dom.nativeToggleBtn.textContent = hideNative ? '原生' : '隐藏原生';
            dom.nativeToggleBtn.title = hideNative
                ? '显示酒馆原生模型下拉菜单'
                : '隐藏酒馆原生模型下拉菜单';
        }
    }

    function showNotice(text, withConnectAction = false) {
        if (!dom.notice) return;
        clearTimeout(state.noticeTimer);

        dom.notice.innerHTML = '';
        const span = document.createElement('span');
        span.className = 'smp_notice_text';
        span.textContent = text;
        dom.notice.appendChild(span);

        if (withConnectAction) {
            const connectBtn = document.createElement('button');
            connectBtn.type = 'button';
            connectBtn.className = 'smp_notice_action';
            connectBtn.textContent = '立即 Connect';
            connectBtn.addEventListener('click', () => {
                const stConnect = document.getElementById('api_button_openai');
                if (stConnect) {
                    stConnect.click();
                    dom.notice.classList.add('smp_hidden');
                }
            });
            dom.notice.appendChild(connectBtn);
        }

        dom.notice.classList.remove('smp_hidden');
        state.noticeTimer = setTimeout(() => {
            dom.notice?.classList.add('smp_hidden');
        }, withConnectAction ? 4500 : 2200);
    }

    function getFilteredData() {
        const activeQuery = state.searchActive ? state.query : '';
        const tokens = parseQueryTokens(activeQuery);
        const pinned = getPinnedList();
        const pinnedSet = new Set(pinned);
        const onlineSet = new Set(state.models);

        // 1) 星标 tab：当前中转站星标模型
        const pinnedItems = pinned
            .filter(id => matchesTokens(id, tokens))
            .map(id => ({
                id,
                pinned: true,
                online: onlineSet.has(id),
            }));

        // 2) 全部 tab：当前中转站拉到的全部模型，星标自动置顶
        const allPinnedOnline = pinned.filter(id => onlineSet.has(id) && matchesTokens(id, tokens));
        const allUnpinnedOnline = state.models.filter(id => !pinnedSet.has(id) && matchesTokens(id, tokens));
        const allItems = [
            ...allPinnedOnline.map(id => ({ id, pinned: true, online: true })),
            ...allUnpinnedOnline.map(id => ({ id, pinned: false, online: true })),
        ];

        // 3) 组合 tab：跨中转站的 URL+Model 组合
        const comboItems = state.settings.combos.filter(c => {
            if (!tokens.length) return true;
            return matchesTokens(`${c.name} ${c.model} ${c.url}`, tokens);
        });

        return {
            tokens,
            activeQuery,
            pinnedItems,
            allItems,
            allPinnedCount: allPinnedOnline.length,
            comboItems,
            totalPinned: pinned.length,
            totalAll: state.models.length,
            totalCombos: state.settings.combos.length,
        };
    }

    function renderComboEditor() {
        if (!dom.comboEditor) return;
        if (!state.comboDraft) {
            dom.comboEditor.classList.add('smp_hidden');
            dom.comboEditor.innerHTML = '';
            return;
        }

        const draft = state.comboDraft;
        const title = draft.mode === 'edit' ? '编辑组合' : '保存中转站-模型组合';
        dom.comboEditor.classList.remove('smp_hidden');
        dom.comboEditor.innerHTML = `
            <div class="smp_editor_head">
                <span class="smp_editor_title">${escapeHtml(title)}</span>
                <button type="button" class="smp_icon_btn" data-action="close-draft" title="关闭">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
            <div class="smp_editor_fields">
                <input id="smp_combo_name" type="text" class="smp_editor_input" placeholder="组合名称（如：主力站 · Claude 3.7）" value="${escapeHtml(draft.name)}" autocomplete="off">
                <input id="smp_combo_url" type="text" class="smp_editor_input smp_mono" placeholder="中转站 Base URL" value="${escapeHtml(draft.url)}" autocomplete="off">
                <input id="smp_combo_model" type="text" class="smp_editor_input smp_mono" placeholder="模型 ID" value="${escapeHtml(draft.model)}" autocomplete="off">
            </div>
            <div class="smp_editor_actions">
                <button type="button" class="smp_btn smp_btn_primary" data-action="save-draft">保存组合</button>
                <button type="button" class="smp_btn" data-action="close-draft">取消</button>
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

    function renderAll() {
        if (!state.mounted || !dom.panel) return;

        const data = getFilteredData();

        if (dom.urlBadge) {
            dom.urlBadge.textContent = formatUrlShort(state.currentUrl);
            dom.urlBadge.title = state.currentUrl ? `当前中转站：${state.currentUrl}` : '尚未填写 Custom Endpoint (Base URL)';
        }

        const isSearching = data.tokens.length > 0;
        const tabCounts = {
            pinned: isSearching ? `${data.pinnedItems.length}/${data.totalPinned}` : String(data.totalPinned),
            all: isSearching ? `${data.allItems.length}/${data.totalAll}` : String(data.totalAll),
            combos: isSearching ? `${data.comboItems.length}/${data.totalCombos}` : String(data.totalCombos),
        };

        for (const tabKey of ['pinned', 'all', 'combos']) {
            const btn = dom.panel.querySelector(`.smp_tab[data-tab="${tabKey}"]`);
            if (!btn) continue;
            btn.classList.toggle('smp_tab_active', state.settings.activeTab === tabKey);
            const badge = btn.querySelector('.smp_tab_badge');
            if (badge) badge.textContent = tabCounts[tabKey];
        }

        renderFilterBar(data);
        renderList(data);
        renderComboEditor();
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
            <div class="smp_row ${isSelected ? 'smp_row_active' : ''}" data-action="select-model" data-model="${escapeHtml(item.id)}" title="${escapeHtml(item.id)}">
                <button type="button" class="smp_star_btn ${item.pinned ? 'smp_starred' : ''}" data-action="toggle-pin" data-model="${escapeHtml(item.id)}" title="${item.pinned ? '取消星标' : '星标置顶（当前中转站）'}">
                    <i class="${item.pinned ? 'fa-solid' : 'fa-regular'} fa-star"></i>
                </button>
                <div class="smp_row_main">
                    <span class="smp_model_name">${highlightText(item.id, tokens)}</span>
                    ${offlineTag}
                    ${isSelected ? '<span class="smp_tag smp_tag_active">当前</span>' : ''}
                </div>
                <div class="smp_row_actions">
                    ${reorderHtml}
                    <button type="button" class="smp_row_btn" data-action="save-model-combo" data-model="${escapeHtml(item.id)}" title="将「当前中转站 + 此模型」存为组合">
                        <i class="fa-regular fa-bookmark"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderComboRow(combo, tokens, index, total) {
        const isCurrent =
            normalizeUrl(combo.url) === normalizeUrl(state.currentUrl) &&
            combo.model === state.currentModel;

        return `
            <div class="smp_combo_card ${isCurrent ? 'smp_row_active' : ''}" data-action="apply-combo" data-combo-id="${escapeHtml(combo.id)}">
                <div class="smp_combo_main">
                    <div class="smp_combo_top">
                        <span class="smp_combo_name">${highlightText(combo.name, tokens)}</span>
                        ${isCurrent ? '<span class="smp_tag smp_tag_active">当前</span>' : ''}
                    </div>
                    <div class="smp_combo_meta">
                        <span class="smp_combo_model" title="${escapeHtml(combo.model)}">
                            <i class="fa-solid fa-microchip"></i> ${highlightText(combo.model, tokens)}
                        </span>
                        <span class="smp_combo_url" title="${escapeHtml(combo.url || '未填写地址')}">
                            <i class="fa-solid fa-link"></i> ${highlightText(formatUrlShort(combo.url), tokens)}
                        </span>
                    </div>
                </div>
                <div class="smp_row_actions smp_combo_actions">
                    <button type="button" class="smp_row_btn" data-action="combo-up" data-combo-id="${escapeHtml(combo.id)}" title="上移" ${index === 0 ? 'disabled' : ''}>
                        <i class="fa-solid fa-chevron-up"></i>
                    </button>
                    <button type="button" class="smp_row_btn" data-action="combo-down" data-combo-id="${escapeHtml(combo.id)}" title="下移" ${index === total - 1 ? 'disabled' : ''}>
                        <i class="fa-solid fa-chevron-down"></i>
                    </button>
                    <button type="button" class="smp_row_btn" data-action="edit-combo" data-combo-id="${escapeHtml(combo.id)}" title="编辑组合">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button type="button" class="smp_row_btn smp_row_btn_danger" data-action="delete-combo" data-combo-id="${escapeHtml(combo.id)}" title="删除组合">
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
                if (tokens.length && data.allItems.length > 0) {
                    dom.list.innerHTML = `
                        <div class="smp_empty">
                            <div>星标中没有匹配「${escapeHtml(data.activeQuery.trim())}」的模型</div>
                            <button type="button" class="smp_btn" data-action="switch-tab" data-tab="all">
                                在「全部」中查看 ${data.allItems.length} 个匹配结果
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

        if (tab === 'all') {
            if (!data.allItems.length) {
                if (!data.totalAll) {
                    dom.list.innerHTML = `
                        <div class="smp_empty">
                            <div>尚未拉取到可用模型列表</div>
                            <div class="smp_empty_sub">填写中转站地址与 Key 后点击下方 Connect 即可加载</div>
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
            return;
        }

        // tab === 'combos'
        const comboToolbar = `
            <div class="smp_combo_toolbar">
                <button type="button" class="smp_btn smp_btn_primary smp_btn_full" data-action="open-new-combo">
                    <i class="fa-solid fa-plus"></i> 保存当前中转站与模型为组合
                </button>
            </div>
        `;

        if (!data.comboItems.length) {
            if (tokens.length) {
                dom.list.innerHTML = `${comboToolbar}<div class="smp_empty">没有匹配「${escapeHtml(data.activeQuery.trim())}」的组合</div>`;
            } else {
                dom.list.innerHTML = `
                    ${comboToolbar}
                    <div class="smp_empty">
                        <div>还没有保存任何「中转站 - 模型」组合</div>
                        <div class="smp_empty_sub">保存后可跨中转站一键切换地址与模型</div>
                    </div>
                `;
            }
            return;
        }

        const total = data.comboItems.length;
        dom.list.innerHTML =
            comboToolbar +
            data.comboItems
                .map((combo, idx) => renderComboRow(combo, tokens, idx, total))
                .join('');
    }

    function createPanelElement() {
        const panel = document.createElement('div');
        panel.id = 'smp_panel';
        panel.className = 'smp_panel';
        panel.innerHTML = `
            <div class="smp_tabs_bar">
                <div class="smp_tabs" role="tablist">
                    <button type="button" class="smp_tab" data-tab="pinned" role="tab">
                        <i class="fa-solid fa-star"></i>
                        <span>星标</span>
                        <span class="smp_tab_badge">0</span>
                    </button>
                    <button type="button" class="smp_tab" data-tab="all" role="tab">
                        <i class="fa-solid fa-layer-group"></i>
                        <span>全部</span>
                        <span class="smp_tab_badge">0</span>
                    </button>
                    <button type="button" class="smp_tab" data-tab="combos" role="tab">
                        <i class="fa-solid fa-bolt"></i>
                        <span>组合</span>
                        <span class="smp_tab_badge">0</span>
                    </button>
                </div>
                <div class="smp_bar_right">
                    <span id="smp_url_badge" class="smp_url_badge" title=""></span>
                    <button type="button" id="smp_native_toggle" class="smp_text_btn" title="显示/隐藏原生下拉菜单">原生</button>
                </div>
            </div>
            <div id="smp_filter_bar" class="smp_filter_bar smp_hidden"></div>
            <div id="smp_combo_editor" class="smp_combo_editor smp_hidden"></div>
            <div id="smp_notice" class="smp_notice smp_hidden"></div>
            <div id="smp_list" class="smp_list"></div>
        `;
        return panel;
    }

    function bindPanelEvents() {
        dom.nativeToggleBtn.addEventListener('click', () => {
            state.settings.hideNativeSelect = !state.settings.hideNativeSelect;
            persistSettings();
            applyNativeControlsVisibility();
        });

        dom.panel.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.smp_tab[data-tab]');
            if (tabBtn) {
                const nextTab = tabBtn.dataset.tab;
                if (nextTab && nextTab !== state.settings.activeTab) {
                    state.settings.activeTab = nextTab;
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                }
                return;
            }

            const actionEl = e.target.closest('[data-action]');
            if (!actionEl) return;

            const action = actionEl.dataset.action;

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
                if (nextTab) {
                    state.settings.activeTab = nextTab;
                    state.visibleLimit = PAGE_SIZE;
                    persistSettings();
                    renderAll();
                }
                return;
            }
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

        dom.comboEditor.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                saveComboFromDraft();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                closeComboDraft();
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

        // 将原生「输入模型名」框直接作为实时搜索框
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

                // 如果正在星标页搜索且星标 0 命中但全部有命中，自动保留当前 Tab 并在空状态给出快捷跳转
                renderAll();
            });

            modelEl.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && state.searchActive) {
                    e.preventDefault();
                    clearSearchFilter();
                    renderAll();
                } else if (e.key === 'Enter' && state.searchActive) {
                    const firstRow = dom.list?.querySelector('[data-action="select-model"], [data-action="apply-combo"]');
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

        const panel = createPanelElement();
        const selectWrapper = selectEl.closest('.flex-container') || selectEl;
        selectWrapper.parentNode.insertBefore(panel, selectWrapper);

        dom.panel = panel;
        dom.nativeToggleBtn = panel.querySelector('#smp_native_toggle');
        dom.urlBadge = panel.querySelector('#smp_url_badge');
        dom.filterBar = panel.querySelector('#smp_filter_bar');
        dom.comboEditor = panel.querySelector('#smp_combo_editor');
        dom.notice = panel.querySelector('#smp_notice');
        dom.list = panel.querySelector('#smp_list');

        state.mounted = true;

        bindPanelEvents();
        bindSillyTavernHooks();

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

    if (window.jQuery) {
        window.jQuery(() => initWithRetry());
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initWithRetry());
    } else {
        initWithRetry();
    }
})();
