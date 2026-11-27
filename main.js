// ---------- Settings ----------
const STORAGE_KEY = "dailyExpenses";
const CURRENCY_SYMBOL = "$"; // change this to "EGP ", "€", etc.

// ---------- Elements ----------
const expenseForm = document.querySelector("#expense-form");
const nameInput = document.querySelector("#expense-name");
const amountInput = document.querySelector("#expense-amount");
const errorMessage = document.querySelector("#error-message");
const expenseList = document.querySelector("#expense-list");
const emptyState = document.querySelector("#empty-state");
const totalAmount = document.querySelector("#total-amount");

// ---------- Data ----------
// Each expense is an object like: { name: "Coffee", amount: 3.5 }
let expenses = [];

// ---------- Local Storage ----------
function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadExpenses() {
  const savedData = localStorage.getItem(STORAGE_KEY);

  if (savedData !== null) {
    expenses = JSON.parse(savedData);
  }
}

// ---------- Helpers ----------
function formatMoney(number) {
  return CURRENCY_SYMBOL + number.toFixed(2);
}

function calculateTotal() {
  let total = 0;

  for (let i = 0; i < expenses.length; i++) {
    total = total + expenses[i].amount;
  }

  return total;
}

function showError(message) {
  errorMessage.textContent = message;
}

// ---------- Display ----------
function renderExpenses() {
  // Clear the old list before drawing it again
  expenseList.textContent = "";

  for (let i = 0; i < expenses.length; i++) {
    const expense = expenses[i];

    const item = document.createElement("li");
    item.classList.add("expense-item");

    const nameElement = document.createElement("span");
    nameElement.classList.add("expense-name");
    nameElement.textContent = expense.name; // textContent is safe for user input

    const amountElement = document.createElement("span");
    amountElement.classList.add("expense-amount");
    amountElement.textContent = formatMoney(expense.amount);

    const deleteButton = document.createElement("button");
    deleteButton.classList.add("delete-button");
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete " + expense.name);
    deleteButton.addEventListener("click", function () {
      deleteExpense(expense);
    });

    item.appendChild(nameElement);
    item.appendChild(amountElement);
    item.appendChild(deleteButton);
    expenseList.appendChild(item);
  }

  // Show the empty state only when there are no expenses
  if (expenses.length === 0) {
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
  }

  // Update the total
  totalAmount.textContent = formatMoney(calculateTotal());
}

// ---------- Add ----------
function addExpense(event) {
  event.preventDefault(); // stop the form from reloading the page

  const name = nameInput.value.trim();
  const amountText = amountInput.value.trim();

  if (name === "" || amountText === "") {
    showError("Please fill in both the name and the amount.");
    return;
  }

  const amount = Number(amountText);

  if (isNaN(amount) || amount <= 0) {
    showError("The amount must be a number greater than 0.");
    return;
  }

  expenses.push({ name: name, amount: amount });

  saveExpenses();
  renderExpenses();

  // Reset the form
  showError("");
  nameInput.value = "";
  amountInput.value = "";
  nameInput.focus();
}

// ---------- Delete ----------
function deleteExpense(expense) {
  const index = expenses.indexOf(expense);

  if (index !== -1) {
    expenses.splice(index, 1);
  }

  saveExpenses();
  renderExpenses();
}

// ---------- Start the app ----------
expenseForm.addEventListener("submit", addExpense);

loadExpenses();
renderExpenses();
