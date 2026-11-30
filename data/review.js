import {match, orderFor, activeGame, setLinks} from "../broadcast/fixture.js";
import {renderLaneReview} from "./lane-review.js";
let game = activeGame();
const get = id => document.getElementById(id);
const formatter = new Intl.NumberFormat("zh-CN");
function draw() {
  setLinks(game);
  get("review-title").textContent = "第 "+game.number+" 局 · 本局结算";
  const min = Math.floor(game.seconds/60), sec = String(game.seconds%60).padStart(2,"0");
  get("game-result").textContent = match[game.winner]+" 胜　"+min+":"+sec;
  const summaries = [], rows = [];
  orderFor(game).forEach((side, index) => {
    const players = game.stats.rows.filter(player => player.side === side);
    const value = key => players.reduce((sum, player) => sum + player[key],0);
    const mapColor = index ? "红方" : "蓝方";
    const team = document.createElement("article");
    team.className = index ? "on-red" : "on-blue";
    const heading = document.createElement("h3");
    heading.textContent = mapColor + " · " + match[side];
    const text = document.createElement("p");
    text.textContent = value("kills") + " 击杀　" + formatter.format(value("gold")) + " 经济";
    team.append(heading, text); summaries.push(team);
    for (const player of players) {
      const row = document.createElement("tr");
      for (const item of [mapColor,match[side],player.role,player.hero, player.kills,player.deaths,player.assists,formatter.format(player.gold)]) {
        row.insertCell().textContent = String(item);
      }
      rows.push(row);
    }
  });
  get("team-lines").replaceChildren(...summaries);
  get("rows").replaceChildren(...rows);
  renderLaneReview(match,game.number);
}
document.querySelectorAll("button[data-game]").forEach(button => button.addEventListener("click", () => {
  game = match.games.find(item => item.number === Number(button.dataset.game));
  history.replaceState(null,"","?game="+game.number);
  draw();
}));
for (const id of ["review-lane","review-window"]) get(id).addEventListener("change",()=>renderLaneReview(match,game.number));
draw();
