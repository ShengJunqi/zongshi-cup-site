// Fictional teaching fixture. Stable team keys are independent of map color.
export const roles = ["对抗路", "打野", "中路", "发育路", "游走"];
export const match = {
  blue: "望潮", red: "昼星", bestOf: 5, globalBP: true, games: [],
};
const lineups = [
  {
    number: 1, mapBlue: "blue", winner: "blue", seconds: 1054,
    heroes: {blue:["花木兰","赵云","不知火舞","狄仁杰","牛魔"],red:["吕布","韩信","姜子牙","后羿","孙膑"]},
    bans: {blue:["阿古朵","西施"],red:["大司命","朵莉亚"]},
    values: {
      blue:[[3,2,4,10500],[4,2,5,11200],[2,2,6,9930],[3,1,3,11800],[0,2,10,7210]],
      red:[[1,2,3,8700],[2,3,4,10100],[2,2,4,9620],[4,2,2,10950],[0,3,7,6980]],
    },
  },
  {
    number: 2, mapBlue: "red", winner: "red", seconds: 920,
    heroes: {blue:["铠","镜","沈梦溪","孙尚香","张飞"],red:["孙策","澜","弈星","公孙离","大乔"]},
    bans: {blue:["阿古朵","海诺"],red:["朵莉亚","太乙真人"]},
    values: {
      blue:[[1,2,2,8150],[1,2,4,9170],[2,1,2,8400],[2,2,2,10100],[1,2,3,6160]],
      red:[[2,1,2,8550],[3,2,4,9650],[1,1,5,9000],[3,2,4,11100],[0,1,8,6210]],
    },
  },
];
for (const game of lineups) {
  const rows = [];
  const bp = [];
  for (const side of ["blue","red"]) {
    roles.forEach((role, index) => {
      const hero = game.heroes[side][index];
      const [kills, deaths, assists, gold] = game.values[side][index];
      rows.push({side, role, hero, player:match[side]+role, kills, deaths, assists, gold});
      bp.push({kind:"pick", side, role, hero});
    });
  }
  match.games.push({...game, bp, stats:{rows,source:"虚构系列赛 · 十人示例结算"}});
}
export function orderFor(game) {
  return game.mapBlue === "blue" ? ["blue","red"] : ["red","blue"];
}
export function activeGame() {
  return match.games.find(game => String(game.number) === new URLSearchParams(location.search).get("game")) || match.games[1];
}
export function setLinks(game) {
  document.querySelectorAll("[data-link-game]").forEach(link => {link.search = "?game=" + game.number;});
  document.querySelectorAll("button[data-game]").forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.game)===game.number)));
}
