// ---------- Settings ----------
const STORAGE_KEY = "dailyExpenses";
const BUDGET_KEY = "dailyExpensesBudget";
const THEME_KEY = "dailyExpensesTheme";
const CURRENCY_SYMBOL = "$"; // change this to "EGP ", "€", etc.
const CATEGORIES = ["Food", "Transportation", "Shopping", "Education", "Entertainment", "Bills", "Healthcare", "Other"];
const CHART_COLORS = ["#2f4fd8", "#ffc84a", "#d6453d", "#2fa37a", "#8a5cd6", "#ee8a3b", "#3bb6d6", "#8b95ad"];

// ---------- Elements ----------
const expenseForm = document.querySelector("#expense-form");
const nameInput = document.querySelector("#expense-name");
const amountInput = document.querySelector("#expense-amount");
const categoryInput = document.querySelector("#expense-category");
const dateInput = document.querySelector("#expense-date");
const descriptionInput = document.querySelector("#expense-description");
const errorMessage = document.querySelector("#error-message");
const formTitle = document.querySelector("#form-title");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit");
const expenseList = document.querySelector("#expense-list");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyText = document.querySelector("#empty-text");
const totalAmount = document.querySelector("#total-amount");
const todayAmount = document.querySelector("#today-amount");
const monthAmount = document.querySelector("#month-amount");
const highestAmount = document.querySelector("#highest-amount");
const highestName = document.querySelector("#highest-name");
const budgetInput = document.querySelector("#budget-input");
const budgetSaveButton = document.querySelector("#budget-save");
const budgetBar = document.querySelector("#budget-bar");
const budgetText = document.querySelector("#budget-text");
const budgetWarning = document.querySelector("#budget-warning");
const searchInput = document.querySelector("#search-input");
const filterCategory = document.querySelector("#filter-category");
const filterPeriod = document.querySelector("#filter-period");
const filterDate = document.querySelector("#filter-date");
const sortSelect = document.querySelector("#sort-select");
const exportButton = document.querySelector("#export-button");
const deleteAllButton = document.querySelector("#delete-all-button");
const themeToggle = document.querySelector("#theme-toggle");
const toast = document.querySelector("#toast");

// ---------- Data ----------
// Each expense: { id, name, amount, category, date: "YYYY-MM-DD", description }
let expenses = [];
let monthlyBudget = 0;
let editingId = null; // id of the expense being edited, or null
let categoryChart = null;
let monthChart = null;
let toastTimer = null;

// ---------- Local Storage ----------
function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadExpenses() {
  let savedData = null;
  try {
    savedData = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (error) {
    savedData = null; // corrupted data: start fresh instead of crashing
  }

  if (!Array.isArray(savedData)) {
    return;
  }

  // Older expenses only had a name and amount, so fill in the new fields
  expenses = savedData.map(function (item, index) {
    return {
      id: item.id || Date.now() + index,
      name: item.name || "Expense",
      amount: Number(item.amount) || 0,
      category: CATEGORIES.includes(item.category) ? item.category : "Other",
      date: item.date || getToday(),
      description: item.description || ""
    };
  });
}

function loadBudget() {
  monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 0;
  budgetInput.value = monthlyBudget > 0 ? monthlyBudget : "";
}

// ---------- Helpers ----------
function formatMoney(number) {
  return CURRENCY_SYMBOL + number.toFixed(2);
}

function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

function getCurrentMonth() {
  return getToday().slice(0, 7); // "YYYY-MM"
}

function formatDate(dateText) {
  const parts = dateText.split("-");
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function sumAmounts(list) {
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    total = total + list[i].amount;
  }
  return total;
}

function showError(message) {
  errorMessage.textContent = message;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.classList.remove("visible");
  }, 2500);
}

function fillCategorySelect(select, firstOptionText) {
  if (firstOptionText) {
    select.appendChild(new Option(firstOptionText, "all"));
  }
  for (let i = 0; i < CATEGORIES.length; i++) {
    select.appendChild(new Option(CATEGORIES[i], CATEGORIES[i]));
  }
}

