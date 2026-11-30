const metricLabels = ["击杀占比", "助攻占比", "经济占比", "参团率"];
const fullPercent = new Intl.NumberFormat("zh-CN", {style: "percent", maximumFractionDigits: 1});

function total(rows, field) {
  if (rows.some(row => !Number.isSafeInteger(row[field]))) return null;
  return rows.reduce((sum, row) => sum + row[field], 0);
}

function fraction(part, whole) {
  return part !== null && whole > 0 && part >= 0 && part <= whole ? part / whole : null;
}

export function laneReviewData(match, gameNumber, role, series) {
  const game = match.games.find(item => item.number === gameNumber);
  const settled = match.games.filter(item => item.number <= gameNumber && (series || item.number === gameNumber));
  const reports = settled.filter(item => item.stats?.rows?.length === 10);
  const sideOrder = game?.mapBlue === "red" ? ["red", "blue"] : ["blue", "red"];
  const teams = sideOrder.map(side => {
    const all = reports.flatMap(item => item.stats.rows.filter(row => row.side === side));
    const lane = all.filter(row => row.role === role);
    const teamKills = total(all, "kills"), laneKills = total(lane, "kills"), laneAssists = total(lane, "assists");
    const participation = laneKills === null || laneAssists === null ? null : laneKills + laneAssists;
    return {
      name: match[side],
      players: [...new Set(lane.map(row => row.player))],
      values: [
        fraction(laneKills, teamKills), fraction(laneAssists, total(all, "assists")),
        fraction(total(lane, "gold"), total(all, "gold")), fraction(participation, teamKills),
      ],
    };
  });
  return {teams, reports, settledCount: settled.length};
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgElement(tag, attrs, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

// Four comparable axes share the same percentage scale. No imputation on incomplete reports.
function radar(teams) {
  const cx = 145, cy = 105, radius = 75;
  const axes = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const point = (i, share) => [cx + radius * share * axes[i][0], cy + radius * share * axes[i][1]];
  const svg = svgElement("svg", {viewBox: "0 0 290 216", focusable: "false"});
  for (const share of [.25, .5, .75, 1]) {
    svg.append(svgElement("polygon", {points: axes.map((_, i) => point(i, share).join(",")).join(" "), class: "lane-grid"}));
  }
  const labels = [[145,17,"middle"],[228,109,"start"],[145,201,"middle"],[61,109,"end"]];
  axes.forEach((_, i) => {
    const [x, y] = point(i, 1);
    svg.append(svgElement("line", {x1:cx, y1:cy, x2:x, y2:y, class:"lane-grid"}));
    const [tx, ty, anchor] = labels[i];
    svg.append(svgElement("text", {x:tx, y:ty, "text-anchor":anchor}, metricLabels[i]));
  });
  teams.forEach((team, side) => {
    const shape = svgElement("g", {class: side === 0 ? "lane-blue" : "lane-red"});
    if (team.values.every(value => value !== null)) {
      shape.append(svgElement("polygon", {points:team.values.map((value,i) => point(i,value).join(",")).join(" ")}));
    }
    team.values.forEach((value, i) => {
      if (value === null) return;
      const [x, y] = point(i, value);
      shape.append(side === 0 ? svgElement("circle", {cx:x,cy:y,r:3}) : svgElement("rect",{x:x-2.6,y:y-2.6,width:5.2,height:5.2}));
    });
    svg.append(shape);
  });
  return svg;
}

function comparisonTable(teams, role) {
  const table = element("table");
  table.setAttribute("aria-label", role + "双方各项占比");
  const head = table.createTHead().insertRow();
  head.append(element("th", "指标"));
  for (const [index, team] of teams.entries()) {
    const th = element("th", (index === 0 ? "● " : "■ ") + team.name);
    th.scope = "col";
    th.append(element("small", team.players.join("、")));
    head.append(th);
  }
  const body = table.createTBody();
  metricLabels.forEach((label, i) => {
    const row = body.insertRow();
    const title = element("th", label);
    title.scope = "row";
    row.append(title);
    for (const team of teams) row.insertCell().textContent = team.values[i] === null ? "—" : fullPercent.format(team.values[i]);
  });
  return table;
}

export function renderLaneReview(match, gameNumber) {
  const get = id => document.getElementById(id);
  const panel = get("lane-review");
  const eligible = match.games.filter(game => game.number <= gameNumber);
  panel.hidden = !match.games.some(game => game.number === gameNumber) || !eligible.some(game => game.stats);
  if (panel.hidden) return;
  const role = get("review-lane").value;
  const series = get("review-window").value === "series";
  const {teams, reports, settledCount} = laneReviewData(match, gameNumber, role, series);
  get("lane-sample").textContent = (series ? "本系列截至第 " + gameNumber + " 局" : "第 " + gameNumber + " 局")
    + " · 已录入 " + reports.length + " / " + settledCount + " 个已结算小局";
  get("lane-plot").replaceChildren();
  get("lane-values").replaceChildren();
  get("lane-source").textContent = "";
  if (!reports.length) {
    get("lane-values").append(element("p", "所选范围的十人数据待录入。"));
    return;
  }
  get("lane-plot").append(radar(teams));
  get("lane-values").append(comparisonTable(teams, role));
  const distinct = [...new Set(reports.map(game => game.stats.source))];
  const sources = distinct.length === 1 ? distinct[0] : reports.map(game => "第 " + game.number + " 局 · " + game.stats.source).join(" / ");
  get("lane-source").textContent = "复盘来源　" + sources;
}
