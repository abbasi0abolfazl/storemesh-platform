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

const escapeAttr = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );

export function filterItemsByProduct(items = [], productCode = '', { activeOnly = true } = {}) {
  const code = String(productCode ?? '').trim();
  return (items || []).filter((item) => {
    if (activeOnly && item.status && item.status !== 'ACTIVE') return false;
    const allowed = Array.isArray(item.productCodes) ? item.productCodes.filter(Boolean) : [];
    return !code || !allowed.length || allowed.includes(code);
  });
}

export function renderReferenceOptionsHtml(
  items = [],
  {
    selected = '',
    placeholder = 'انتخاب کنید',
    includeProductsAttr = false,
    activeOnly = true,
    valueKey = 'code',
    labelKey = 'name',
  } = {}
) {
  const rows = activeOnly ? (items || []).filter((x) => !x.status || x.status === 'ACTIVE') : (items || []);
  const placeholderOpt = placeholder === false ? '' : `<option value="">${escapeAttr(placeholder)}</option>`;
  const optionsHtml = rows
    .map((item) => {
      const value = item?.[valueKey] ?? '';
      const label = item?.[labelKey] ?? value;
      const isSelected = selected && value === selected ? ' selected' : '';
      const productsAttr = includeProductsAttr
        ? ` data-products="${escapeAttr((item?.productCodes || []).join(','))}"`
        : '';
      return `<option value="${escapeAttr(value)}"${productsAttr}${isSelected}>${escapeAttr(label)}</option>`;
    })
    .join('');
  return placeholderOpt + optionsHtml;
}

export function bindProductDimensionFilters(
  root = globalThis.document,
  {
    productSelector = '[data-receiving-product]',
    dimensionSelector = '[data-product-dimension]',
  } = {}
) {
  const productSelect = root?.querySelector?.(productSelector);
  if (!productSelect) return null;

  const applyFilter = () => {
    const product = productSelect.value;
    root.querySelectorAll?.(dimensionSelector).forEach((dimSelect) => {
      for (const option of dimSelect.options || []) {
        const products = (option.dataset?.products || '').split(',').filter(Boolean);
        option.hidden = Boolean(product && products.length && !products.includes(product));
        option.disabled = option.hidden;
      }
      if (dimSelect.selectedOptions?.[0]?.hidden) {
        dimSelect.value = [...(dimSelect.options || [])].find((x) => !x.hidden)?.value || '';
      }
    });
  };

  productSelect.addEventListener?.('change', applyFilter);
  applyFilter();
  return { apply: applyFilter };
}
