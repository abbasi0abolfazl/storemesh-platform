export function createNavigationHistory({ initialKey = 'dashboard', maxDepth = 40 } = {}) {
  let stack = initialKey ? [initialKey] : [];
  const drafts = new Map();

  const current = () => (stack.length ? stack[stack.length - 1] : null);
  const canGoBack = () => stack.length > 1;
  const peekPrevious = () => (stack.length > 1 ? stack[stack.length - 2] : null);

  const push = (key) => {
    if (!key) return current();
    if (current() === key) return key;
    stack.push(key);
    if (stack.length > maxDepth) stack = stack.slice(stack.length - maxDepth);
    return key;
  };

  const replace = (key) => {
    if (!key) return current();
    if (!stack.length) stack = [key];
    else stack[stack.length - 1] = key;
    return key;
  };

  const back = () => {
    if (stack.length > 1) stack.pop();
    return current();
  };

  const saveDraft = (key, data) => {
    if (!key) return;
    drafts.set(key, data && typeof data === 'object' ? { ...data } : data);
  };

  const getDraft = (key) => (drafts.has(key) ? drafts.get(key) : null);

  const clearDraft = (key) => {
    drafts.delete(key);
  };

  const reset = (key = initialKey) => {
    stack = key ? [key] : [];
    drafts.clear();
    return current();
  };

  return {
    current,
    canGoBack,
    peekPrevious,
    push,
    replace,
    back,
    saveDraft,
    getDraft,
    clearDraft,
    reset,
  };
}
