const service = "https://zongshi-cup-entry.soundhorse9.chatgpt.site/";
export const teamIdPattern = /^t[a-f0-9]{24}$/;
export const playerLanes = ["对抗路", "打野", "中路", "发育路", "游走"];
export const universityYears = ["大一", "大二", "大三", "大四及以上", "研究生"];
export const seatLabel = { starter: "首发", reserve: "替补" };

export async function teamApi(action, receipt, payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  const options = {
    method: payload === undefined ? "GET" : "POST",
    mode: "cors", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", signal: controller.signal,
  };
  if (payload !== undefined) {
    options.headers = { "Content-Type": "application/json", Authorization: "Bearer " + receipt };
    options.body = JSON.stringify(payload);
  }
  try {
    const reply = await fetch(new URL("/api/registration/" + action, service), options);
    if (!reply.headers.get("content-type")?.includes("application/json")) throw new Error();
    const record = await reply.json();
    if (!reply.ok) {
      const error = Error(record.error || "收件服务暂不可用。");
      error.status = reply.status;
      throw error;
    }
    const valid = action === "market" ? Array.isArray(record.teams)
      : action === "conversation" ? Array.isArray(record.messages) && typeof record.writable === "boolean"
      : /^p[a-f0-9]{24}$/.test(record.id);
    if (!valid) throw new Error();
    return record;
  } catch (error) {
    if (error.status) throw error;
    throw Error("暂时连不上收件服务。可下载草稿或保留查询码稍后重试。");
  } finally {
    clearTimeout(timeout);
  }
}
