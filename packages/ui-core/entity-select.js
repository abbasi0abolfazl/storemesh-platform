export function filterSelectOptions(options = [], query = '') {
  const needle = String(query ?? '').trim().toLowerCase();
  return options.map((opt) => {
    const value = String(opt.value ?? '').toLowerCase();
    const label = String(opt.label ?? opt.textContent ?? '').toLowerCase();
    const keywords = String(opt.keywords ?? opt.dataset?.search ?? '').toLowerCase();
    const matched = !needle || value.includes(needle) || label.includes(needle) || keywords.includes(needle);
    return { option: opt, matched };
  });
}

export function enhanceEntitySelect(selectEl, {
  placeholder = 'جستجو در فهرست...',
  threshold = 6,
  doc = selectEl?.ownerDocument || globalThis.document,
} = {}) {
  if (!selectEl || !doc?.createElement) return null;
  if (selectEl.dataset?.searchableEnhanced === 'true') return null;

  const optionCount = selectEl.options?.length ?? 0;
  const forceEnable = selectEl.dataset?.searchableSelect === 'true';
  if (!forceEnable && optionCount < threshold) return null;

  selectEl.dataset.searchableEnhanced = 'true';
  const searchInput = doc.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'sm-select-search';
  searchInput.placeholder = placeholder;
  searchInput.setAttribute('aria-label', placeholder);

  const parent = selectEl.parentNode;
  if (parent?.insertBefore) parent.insertBefore(searchInput, selectEl);

  const onInput = () => {
    const entries = filterSelectOptions([...(selectEl.options || [])], searchInput.value);
    let firstVisible = null;
    for (const { option, matched } of entries) {
      option.hidden = !matched;
      option.disabled = !matched && option.value !== selectEl.value;
      if (matched && !firstVisible) firstVisible = option;
    }
    const currentSelected = selectEl.options?.[selectEl.selectedIndex];
    if (currentSelected?.hidden && firstVisible) {
      selectEl.value = firstVisible.value;
      selectEl.dispatchEvent?.(new Event('change', { bubbles: true }));
    }
  };

  searchInput.addEventListener('input', onInput);

  return {
    input: searchInput,
    destroy() {
      searchInput.removeEventListener?.('input', onInput);
      searchInput.remove?.();
      if (selectEl.dataset) delete selectEl.dataset.searchableEnhanced;
    },
  };
}

export function enhanceAllEntitySelects(root = globalThis.document, options = {}) {
  if (!root?.querySelectorAll) return [];
  const cleanups = [];
  root.querySelectorAll('select').forEach((selectEl) => {
    const handle = enhanceEntitySelect(selectEl, options);
    if (handle) cleanups.push(handle);
  });
  return cleanups;
}
