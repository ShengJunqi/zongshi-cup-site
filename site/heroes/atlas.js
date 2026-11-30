"use strict";

const get = id => document.getElementById(id);
const entries = Array.from(get("entries").querySelectorAll(".entry"));
const perPage = 24;
const clean = value => value.normalize("NFKC").trim().toLocaleLowerCase("zh-CN");
let page = 0;

function matching() {
  const query = clean(get("query").value);
  const lane = get("lane").value;
  const scope = get("scope").value;
  return entries.filter(entry => {
    const lanes = entry.dataset.lanes;
    return (!query || clean(entry.dataset.names).includes(query)) &&
      (!lane || (lane === "_unset" ? !lanes : lanes.split(" ").includes(lane))) &&
      (!scope || scope === entry.dataset.status);
  });
}

function render() {
  const hits = matching();
  const pages = Math.ceil(hits.length / perPage);
  page = Math.min(Math.max(0,pages - 1), Math.max(0,page));
  const shown = new Set(hits.slice(page * perPage, (page + 1) * perPage));
  for (const entry of entries) entry.hidden = !shown.has(entry);
  get("count").textContent = hits.length ? "找到 " + hits.length + " 个条目" : "找不到符合条件的英雄，可更改查询或重置。";
  get("page").textContent = (page + 1) + " / " + pages;
  get("pagination").hidden = pages < 2;
  get("prev").disabled = page === 0;
  get("next").disabled = page >= pages - 1;
}

function resetPage() { page = 0; render(); }

get("query").addEventListener("input", resetPage);
get("lane").addEventListener("change", resetPage);
get("scope").addEventListener("change", resetPage);
get("clear").addEventListener("click", () => {
  for (const id of ["query","lane","scope"]) get(id).value = "";
  resetPage();
  get("query").focus();
});
for (const [id,delta] of [["prev",-1], ["next",1]]) {
  get(id).addEventListener("click", () => {
    page += delta;
    render();
    get("entries").querySelector(".entry:not([hidden]) summary")?.focus();
  });
}
function revealLinkedHero() {
  const target = new URL(location.href).searchParams.get("hero") || location.hash.replace(/^#hero-/,"");
  const index = entries.findIndex(entry => entry.id === "hero-" + target);
  if (index < 0) return;
  for (const field of ["query","lane","scope"]) get(field).value = "";
  page = Math.floor(index / perPage);
  render();
  entries[index].open = true;
  entries[index].scrollIntoView({block:"start"});
}
get("filters").hidden = false;
render();
revealLinkedHero();
addEventListener("hashchange",revealLinkedHero);
