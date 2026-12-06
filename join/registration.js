import { createReceiptSession } from "./receipt-session.js?v=1";
import { parseReceipt } from "./receipt-input.js?v=20261204";
import { teamApi, teamIdPattern, playerLanes, universityYears, seatLabel } from "./registration-api.js?v=20261204";
import { connectInvitations, useInvitationReceipt } from "./roster-invitations.js?v=20261204";
import { submitOrRecover, submissionError } from "./submission-request.js?v=20261204-confirmed";
import { createLoginRequest } from "./login-request.js?v=20261206";

const byId = id => document.getElementById(id);
const form = byId("entry-form");
const lookup = byId("lookup-form");
const recruitment = byId("recruit-form");
const status = byId("entry-result");
const receiptPattern = /^[a-f0-9]{48}$/;
let tabStore, deviceStore;
try { tabStore = window.sessionStorage; } catch {}
try { deviceStore = window.localStorage; } catch {}
const receiptSession = createReceiptSession(tabStore, deviceStore);
const rememberDevice = byId("remember-device");
const pendingName = "zongshi-cup-site:s2:pending-details";
const transferName = "zongshi-cup-site:s2:draft-transfer";
const routeNames = { solo: "个人找队", captain: "队长建队", member: "凭码入队" };
const requestStatus = { pending: "等待队长处理", accepted: "已通过", declined: "申请未通过", closed: "申请已关闭" };
const profileFields = ["school","year","age","region","gameId","rank","score","primary","secondary","heroes","heroPower","notes","natGroup","natCredits"];
const params = new URLSearchParams(location.search);
const match = params.get("team") || "";
const requestedTeam = teamIdPattern.test(match) ? match : "";
const fragment = /^#invite=([A-F0-9]{24})$/i.exec(location.hash);
let marketTeam;
let receipt = "";
let confirmed = false;
let current = null;
let editing = false;
let busy = false;
let submissionInFlight = false;
let returning = false;
const progress = byId("submission-progress");

function submissionFeedback(kind, title, detail) {
  const panel = byId("submission-feedback");
  panel.hidden = false;
  panel.dataset.kind = kind;
  byId("submission-heading").textContent = title;
  byId("submission-detail").textContent = detail;
  byId("pending-actions").hidden = confirmed || !receipt;
}

function startProgress(title) {
  submissionInFlight = true;
  byId("progress-heading").textContent = title;
  form.setAttribute("aria-busy", "true");
  if (typeof progress.showModal === "function") progress.showModal();
  else progress.setAttribute("open", "");
}

function finishProgress() {
  submissionInFlight = false;
  form.removeAttribute("aria-busy");
  if (typeof progress.close === "function") progress.close();
  else progress.removeAttribute("open");
  byId("submission-feedback").scrollIntoView({ block: "start" });
  byId("submission-heading").focus({ preventScroll: true });
}

progress.addEventListener("cancel", event => { if (submissionInFlight) event.preventDefault(); });
window.addEventListener("beforeunload", event => {
  if (submissionInFlight || (receipt && !confirmed && !returning)) {
    event.preventDefault();
    event.returnValue = "";
  }
});

function saved(key) {
  try { return JSON.parse(sessionStorage.getItem(key)); }
  catch { return null; }
}

function keep(key, data) {
  try {
    if (data === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(data));
  } catch { /* The visible form and receipt remain usable. */ }
}

function remember() {
  const persisted = receiptSession.save(receipt, confirmed || returning, rememberDevice.checked);
  byId("remember-status").textContent = receipt && rememberDevice.checked
    ? persisted ? "已设置在这台设备上保持登录 30 天。也请下载登录码，换设备或清理浏览器后还用得上。" : "浏览器没有保存登录状态。请下载登录码，关闭页面后需要重新输入。"
    : "公共电脑不要勾选。换设备仍需要登录码，请另外下载保存。";
}

function rosterTemplate(root) {
  root.append(byId("roster-fields").content.cloneNode(true));
  for (const lane of playerLanes) {
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.name = "needs";
    check.value = lane;
    label.append(check, " " + lane);
    root.querySelector("[data-lane-checks]").append(label);
  }
  root.addEventListener("change", () => syncRecruitment(root));
  syncRecruitment(root);
}

