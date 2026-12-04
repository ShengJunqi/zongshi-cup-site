import { playerLanes, seatLabel, teamApi, teamIdPattern } from "./registration-api.js?v=20261204";

const feedback = document.getElementById("market-status");
const list = document.getElementById("market-teams");
const filter = document.getElementById("market-lane");
let teams = [];

function paragraph(text) {
  const element = document.createElement("p");
  element.textContent = text;
  return element;
}

function display() {
  const position = filter.value;
  const shown = teams.filter(team => !position || !team.needs.length || team.needs.includes(position));
  list.replaceChildren();
  feedback.textContent = shown.length ? shown.length + " 支队伍正在招募。" : (position ? "这个分路暂无公开招募。" : "目前暂无公开招募。可以先报名，等待赛务协助组队。");
  for (const team of shown) {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = team.name;
    const places = team.vacancies ? " · 缺 " + team.vacancies + " 人" : "";
    const join = document.createElement("a");
    join.className = "button outline";
    join.href = "join/?team=" + encodeURIComponent(team.id) + "#enroll";
    join.textContent = "申请加入";
    card.append(title, paragraph("招募" + seatLabel[team.seat] + places),
      paragraph("分路 · " + (team.needs.join("、") || "不限")),
      paragraph("段位 · " + (team.minRank || "不限")), join);
    list.append(card);
  }
}

for (const lane of playerLanes) filter.add(new Option(lane, lane));
filter.addEventListener("change", display);
teamApi("market").then(result => {
  teams = result.teams.filter(item => teamIdPattern.test(item.id) && Array.isArray(item.needs));
  document.getElementById("market-filter").hidden = !teams.length;
  display();
}).catch(() => {
  feedback.textContent = "暂时连不上选手市场。你可以从报名页保存个人资料，稍后再看招募。";
});
