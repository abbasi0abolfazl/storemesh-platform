import { esc as baseEsc, roleLabel, ROLE_LABELS_FA } from './ui-core-format.js';
import { stageBadgeInfo } from './ui-core-scale.js';

export const esc = (value) => baseEsc(value, '');
export { roleLabel, ROLE_LABELS_FA };

export function pickerOptionsHtml(items = []) {
  return items.length
    ? items.map((x) => `<button type="button" data-value="${esc(x.code)}">${esc(x.name)}</button>`).join('')
    : '<p>گزینه فعالی تعریف نشده است</p>';
}

export function roleOptionsHtml(roles = [], names = ROLE_LABELS_FA) {
  return roles.length
    ? roles.map((x) => `<button type="button" data-role="${esc(x)}">${esc(names[x] ?? x)}</button>`).join('')
    : '<p>هیچ نقش عملیاتی به این کاربر تخصیص داده نشده است.</p>';
}

export function taskOptionsHtml(tasks = [], actions = {}) {
  return tasks.length
    ? tasks
        .map(
          (x) =>
            `<div class="task-row"><b>${esc(x.title)} · ${esc(x.zone)}</b>${
              x.status === 'OPEN'
                ? `<button type="button" data-task="${esc(x.id)}">شروع</button>`
                : (actions[x.status] || [])
                    .map(
                      ([action, label]) =>
                        `<button type="button" data-task-action="${esc(action)}" data-task-id="${esc(x.id)}">${esc(label)}</button>`
                    )
                    .join('')
            }</div>`
        )
        .join('')
    : '<p>وظیفه مناسبی در صف نیست.</p>';
}

export function basketListHtml(baskets = []) {
  return baskets
    .map((x, i) => {
      const stage = stageBadgeInfo(x);
      const code = esc(x.rootBatchCode || x.code);
      const basketCode = esc(x.originContainerCode || x.containerCode || '');
      return `<div class="basket-item-row"><span>${i + 1}. <b>${code}</b>${basketCode ? ` · سبد ${basketCode}` : ''} · [${esc(stage.code)}] · گرید ${esc(x.grade)} — ${esc(Number(x.weightKg).toFixed(3))}kg</span><div class="basket-row-actions"><button type="button" class="ghost" data-edit-basket="${esc(x.id)}">ویرایش</button><button type="button" class="danger" data-delete-basket="${esc(x.id)}">حذف</button></div></div>`;
    })
    .join('');
}