function syncRecruitment(root) {
  const controls = root.querySelector("[data-needs]");
  const open = root.querySelector("[name=open]").checked;
  const incomplete = root.querySelector("[name=incomplete]").checked;
  controls.hidden = controls.disabled = !open && !incomplete;
  root.querySelector("[name=recruitSeat]").disabled = !open;
  for (const field of root.querySelectorAll("[name=starter]")) field.required = !incomplete;
}

function readRecruitment(root) {
  const get = name => root.querySelector("[name=" + name + "]");
  return {
    starters: Array.from(root.querySelectorAll("[name=starter]"), field => field.value.trim()),
    reserves: get("reserves").value.split(/\r?\n/).map(value => value.trim()).filter(Boolean),
    incomplete: get("incomplete").checked,
    open: get("open").checked,
    seat: get("recruitSeat").value,
    minRank: get("minRank").value,
    needs: Array.from(root.querySelectorAll("[name=needs]:checked"), item => item.value),
  };
}

function setRecruitment(root, value = {}) {
  const get = name => root.querySelector("[name=" + name + "]");
  Array.from(root.querySelectorAll("[name=starter]")).forEach((field, i) => { field.value = value.starters?.[i] || ""; });
  get("reserves").value = (value.reserves || []).join("\n");
  get("incomplete").checked = Boolean(value.incomplete);
  get("open").checked = Boolean(value.open);
  get("recruitSeat").value = value.seat || "starter";
  get("minRank").value = value.minRank || "";
  for (const lane of root.querySelectorAll("[name=needs]")) lane.checked = (value.needs || []).includes(lane.value);
  syncRecruitment(root);
}

function syncForm() {
  const fields = form.elements;
  const route = fields.route.value;
  const captain = route === "captain" && !editing;
  const member = route === "member" && !editing;
  byId("captain-fields").hidden = byId("captain-fields").disabled = !captain;
  byId("member-fields").hidden = byId("member-fields").disabled = !member;
  fields.teamName.required = captain;
  fields.joinCode.required = member;
  fields.shareGroupNickname.disabled = !fields.groupNickname.value.trim();
  const highSchool = fields.year.value === "高三";
  const canAskCredits = universityYears.includes(fields.year.value) || (highSchool && fields.natGroup.value === "yes");
  byId("nat-options").hidden = byId("nat-options").disabled = !highSchool && !canAskCredits;
  byId("nat-group").hidden = fields.natGroup.disabled = !highSchool;
  byId("nat-credit").hidden = fields.natCredits.disabled = !canAskCredits;
  fields.secondary.setCustomValidity(fields.secondary.value && fields.secondary.value === fields.primary.value ? "第二个分路不能和主玩分路一样；没有可以不选。" : "");
}

function readDraft() {
  const e = form.elements;
  const profile = {};
  for (const key of profileFields) {
    if (!e[key].disabled) profile[key] = key === "age" ? (e.age.value ? Number(e.age.value) : null) : e[key].value.trim();
  }
  const nickname = e.groupNickname.value.trim();
  profile.groupContact = { nickname, shareWithTeam: Boolean(nickname) && e.shareGroupNickname.checked };
  const data = { route: e.route.value, name: e.name.value.trim(), contact: e.contact.value.trim(), profile };
  if (!editing && data.route === "captain") {
    data.teamName = e.teamName.value.trim();
    data.recruitment = readRecruitment(byId("first-roster"));
  }
  if (!editing && data.route === "member") {
    data.joinCode = e.joinCode.value.trim();
    data.seat = e.seat.value;
  }
  return data;
}

function fillForm(data) {
  if (!data) return;
  if (Object.hasOwn(routeNames, data.route)) form.elements.route.value = data.route;
  for (const field of ["name", "contact", "teamName", "joinCode", "seat"]) {
    if (typeof data[field] === "string") form.elements[field].value = data[field];
  }
  for (const field of profileFields) form.elements[field].value = data.profile?.[field] ?? "";
  form.elements.groupNickname.value = data.profile?.groupContact?.nickname || "";
  form.elements.shareGroupNickname.checked = data.profile?.groupContact?.shareWithTeam === true;
  if (data.recruitment) setRecruitment(byId("first-roster"), data.recruitment);
  syncForm();
}

