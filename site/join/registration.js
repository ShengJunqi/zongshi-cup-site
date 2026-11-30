"use strict";

// Set this to the approved receipt service after a hosting change.
// The explicit HTML hrefs also serve browsers without JavaScript.
const enrollmentOrigin = "https://zongshi-cup-entry.soundhorse9.chatgpt.site/";
for (const link of document.querySelectorAll("[data-official]")) {
  const destination = new URL(enrollmentOrigin);
  destination.hash = link.dataset.official;
  link.href = destination.href;
}

const byId = id => document.getElementById(id);
const form = byId("entry-form");
const lookup = byId("lookup-form");
const status = byId("entry-result");
const storageName = "zongshi-cup-site:s2:private-entry";
const pendingName = "zongshi-cup-site:s2:pending-details";
const transferName = "zongshi-cup-site:s2:draft-transfer";
const routeNames = {solo:"个人报名", captain:"队长建队", member:"队员加入"};
const receiptPattern = /^[a-f0-9]{48}$/;
let key = "";
let confirmed = false;
let sending = false;
try {
  const saved = JSON.parse(sessionStorage.getItem(storageName));
  if (saved && receiptPattern.test(saved.key)) {
    key = saved.key;
    confirmed = saved.confirmed === true;
  }
} catch { /* Storage can be unavailable in some in-app browsers. */ }

function remember() {
  try {
    if (key) sessionStorage.setItem(storageName, JSON.stringify({key,confirmed}));
    else sessionStorage.removeItem(storageName);
  } catch { /* The on-screen private code remains available. */ }
}

function showKey() {
  byId("receipt-panel").hidden = !key;
  byId("receipt").value = key;
  byId("receipt-label").textContent = confirmed ? "私人报名回执" : "私人查询码（等待确认收件）";
  lookup.elements.key.value = key;
  form.hidden = confirmed;
  byId("copy-key").textContent = confirmed ? "复制私人回执" : "复制查询码";
}

function syncRoute() {
  const route = form.elements.route.value;
  byId("team-name").hidden = route !== "captain";
  byId("team-code").hidden = route !== "member";
  form.elements.teamName.required = route === "captain";
  form.elements.joinCode.required = route === "member";
}

function readDraft() {
  const e = form.elements;
  const route = e.route.value;
  const record = {route, name:e.name.value.trim(), contact:e.contact.value.trim()};
  if (route === "captain") record.teamName = e.teamName.value.trim();
  if (route === "member") record.joinCode = e.joinCode.value.trim();
  return record;
}

function keepPending(data) {
  try {
    if (data) sessionStorage.setItem(pendingName,JSON.stringify(data));
    else sessionStorage.removeItem(pendingName);
  } catch { /* The form stays in memory if the browser blocks tab storage. */ }
}

function restorePending() {
  if (!key || confirmed) return;
  try {
    const data = JSON.parse(sessionStorage.getItem(pendingName));
    if (!data || !Object.hasOwn(routeNames,data.route)) return;
    form.elements.route.value = data.route;
    for (const field of ["name","contact","teamName","joinCode"]) {
      if (typeof data[field] === "string") form.elements[field].value = data[field].slice(0,form.elements[field].maxLength);
    }
  } catch { /* A user may still type the fields again with the same receipt. */ }
}

async function copyOrSelect(value) {
  try {
    await navigator.clipboard.writeText(value);
    byId("clipboard-box").hidden = true;
    return true;
  } catch {
    byId("clipboard-text").value = value;
    byId("clipboard-box").hidden = false;
    byId("clipboard-text").focus();
    byId("clipboard-text").select();
    return false;
  }
}

async function postEntry(path, receipt, data) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);
  try {
    const r = await fetch(new URL(path, enrollmentOrigin), {
      method:"POST", mode:"cors", credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer",
      headers:{"Content-Type":"application/json", Authorization:"Bearer " + receipt},
      body:JSON.stringify(data), signal:controller.signal
    });
    if (!r.headers.get("content-type")?.includes("application/json")) throw Error();
    const body = await r.json();
    if (!r.ok) {
      const error = Error(body.error || "收件服务暂时不可用。");
      error.status = r.status;
      throw error;
    }
    if (!/^p[a-f0-9]{24}$/.test(body?.id) || !Object.hasOwn(routeNames, body.route)) throw Error();
    return body;
  } catch (error) {
    if (error.status) throw error;
    throw Error("暂时连不上收件服务，尚无法确认收件。请保留查询码重试，或复制资料私下联系赛务。");
  } finally { clearTimeout(timeout); }
}

