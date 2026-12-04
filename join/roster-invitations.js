import { teamApi, seatLabel } from "./registration-api.js?v=20261204";

const byId = (id) => document.getElementById(id);
const root = byId("team-invitations");
const feedback = byId("invite-status");
const directory = byId("recruitable-list");
const listing = byId("roster-listing");
const conversation = byId("invite-chat");
const chatForm = byId("invite-chat-form");
const chatStatus = byId("invite-chat-status");
const messages = byId("invite-chat-log");
const inviteStatus = { pending:"等待选手答复", accepted:"已入队", declined:"已拒绝", closed:"已关闭" };
let key = "";
let groupNickname = "";
let active;
let panel;
let revision = 0;
let pending = false;
let openedDirectory = false;

function tag(name, copy, css) {
  const node = document.createElement(name);
  node.textContent = copy;
  if (css) node.className = css;
  return node;
}

function button(copy, task, css = "entry-secondary", status = feedback) {
  const node = tag("button", copy, css);
  node.type = "button";
  node.addEventListener("click", () => run(task, node, status));
  return node;
}

async function run(task, control, status = feedback) {
  if (!key || pending) return;
  pending = true;
  const runRevision = revision;
  if (control) control.disabled = true;
  status.textContent = "正在处理，请稍等…";
  try {
    const notice = await task(key);
    if (runRevision === revision) status.textContent = notice ?? "";
  } catch (error) {
    if (runRevision === revision) status.textContent = error.message;
  } finally {
    if (control) control.disabled = false;
    if (runRevision === revision) pending = false;
  }
}

function renderInvites() {
  byId("invite-owner-text").textContent = panel.captain
    ? "可以邀请正在找队伍的选手，也可以在这里查看他们的回复。"
    : "在这里查看队长发来的邀请。同意入队前，可以先留言聊一聊。";
  listing.hidden = !panel.canList;
  if (panel.canList) {
    byId("roster-listing-state").textContent = panel.listed
      ? "已开启“允许队长邀请我”。队长能查看你的比赛昵称、分路、段位和区服，也能向你发邀请；是否入队由你决定。"
      : "目前不接收新的邀请。开启后，已报名的队长可以查看你的游戏资料并邀请你。";
    byId("roster-listing-switch").textContent = panel.listed ? "关闭邀请" : "允许队长邀请我";
  }
  byId("recruitable-wrap").hidden = !panel.captain;
  for (const [field, outgoing] of [["incoming",false],["outgoing",true]]) {
    const section = byId("invite-" + field);
    section.hidden = outgoing !== panel.captain;
    const list = section.querySelector("[data-invites]");
    list.replaceChildren();
    for (const item of panel[field]) {
      const row = tag("div", "", "application-row");
      const actionBar = tag("div", "", "entry-actions");
      const title = outgoing ? item.name : item.team;
      row.append(tag("p", [title,seatLabel[item.seat],inviteStatus[item.status]].join(" · ")));
      if (!outgoing && !panel.teamId && item.status === "pending") {
        for (const [decision, label] of [["accept","同意并入队"],["decline","拒绝邀请"]]) {
          actionBar.append(button(label, async (receipt) => {
            const response = await teamApi("invite-decision",receipt,{teamId:item.teamId,decision});
            if (key !== receipt) return;
            panel = response;
            renderInvites();
            if (decision === "accept") {
              const state = await teamApi("state",receipt,{});
              if (key === receipt) updateReceipt(state,receipt);
            }
            return decision === "accept" ? "已加入队伍。" : "已拒绝邀请。";
          }, decision === "accept" ? "entry-primary" : "entry-secondary"));
        }
      }
      actionBar.append(button(item.status === "closed" || item.status === "declined" ? "查看留言" : "组队留言",
        async receipt => {
          active = { teamId:item.teamId,player:item.player };
          chatForm.reset();
          chatForm.dataset.messageId = "";
          await refreshChat(receipt);
          conversation.scrollIntoView({behavior:"smooth",block:"nearest"});
        }));
      row.append(actionBar);
      list.append(row);
    }
    if (!panel[field].length) list.append(tag("p", outgoing ? "还没有发出邀请。" : "暂时没有收到组队邀请。", "entry-note"));
  }
}

let updateReceipt = () => {};
export function connectInvitations(onUpdate) {
  updateReceipt = onUpdate;
}

async function refresh(receipt) {
  const data = await teamApi("invitations",receipt,{});
  if (receipt !== key) return;
  panel = data;
  renderInvites();
}

export function useInvitationReceipt(receipt, nickname = "") {
  groupNickname = nickname;
  byId("insert-group-nickname").hidden = !groupNickname;
  if (key !== receipt) {
    revision += 1;
    key = receipt;
    panel = active = undefined;
    pending = openedDirectory = false;
    for (const id of ["roster-listing","recruitable-wrap","invite-incoming","invite-outgoing","invite-chat"]) byId(id).hidden = true;
    directory.replaceChildren();
    messages.replaceChildren();
    chatForm.reset();
    feedback.textContent = "";
    chatStatus.textContent = "";
  }
  root.hidden = !receipt;
  if (receipt && !pending) void run(refresh);
}