function showForm() {
  byId("receipt-panel").hidden = !receipt || !confirmed;
  byId("receipt").value = confirmed ? receipt : "";
  lookup.elements.key.value = confirmed ? receipt : "";
  byId("receipt-label").textContent = "登录码（查看或修改报名用，请保存）";
  byId("copy-key").textContent = "复制登录码";
  byId("edit-entry").hidden = !current || editing;
  byId("cancel-edit").hidden = !editing;
  form.hidden = (confirmed && !editing) || returning;
  for (const mode of form.querySelectorAll("[name=route]")) mode.disabled = editing;
  byId("submit-entry").textContent = editing ? "保存个人资料" : receipt && !confirmed ? "继续提交这份报名" : "提交报名";
  syncForm();
}

function element(tag, text, css) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (css) node.className = css;
  return node;
}

function memberInfo(player) {
  const positions = [player.primary, player.secondary].filter(Boolean).join("／");
  return [player.name, player.isCaptain ? "队长" : seatLabel[player.seat], positions, player.rank, player.score, player.heroes && "擅长："+player.heroes, player.heroPower && "战力（自报）："+player.heroPower, player.notes && "补充："+player.notes].filter(Boolean).join(" · ");
}

function currentRoster(roster) {
  const root = byId("team-members");
  const { starters, reserves } = roster.settings;
  const startersJoined = roster.members.filter(member => member.seat === "starter").length;
  const status = startersJoined >= 5 ? "首发已齐" : "还缺 " + (5 - startersJoined) + " 个首发";
  root.replaceChildren(element("p", "已正式入队的首发 " + startersJoined + " / 5 · " + status));
  const list = element("ul", "", "roster-list");
  for (const member of roster.members) list.append(element("li", memberInfo(member)));
  root.append(list);
  if (starters.some(Boolean) || reserves.length) {
    const names = [current.name, ...starters.map(name => name || "待补")].join("、");
    root.append(element("p", "计划首发名单（填昵称不代表已入队）· " + names, "entry-note"));
    if (reserves.length) root.append(element("p", "计划替补名单 · " + reserves.join("、"), "entry-note"));
  }
  const settings = byId("team-roster-settings");
  settings.hidden = roster.locked;
  if (!roster.locked) setRecruitment(byId("manage-roster"), roster.settings);
  else root.append(element("p", "队伍已排入小组，名单调整请联系赛务。", "entry-note"));
  const incoming = byId("incoming-applications");
  incoming.replaceChildren();
  if (!roster.applicants.length) incoming.append(element("p", "暂无待处理申请。", "entry-note"));
  if (roster.locked) return;
  for (const player of roster.applicants) {
    const row = element("div", "", "application-row");
    const buttons = element("div", "", "entry-actions");
    for (const [decision, label] of [["accept", "同意入队"], ["decline", "拒绝申请"]]) {
      const button = element("button", label, decision === "accept" ? "entry-primary" : "entry-secondary");
      button.type = "button";
      button.addEventListener("click", () => action(button, byId("roster-result"), async () => {
        showState(await teamApi("decision", receipt, { player: player.id, decision }), receipt);
        byId("roster-result").textContent = decision === "accept" ? "已通过申请，队员名单已更新。" : "已拒绝这条入队申请。";
      }));
      buttons.append(button);
    }
    row.append(element("p", memberInfo(player)), buttons);
    incoming.append(row);
  }
}

function syncApplication() {
  const panel = byId("selected-application");
  const previous = current?.requests.find(item => item.teamId === requestedTeam);
  panel.hidden = !requestedTeam || !marketTeam || !current || Boolean(current.teamId) || !current.profile || Boolean(previous);
  if (!panel.hidden) byId("selected-application-text").textContent = "向「" + marketTeam.name + "」申请" + seatLabel[marketTeam.seat] + "，队长将看到你的比赛昵称、分路和段位。";
}

