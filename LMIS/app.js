// Admin is fixed
const admin = { username: "admin", password: "admin123", role: "admin" };

// Get users from storage or start with empty array
let users = JSON.parse(localStorage.getItem("users")) || [];
let loans = JSON.parse(localStorage.getItem("loans")) || [];
let totalIncome = parseFloat(localStorage.getItem("totalIncome")) || 0;

// ===== SIGN UP =====
function signup() {
  const name = document.getElementById("signup-name").value.trim();
  const password = document.getElementById("signup-password").value.trim();

  if (!name || !password) {
    document.getElementById("signup-error").innerText = "All fields required.";
    return;
  }

  if (users.find(u => u.username === name)) {
    document.getElementById("signup-error").innerText = "Username already exists.";
    return;
  }

  const newUser = {
    id: users.length + 1,
    username: name,
    password: password,
    role: "user",
    contributions: [],
    loans: []
  };

  users.push(newUser);
  localStorage.setItem("users", JSON.stringify(users));

  alert("Account created successfully! Please log in.");
  showLogin();
}

// ===== LOGIN =====
function login() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  if (username === admin.username && password === admin.password) {
    document.getElementById("login-container").style.display = "none";
    document.getElementById("admin-dashboard").style.display = "block";
    renderLoans();
    renderReports();
    sessionStorage.setItem("currentUser", JSON.stringify(admin));
    return;
  }

  const user = users.find(u => u.username === username && u.password === password);
  if (user) {
    document.getElementById("login-container").style.display = "none";
    document.getElementById("user-dashboard").style.display = "block";
    renderContributions(user);
    renderUserLoans(user);
    sessionStorage.setItem("currentUser", JSON.stringify(user));
  } else {
    document.getElementById("login-error").innerText = "Invalid username or password";
  }
}

// ===== SWITCH PAGES =====
function showSignup() {
  document.getElementById("login-container").style.display = "none";
  document.getElementById("signup-container").style.display = "block";
}

function showLogin() {
  document.getElementById("signup-container").style.display = "none";
  document.getElementById("login-container").style.display = "block";
}

// ===== LOGOUT =====
function logout() {
  sessionStorage.removeItem("currentUser");
  document.getElementById("login-container").style.display = "block";
  document.getElementById("signup-container").style.display = "none";
  document.getElementById("admin-dashboard").style.display = "none";
  document.getElementById("user-dashboard").style.display = "none";
}

// ===== USER FUNCTIONS =====
function makeContribution() {
  const currentUser = JSON.parse(sessionStorage.getItem("currentUser"));
  const user = users.find(u => u.username === currentUser.username);
  const amount = parseFloat(document.getElementById("contribution-amount").value);

  if (amount > 0) {
    user.contributions.push(amount);
    localStorage.setItem("users", JSON.stringify(users));
    document.getElementById("contribution-amount").value = "";
    renderContributions(user);
  }
}

function applyLoan() {
  const currentUser = JSON.parse(sessionStorage.getItem("currentUser"));
  const user = users.find(u => u.username === currentUser.username);
  const amount = parseFloat(document.getElementById("loan-amount").value);

  if (user.contributions.length < 3) {
    alert("You must contribute for at least 3 months to qualify for a loan.");
    return;
  }

  const avgContribution = user.contributions.reduce((a,b)=>a+b,0) / user.contributions.length;
  const loanLimit = avgContribution * 3;

  if (amount > loanLimit) {
    alert("Requested amount exceeds your eligible loan limit.");
    return;
  }

  loans.push({ userId: user.id, user: user.username, amount: amount, status: "Pending", balance: amount });
  localStorage.setItem("loans", JSON.stringify(loans));
  document.getElementById("loan-amount").value = "";
  renderUserLoans(user);
}

function renderContributions(user) {
  const list = document.getElementById("contributions-list");
  list.innerHTML = "";
  user.contributions.forEach((c, i) => {
    const li = document.createElement("li");
    li.innerText = `Month ${i+1}: ${c}`;
    list.appendChild(li);
  });
}

function renderUserLoans(user) {
  const list = document.getElementById("user-loans");
  list.innerHTML = "";
  loans.filter(l => l.userId === user.id).forEach(l => {
    const li = document.createElement("li");
    li.innerText = `Amount: ${l.amount} | Status: ${l.status} | Balance: ${l.balance}`;
    list.appendChild(li);
  });
}

// ===== ADMIN FUNCTIONS =====
function renderLoans() {
  const table = document.getElementById("loan-table");
  table.innerHTML = `
    <tr>
      <th>User ID</th>
      <th>User</th>
      <th>Amount</th>
      <th>Status</th>
      <th>Action</th>
    </tr>`;
  loans.forEach((loan, index) => {
    const row = table.insertRow();
    row.insertCell(0).innerText = loan.userId;
    row.insertCell(1).innerText = loan.user;
    row.insertCell(2).innerText = loan.amount;
    row.insertCell(3).innerText = loan.status;

    const actionCell = row.insertCell(4);
    if (loan.status === "Pending") {
      const approveBtn = document.createElement("button");
      approveBtn.innerText = "Approve";
      approveBtn.onclick = () => approveLoan(index);
      actionCell.appendChild(approveBtn);

      const rejectBtn = document.createElement("button");
      rejectBtn.innerText = "Reject";
      rejectBtn.onclick = () => rejectLoan(index);
      actionCell.appendChild(rejectBtn);
    }
  });
}

function approveLoan(index) {
  loans[index].status = "Approved";
  loans[index].balance = loans[index].amount * 1.05; // Apply 5% interest
  totalIncome += loans[index].amount * 0.05;
  localStorage.setItem("loans", JSON.stringify(loans));
  localStorage.setItem("totalIncome", totalIncome);
  renderLoans();
  renderReports();
}

function rejectLoan(index) {
  loans[index].status = "Rejected";
  localStorage.setItem("loans", JSON.stringify(loans));
  renderLoans();
}

function renderReports() {
  const defaultersList = document.getElementById("defaulters-list");
  defaultersList.innerHTML = "";

  loans.filter(l => l.status === "Approved" && l.balance > l.amount * 1.05).forEach(l => {
    const li = document.createElement("li");
    li.innerText = `User: ${l.user} | Balance: ${l.balance}`;
    defaultersList.appendChild(li);
  });

  document.getElementById("total-income").innerText = totalIncome.toFixed(2);
}

// ===== EXPORT REPORT =====
function generateReport() {
  let report = "User ID, User, Amount, Status, Balance\n";
  loans.forEach(l => {
    report += `${l.userId}, ${l.user}, ${l.amount}, ${l.status}, ${l.balance}\n`;
  });

  const blob = new Blob([report], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "loan_report.csv";
  link.click();
}
