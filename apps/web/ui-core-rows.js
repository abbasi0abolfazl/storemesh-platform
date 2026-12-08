const defaultEsc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );

export function sumExpectedWeightKg(rows = []) {
  const total = (rows || []).reduce((sum, row) => {
    const w = Number(row?.weightKg ?? row?.expectedWeight ?? 0);
    return Number.isFinite(w) && w > 0 ? sum + w : sum;
  }, 0);
  return Number(total.toFixed(3));
}

export function renderExpectedGradeRowsHtml(
  grades = [],
  rows = [{ grade: '', weightKg: '' }],
  {
    esc = defaultEsc,
    rowClass = 'expected-grade-row',
    selectClass = 'expected-grade-select',
    selectName = 'expectedGrade',
    weightClass = 'expected-weight-input',
    weightName = 'expectedWeight',
    removeClass = 'ghost remove-expected-row',
    removeAttr = 'data-remove-expected-row',
    removeLabel = '×',
    placeholder = 'گرید مورد انتظار',
    weightPlaceholder = 'وزن (kg)',
    activeOnly = true,
  } = {}
) {
  const activeGrades = activeOnly ? (grades || []).filter((g) => !g.status || g.status === 'ACTIVE') : (grades || []);
  const list = rows?.length ? rows : [{ grade: '', weightKg: '' }];
  return list
    .map(
      (row, idx) =>
        `<div class="${esc(rowClass)}" data-expected-idx="${idx}">` +
        `<select name="${esc(selectName)}" class="${esc(selectClass)}">` +
        `<option value="">${esc(placeholder)}</option>` +
        activeGrades
          .map(
            (g) =>
              `<option value="${esc(g.code)}" ${row?.grade === g.code ? 'selected' : ''}>${esc(g.name)}</option>`
          )
          .join('') +
        `</select>` +
        `<input type="number" name="${esc(weightName)}" class="${esc(weightClass)}" min="0.001" step="0.001" value="${esc(row?.weightKg ?? '')}" placeholder="${esc(weightPlaceholder)}">` +
        `<button type="button" class="${esc(removeClass)}" ${removeAttr}>${esc(removeLabel)}</button>` +
        `</div>`
    )
    .join('');
}

export function readExpectedGradeRows(
  root,
  {
    rowSelector = '.expected-grade-row',
    gradeSelector = '[name="expectedGrade"], .expected-grade-select',
    weightSelector = '[name="expectedWeight"], .expected-weight-input',
  } = {}
) {
  if (!root?.querySelectorAll) return [];
  return [...root.querySelectorAll(rowSelector)]
    .map((row) => ({
      grade: row.querySelector(gradeSelector)?.value || '',
      weightKg: Number(row.querySelector(weightSelector)?.value || 0),
    }))
    .filter((x) => x.grade && x.weightKg > 0);
}

export function bindDynamicRows({
  host,
  addButton,
  rowSelector,
  removeSelector,
  minRows = 1,
  onClone,
  onChange,
} = {}) {
  if (!host) return null;

  const bindRowControls = () => {
    host.querySelectorAll(removeSelector).forEach((btn) => {
      btn.onclick = () => {
        const rows = host.querySelectorAll(rowSelector);
        if (rows.length <= minRows) return;
        btn.closest(rowSelector)?.remove();
        onChange?.(host);
      };
    });
    host.querySelectorAll(`${rowSelector} input, ${rowSelector} select`).forEach((ctrl) => {
      if (ctrl.dataset?.dynamicBound === 'true') return;
      if (ctrl.dataset) ctrl.dataset.dynamicBound = 'true';
      ctrl.addEventListener?.('input', () => onChange?.(host));
      ctrl.addEventListener?.('change', () => onChange?.(host));
    });
  };

  if (addButton) {
    addButton.onclick = () => {
      const templateRow = host.querySelector(rowSelector);
      if (!templateRow) return;
      const clone = templateRow.cloneNode(true);
      clone.querySelectorAll('input').forEach((input) => {
        if (input.dataset) {
          delete input.dataset.dynamicBound;
          if ('scanVerified' in input.dataset) input.dataset.scanVerified = 'false';
        }
        input.value = input.defaultValue === '1' && input.name === 'count' ? '1' : '';
      });
      clone.querySelectorAll('select').forEach((select) => {
        if (select.dataset) {
          delete select.dataset.dynamicBound;
          delete select.dataset.searchableEnhanced;
        }
        select.selectedIndex = 0;
      });
      clone.querySelectorAll('.sm-select-search').forEach((el) => el.remove());
      host.append(clone);
      onClone?.(clone);
      bindRowControls();
      onChange?.(host);
    };
  }

  bindRowControls();
  onChange?.(host);

  return {
    refresh: bindRowControls,
  };
}