function showState(state, key) {
  receipt = key;
  confirmed = true;
  current = state;
  editing = false;
  returning = false;
  byId("account-title").textContent = "已登录 · 我的报名";
  byId("account-current").hidden = false;
  byId("lookup-form").hidden = true;
  byId("account-summary").textContent = "当前登录：" + [state.name, state.team || "暂未加入队伍", state.captain ? "队长" : "选手"].join(" · ");
  byId("captain-dashboard-link").hidden = !state.captain;
  byId("enroll-title").textContent = "我的报名";
  keep(pendingName, null);
  remember();
  showForm();
  submissionFeedback("success", "已找到你的报名", state.captain
    ? "请保存自己的登录码。邀请队员时，请把下方的入队码或入队链接私发给队友。"
    : state.teamId ? "你已经加入队伍。请保存登录码，以后回来查看或修改报名。"
      : "你的个人报名已登记。请保存登录码，接下来可以找队伍或查看邀请。");
  status.textContent = state.profile ? "报名已登记。请保存登录码，以后可以回来查看或修改。" : "已找到旧报名。点「补齐选手资料」补填学校、游戏 ID 和分路。";
  byId("edit-entry").textContent = state.profile ? "修改选手资料" : "补齐选手资料";
  const team = byId("team-result");
  team.replaceChildren(element("p", [state.name, state.team || routeNames[state.route], state.teamId && seatLabel[state.seat]].filter(Boolean).join(" · ")));
  if (state.captain) {
    const invite = element("p", "队员入队码：" + state.joinCode);
    const copy = element("button", "复制入队码", "entry-secondary");
    copy.type = "button";
    copy.addEventListener("click", async () => { if (await copyText(state.joinCode)) copy.textContent = "已复制入队码"; });
    const share = element("button", "复制入队链接", "entry-secondary");
    share.type = "button";
    share.addEventListener("click", async () => {
      const url = new URL(location.pathname, location.origin);
      url.hash = "invite=" + state.joinCode;
      if (await copyText(url.href)) share.textContent = "已复制入队链接";
    });
    const options = element("div", "", "entry-actions");
    options.append(copy, share);
    team.append(invite, options, element("p", "队友可用入队码或链接加入。登录码留给自己。", "entry-note"));
  }
  byId("my-team").hidden = !state.captain;
  if (state.roster) currentRoster(state.roster);
  byId("find-team").hidden = Boolean(state.teamId);
  byId("join-existing").hidden = !state.profile;
  const outbox = byId("sent-applications");
  outbox.replaceChildren();
  if (state.requests.length) {
    const list = element("ul", "", "roster-list");
    for (const request of state.requests) list.append(element("li", request.team + " · " + requestStatus[request.status]));
    outbox.append(list);
  }
  syncApplication();
  byId("invite-jump").hidden = false;
  const contacts = byId("team-contacts");
  contacts.hidden = !state.teamId;
  contacts.querySelector("ul").replaceChildren(...(state.teamContacts || []).map(person =>
    element("li", person.name + " · 群昵称 " + person.nickname)));
  useInvitationReceipt(key, state.profile?.groupContact?.nickname || "");
}

connectInvitations(showState);

async function action(button, feedback, task) {
  if (busy) { feedback.textContent = "上一项操作还在处理，请稍等。"; return; }
  busy = true;
  if (button) button.disabled = true;
  feedback.textContent = "正在处理，请稍等…";
  try { await task(); }
  catch (error) { feedback.textContent = error.message; }
  finally {
    if (button) button.disabled = false;
    busy = false;
  }
}

const loginButton = lookup.querySelector('button[type="submit"]');
const login = createLoginRequest(teamApi, {
  start(automatic) {
    busy = true;
    loginButton.disabled = true;
    loginButton.textContent = "正在登录…";
    lookup.setAttribute("aria-busy", "true");
    byId("account-title").textContent = automatic ? "正在恢复登录" : "正在登录";
    byId("lookup-result").textContent = "正在读取你的报名，请稍等。不会重新提交报名。";
  },
  show: showState,
  success(automatic) {
    byId("lookup-result").textContent = "登录成功。下面可以打开我的报名；队长可以进入队长管理。";
    if (!automatic) {
      lookup.elements.key.blur();
      byId("account").scrollIntoView({ block: "start" });
      byId("account-summary").focus({ preventScroll: true });
    }
  },
  failure(message, automatic) {
    lookup.hidden = false;
    byId("account-title").textContent = automatic ? "还没恢复登录，请重试" : "这次登录没有完成";
    byId("lookup-result").textContent = message;
    byId("account").scrollIntoView({ block: "start" });
    byId("lookup-result").focus({ preventScroll: true });
  },
  finish() {
    busy = false;
    loginButton.disabled = false;
    loginButton.textContent = "登录查看报名";
    lookup.removeAttribute("aria-busy");
  },
});

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    byId("clipboard-box").hidden = true;
    return true;
  } catch {
    const input = byId("clipboard-text");
    byId("clipboard-box").hidden = false;
    input.value = value;
    input.focus();
    input.select();
    return false;
  }
}

