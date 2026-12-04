const service = "https://zongshi-cup-entry.soundhorse9.chatgpt.site/";
export const teamIdPattern = /^t[a-f0-9]{24}$/;
export const playerLanes = ["对抗路", "打野", "中路", "发育路", "游走"];
export const universityYears = ["大一", "大二", "大三", "大四及以上", "研究生"];
export const seatLabel = { starter: "首发", reserve: "替补" };

// Describe uncertainty in the action the player just took, without retrying it.
export function unavailableMessage(action, payload) {
  const messages = {
    enroll: "暂时无法确认报名是否成功。请保留登录码和草稿，稍后用登录码查看；如果刚才在修改资料，也请先查看修改是否已保存。先不要重新报名。",
    state: "暂时无法读取你的报名，登录还没完成。请保留登录码，稍后重新登录，不要重复报名。",
    market: "暂时加载不了招募队伍，请稍后刷新。你也可以先保存报名草稿。",
    recruitment: "暂时无法确认队伍设置是否已保存。请稍后刷新队伍信息，核对后再修改。",
    invitations: "暂时加载不了组队邀请，请稍后点“刷新邀请”。",
    recruitable: "暂时加载不了可邀请的选手，请稍后重试。",
    listing: "暂时无法确认邀请设置是否已保存。请稍后刷新邀请，查看当前开关状态。",
    invite: "暂时无法确认邀请是否发出。请稍后刷新邀请，查看“发出的邀请”，先不要重复发送。",
    "invite-decision": "暂时无法确认邀请是否处理成功。请稍后刷新邀请和队伍状态，再决定下一步。",
    join: "暂时无法确认是否已入队。请稍后登录查看队伍状态，先不要重新报名。",
    apply: "暂时无法确认入队申请是否发出。请稍后登录查看申请记录，先不要重复申请。",
    decision: "暂时无法确认入队申请是否处理成功。请稍后刷新队员名单和申请记录。",
  };
  if (action === "conversation") return payload?.message
    ? "暂时无法确认留言是否发送成功。请稍后刷新留言，先不要重复发送。"
    : "暂时加载不了留言，请稍后点“刷新留言”。";
  return messages[action] || "暂时无法确认这次操作是否完成。请稍后刷新查看结果，再决定是否重试。";
}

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
      const error = Error(reply.status >= 500 ? unavailableMessage(action, payload) : record.error || unavailableMessage(action, payload));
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
    throw Error(unavailableMessage(action, payload));
  } finally {
    clearTimeout(timeout);
  }
}
