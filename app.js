const STORAGE_KEY = "small-store-inventory-system-v1";
const PAGE_SIZE = 10;
const money = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const form = document.querySelector("#product-form");
const nameInput = document.querySelector("#product-name");
const categoryInput = document.querySelector("#category");
const quantityInput = document.querySelector("#quantity");
const costInput = document.querySelector("#unit-cost");
const searchInput = document.querySelector("#search-input");
const stockFilter = document.querySelector("#stock-filter");
const inventoryBody = document.querySelector("#inventory-body");
const emptyState = document.querySelector("#empty-state");
const errorMessage = document.querySelector("#form-error");
const databaseMessage = document.querySelector("#database-message");
const installButton = document.querySelector("#install-button");
const previousButton = document.querySelector("#previous-page");
const nextButton = document.querySelector("#next-page");
let installPrompt = null;
let products = [];
let currentPage = 1;
let supabaseClient = null;

const starterProducts = [
  ["Rice, 5 kg", "Grains", 12, 285], ["Instant Noodles", "Noodles", 40, 15],
  ["Sardines", "Canned Goods", 30, 25], ["Canned Tuna", "Canned Goods", 20, 38],
  ["Corned Beef", "Canned Goods", 18, 42], ["Tomato Sauce", "Canned Goods", 16, 28],
  ["Coconut Milk", "Canned Goods", 14, 35], ["Luncheon Meat", "Canned Goods", 10, 49],
  ["Coffee Sachet", "Drinks", 50, 8], ["Ground Coffee", "Drinks", 8, 125],
  ["White Sugar, 1 kg", "Baking", 15, 78], ["Iodized Salt", "Seasoning", 18, 22],
  ["Cooking Oil, 1 L", "Cooking", 10, 92], ["Soy Sauce", "Condiments", 12, 32],
  ["Vinegar", "Condiments", 12, 26], ["Bottled Water", "Drinks", 24, 18],
  ["Soft Drink", "Drinks", 20, 25], ["Orange Juice", "Drinks", 10, 35],
  ["Powdered Milk", "Dairy", 9, 98], ["Fresh Milk", "Dairy", 6, 89],
  ["White Bread", "Bakery", 7, 55], ["Eggs, dozen", "Dairy", 10, 115],
  ["Assorted Biscuits", "Snacks", 24, 12], ["Crackers", "Snacks", 16, 18],
  ["Potato Chips", "Snacks", 15, 20], ["Chocolate Bar", "Snacks", 12, 25],
  ["Bath Soap", "Personal Care", 18, 28], ["Shampoo Sachet", "Personal Care", 40, 7],
  ["Toothpaste", "Personal Care", 8, 65], ["Laundry Detergent", "Household", 15, 20],
  ["Dishwashing Liquid", "Household", 8, 45], ["Tissue Roll", "Household", 12, 22],
  ["Canned Corn", "Canned Goods", 10, 32], ["Instant Oatmeal", "Breakfast", 10, 48],
  ["Hotdog Pack", "Frozen", 6, 85]
];

function setDatabaseMessage(message, isError = false) {
  databaseMessage.textContent = message;
  databaseMessage.hidden = !message;
  databaseMessage.classList.toggle("error", isError);
}

function loadLegacyProducts() {
  try {
    const oldData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(oldData) ? oldData : [];
  } catch {
    return [];
  }
}

function toProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    quantity: Number(row.quantity),
    unitCost: Number(row.unit_cost)
  };
}

function makeStarterRows() {
  return starterProducts.map(([name, category, quantity, unitCost]) => ({ name, category, quantity, unit_cost: unitCost }));
}

async function fetchProducts() {
  const { data, error } = await supabaseClient.from("small_store_products").select("*").order("name");
  if (error) throw error;
  products = (data || []).map(toProduct);
  render();
}

async function initializeDatabase() {
  const config = window.SUPABASE_CONFIG;
  if (!window.supabase?.createClient || !config?.url || !config?.publishableKey || config.url.includes("YOUR_PROJECT")) {
    setDatabaseMessage("To connect the shared database, add your Supabase Project URL and Publishable key in supabase-config.js.", true);
    return;
  }

  supabaseClient = window.supabase.createClient(config.url, config.publishableKey);
  setDatabaseMessage("Loading saved products…");
  const { data: existingRows, error: productError } = await supabaseClient.from("small_store_products").select("*").order("name");
  if (productError) throw productError;

  const { data: seeded, error: settingError } = await supabaseClient.from("small_store_settings")
    .select("setting_value").eq("setting_key", "starter_products_added").maybeSingle();
  if (settingError) throw settingError;

  if (!seeded) {
    let initialRows = [];
    if (!(existingRows || []).length) {
      initialRows = loadLegacyProducts().map(item => ({
        name: item.name,
        category: item.category || "General",
        quantity: Number(item.quantity) || 0,
        unit_cost: Number(item.unitCost) || 0
      })).filter(item => item.name);
      const names = new Set(initialRows.map(item => item.name.toLocaleLowerCase()));
      initialRows.push(...makeStarterRows().filter(item => !names.has(item.name.toLocaleLowerCase())));
    }
    if (initialRows.length) {
      const { error: seedError } = await supabaseClient.from("small_store_products").insert(initialRows);
      if (seedError) throw seedError;
    }
    const { error: flagError } = await supabaseClient.from("small_store_settings").upsert({
      setting_key: "starter_products_added", setting_value: "true"
    });
    if (flagError) throw flagError;
  }

  await fetchProducts();
  setDatabaseMessage("");
}

