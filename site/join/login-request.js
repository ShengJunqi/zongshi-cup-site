// Reopening and logging in are read-only. Never retry through enrollment.
export function createLoginRequest(api, view) {
  let pending = false;
  return async (key, automatic = false) => {
    if (pending) return false;
    pending = true;
    let found = false;
    try {
      view.start(automatic);
      const state = await api("state", key, {});
      found = true;
      view.show(state, key);
      view.success(automatic);
      return true;
    } catch (error) {
      view.failure(found
        ? "报名已找到，但页面没有显示完整。请刷新后用原登录码重试，不要重新报名。"
        : error.message, automatic);
      return false;
    } finally {
      pending = false;
      view.finish();
    }
  };
}
