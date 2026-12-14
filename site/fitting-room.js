import { pieces, sizeGuide } from "./fitting-rack.js";
import { portraits } from "./fitting-looks.js";

const $ = id => document.getElementById(id);
const byId = id => pieces.find(piece => piece.id === id);
const source = path => path;
const storageKey = "hnv-saved-pieces-v2";
const categories = ["All", "Tops", "Bottoms", "One-pieces", "Extras"];
let current, category = "All", visible = pieces, request = 0;
const saved = new Set();

try {
  // Keep older combinations intact while carrying their shop pieces forward.
  const ids = JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem("hnv-fitting-looks-v1") ?? "[]");
  if (Array.isArray(ids)) for (const id of ids.flat()) if (byId(id)) saved.add(id);
} catch { /* Saving for this tab still works with browser storage disabled. */ }

function button(label, action) {
  const node = document.createElement("button");
  node.textContent = label;
  node.onclick = action;
  return node;
}

function pressed(node, value) {
  node.setAttribute("aria-pressed", String(value));
}

function photo(src, alt) {
  const img = new Image();
  img.alt = alt;
  img.src = source(src);
  return img;
}

function updateSaved() {
  $("count").textContent = saved.size;
  pressed($("saved"), category === "Saved");
  $("saved").setAttribute("aria-label", category === "Saved" ? "Show all pieces" : "Show saved pieces");
  const favorite = saved.has(current.id);
  pressed($("save"), favorite);
  $("save").setAttribute("aria-label", (favorite ? "Unsave " : "Save ") + current.name);
}

function toggleSaved() {
  if (saved.has(current.id)) saved.delete(current.id);
  else saved.add(current.id);
  try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
  catch { $("notice").textContent = "Saved pieces are available in this tab only."; }
  if (category === "Saved") filter(category);
  else updateSaved();
}

async function showView(index, fallback = false) {
  const id = ++request;
  const views = portraits[current.id];
  const real = index === views.length;
  const view = views[index];
  const image = real ? photo(current.img, current.name + " · Actual item")
    : photo(view.src, "AI-styled lookbook · " + view.description);
  // Discard stale images even when fast changes resolve in a different order.
  $("photo").replaceChildren();
  $("enlarge").disabled = true;
  $("stage").classList.toggle("actual", real);
  $("status").textContent = "";
  $("caption").textContent = real
    ? (fallback ? "Model view unavailable. Showing the actual item." : "Actual item · Shop photo")
    : "AI-styled lookbook · Details and fit may vary.";
  [...$("views").children].forEach((node, i) => pressed(node, i === index));
  const timer = setTimeout(() => {
    if (request === id) $("status").textContent = "Loading photo…";
  }, 240);
  try {
    await image.decode();
    if (id !== request) return;
    $("photo").replaceChildren(image);
    $("status").textContent = "";
    $("enlarge").disabled = false;
  } catch {
    if (id !== request) return;
    if (!real) return showView(views.length, true);
    $("status").textContent = "Photo unavailable. See the listing for details.";
    $("caption").textContent = "";
  } finally { clearTimeout(timer); }
}

function revealPhoto() {
  if ($("stage").getBoundingClientRect().top < 0) $("stage").scrollIntoView({ block: "start" });
}

function choose(piece, reveal = false) {
  current = piece;
  const views = portraits[piece.id];
  $("name").textContent = piece.name;
  $("size").textContent = piece.size;
  $("listing").href = "https://www.ebay.com/itm/" + piece.ebay;
  $("original").replaceChildren(photo(piece.img, piece.name));
  $("views").replaceChildren(
    ...views.map((view, i) => button(views.length === 1 ? "On model" : view.label, () => showView(i))),
    button("Actual item", () => showView(views.length))
  );
  showView(0);
  for (const node of $("rack").children) pressed(node, node.dataset.id === piece.id);
  updateSaved();
  if (location.protocol !== "file:") {
    const url = new URL(location.href);
    url.searchParams.set("try", piece.id);
    url.searchParams.delete("view");
    history.replaceState(null, "", url);
  }
  if (reveal) revealPhoto();
}

function filter(name, selected = current) {
  category = name;
  visible = pieces.filter(piece => name === "All" || piece.category === name || (name === "Saved" && saved.has(piece.id)));
  for (const node of $("filters").children) pressed(node, node.textContent === name);
  $("rack").replaceChildren(...visible.map(piece => {
    const tile = button("", () => choose(piece, true));
    tile.dataset.id = piece.id;
    tile.title = piece.name + " · " + piece.size;
    tile.setAttribute("aria-label", tile.title);
    tile.append(photo(piece.img, ""));
    return tile;
  }));
  $("empty").hidden = visible.length > 0;
  $("prev").hidden = $("next").hidden = visible.length < 2;
  choose(visible.includes(selected) || !visible.length ? selected : visible[0], !!current);
  if (!visible.length) $("empty").scrollIntoView({ block: "nearest" });
}

function step(direction) {
  if (visible.length < 2) return;
  const index = (visible.indexOf(current) + direction + visible.length) % visible.length;
  choose(visible[index], true);
}

$("filters").append(...categories.map(label => button(label, () => filter(label))));
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("saved").onclick = () => filter(category === "Saved" ? "All" : "Saved");
$("save").onclick = toggleSaved;
$("browse").onclick = () => filter("All");
$("original").onclick = () => { showView(portraits[current.id].length); revealPhoto(); };
$("guide").onclick = () => {
  $("tag").textContent = current.name + " · " + current.size;
  $("advice").textContent = sizeGuide(current);
  $("measure").showModal();
};
$("enlarge").onclick = () => {
  const label = document.createElement("figcaption");
  label.textContent = $("caption").textContent;
  $("zoom").querySelector("figure").replaceChildren($("photo").firstElementChild.cloneNode(), label);
  $("zoom").showModal();
};
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector(".dismiss").onclick = () => dialog.close();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
}

document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
  if (event.key === "ArrowLeft") step(-1);
  if (event.key === "ArrowRight") step(1);
});
let start;
$("enlarge").onpointerdown = event => { if (event.isPrimary) start = event.clientX; };
$("enlarge").onpointercancel = () => { start = undefined; };
$("enlarge").onpointerup = event => {
  if (!event.isPrimary || start === undefined) return;
  const delta = event.clientX - start;
  start = undefined;
  if (Math.abs(delta) > 50) {
    // A completed swipe must never open the zoom dialog.
    event.preventDefault();
    step(delta < 0 ? 1 : -1);
  }
};

const initial = byId(new URLSearchParams(location.search).get("try"));
filter("All", initial || pieces[0]);