// ---------- Filter and sort ----------
function getVisibleExpenses() {
  const searchText = searchInput.value.trim().toLowerCase();
  const period = filterPeriod.value;

  let result = expenses.filter(function (expense) {
    const searchable = (expense.name + " " + expense.category + " " + expense.description).toLowerCase();

    if (searchText !== "" && !searchable.includes(searchText)) return false;
    if (filterCategory.value !== "all" && expense.category !== filterCategory.value) return false;
    if (period === "month" && expense.date.slice(0, 7) !== getCurrentMonth()) return false;
    if (period === "date" && filterDate.value !== "" && expense.date !== filterDate.value) return false;
    return true;
  });

  const sortType = sortSelect.value;
  result.sort(function (a, b) {
    if (sortType === "highest") return b.amount - a.amount;
    if (sortType === "lowest") return a.amount - b.amount;
    if (sortType === "oldest") return a.date.localeCompare(b.date);
    return b.date.localeCompare(a.date); // newest
  });

  return result;
}

// ---------- Display: list ----------
function renderExpenses() {
  const visible = getVisibleExpenses();
  expenseList.textContent = "";

  for (let i = 0; i < visible.length; i++) {
    const expense = visible[i];

    const item = document.createElement("li");
    item.classList.add("expense-item");

    const info = document.createElement("div");
    info.classList.add("expense-info");

    const nameElement = document.createElement("span");
    nameElement.classList.add("expense-name");
    nameElement.textContent = expense.name; // textContent is safe for user input

    const meta = document.createElement("span");
    meta.classList.add("expense-meta");

    const badge = document.createElement("span");
    badge.classList.add("category-badge");
    badge.textContent = expense.category;

    const dateElement = document.createElement("span");
    dateElement.textContent = formatDate(expense.date);

    meta.appendChild(badge);
    meta.appendChild(dateElement);
    info.appendChild(nameElement);
    info.appendChild(meta);

    if (expense.description !== "") {
      const descriptionElement = document.createElement("span");
      descriptionElement.classList.add("expense-description");
      descriptionElement.textContent = expense.description;
      info.appendChild(descriptionElement);
    }

    const amountElement = document.createElement("span");
    amountElement.classList.add("expense-amount");
    amountElement.textContent = formatMoney(expense.amount);

    const editButton = document.createElement("button");
    editButton.classList.add("edit-button");
    editButton.textContent = "Edit";
    editButton.setAttribute("aria-label", "Edit " + expense.name);
    editButton.addEventListener("click", function () {
      startEdit(expense);
    });

    const deleteButton = document.createElement("button");
    deleteButton.classList.add("delete-button");
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete " + expense.name);
    deleteButton.addEventListener("click", function () {
      deleteExpense(expense);
    });

    item.appendChild(info);
    item.appendChild(amountElement);
    item.appendChild(editButton);
    item.appendChild(deleteButton);
    expenseList.appendChild(item);
  }

  // Empty state: different message when filters hide everything
  if (visible.length === 0) {
    emptyState.classList.remove("hidden");
    if (expenses.length === 0) {
      emptyTitle.textContent = "No expenses yet";
      emptyText.textContent = "Add your first expense above and it will show up here.";
    } else {
      emptyTitle.textContent = "No matching expenses";
      emptyText.textContent = "Try changing your search or filters.";
    }
  } else {
    emptyState.classList.add("hidden");
  }
}

// ---------- Display: dashboard ----------
function renderStats() {
  const today = getToday();
  const month = getCurrentMonth();

  const todayList = expenses.filter(function (e) { return e.date === today; });
  const monthList = expenses.filter(function (e) { return e.date.slice(0, 7) === month; });

  totalAmount.textContent = formatMoney(sumAmounts(expenses));
  todayAmount.textContent = formatMoney(sumAmounts(todayList));
  monthAmount.textContent = formatMoney(sumAmounts(monthList));

  let highest = null;
  for (let i = 0; i < expenses.length; i++) {
    if (highest === null || expenses[i].amount > highest.amount) {
      highest = expenses[i];
    }
  }

  if (highest === null) {
    highestAmount.textContent = formatMoney(0);
    highestName.textContent = "None yet";
  } else {
    highestAmount.textContent = formatMoney(highest.amount);
    highestName.textContent = highest.name + " · " + highest.category;
  }
}

