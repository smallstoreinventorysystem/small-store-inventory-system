const KEY = "small-store-inventory-system-v1";
const money = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const form = document.querySelector("#product-form");
const nameInput = document.querySelector("#product-name");
const categoryInput = document.querySelector("#category");
const quantityInput = document.querySelector("#quantity");
const costInput = document.querySelector("#unit-cost");
const searchInput = document.querySelector("#search-input");
const stockFilter = document.querySelector("#stock-filter");
const body = document.querySelector("#inventory-body");
const emptyState = document.querySelector("#empty-state");
const errorMessage = document.querySelector("#form-error");
const installButton = document.querySelector("#install-button");
let installPrompt = null;

function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}
let products = loadProducts();
function save() { localStorage.setItem(KEY, JSON.stringify(products)); }

function updateSummary() {
  const units = products.reduce((sum, item) => sum + item.quantity, 0);
  const stockValue = products.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  document.querySelector("#stock-value").textContent = money.format(stockValue);
  document.querySelector("#product-count").textContent = products.length;
  document.querySelector("#unit-count").textContent = units;
  document.querySelector("#low-stock-count").textContent = products.filter((item) => item.quantity <= 5).length;
}

function changeQuantity(id, delta) {
  products = products.map((item) => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item);
  save();
  render();
}

function deleteProduct(id) {
  products = products.filter((item) => item.id !== id);
  save();
  render();
}

function render() {
  updateSummary();
  const term = searchInput.value.trim().toLocaleLowerCase();
  const filter = stockFilter.value;
  const visible = products.filter((item) => {
    const matchesTerm = `${item.name} ${item.category}`.toLocaleLowerCase().includes(term);
    const matchesStock = filter === "all" || (filter === "low" && item.quantity > 0 && item.quantity <= 5) || (filter === "out" && item.quantity === 0);
    return matchesTerm && matchesStock;
  }).sort((a, b) => a.name.localeCompare(b.name));
  document.querySelector("#shown-count").textContent = `${visible.length} ${visible.length === 1 ? "product" : "products"}`;
  body.replaceChildren();
  emptyState.hidden = visible.length > 0;
  if (visible.length === 0) {
    const p = emptyState.querySelector("p");
    p.innerHTML = products.length === 0 ? "No products yet.<br>Add your first item to start." : "No products match your search or filter.";
    return;
  }

  visible.forEach((item) => {
    const row = document.createElement("tr");
    const productCell = document.createElement("td");
    productCell.textContent = item.name;
    const category = document.createElement("small");
    category.textContent = item.category;
    const badge = document.createElement("span");
    badge.className = `stock-badge${item.quantity === 0 ? " out" : item.quantity <= 5 ? " low" : ""}`;
    badge.textContent = item.quantity === 0 ? "Out of stock" : item.quantity <= 5 ? "Low stock" : "In stock";
    productCell.append(category, badge);

    const costCell = document.createElement("td");
    costCell.textContent = money.format(item.unitCost);
    const quantityCell = document.createElement("td");
    const controls = document.createElement("div");
    controls.className = "qty-control";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Remove one ${item.name} from stock`);
    minus.addEventListener("click", () => changeQuantity(item.id, -1));
    const number = document.createElement("span");
    number.textContent = item.quantity;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Add one ${item.name} to stock`);
    plus.addEventListener("click", () => changeQuantity(item.id, 1));
    controls.append(minus, number, plus);
    quantityCell.append(controls);

    const valueCell = document.createElement("td");
    valueCell.textContent = money.format(item.quantity * item.unitCost);
    const actionCell = document.createElement("td");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-product";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${item.name}`);
    remove.addEventListener("click", () => deleteProduct(item.id));
    actionCell.append(remove);
    row.append(productCell, costCell, quantityCell, valueCell, actionCell);
    body.append(row);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  errorMessage.hidden = true;
  const name = nameInput.value.trim();
  const category = categoryInput.value.trim() || "General";
  const quantity = Number(quantityInput.value);
  const unitCost = Number(costInput.value);
  if (!name || !Number.isInteger(quantity) || quantity < 0 || !Number.isFinite(unitCost) || unitCost < 0) {
    errorMessage.textContent = "Enter a product name, a whole-number quantity of zero or more, and a valid unit cost.";
    errorMessage.hidden = false;
    return;
  }
  const existing = products.find((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  if (existing) {
    existing.quantity += quantity;
    existing.unitCost = unitCost;
    existing.category = category;
  } else {
    products.push({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, name, category, quantity, unitCost });
  }
  save();
  form.reset();
  categoryInput.value = "General";
  quantityInput.value = "1";
  nameInput.focus();
  render();
});

searchInput.addEventListener("input", render);
stockFilter.addEventListener("change", render);
window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installPrompt = event; });
installButton.addEventListener("click", async () => {
  if (!installPrompt) { alert("To install, use your browser menu and choose Install app or Add to Home Screen."); return; }
  await installPrompt.prompt();
  installPrompt = null;
});
window.addEventListener("appinstalled", () => { installButton.textContent = "App installed"; installButton.disabled = true; });
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch((error) => console.error("Offline support could not start:", error)));
}
render();
