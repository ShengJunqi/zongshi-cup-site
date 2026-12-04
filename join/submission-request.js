// Keep the same private key across uncertain attempts; never retry a write automatically.
export async function submitOrRecover(api, key, data, { hadReceipt = false, editing = false } = {}) {
  if (hadReceipt && !editing) {
    let existing;
    try { existing = await api("state", key, {}); }
    catch (error) { if (error.status !== 404) throw error; }
    if (existing?.profile) return existing;
  }
  return api("enroll", key, data);
}

export function submissionError(error, editing = false) {
  const definite = error.status >= 400 && error.status < 500;
  return {
    kind: definite ? "needs-attention" : "unconfirmed",
    title: definite ? (editing ? "修改没有保存" : "这次提交没有完成")
      : (editing ? "修改结果待确认" : "报名结果待确认"),
    detail: definite ? error.message
      : editing ? "暂时无法确认修改是否保存。请先刷新报名资料核对，不要反复提交。"
        : "暂时无法确认报名是否成功。请先点“查询报名结果”；要关闭页面，请先保存待确认报名备份。不要另外重新报名。",
  };
}