// ---------- Display: budget ----------
function renderBudget() {
  const spent = sumAmounts(expenses.filter(function (e) {
    return e.date.slice(0, 7) === getCurrentMonth();
  }));

  budgetWarning.classList.add("hidden");
  budgetBar.className = "progress-bar";

  if (monthlyBudget <= 0) {
    budgetBar.style.width = "0%";
    budgetText.textContent = "No budget set. Enter a monthly limit to track your spending.";
    return;
  }

  const percent = (spent / monthlyBudget) * 100;
  const remaining = monthlyBudget - spent;
  budgetBar.style.width = Math.min(percent, 100) + "%";

  if (remaining >= 0) {
    budgetText.textContent = percent.toFixed(0) + "% used · " + formatMoney(remaining) + " remaining of " + formatMoney(monthlyBudget);
  } else {
    budgetText.textContent = percent.toFixed(0) + "% used · over budget by " + formatMoney(-remaining);
  }

  if (percent >= 100) {
    budgetBar.classList.add("danger");
    budgetWarning.textContent = "Budget exceeded! You are " + formatMoney(-remaining) + " over your monthly limit.";
    budgetWarning.className = "budget-warning danger";
  } else if (percent >= 80) {
    budgetBar.classList.add("warning");
    budgetWarning.textContent = "Careful: you have used " + percent.toFixed(0) + "% of your monthly budget.";
    budgetWarning.className = "budget-warning warning";
  }
}

// ---------- Display: charts ----------
function getChartTextColor() {
  return getComputedStyle(document.documentElement).getPropertyValue("--ink-soft").trim();
}