function updateSummary() {
  const units = products.reduce((sum, item) => sum + item.quantity, 0);
  const stockValue = products.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  document.querySelector("#stock-value").textContent = money.format(stockValue);
  document.querySelector("#product-count").textContent = products.length;
  document.querySelector("#unit-count").textContent = units;
  document.querySelector("#low-stock-count").textContent = products.filter(item => item.quantity <= 5).length;
}

async function changeQuantity(id, delta) {
  const item = products.find(product => product.id === id);
  if (!item) return;
  const quantity = Math.max(0, item.quantity + delta);
  const { error } = await supabaseClient.from("small_store_products").update({ quantity }).eq("id", id);
  if (error) return setDatabaseMessage(`Could not save quantity: ${error.message}`, true);
  item.quantity = quantity;
  render();
}

async function deleteProduct(id) {
  const { error } = await supabaseClient.from("small_store_products").delete().eq("id", id);
  if (error) return setDatabaseMessage(`Could not delete product: ${error.message}`, true);
  products = products.filter(item => item.id !== id);
  render();
}

function render() {
  updateSummary();
  const term = searchInput.value.trim().toLocaleLowerCase();
  const filter = stockFilter.value;
  const visible = products.filter(item => {
    const matchesTerm = `${item.name} ${item.category}`.toLocaleLowerCase().includes(term);
    const matchesStock = filter === "all" || (filter === "low" && item.quantity > 0 && item.quantity <= 5) || (filter === "out" && item.quantity === 0);
    return matchesTerm && matchesStock;
  }).sort((a, b) => a.name.localeCompare(b.name));

  document.querySelector("#shown-count").textContent = `${visible.length} ${visible.length === 1 ? "product" : "products"}`;
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);
  const pageItems = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  document.querySelector("#page-label").textContent = `Page ${currentPage} of ${totalPages}`;
  previousButton.disabled = currentPage <= 1;
  nextButton.disabled = currentPage >= totalPages;
  document.querySelector("#inventory-pagination").hidden = visible.length === 0;

  inventoryBody.replaceChildren();
  emptyState.hidden = visible.length > 0;
  if (!visible.length) {
    emptyState.querySelector("p").innerHTML = products.length === 0 ? "No products yet.<br>Add your first item to start." : "No products match your search or filter.";
    return;
  }

  pageItems.forEach(item => {
    const row = document.createElement("tr");
    const productCell = document.createElement("td");
    productCell.dataset.label = "PRODUCT";
    productCell.textContent = item.name;
    const category = document.createElement("small");
    category.textContent = item.category;
    const badge = document.createElement("span");
    badge.className = `stock-badge${item.quantity === 0 ? " out" : item.quantity <= 5 ? " low" : ""}`;
    badge.textContent = item.quantity === 0 ? "Out of stock" : item.quantity <= 5 ? "Low stock" : "In stock";
    productCell.append(category, badge);

    const costCell = document.createElement("td");
    costCell.dataset.label = "UNIT COST";
    costCell.textContent = money.format(item.unitCost);
    const quantityCell = document.createElement("td");
    quantityCell.dataset.label = "QUANTITY";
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
    valueCell.dataset.label = "STOCK VALUE";
    valueCell.textContent = money.format(item.quantity * item.unitCost);
    const actionCell = document.createElement("td");
    actionCell.dataset.label = "ACTIONS";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-product";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Delete ${item.name}`);
    remove.addEventListener("click", () => deleteProduct(item.id));
    actionCell.append(remove);
    row.append(productCell, costCell, quantityCell, valueCell, actionCell);
    inventoryBody.append(row);
  });
}

form.addEventListener("submit", async event => {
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
  if (!supabaseClient) {
    errorMessage.textContent = "Finish the shared database setup before adding products.";
    errorMessage.hidden = false;
    return;
  }

  const existing = products.find(item => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());
  const row = existing
    ? { name, category, quantity: existing.quantity + quantity, unit_cost: unitCost }
    : { name, category, quantity, unit_cost: unitCost };
  const result = existing
    ? await supabaseClient.from("small_store_products").update(row).eq("id", existing.id)
    : await supabaseClient.from("small_store_products").insert(row);
  if (result.error) {
    errorMessage.textContent = `Could not save product: ${result.error.message}`;
    errorMessage.hidden = false;
    return;
  }
  await fetchProducts();
  currentPage = 1;
  form.reset();
  categoryInput.value = "General";
  quantityInput.value = "1";
  nameInput.focus();
});

searchInput.addEventListener("input", () => { currentPage = 1; render(); });
stockFilter.addEventListener("change", () => { currentPage = 1; render(); });
previousButton.addEventListener("click", () => { currentPage--; render(); });
nextButton.addEventListener("click", () => { currentPage++; render(); });

window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); installPrompt = event; });
installButton.addEventListener("click", async () => {
  if (!installPrompt) { alert("To install, use your browser menu and choose Install app or Add to Home Screen."); return; }
  await installPrompt.prompt();
  installPrompt = null;
});
window.addEventListener("appinstalled", () => { installButton.textContent = "App installed"; installButton.disabled = true; });
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(error => console.error("Offline shell could not start:", error)));
}

initializeDatabase().catch(error => setDatabaseMessage(`Database error: ${error.message}`, true));