function showConfirmed(me, receipt) {
  key = receipt;
  confirmed = true;
  keepPending(null);
  remember();
  showKey();
  status.textContent = "赛务已收到报名 · " + me.name + "（" + routeNames[me.route] + "）。请保存你的私人回执。";
  const parts = [];
  if (me.team) parts.push("队伍：" + me.team);
  if (me.captain && me.joinCode) parts.push("给队员的入队码：" + me.joinCode + "。只分享入队码，自己保留私人回执。");
  if (me.route === "solo" && !me.team) parts.push("等待赛务协助组队。");
  byId("team-result").textContent = parts.join(" ");
}

form.addEventListener("change", syncRoute);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (confirmed || sending) return;
  const previousAttempt = !!key;
  const data = readDraft();
  if (!key) {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    key = Array.from(bytes, x => x.toString(16).padStart(2,"0")).join("");
    remember();
  }
  keepPending(data);
  showKey();
  sending = true;
  byId("submit-entry").disabled = byId("new-entry").disabled = lookup.querySelector("button").disabled = true;
  status.textContent = "正在联系收件服务…";
  try {
    // A previous response may have been lost after the server committed it.
    if (previousAttempt) {
      let existing;
      try { existing = await postEntry("/api/me", key, {}); }
      catch (error) { if (error.status !== 404) throw error; }
      if (existing) { showConfirmed(existing,key); return; }
    }
    showConfirmed(await postEntry("/api/enroll", key, data),key);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    sending = false;
    byId("submit-entry").disabled = byId("new-entry").disabled = lookup.querySelector("button").disabled = false;
  }
});

lookup.addEventListener("submit", async event => {
  event.preventDefault();
  if (sending) return;
  const receipt = lookup.elements.key.value.trim().toLowerCase();
  if (!receiptPattern.test(receipt)) return;
  if (key && key !== receipt && !confirm("这将打开另一条报名。请先保留本标签页原有的私人查询码。")) return;
  sending = true;
  byId("submit-entry").disabled = byId("new-entry").disabled = lookup.querySelector("button").disabled = true;
  const output = byId("lookup-result");
  output.textContent = "正在查询…";
  try {
    const me = await postEntry("/api/me",receipt,{});
    showConfirmed(me,receipt);
    output.textContent = "确认已登记：" + me.name + " · " + routeNames[me.route] + (me.team ? " · " + me.team : "");
  } catch (error) {
    output.textContent = error.status === 404 ? "没有查到这条报名，请核对查询码；如上次未收到确认，可在原标签页重试。" : error.message;
  } finally {
    sending = false;
    byId("submit-entry").disabled = byId("new-entry").disabled = lookup.querySelector("button").disabled = false;
  }
});

byId("new-entry").addEventListener("click", () => {
  if (sending || !confirm("请先保存原查询码。是否清空这张表，开始另一份报名？")) return;
  key = "";
  confirmed = false;
  keepPending(null);
  remember();
  form.reset();
  syncRoute();
  showKey();
  status.textContent = "";
  byId("lookup-result").textContent = byId("team-result").textContent = "";
  byId("clipboard-text").value = "";
  byId("clipboard-box").hidden = true;
  form.elements.name.focus();
});
byId("copy-key").addEventListener("click", async () => {
  if (key && await copyOrSelect(key)) byId("copy-key").textContent = "已复制";
});
byId("copy-draft").addEventListener("click", async () => {
  const d = readDraft();
  if (!d.name) { form.elements.name.focus(); status.textContent = "请先填写比赛昵称。"; return; }
  const lines = ["宗师杯 S2 · 报名意向（待核对）", "比赛昵称：" + d.name, "报名方式：" + routeNames[d.route]];
  if (d.contact) lines.push("联系方式：" + d.contact);
  if (d.teamName) lines.push("队名：" + d.teamName);
  if (d.joinCode) lines.push("入队码：" + d.joinCode);
  if (await copyOrSelect(lines.join("\n"))) status.textContent = "报名摘要已复制，可私下联系赛务核对。";
});
byId("open-draft").addEventListener("click", () => {
  // Pass only on the explicit transition to the local preparation form.
  const draft = readDraft();
  if (!draft.name && !draft.contact && !draft.teamName && !draft.joinCode) return;
  try { sessionStorage.setItem(transferName,JSON.stringify(draft)); } catch { /* Offline form still opens. */ }
});
lookup.hidden = false;
restorePending();
syncRoute();
showKey();
if (key) status.textContent = confirmed ? "本标签页保存了之前已确认的私人回执。可在下方查询最新状态。" : "本标签页保存了一次待核对的查询码。请先核对，重试时会沿用同一码。";