function renderCharts() {
  if (typeof Chart === "undefined") return; // Chart.js did not load (offline)

  const textColor = getChartTextColor();
  Chart.defaults.color = textColor;

  // Category totals
  const categoryTotals = CATEGORIES.map(function (category) {
    return sumAmounts(expenses.filter(function (e) { return e.category === category; }));
  });

  // Month totals (sorted from oldest to newest)
  const monthTotals = {};
  for (let i = 0; i < expenses.length; i++) {
    const key = expenses[i].date.slice(0, 7);
    monthTotals[key] = (monthTotals[key] || 0) + expenses[i].amount;
  }
  const monthKeys = Object.keys(monthTotals).sort();
  const monthLabels = monthKeys.map(function (key) {
    return new Date(key.slice(0, 4), key.slice(5, 7) - 1, 1).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  });
  const monthValues = monthKeys.map(function (key) { return monthTotals[key]; });

  if (categoryChart === null) {
    categoryChart = new Chart(document.querySelector("#category-chart"), {
      type: "doughnut",
      data: { labels: CATEGORIES, datasets: [{ data: categoryTotals, backgroundColor: CHART_COLORS, borderWidth: 0 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }
    });
    monthChart = new Chart(document.querySelector("#month-chart"), {
      type: "bar",
      data: { labels: monthLabels, datasets: [{ label: "Spent", data: monthValues, backgroundColor: CHART_COLORS[0], borderRadius: 6 }] },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
    });
  } else {
    categoryChart.data.datasets[0].data = categoryTotals;
    monthChart.data.labels = monthLabels;
    monthChart.data.datasets[0].data = monthValues;
  }

  categoryChart.options.plugins.legend.labels.color = textColor;
  monthChart.options.scales.x.ticks.color = textColor;
  monthChart.options.scales.y.ticks.color = textColor;
  categoryChart.update();
  monthChart.update();
}

// One function to refresh everything
function renderAll() {
  renderExpenses();
  renderStats();
  renderBudget();
  renderCharts();
}

// ---------- Add / Edit ----------
function resetForm() {
  editingId = null;
  expenseForm.reset();
  dateInput.value = getToday();
  categoryInput.value = CATEGORIES[0];
  formTitle.textContent = "Add expense";
  submitButton.textContent = "Add Expense";
  cancelEditButton.classList.add("hidden");
  showError("");
}

function startEdit(expense) {
  editingId = expense.id;
  nameInput.value = expense.name;
  amountInput.value = expense.amount;
  categoryInput.value = expense.category;
  dateInput.value = expense.date;
  descriptionInput.value = expense.description;
  formTitle.textContent = "Edit expense";
  submitButton.textContent = "Save Changes";
  cancelEditButton.classList.remove("hidden");
  showError("");
  expenseForm.scrollIntoView({ behavior: "smooth", block: "center" });
  nameInput.focus();
}

function saveExpense(event) {
  event.preventDefault(); // stop the form from reloading the page

  const name = nameInput.value.trim();
  const amountText = amountInput.value.trim();
  const date = dateInput.value;

  if (name === "" || amountText === "") {
    showError("Please fill in both the name and the amount.");
    return;
  }

  const amount = Number(amountText);

  if (isNaN(amount) || amount <= 0) {
    showError("The amount must be a number greater than 0.");
    return;
  }

  if (date === "") {
    showError("Please choose a date.");
    return;
  }

  const details = {
    name: name,
    amount: amount,
    category: categoryInput.value,
    date: date,
    description: descriptionInput.value.trim()
  };

  if (editingId !== null) {
    const expense = expenses.find(function (e) { return e.id === editingId; });
    if (expense) {
      Object.assign(expense, details);
    }
    showToast("Expense updated.");
  } else {
    details.id = Date.now();
    expenses.push(details);
    showToast("Expense added.");
  }

  saveExpenses();
  renderAll();
  resetForm();
  nameInput.focus();
}

// ---------- Delete ----------
function deleteExpense(expense) {
  const index = expenses.indexOf(expense);

  if (index !== -1) {
    expenses.splice(index, 1);
  }

  if (editingId === expense.id) {
    resetForm();
  }

  saveExpenses();
  renderAll();
  showToast("Expense deleted.");
}

function deleteAllExpenses() {
  if (expenses.length === 0) {
    showToast("There are no expenses to delete.");
    return;
  }

  if (!confirm("Delete all " + expenses.length + " expenses? This cannot be undone.")) {
    return;
  }

  expenses = [];
  saveExpenses();
  resetForm();
  renderAll();
  showToast("All expenses deleted.");
}

// ---------- Budget ----------
function saveBudget() {
  const value = Number(budgetInput.value);

  if (budgetInput.value.trim() === "" || value <= 0) {
    monthlyBudget = 0;
    localStorage.removeItem(BUDGET_KEY);
    showToast("Budget cleared.");
  } else {
    monthlyBudget = value;
    localStorage.setItem(BUDGET_KEY, String(value));
    showToast("Budget saved.");
  }

  renderBudget();
}

// ---------- Export CSV ----------
function csvCell(value) {
  // Wrap in quotes and double any quotes inside, so commas and quotes are safe
  return '"' + String(value).replace(/"/g, '""') + '"';
}

function exportCsv() {
  if (expenses.length === 0) {
    showToast("There are no expenses to export.");
    return;
  }

  const rows = [["Expense Name", "Amount", "Category", "Date", "Description"].map(csvCell).join(",")];

  for (let i = 0; i < expenses.length; i++) {
    const e = expenses[i];
    rows.push([e.name, e.amount.toFixed(2), e.category, e.date, e.description].map(csvCell).join(","));
  }

  // The \uFEFF at the start helps Excel read the file correctly
  const blob = new Blob(["\uFEFF" + rows.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "expenses.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
  showToast("CSV exported.");
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

function toggleTheme() {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
  renderCharts(); // update chart text colors
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") {
    applyTheme(saved);
  } else {
    applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }
}

// ---------- Filters ----------
function onPeriodChange() {
  if (filterPeriod.value === "date") {
    filterDate.classList.remove("hidden");
    if (filterDate.value === "") filterDate.value = getToday();
  } else {
    filterDate.classList.add("hidden");
  }
  renderExpenses();
}

// ---------- Start the app ----------
fillCategorySelect(categoryInput);
fillCategorySelect(filterCategory, "All categories");

expenseForm.addEventListener("submit", saveExpense);
cancelEditButton.addEventListener("click", resetForm);
budgetSaveButton.addEventListener("click", saveBudget);
exportButton.addEventListener("click", exportCsv);
deleteAllButton.addEventListener("click", deleteAllExpenses);
themeToggle.addEventListener("click", toggleTheme);
searchInput.addEventListener("input", renderExpenses);
filterCategory.addEventListener("change", renderExpenses);
filterPeriod.addEventListener("change", onPeriodChange);
filterDate.addEventListener("change", renderExpenses);
sortSelect.addEventListener("change", renderExpenses);

loadTheme();
loadExpenses();
loadBudget();
resetForm();
renderAll();
