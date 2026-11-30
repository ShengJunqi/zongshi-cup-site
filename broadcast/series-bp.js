"use strict";

// Match side keys identify the same teams throughout a series, even after they swap map colors.
function seriesHistoryPanel(match, side) {
  if (!match.globalBP || match.game < 2) return null;
  const prior = (match.games || []).filter(game => game.number < match.game);
  if (!prior.length) return null;
  const openFinal = match.deciderOpen && match.game === match.bestOf;
  const panel = document.createElement("section");
  panel.className = "series-history";
  const title = document.createElement("strong");
  title.className = "series-caption";
  title.textContent = openFinal ? "前局已用 · 本局解禁" : "前局已用 · 本队不可再选";
  panel.append(title);
  for (const game of prior) {
    const row = document.createElement("div");
    row.className = "series-game";
    const label = document.createElement("span");
    label.className = "series-number";
    label.textContent = "第" + game.number + "局";
    row.append(label);
    const picks = (game.bp || []).filter(event => event.side === side && event.kind === "pick");
    for (const pick of picks) {
      const chip = document.createElement("span");
      chip.className = "series-name";
      chip.textContent = pick.hero;
      row.append(chip);
    }
    if (picks.length < 5) {
      const missing = document.createElement("span");
      missing.className = "series-missing";
      missing.textContent = picks.length ? "另有记录待补" : "记录待补";
      row.append(missing);
    }
    panel.append(row);
  }
  return panel;
}

window.ZSCSeriesBP = {historyPanel: seriesHistoryPanel};