async function showDirectory(receipt) {
  const {players} = await teamApi("recruitable",receipt,{});
  if (receipt !== key) return;
  openedDirectory = true;
  directory.replaceChildren();
  if (!players.length) directory.append(tag("p","暂时没有开启邀请的个人选手，稍后再来看看。","entry-note"));
  for (const player of players) {
    const row=tag("div","","application-row");
    row.append(tag("p",[player.name,[player.primary,player.secondary].filter(Boolean).join("／"),player.rank,player.score,player.region].filter(Boolean).join(" · ")));
    if(player.heroes) row.append(tag("p","擅长："+player.heroes,"entry-note"));
    if(player.heroPower) row.append(tag("p","战力（自报）："+player.heroPower,"entry-note"));
    if(player.notes) row.append(tag("p","补充："+player.notes,"entry-note"));
    if (player.status) {
      row.append(tag("p",inviteStatus[player.status],"entry-note"));
    } else {
      const select=document.createElement("select");
      select.setAttribute("aria-label","邀请 "+player.name+" 担任首发还是替补");
      select.append(new Option("首发","starter"),new Option("替补","reserve"));
      const send=button("发送邀请",async (savedKey) => {
        const state=await teamApi("invite",savedKey,{player:player.id,seat:select.value});
        if (savedKey!==key) return;
        panel=state;
        renderInvites();
        await showDirectory(savedKey);
        return "邀请已发出，对方登录后可在“组队邀请”里查看。";
      });
      const actions=tag("div","","entry-actions");
      actions.append(select,send);
      row.append(actions);
    }
    directory.append(row);
  }
}

async function refreshChat(receipt, added = {}) {
  const current = active;
  const data = await teamApi("conversation",receipt,{...current,...added});
  if (key !== receipt || active !== current) return;
  conversation.hidden = false;
  byId("invite-chat-title").textContent = "组队留言 · " + (data.isCaptain ? data.player : data.team);
  chatForm.hidden = !data.writable;
  const last = messages.lastElementChild?.dataset.message;
  const fragment = document.createDocumentFragment();
  for (const item of data.messages) {
    const mine = Boolean(item.fromCaptain) === data.isCaptain;
    const row=tag("li","",mine?"mine":"");
    row.dataset.message=item.id;
    row.append(tag("b",mine?"我":item.fromCaptain?"队长":"选手"),tag("span",item.message));
    fragment.append(row);
  }
  if (!data.messages.length) fragment.append(tag("li","暂无留言。","entry-note"));
  messages.replaceChildren(fragment);
  if (messages.lastElementChild?.dataset.message !== last) messages.scrollTop=messages.scrollHeight;
  return data.writable ? "" : "当前只能查看留言。邀请还在等待答复时，由选手先留言，队长才能回复。";
}

byId("roster-listing-switch").addEventListener("click",event => run(async receipt => {
  const state = await teamApi("listing",receipt,{listed:!panel.listed});
  if (receipt!==key) return;
  panel=state;
  renderInvites();
  if (!panel.listed) {
    active=undefined;
    conversation.hidden=true;
  }
  return panel.listed ? "已允许队长邀请你。" : "已关闭邀请。还没答复的邀请也已关闭，不会因此加入队伍。";
},event.currentTarget));
byId("refresh-invites").addEventListener("click",event => run(async receipt => {
  await refresh(receipt);
  if (openedDirectory && receipt===key) await showDirectory(receipt);
},event.currentTarget));
byId("load-recruitable").addEventListener("click",event => run(showDirectory,event.currentTarget));
byId("invite-chat-refresh").addEventListener("click",event => run(refreshChat,event.currentTarget,chatStatus));
byId("insert-group-nickname").addEventListener("click", () => {
  if (!key || !active || !groupNickname || chatForm.hidden) return;
  const input = chatForm.elements.message;
  const line = "我在王者宗师杯群里的昵称是「" + groupNickname + "」。";
  if (!input.value.includes(line)) {
    const draft = [input.value.trim(), line].filter(Boolean).join("\n");
    if (draft.length > input.maxLength) { chatStatus.textContent = "请先缩短留言，再加入群昵称。"; return; }
    input.value = draft;
    chatForm.dataset.messageId = "";
  }
  chatStatus.textContent = "群昵称已填入。点「发送留言」后对方才会收到。";
  input.focus();
});
chatForm.addEventListener("submit",event => {
  event.preventDefault();
  const input=chatForm.elements.message;
  const message=input.value.trim();
  if (!message || !active) return;
  const messageId=chatForm.dataset.messageId || crypto.randomUUID();
  chatForm.dataset.messageId=messageId;
  void run(async receipt => {
    await refreshChat(receipt,{message,messageId});
    if (receipt!==key) return;
    chatForm.dataset.messageId="";
    if (input.value.trim()===message) input.value="";
    return "留言已发送。";
  },chatForm.querySelector("button[type=submit]"),chatStatus);
});
chatForm.elements.message.addEventListener("input",()=>{ chatForm.dataset.messageId=""; });
setInterval(() => {
  if (!key || pending || document.visibilityState !== "visible" || !active || conversation.hidden) return;
  void refreshChat(key).catch(() => {});
},12000);
