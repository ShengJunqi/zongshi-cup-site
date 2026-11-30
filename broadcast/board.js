import {match, roles, orderFor, activeGame, setLinks} from "./fixture.js";

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function draw(game) {
  setLinks(game);
  document.getElementById("round-title").textContent = "第 " + game.number + " 局 · 英雄禁选";
  document.getElementById("round-state").textContent = "已选 10 / 10";
  const teams = document.getElementById("draft-teams");
  teams.replaceChildren();
  orderFor(game).forEach((side, index) => {
    const team = element("article", "", "team " + (index ? "on-red" : "on-blue"));
    const heading = element("header", "", "team-head");
    heading.append(element("span", index ? "地图红方" : "地图蓝方"), element("h3", match[side]));
    team.append(heading);
    const cards = element("ol", "", "picks");
    roles.forEach((role, i) => {
      const pick = element("li");
      pick.append(element("span",role), element("strong",game.heroes[side][i]));
      cards.append(pick);
    });
    team.append(cards, element("p", "本局禁用　" + game.bans[side].join("、"), "bans"));
    const previous = window.ZSCSeriesBP.historyPanel({...match, game:game.number},side);
    if (previous) team.append(previous);
    teams.append(team);
  });
}
document.querySelectorAll("button[data-game]").forEach(button => button.addEventListener("click", () => {
  const game = match.games.find(item => item.number === Number(button.dataset.game));
  history.replaceState(null,"","?game="+game.number);
  draw(game);
}));
draw(activeGame());