function formatDraft(data) {
  const p = data.profile;
  const details = [
    ["学校", p.school], ["年级", p.year], ["年龄（周岁）", p.age],
    ["比赛昵称", data.name], ["赛事微信群昵称（自填）", p.groupContact?.nickname], ["报名方式", routeNames[data.route]],
    ["国服区服", p.region], ["游戏 ID", p.gameId], ["段位", p.rank], ["分数或星数", p.score],
    ["主玩分路", p.primary], ["也能打的分路", p.secondary], ["联系方式", data.contact],
    ["擅长英雄", p.heroes], ["英雄战力（自报）", p.heroPower], ["额外补充", p.notes],
    ["队名", data.teamName], ["入队码", data.joinCode], ["参赛身份", data.seat && seatLabel[data.seat]],
    ["已知首发", data.recruitment?.starters.filter(Boolean).join("、")],
    ["替补", data.recruitment?.reserves.join("、")],
    ["需要补位", data.recruitment?.incomplete && [data.recruitment.needs.join("、") || "分路不限", data.recruitment.minRank || "段位不限"].join(" · ")],
    ["公开招募", data.recruitment?.open && [seatLabel[data.recruitment.seat], data.recruitment.needs.join("、") || "分路不限", data.recruitment.minRank || "段位不限"].join(" · ")],
    ["NAT 红包群意向", p.natGroup && (p.natGroup === "yes" ? "是" : "否")],
    ["校外转学分意向", ({ yes: "有", no: "没有", unsure: "不确定" })[p.natCredits]],
  ];
  return ["宗师杯 S2 报名草稿（仅保存草稿不算报名成功）", ...details.filter(([, value]) => value).map(([key, value]) => key + "：" + value)].join("\n");
}

for (const select of form.querySelectorAll("[data-lanes]")) {
  for (const lane of playerLanes) select.add(new Option(lane, lane));
}
rosterTemplate(byId("first-roster"));
rosterTemplate(byId("manage-roster"));
const stored = receiptSession.load();
rememberDevice.checked = stored?.remembered === true;
if (stored && receiptPattern.test(stored.key)) {
  receipt = stored.key;
  returning = stored.confirmed === true;
}
if (!returning) fillForm(saved(pendingName));
if (fragment) {
  const invite = fragment[1].toUpperCase();
  form.elements.route.value = "member";
  form.elements.joinCode.value = invite;
  byId("join-existing").elements.joinCode.value = invite;
  history.replaceState(null, "", "#enroll");
  const note = byId("market-intent");
  note.textContent = "已填入队长的入队码。第一次报名请填写资料；已报过名请先登录，再入队。";
  note.hidden = false;
}
lookup.hidden = false;
showForm();
if (returning) lookup.elements.key.value = receipt;

form.addEventListener("change", syncForm);
form.elements.groupNickname.addEventListener("input", syncForm);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (busy) return;
  const data = readDraft();
  const hadReceipt = Boolean(receipt);
  if (!receipt) {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    receipt = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    remember();
  }
  keep(pendingName, data);
  showForm();
  const wasEditing = editing;
  startProgress(wasEditing ? "正在保存修改" : "正在提交报名");
  try {
    await action(event.submitter, status, async () => {
      try {
        const state = await submitOrRecover(teamApi, receipt, data, { hadReceipt, editing: wasEditing });
        showState(state, receipt);
        submissionFeedback("success", wasEditing ? "修改已保存" : "报名成功", state.captain
          ? "队伍已登记。先保存自己的登录码，再把下方的入队码或入队链接私发给队友。"
          : state.teamId ? "你已正式加入队伍。请保存下方的登录码，以后可以查看或修改报名。"
            : "个人报名已登记。请保存下方的登录码，接下来可以去选手市场找队伍。" );
      } catch (error) {
        const notice = submissionError(error, wasEditing);
        submissionFeedback(notice.kind, notice.title, notice.detail);
        throw error;
      }
    });
  } finally { finishProgress(); }
});

