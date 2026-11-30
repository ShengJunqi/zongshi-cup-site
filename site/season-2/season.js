"use strict";

// Four-team groups play six BO3s; three-team groups play three.
const groupsByField = {
  17: [2, 3], 18: [3, 2], 19: [4, 1], 20: [5, 0],
  21: [3, 3], 22: [4, 2], 23: [5, 1], 24: [6, 0]
};
const field = document.getElementById("field-size");
function showFormat() {
  const [groupsOfFour, groupsOfThree] = groupsByField[field.value];
  const layout = [groupsOfFour && groupsOfFour + " 个四队组", groupsOfThree && groupsOfThree + " 个三队组"].filter(Boolean).join("、");
  const total = 6 * groupsOfFour + 3 * groupsOfThree;
  const lower = Number(field.value) <= 20 ? 6 : 8;
  document.getElementById("field-result").textContent = layout + "；小组共 " + total + " 场 BO3。季后赛胜者组 4 队，败者组 " + lower + " 队。";
}
field.addEventListener("change", showFormat);
showFormat();
document.getElementById("field-tool").hidden = false;

const rating = document.getElementById("rating-score");
const role = document.getElementById("rating-role");
const output = document.getElementById("rating-result");
function showRating() {
  const score = rating.valueAsNumber;
  if (!rating.value) {
    output.textContent = "";
    return;
  }
  if (!Number.isFinite(score) || !Number.isInteger(score) || score < 0) {
    output.textContent = "请输入 0 或更大的整数。";
    return;
  }
  const weighted = role.value === "打野" || role.value === "中路";
  const pairScore = weighted ? 1000 + (score - 1000) * 1.15 : score;
  output.textContent = "仅用于配队的分数：" + Number(pairScore.toFixed(2)) + "。个人榜仍记录 " + score + " 分。";
}
rating.addEventListener("input", showRating);
role.addEventListener("change", showRating);
document.getElementById("rating-tool").addEventListener("submit", event => event.preventDefault());
showRating();
document.getElementById("rating-tool").hidden = false;