byId("check-pending").addEventListener("click", async event => {
  if (busy || !receipt || confirmed) return;
  startProgress("正在查询报名结果");
  try {
    await action(event.currentTarget, status, async () => {
      try {
        showState(await teamApi("state", receipt, {}), receipt);
        submissionFeedback("success", "已确认报名成功", "已找到你之前提交的报名，不需要重新报名。请保存下方的登录码。" );
      } catch (error) {
        submissionFeedback("unconfirmed", error.status === 404 ? "暂未查到报名记录" : "报名结果仍待确认", error.status === 404
          ? "这次查询还没有找到已保存的报名。请保留当前资料，稍后再查；需要重试时，用下方“继续提交这份报名”，不要另外新建。"
          : "暂时无法读取报名结果。请保存待确认报名备份，再联系工作人员核对；不要另外重新报名。" );
        throw error;
      }
    });
  } finally { finishProgress(); }
});

byId("backup-pending").addEventListener("click", () => {
  if (!receipt || confirmed || busy) return;
  const draft = saved(pendingName) || readDraft();
  const content = ["宗师杯 S2 · 待确认报名备份（不是报名成功凭证，请勿公开）",
    "服务器尚未确认报名成功。保留此文件，不要另外重新报名。",
    "稍后可将此文件全文粘贴到官网登录框查询；查到报名后才算确认成功。",
    "查询凭据：", receipt, "", formatDraft(draft)].join("\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = "宗师杯S2-待确认报名备份-请勿公开.txt"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  byId("pending-backup-status").textContent = "已发起下载，请确认文件已保存。这个备份不代表报名成功；微信中下载不了时，先用下方“复制报名草稿”保存资料。";
});

lookup.addEventListener("submit", event => {
  event.preventDefault();
  const result = byId("lookup-result");
  if (busy) { result.textContent = "正在处理上一项操作，请稍等。"; return; }
  let key;
  try { key = parseReceipt(lookup.elements.key.value); }
  catch (error) { result.textContent = error.message; return; }
  lookup.elements.key.value = key;
  if (receipt && receipt !== key && !confirm("请先保存当前登录码。要切换到另一位选手的报名吗？")) return;
  void login(key);
});

lookup.elements.key.addEventListener("paste", event => {
  const copied = event.clipboardData?.getData("text");
  if (!copied) return;
  try {
    const key = parseReceipt(copied);
    event.preventDefault();
    lookup.elements.key.value = key;
    byId("lookup-result").textContent = "登录码格式正确，请点“登录查看报名”。";
  } catch (error) {
    byId("lookup-result").textContent = error.message;
  }
});

byId("edit-entry").addEventListener("click", () => {
  if (!current || busy) return;
  editing = true;
  fillForm(current);
  showForm();
  form.elements.school.focus();
});

byId("cancel-edit").addEventListener("click", () => {
  editing = false;
  keep(pendingName, null);
  showForm();
});

byId("new-entry").addEventListener("click", () => {
  if (busy || !confirm("请先下载当前登录码。此操作只退出当前登录，原报名和队伍保留。继续为另一位选手报名吗？")) return;
  receipt = "";
  receiptSession.clear();
  rememberDevice.checked = false;
  byId("account-current").hidden = true;
  byId("lookup-form").hidden = false;
  byId("enroll-title").textContent = "个人与队伍报名";
  current = null;
  returning = false;
  byId("account-title").textContent = "已报过名？登录查看";
  byId("submission-feedback").hidden = true;
  byId("pending-backup-status").textContent = "";
  useInvitationReceipt("");
  byId("invite-jump").hidden = true;
  byId("team-contacts").hidden = true;
  byId("team-contacts").querySelector("ul").replaceChildren();
  confirmed = editing = false;
  keep(pendingName, null);
  remember();
  form.reset();
  status.textContent = byId("lookup-result").textContent = byId("team-result").textContent = "";
  byId("find-team").hidden = byId("my-team").hidden = byId("clipboard-box").hidden = true;
  showForm();
  form.elements.school.focus();
});

byId("copy-key").addEventListener("click", async () => {
  if (confirmed && receipt && await copyText(receipt)) byId("copy-key").textContent = "已复制";
});

byId("copy-draft").addEventListener("click", async () => {
  const data = readDraft();
  if (!data.profile.school) { form.elements.school.focus(); status.textContent = "请先填写学校。"; return; }
  if (await copyText(formatDraft(data))) status.textContent = "报名草稿已复制，可以私下交给赛务核对。";
});

byId("download-draft").addEventListener("click", () => {
  const data = readDraft();
  if (!data.profile.school) { form.elements.school.focus(); status.textContent = "请先填写学校。"; return; }
  const url = URL.createObjectURL(new Blob([formatDraft(data)], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "宗师杯S2-报名草稿-待提交.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
  status.textContent = "已下载报名草稿。";
});

byId("open-draft").addEventListener("click", () => {
  const data = readDraft();
  if (data.name) keep(transferName, data);
});

recruitment.addEventListener("submit", event => {
  event.preventDefault();
  const feedback = byId("roster-result");
  action(event.submitter, feedback, async () => {
    showState(await teamApi("recruitment", receipt, readRecruitment(byId("manage-roster"))), receipt);
    feedback.textContent = "名单和招募要求已保存。";
  });
});

byId("join-existing").addEventListener("submit", event => {
  event.preventDefault();
  const feedback = byId("join-result");
  const payload = Object.fromEntries(new FormData(event.currentTarget));
  action(event.submitter, feedback, async () => {
    showState(await teamApi("join", receipt, payload), receipt);
    status.textContent = "已凭码加入「" + current.team + "」。";
    byId("enroll").scrollIntoView({ block: "start" });
  });
});

byId("apply-selected").addEventListener("click", event => {
  const feedback = byId("join-result");
  action(event.currentTarget, feedback, async () => {
    showState(await teamApi("apply", receipt, { teamId: requestedTeam }), receipt);
    feedback.textContent = "入队申请已发出，等队长处理。以后可登录查看结果。";
  });
});

if (returning && receipt) void login(receipt, true);
else if (receipt) {
  status.textContent = "上次提交的结果尚未确认。请先查询，不要另外重新报名。";
  submissionFeedback("unconfirmed", "上次报名结果待确认", "请先点“查询报名结果”。要关闭页面，请先保存待确认报名备份；下方可以继续填写这份资料。" );
}

if (requestedTeam) {
  const note = byId("market-intent");
  note.textContent = "先完成个人报名；已报过名就先登录，再向队长申请入队。";
  note.hidden = false;
  teamApi("market").then(data => {
    marketTeam = data.teams.find(team => team.id === requestedTeam);
    note.textContent = marketTeam ? "你选了「" + marketTeam.name + "」。完成个人报名后可向队长申请。" : "这支队伍的招募已结束，可以从选手市场再看看。";
    syncApplication();
  }).catch(() => { note.textContent = "暂时连不上选手市场，可以先填写或保存报名资料。"; });
}

rememberDevice.addEventListener("change", remember);
byId("refresh-account").addEventListener("click", event => {
  if(receipt) action(event.currentTarget, byId("lookup-result"), async()=>{
    showState(await teamApi("state",receipt,{}),receipt);
    byId("lookup-result").textContent="队伍状态、申请和邀请已刷新。";
  });
});
byId("logout-entry").addEventListener("click",()=>{
  if(busy || !confirm("退出登录不会退队或撤回报名。请先保存登录码，下次仍可登录。现在退出吗？"))return;
  receiptSession.clear();keep(pendingName,null);keep(transferName,null);
  location.replace(location.pathname+"#account");location.reload();
});
byId("download-receipt").addEventListener("click",()=>{
  if(!receipt || !confirmed)return;
  const content=["宗师杯 S2 · 登录码（请勿公开）",current?.name||"",current?.team||"",receipt,
    "登录：https://shengjunqi.github.io/zongshi-cup-site/join/#account",
    "登录码用于查看或修改自己的报名和队伍。不要发群或交给队友；邀请队友请分享入队码。",
    "补发登录码后旧登录码将失效。"].join("\n");
  const url=URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="宗师杯S2-登录码-请勿公开.txt";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
