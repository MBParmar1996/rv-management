

import { initializeApp }
from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// FIREBASE CONFIGURATION
const firebaseConfig = {
    apiKey: "AIzaSyBW1g1BT_KrKmcLyWbwKAeX0r_rfEWj4S8",
    authDomain: "ncc-adb12.firebaseapp.com",
    projectId: "ncc-adb12",
    storageBucket: "ncc-adb12.firebasestorage.app",
    messagingSenderId: "468309546082",
    appId: "1:468309546082:web:5f8722cac870e92c1aed3b",
    measurementId: "G-0W5JHF9C2H"
};
// INITIALIZE FIREBASE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const campDocumentCollection = collection(db, "camp_documents");
const treasuryBillCollection =collection(db, "treasury_bills");
// SSCD COLLECTIONS
const sscdFundCollection = collection(db, "sscd_funds");
const sscdExpCollection = collection(db, "sscd_expenditures");
let sscdFunds = [];
let sscdExpenses = [];
let sscdFundEditingId = null;
let sscdExpEditingId = null;
let editingId = null;
let ivEditingId = null;
let currentUser = null;

// LOGIN
window.loginUser = async function() {

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const message = document.getElementById("loginMessage");
    const button = document.getElementById("loginButton");

    if (!email || !password) {
        message.textContent = "Enter email and password.";
        return;
    }

    button.disabled = true;
    message.textContent = "Logging in...";

    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        message.textContent = "Login failed: " + error.message;
        button.disabled = false;
    }
};
// AUTHENTICATION CHECK
onAuthStateChanged(auth, async user => {

    currentUser = user;

    if (user) {

        document.getElementById("loginArea").style.display = "none";
        document.getElementById("home").style.display = "grid";

        
        
        await loadSSCDRecords();
        

        document.getElementById("loginButton").disabled = false;

    } else {

        
        sscdFunds = [];
        sscdExpenses = [];

        document.getElementById("sscdArea").style.display = "none";
        document.getElementById("sscdPrintArea").style.display = "none";
        document.getElementById("loginArea").style.display = "block";
        document.getElementById("home").style.display = "none";
        document.getElementById("loginButton").disabled = false;
    }
});
// LOGOUT
window.logoutUser = async function() {
    await signOut(auth);
};
// BACK HOME
window.goHome = function() {

    document.getElementById("home").style.display = "grid";
    
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";
    document.getElementById("monthlyTasksPage").style.display = "none";
    document.getElementById("stationeryPage").style.display = "none";
    document.getElementById("stationeryMenu").style.display = "none";
    document.getElementById("anoModule").style.display = "none";
    document.getElementById("campModule").style.display = "none";
    document.getElementById("campDocuments").style.display = "none";
    document.getElementById("treasuryModule").style.display = "none";
    document.getElementById("importantContactsModule").style.display = "none";
    document.getElementById("workflowModule").style.display = "none";
    editingId = null;
    ivEditingId = null;
};
window.openMonthlyTasks = function() {

    document.getElementById("home").style.display = "none";

   
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";

    document.getElementById("monthlyTasksPage").style.display = "block";
};
// VALIDATE DATE
function validDate(date) {

    const match = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!match) return false;

    const day = Number(match[1]);
    const month = Number(match[2]);
    const year = Number(match[3]);

    const test = new Date(year, month - 1, day);

    return test.getFullYear() === year &&
           test.getMonth() === month - 1 &&
           test.getDate() === day;
}
// PRINT SELECTED VOUCHER
window.printVoucher = function(id) {

    const area = document.getElementById(id);

    area.classList.add("printing");

    window.print();

    area.classList.remove("printing");
};
// ================= SSCD FUNCTIONS =================
// OPEN SSCD
window.openSSCD = function() {

    document.getElementById("home").style.display = "none";
   
   
    document.getElementById("sscdArea").style.display = "block";
    document.getElementById("sscdPrintArea").style.display = "none";

    resetSSCDFund();
    resetSSCDExp();

    renderSSCDRecords();

    window.scrollTo(0, 0);
};
// LOAD RECORDS
async function loadSSCDRecords() {

    try {

        const fundSnapshot = await getDocs(sscdFundCollection);
        const expSnapshot = await getDocs(sscdExpCollection);

        sscdFunds = fundSnapshot.docs.map(item => ({
            ...item.data(),
            id: item.id
        }));

        sscdExpenses = expSnapshot.docs.map(item => ({
            ...item.data(),
            id: item.id
        }));

        renderSSCDRecords();

    } catch(error) {

        alert("Unable to load SSCD records: " + error.message);
    }
}
// CURRENCY FORMAT
function sscdMoney(amount) {

    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// RENDER RECORDS
function renderSSCDRecords() {

    const fundBody = document.getElementById("sscdFundHistory");
    const expBody = document.getElementById("sscdExpHistory");

    fundBody.innerHTML = "";
    expBody.innerHTML = "";

    sscdFunds.forEach((fund, index) => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(fund.date)}</td>
            <td>${sscdMoney(fund.amount)}</td>
            <td>
                <button class="sscd-edit"
                    onclick="editSSCDFund('${fund.id}')">Edit</button>
                <button class="sscd-delete"
                    onclick="deleteSSCDFund('${fund.id}')">Delete</button>
            </td>
        `;

        fundBody.appendChild(tr);
    });

    sscdExpenses.forEach((expense, index) => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(expense.date)}</td>
            <td>${escapeHTML(expense.activity)}</td>
            <td>${escapeHTML(expense.remarks)}</td>
            <td>${sscdMoney(expense.amount)}</td>
            <td>
                <button class="sscd-edit"
                    onclick="editSSCDExp('${expense.id}')">Edit</button>
                <button class="sscd-delete"
                    onclick="deleteSSCDExp('${expense.id}')">Delete</button>
            </td>
        `;

        expBody.appendChild(tr);
    });

    if (!sscdFunds.length) {
        fundBody.innerHTML =
            '<tr><td colspan="4">No fund records found</td></tr>';
    }

    if (!sscdExpenses.length) {
        expBody.innerHTML =
            '<tr><td colspan="6">No expenditure records found</td></tr>';
    }

    updateSSCDBalance();
}
// UPDATE BALANCE
function updateSSCDBalance() {

    const totalFund = sscdFunds.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
    );

    const totalExp = sscdExpenses.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
    );

    const balance = totalFund - totalExp;

    document.getElementById("sscdTotalFund").textContent =
        "₹" + sscdMoney(totalFund);

    document.getElementById("sscdTotalExp").textContent =
        "₹" + sscdMoney(totalExp);

    document.getElementById("sscdBalance").textContent =
        "₹" + sscdMoney(balance);

    document.getElementById("sscdBalance").style.color =
        balance < 0 ? "#dc3545" : "#198754";
}
// RESET FUND FORM
window.resetSSCDFund = function() {

    document.getElementById("sscdFundDate").value = "";
    document.getElementById("sscdFundAmount").value = "";

    sscdFundEditingId = null;

    const button = document.getElementById("sscdFundSave");
    button.textContent = "Save Fund";
};
// SAVE FUND
window.saveSSCDFund = async function() {

    const date = document.getElementById("sscdFundDate").value.trim();
    const amount = Number(
        document.getElementById("sscdFundAmount").value
    );

    if (!validDate(date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid fund amount");
        return;
    }

    const data = { date, amount };

    const button = document.getElementById("sscdFundSave");
    button.disabled = true;
    button.textContent = "Saving...";

    try {

        if (sscdFundEditingId) {

            await updateDoc(
                doc(db, "sscd_funds", sscdFundEditingId), data
            );

        } else {

            await addDoc(sscdFundCollection, data);
        }

        await loadSSCDRecords();
        resetSSCDFund();

        alert("Fund record saved successfully");

    } catch(error) {

        alert("Fund save failed: " + error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Save Fund";
    }
};
// EDIT FUND
window.editSSCDFund = function(id) {

    const fund = sscdFunds.find(item => item.id === id);
    if (!fund) return;

    sscdFundEditingId = id;

    document.getElementById("sscdFundDate").value = fund.date;
    document.getElementById("sscdFundAmount").value = fund.amount;

    document.getElementById("sscdFundSave").textContent =
        "Update Fund";

    window.scrollTo(0, 0);
};
// DELETE FUND
window.deleteSSCDFund = async function(id) {

    if (!confirm("Delete this fund receipt?")) return;

    try {

        await deleteDoc(doc(db, "sscd_funds", id));

        await loadSSCDRecords();

        alert("Fund record deleted");

    } catch(error) {

        alert("Delete failed: " + error.message);
    }
};
// RESET EXPENDITURE FORM
window.resetSSCDExp = function() {

    document.getElementById("sscdExpDate").value = "";
    document.getElementById("sscdActivity").value = "";
    document.getElementById("sscdRemarks").value = "";
    document.getElementById("sscdExpAmount").value = "";

    sscdExpEditingId = null;

    document.getElementById("sscdExpSave").textContent =
        "Save Expenditure";
};
// SAVE EXPENDITURE
window.saveSSCDExp = async function() {

    const date = document.getElementById("sscdExpDate").value.trim();
    const activity = document.getElementById("sscdActivity").value.trim();
    const remarks = document.getElementById("sscdRemarks").value.trim();
    const amount = Number(
        document.getElementById("sscdExpAmount").value
    );

    if (!validDate(date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    if (!activity) {
        alert("Enter the activity name");
        return;
    }

    if (!remarks) {
        alert("Enter expenditure remarks");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid expenditure amount");
        return;
    }

    const data = { date, activity, remarks, amount };

    const button = document.getElementById("sscdExpSave");
    button.disabled = true;
    button.textContent = "Saving...";

    try {

        if (sscdExpEditingId) {

            await updateDoc(
                doc(db, "sscd_expenditures", sscdExpEditingId), data
            );

        } else {

            await addDoc(sscdExpCollection, data);
        }

        await loadSSCDRecords();
        resetSSCDExp();

        alert("Expenditure saved successfully");

    } catch(error) {

        alert("Expenditure save failed: " + error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Save Expenditure";
    }
};
// EDIT EXPENDITURE
window.editSSCDExp = function(id) {

    const expense = sscdExpenses.find(item => item.id === id);
    if (!expense) return;

    sscdExpEditingId = id;

    document.getElementById("sscdExpDate").value = expense.date;
    document.getElementById("sscdActivity").value = expense.activity;
    document.getElementById("sscdRemarks").value = expense.remarks;
    document.getElementById("sscdExpAmount").value = expense.amount;

    document.getElementById("sscdExpSave").textContent =
        "Update Expenditure";

    window.scrollTo(0, 0);
};
// DELETE EXPENDITURE
window.deleteSSCDExp = async function(id) {

    if (!confirm("Delete this expenditure record?")) return;

    try {

        await deleteDoc(doc(db, "sscd_expenditures", id));

        await loadSSCDRecords();

        alert("Expenditure deleted");

    } catch(error) {

        alert("Delete failed: " + error.message);
    }
};
// PRINT FULL SSCD STATEMENT
window.printSSCDStatement = function() {

    const printArea = document.getElementById("sscdPrintArea");

    if (!printArea) {
        alert("Print area not found!");
        return;
    }

    const fundBody = document.getElementById("sscdPrintFunds");
    const expBody = document.getElementById("sscdPrintExp");

    fundBody.innerHTML = "";
    expBody.innerHTML = "";

    let totalFund = 0;
    let totalExp = 0;
    console.log("SSCD Funds:", sscdFunds);
    console.log("SSCD Expenses:", sscdExpenses);
    sscdFunds.forEach((fund, index) => {
        totalFund += Number(fund.amount || 0);

        fundBody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(fund.date)}</td>
                <td>${sscdMoney(fund.amount)}</td>
            </tr>
        `;
    });

    sscdExpenses.forEach((expense, index) => {
        totalExp += Number(expense.amount || 0);

        expBody.innerHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(expense.date)}</td>
                <td>${escapeHTML(expense.activity)}</td>
                <td>${escapeHTML(expense.remarks)}</td>
                <td>${sscdMoney(expense.amount)}</td>
            </tr>
        `;
    });

    document.getElementById("sscdPrintTotalFund").textContent =
        "₹" + sscdMoney(totalFund);

    document.getElementById("sscdPrintTotalExp").textContent =
        "₹" + sscdMoney(totalExp);

    document.getElementById("sscdPrintBalance").textContent =
        "₹" + sscdMoney(totalFund - totalExp);

    printArea.classList.add("printing");

    window.addEventListener("afterprint", function cleanup() {
        printArea.classList.remove("printing");
    }, { once: true });

    setTimeout(function() {
        window.print();
    }, 500);
};

// ESCAPE HTML
function escapeHTML(value) {
	return String(value).replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}
window.openMonthlyTasks = function() {

    document.getElementById("home").style.display = "none";

    
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";

    document.getElementById("monthlyTasksPage").style.display = "block";
    loadMonthlyTasks();
};
// MONTHLY TASKS
window.openStationery = function() {
    
    document.getElementById("home").style.display = "none";
    
    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";
    document.getElementById("monthlyTasksPage").style.display = "none";
    
    document.getElementById("stationeryPage").style.display = "none";
    document.getElementById("stationeryMenu").style.display = "grid";
};
window.openStationeryChecklist = function() {
    
    document.getElementById("stationeryMenu").style.display = "none";
    document.getElementById("stationeryPage").style.display = "block";
    
    loadStationery();
};
window.openStationeryDemand = function() {
    window.open("Stationery_Demand_Sheet.pdf", "_blank");
};
window.openStationeryOrder = function() {
    document.getElementById("stationeryMenu").style.display = "none";
    document.getElementById("stationeryOrderPage").style.display = "block";

    stationeryOrdersData = [];

    addStationeryOrderRow();
};
window.backToStationeryMenu = function() {

    document.getElementById("stationeryPage").style.display = "none";
    document.getElementById("stationeryMenu").style.display = "grid";

};
window.backToHome = function() {

    document.getElementById("stationeryMenu").style.display = "none";
    document.getElementById("home").style.display = "grid";

};
let monthlyTaskEditingId = null;
const monthlyTasksCollection = collection(db, "monthly_tasks");
const stationeryCollection = doc(db, "stationery", "office_checklist");
const stationeryOrdersCollection = collection(db, "stationery_orders");
let stationeryOrdersData = [];
let stationeryOrderEditingId = null;

// Paste the new function here
window.addStationeryOrderRow = function() {

    stationeryOrdersData.push({
        id: Date.now(),
        itemName: "",
        qty: "",
        rate: "",
        remarks: ""
    });

    renderStationeryOrders();
};
window.renderStationeryOrders = function() {

    let html = `
        <div style="overflow-x:auto;">
        <table class="stationery-table">
            <thead>
                <tr>
                    <th>Sr No</th>
                    <th>Items Name</th>
                    <th>Nos Qty</th>
                    <th>Rate</th>
                    <th>Total</th>
                    <th>Remarks</th>
                    <th>Delete</th>
                </tr>
            </thead>
            <tbody>
    `;

    stationeryOrdersData.forEach((item, index) => {

        let total = (Number(item.qty) || 0) * (Number(item.rate) || 0);

        html += `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <input value="${escapeHTML(item.itemName)}"
                    onchange="updateStationeryOrderField(${index}, 'itemName', this.value)">
                </td>
                <td>
                    <input type="number" value="${item.qty}"
                    onchange="updateStationeryOrderField(${index}, 'qty', this.value)">
                </td>
                <td>
                    <input type="number" value="${item.rate}"
                    onchange="updateStationeryOrderField(${index}, 'rate', this.value)">
                </td>
                <td>${total.toFixed(2)}</td>
                <td>
                    <input value="${escapeHTML(item.remarks)}"
                    onchange="updateStationeryOrderField(${index}, 'remarks', this.value)">
                </td>
                <td>
                    <button onclick="deleteStationeryOrderRow(${index})">Delete</button>
                </td>
            </tr>
        `;
    });

    html += `</tbody></table></div>`;

    document.getElementById("stationeryOrderTable").innerHTML = html;
};
window.updateStationeryOrderField = function(index, field, value) {

    stationeryOrdersData[index][field] = value;

    renderStationeryOrders();
};
window.deleteStationeryOrderRow = function(index) {

    if (confirm("Delete this row?")) {
        stationeryOrdersData.splice(index, 1);
        renderStationeryOrders();
    }
};
window.saveStationeryOrder = async function() {

    const validItems = stationeryOrdersData.filter(item =>
        item.itemName.trim() !== ""
    );

    if (validItems.length === 0) {
        alert("Please enter at least one item name");
        return;
    }

    try {

        if (stationeryOrderEditingId) {

            await updateDoc(
                doc(db, "stationery_orders", stationeryOrderEditingId),
                {
                    items: validItems,
                    updatedAt: new Date().toISOString()
                }
            );

            stationeryOrderEditingId = null;

            alert("Order updated successfully");

        } else {

            await addDoc(stationeryOrdersCollection, {
                items: validItems,
                createdAt: new Date().toISOString()
            });

            alert("Order saved successfully");
        }

        stationeryOrdersData = [];
        addStationeryOrderRow();

        await loadStationeryOrders();

    } catch (error) {
        alert("Error: " + error.message);
    }
};
window.loadStationeryOrders = async function() {

    try {
        const snapshot = await getDocs(stationeryOrdersCollection);

        let html = "";

        snapshot.forEach((orderDoc) => {

            const order = orderDoc.data();

            html += `
                <div class="card">
                    <h4>Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}</h4>

                    <p>Total Items: ${order.items.length}</p>

                    <button onclick="editStationeryOrder('${orderDoc.id}')">
                        Edit
                    </button>

                    <button onclick="deleteStationeryOrder('${orderDoc.id}')">
                        Delete
                    </button>
                </div>
            `;
        });

        document.getElementById("stationeryOrderHistory").innerHTML =
            html || "No saved orders yet.";

    } catch (error) {
        alert("Error loading orders: " + error.message);
    }
};
window.saveMonthlyTask = async function() {

    const name = document.getElementById("taskName").value.trim();
    const details = document.getElementById("taskDetails").value.trim();
    const time = document.getElementById("taskTime").value.trim();

    if (!name || !time) {
        alert("Please enter Task Name and Time to Complete");
        return;
    }

    const taskData = {
        name: name,
        details: details,
        time: time,
        completed: false,
        createdAt: new Date().toISOString()
    };

    try {

        if (monthlyTaskEditingId) {

            const oldTask = await getDocs(monthlyTasksCollection);
            const taskExists = oldTask.docs.find(d => d.id === monthlyTaskEditingId);

            if (taskExists) {
                await updateDoc(doc(db, "monthly_tasks", monthlyTaskEditingId), {
                    name,
                    details,
                    time
                });
            }

            monthlyTaskEditingId = null;

        } else {

            await addDoc(monthlyTasksCollection, taskData);

        }

        document.getElementById("taskName").value = "";
        document.getElementById("taskDetails").value = "";
        document.getElementById("taskTime").value = "";

        await loadMonthlyTasks();

        alert("Task saved successfully");

    } catch(error) {
        alert("Save failed: " + error.message);
    }
};
// LOAD MONTHLY TASK HISTORY
window.loadMonthlyTasks = async function() {

    const history = document.getElementById("monthlyTasksHistory");

    history.innerHTML = "Loading...";

    try {

        const snapshot = await getDocs(monthlyTasksCollection);

const tasks = snapshot.docs.sort((a, b) =>
    (a.data().createdAt || "").localeCompare(
        b.data().createdAt || ""
    )
);

        history.innerHTML = "";

        let completed = 0;
        let pending = 0;
        let srNo = 1;

        const table = document.createElement("table");
        table.className = "monthly-task-table";

        table.innerHTML = `
            <thead>
                <tr>
                    <th>Sr. No.</th>
                    <th>Name of Task</th>
                    <th>Details</th>
                    <th>Time to Complete</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");

        tasks.forEach((taskDoc) => {

            const task = taskDoc.data();
            const id = taskDoc.id;

            if (task.completed) {
                completed++;
            } else {
                pending++;
            }

            const tr = document.createElement("tr");

            const values = [
                srNo++,
                task.name || "",
                task.details || "",
                task.time || ""
            ];

            values.forEach(value => {
                const td = document.createElement("td");
                td.textContent = value;
                tr.appendChild(td);
            });

            // STATUS
            const statusTd = document.createElement("td");

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = !!task.completed;

            const statusText = document.createElement("span");
            statusText.textContent = task.completed
                ? " Completed"
                : " Pending";

            statusText.style.color = task.completed
                ? "green"
                : "#d97706";

            checkbox.onchange = async function() {
                try {
                    await updateDoc(
                        doc(db, "monthly_tasks", id),
                        { completed: checkbox.checked }
                    );

                    await loadMonthlyTasks();

                } catch(error) {
                    alert("Status update failed: " + error.message);
                }
            };

            statusTd.appendChild(checkbox);
            statusTd.appendChild(statusText);
            tr.appendChild(statusTd);

            // ACTION
            const actionTd = document.createElement("td");

            const edit = document.createElement("button");
            edit.textContent = "Edit";
            edit.onclick = function() {
                window.editMonthlyTask(
                    id,
                    task.name,
                    task.details,
                    task.time
                );
            };

            const del = document.createElement("button");
            del.textContent = "Delete";
            del.onclick = function() {
                window.deleteMonthlyTask(id);
            };

            actionTd.appendChild(edit);
            actionTd.appendChild(del);

            tr.appendChild(actionTd);

            tbody.appendChild(tr);

        });

        if (snapshot.empty) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");

            td.colSpan = 6;
            td.textContent = "No tasks added yet";

            tr.appendChild(td);
            tbody.appendChild(tr);
        }

        history.appendChild(table);

        document.getElementById("completedCount").textContent = completed;
        document.getElementById("pendingCount").textContent = pending;

    } catch(error) {

        history.textContent = "Loading failed: " + error.message;

    }
};
window.editMonthlyTask = function(id, name, details, time) {

    monthlyTaskEditingId = id;

    document.getElementById("taskName").value = name;
    document.getElementById("taskDetails").value = details || "";
    document.getElementById("taskTime").value = time;

    document.getElementById("taskName").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
};
window.deleteMonthlyTask = async function(id) {

    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {

        await deleteDoc(doc(db, "monthly_tasks", id));

        await loadMonthlyTasks();

        alert("Task deleted successfully");

    } catch(error) {

        alert("Delete failed: " + error.message);

    }
};
const stationeryTasks = [
    { id: 1, name: "Staff Place Demand", details: "", completed: false },
    { id: 2, name: "CO Approval", details: "", completed: false },
    { id: 3, name: "GeM Order", details: "", completed: false },
    { id: 4, name: "Office Order Upload", details: "", completed: false },
    { id: 5, name: "Stationery Received", details: "", completed: false },
    { id: 6, name: "Take on Charge and Issue to Staff", details: "", completed: false },
    { id: 7, name: "Bills Cleared", details: "", completed: false }
];
let stationeryData = [];
window.loadStationery = async function() {
    
    const checklist = document.getElementById("stationeryChecklist");
    const summary = document.getElementById("stationerySummary");
    
    checklist.innerHTML = "Loading...";
    
    try {
        
        const snapshot = await getDoc(stationeryCollection);
        
        let saved = snapshot.exists() ? snapshot.data() : {};
        
        if (Array.isArray(saved.tasks)) {
            stationeryData = saved.tasks;
        } else {
            const oldCompleted = saved.completed || [];
            
            stationeryData = stationeryTasks.map((task, index) => ({
                ...task,
                completed: oldCompleted.includes(index)
            }));
        }
        
        renderStationeryTable();
        
    } catch (error) {
        
        checklist.innerHTML = "Error loading checklist: " + error.message;
        
    }
};
window.deleteStationeryOrder = async function(id) {

    if (!confirm("Delete this saved order?")) return;

    try {
        await deleteDoc(doc(db, "stationery_orders", id));

        alert("Order deleted successfully");

        loadStationeryOrders();

    } catch (error) {
        alert("Delete failed: " + error.message);
    }
};
window.editStationeryOrder = async function(id) {

    try {
        const snapshot = await getDocs(stationeryOrdersCollection);

        const found = snapshot.docs.find(d => d.id === id);

        if (!found) {
            alert("Order not found");
            return;
        }

        const order = found.data();

        stationeryOrdersData = order.items;
        stationeryOrderEditingId = id;

        renderStationeryOrders();

        document.getElementById("stationeryOrderTable").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        alert("Edit failed: " + error.message);
    }
};
window.renderStationeryTable = function() {

    const checklist = document.getElementById("stationeryChecklist");

    let completed = stationeryData.filter(t => t.completed).length;
    let pending = stationeryData.length - completed;

    document.getElementById("stationerySummary").innerHTML = `
        <div style="display:flex; gap:20px; margin-bottom:15px;">
            <b>Completed: ${completed}</b>
            <b>Pending: ${pending}</b>
        </div>
    `;

    let html = `
        <div style="overflow-x:auto;">
        <table class="stationery-table">
            <thead>
                <tr>
                    <th>Sr No</th>
                    <th>Task Name</th>
                    <th>Details</th>
                    <th>Checklist</th>
                    <th>Edit</th>
                    <th>Delete</th>
                </tr>
            </thead>
            <tbody>
    `;

    stationeryData.forEach((task, index) => {

        html += `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(task.name)}</td>
                <td>${escapeHTML(task.details || "")}</td>
                <td>
                    <input type="checkbox"
                        ${task.completed ? "checked" : ""}
                        onchange="toggleStationery(${index}, this.checked)">
                </td>
                <td>
                    <button onclick="editStationery(${index})">Edit</button>
                </td>
                <td>
                    <button onclick="deleteStationery(${index})">Delete</button>
                </td>
            </tr>
        `;

    });

    html += `
            </tbody>
        </table>
        </div>
    `;

    checklist.innerHTML = html;
};
window.toggleStationery = async function(index, checked) {
    
    stationeryData[index].completed = checked;
    
    try {
        
        await setDoc(stationeryCollection, {
            tasks: stationeryData
        });
        
        renderStationeryTable();
        
    } catch (error) {
        
        alert("Error saving: " + error.message);
        loadStationery();
        
    }
};
window.editStationery = async function(index) {

    const task = stationeryData[index];

    const name = prompt("Enter Task Name:", task.name);
    if (name === null) return;

    const details = prompt("Enter Details:", task.details || "");
    if (details === null) return;

    if (!name.trim()) {
        alert("Task Name cannot be empty");
        return;
    }

    stationeryData[index].name = name.trim();
    stationeryData[index].details = details.trim();

    await setDoc(stationeryCollection, {
        tasks: stationeryData
    });

    renderStationeryTable();
};
window.deleteStationery = async function(index) {

    if (!confirm("Are you sure you want to delete this task?")) return;

    stationeryData.splice(index, 1);

    await setDoc(stationeryCollection, {
        tasks: stationeryData
    });

    renderStationeryTable();
};
window.updateStationerySummary = function(completed) {

    const total = stationeryTasks.length;
    const done = completed.length;
    const pending = total - done;

    document.getElementById("stationerySummary").innerHTML = `
        <div style="display:flex; gap:15px; margin-bottom:15px;">
            <div>Completed: <b>${done}</b></div>
            <div>Pending: <b>${pending}</b></div>
        </div>
    `;
};
window.addStationeryTask = async function() {
    
    const name = document.getElementById("stationeryTaskName").value.trim();
    const details = document.getElementById("stationeryTaskDetails").value.trim();
    
    if (!name) {
        alert("Please enter Task Name");
        return;
    }
    
    stationeryData.push({
        id: Date.now(),
        name: name,
        details: details,
        completed: false
    });
    
    try {
        
        await setDoc(stationeryCollection, {
            tasks: stationeryData
        });
        
        document.getElementById("stationeryTaskName").value = "";
        document.getElementById("stationeryTaskDetails").value = "";
        
        renderStationeryTable();
        
    } catch (error) {
        alert("Error saving task: " + error.message);
    }
};
// OPEN ANO MODULE
window.openANOModule = function() {

    goHome();

    document.getElementById("home").style.display = "none";
    document.getElementById("anoModule").style.display = "block";
    document.getElementById("anoPromotionPage").style.display = "none";

    document.querySelector("#anoModule .ano-button-grid").style.display = "grid";

};
// OPEN PROMOTION CALCULATOR
window.openANOPromotion = function() {

    document.querySelector("#anoModule .ano-button-grid").style.display = "none";

    document.getElementById("anoPromotionPage").style.display = "block";

};
// BACK TO ANO MENU
window.backToANOMenu = function() {

    document.getElementById("anoPromotionPage").style.display = "none";

    document.querySelector("#anoModule .ano-button-grid").style.display = "grid";

};
window.calculateANOPromotion = function() {

    const commissionDate = document.getElementById("anoCommissionDate").value;
    const wing = document.getElementById("anoWing").value;
    const rank = document.getElementById("anoCurrentRank").value;
    const result = document.getElementById("anoPromotionResult");

    if (!commissionDate || !wing || !rank) {
        alert("Please enter all details.");
        return;
    }

    if (
        (wing === "JD/JW" && !["SO", "FO"].includes(rank)) ||
        (wing === "SD/SW" && !["LT", "CAPT"].includes(rank))
    ) {
        alert("Please select a rank matching the selected wing.");
        return;
    }

    const start = new Date(commissionDate + "T00:00:00");

    function addYears(date, years) {
        const d = new Date(date);
        const month = d.getMonth();
        d.setDate(1);
        d.setFullYear(d.getFullYear() + years);
        d.setMonth(month);
        const lastDay = new Date(d.getFullYear(), month + 1, 0).getDate();
        d.setDate(Math.min(new Date(date).getDate(), lastDay));
        return d;
    }

    function formatDate(date) {
        return date.toLocaleDateString("en-GB");
    }

    function getRemaining(date) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (date <= today) return "Eligibility date reached";

        let years = date.getFullYear() - today.getFullYear();
        let months = date.getMonth() - today.getMonth();
        let days = date.getDate() - today.getDate();

        if (days < 0) {
            months--;
            days += new Date(
                today.getFullYear(),
                today.getMonth() + 1,
                0
            ).getDate();
        }

        if (months < 0) {
            years--;
            months += 12;
        }

        return `${years} Years, ${months} Months, ${days} Days remaining`;
    }

    const firstPromotion = addYears(start, 8);
    const secondPromotion = addYears(start, 15);

    const firstRank = wing === "JD/JW" ? "F/O" : "Capt";
    const secondRank = wing === "JD/JW" ? "C/O" : "Major";

    let completedYears = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    while (addYears(start, completedYears + 1) <= today) {
        completedYears++;
    }

    let nextPromotion = "";

    if (rank === "SO" || rank === "LT") {
        nextPromotion = firstRank;
    } else {
        nextPromotion = secondRank;
    }

    const nextDate = (rank === "SO" || rank === "LT")
        ? firstPromotion
        : secondPromotion;

    result.innerHTML = `
        <div class="ano-result-card">
            <h3>Promotion Calculation</h3>

            <p><strong>Commission Date:</strong> ${formatDate(start)}</p>

            <p><strong>Completed Service:</strong> ${completedYears} Years</p>

            <hr>

            <h4>8 Years Promotion</h4>
            <p>${wing === "JD/JW" ? "S/O → F/O" : "Lt → Capt"}</p>
            <p><strong>Eligibility Date:</strong> ${formatDate(firstPromotion)}</p>

            <hr>

            <h4>15 Years Promotion</h4>
            <p>${wing === "JD/JW" ? "F/O → C/O" : "Capt → Major"}</p>
            <p><strong>Eligibility Date:</strong> ${formatDate(secondPromotion)}</p>

            <hr>

            <h4>Next Promotion</h4>
            <p><strong>Rank:</strong> ${nextPromotion}</p>
            <p><strong>Date:</strong> ${formatDate(nextDate)}</p>
            <p><strong>Time:</strong> ${getRemaining(nextDate)}</p>
        </div>
    `;
};

//CAMP
window.openCampModule = function() {

    document.getElementById("home").style.display = "none";
    document.getElementById("campModule").style.display = "block";

};
window.openCampDocuments = function() {

    document.getElementById("campModule").style.display = "none";
    document.getElementById("campDocuments").style.display = "block";

    loadCampDocuments();

};
window.backToCamp = function() {

    document.getElementById("campDocuments").style.display = "none";
    document.getElementById("campModule").style.display = "block";

};
window.submitCampDocument = function() {

    const name = document.getElementById("docName").value;
    const branch = document.getElementById("docBranch").value;
    const details = document.getElementById("docDetails").value;

    if (!name || !branch || !details) {
        alert("Please fill all fields");
        return;
    }
    const tbody = document.getElementById("campDocumentList");
    const row = tbody.insertRow();
    const srNo = tbody.rows.length;

    row.innerHTML = `
        <td>${srNo}</td>
        <td>${name}</td>
        <td>${branch}</td>
        <td>${details}</td>
        <td>
            <label>
                <input type="checkbox" onchange="updateCampStatus(this)">
                <span>Pending</span>
            </label>
        </td>
    `;
    document.getElementById("docName").value = "";
    document.getElementById("docBranch").value = "";
    document.getElementById("docDetails").value = "";

};
window.updateCampStatus = function(checkbox) {

    const status = checkbox.parentElement.querySelector("span");

    if (checkbox.checked) {
    status.textContent = "Complete";
} else {
    status.textContent = "Pending";
}

};
window.submitCampDocument = async function() {

    const name = document.getElementById("docName").value.trim();
    const branch = document.getElementById("docBranch").value.trim();
    const details = document.getElementById("docDetails").value.trim();

    if (!name || !branch || !details) {
        alert("Please fill all fields");
        return;
    }

    try {
        await addDoc(campDocumentCollection, {
            name: name,
            branch: branch,
            details: details,
            status: false,
            createdAt: new Date()
        });

        alert("Document saved successfully");

        document.getElementById("docName").value = "";
        document.getElementById("docBranch").value = "";
        document.getElementById("docDetails").value = "";

        loadCampDocuments();

    } catch (error) {
        console.error(error);
        alert("Error saving document");
    }
};
window.loadCampDocuments = async function() {

    const tbody = document.getElementById("campDocumentList");
    tbody.innerHTML = "";

    try {
        const snapshot = await getDocs(campDocumentCollection);
        const documents = snapshot.docs.sort((a, b) =>
    a.data().createdAt.toMillis() - b.data().createdAt.toMillis()
);

        let srNo = 1;

        documents.forEach((docSnap) => {

            const data = docSnap.data();

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${srNo++}</td>
                <td>${data.name}</td>
                <td>${data.branch}</td>
                <td>${data.details}</td>
                <td>
                    <input type="checkbox"
                    ${data.status ? "checked" : ""}
                    onchange="updateCampDocumentStatus('${docSnap.id}', this.checked)">
                    ${data.status ? "Complete" : "Pending"}
                </td>
            `;

            tbody.appendChild(row);
            row.innerHTML += `
                <td style="white-space:nowrap; text-align:center;">
                <button onclick="editCampDocument('${docSnap.id}')">Edit</button>
                <button onclick="deleteCampDocument('${docSnap.id}')">Delete</button>
    </td>
`;
        });

    } catch (error) {
        console.error(error);
        alert("Unable to load documents");
    }
};
window.editCampDocument = async function(id) {

    const ref = doc(db, "camp_documents", id);
    const snapshot = await getDoc(ref);

    if (!snapshot.exists()) return;

    const data = snapshot.data();

    const name = prompt("Name of Document", data.name);
    if (name === null) return;

    const branch = prompt("Branch", data.branch);
    if (branch === null) return;

    const details = prompt("Details", data.details);
    if (details === null) return;

    try {
        await updateDoc(ref, {
            name: name.trim(),
            branch: branch.trim(),
            details: details.trim()
        });

        alert("Document updated successfully");
        loadCampDocuments();

    } catch (error) {
        console.error(error);
        alert("Unable to update document");
    }
};
window.deleteCampDocument = async function(id) {

    if (!confirm("Are you sure you want to delete this document?")) {
        return;
    }

    try {
        await deleteDoc(doc(db, "camp_documents", id));

        alert("Document deleted successfully");
        loadCampDocuments();

    } catch (error) {
        console.error(error);
        alert("Unable to delete document");
    }
};
window.updateCampDocumentStatus = async function(id, status) {

    try {
        await updateDoc(doc(db, "camp_documents", id), {
            status: status
        });

        loadCampDocuments();

    } catch (error) {
        console.error(error);
        alert("Unable to update checklist");
    }
};

//Treasury 
window.openTreasuryModule = function() {

    document.getElementById("home").style.display = "none";

    document.getElementById("treasuryModule").style.display = "block";

    loadTreasuryBills();

};
window.submitTreasuryBill = async function() {

    const billType = document.getElementById("billType").value.trim();
    const details = document.getElementById("billDetails").value.trim();

    if (!billType || !details) {
        alert("Please fill all fields");
        return;
    }

    try {
        await addDoc(treasuryBillCollection, {
            billType: billType,
            details: details,
            status: false,
            createdAt: new Date()
        });

        document.getElementById("billType").value = "";
        document.getElementById("billDetails").value = "";

        alert("Bill saved successfully");

        loadTreasuryBills();

    } catch (error) {
        console.error(error);
        alert("Unable to save bill");
    }

};
window.loadTreasuryBills = async function() {

    const tbody = document.getElementById("treasuryBillList");
    tbody.innerHTML = "";

    try {

        const snapshot = await getDocs(treasuryBillCollection);

        const bills = snapshot.docs.sort((a, b) =>
            a.data().createdAt.toMillis() -
            b.data().createdAt.toMillis()
        );

        let srNo = 1;

        bills.forEach((billSnap) => {

            const data = billSnap.data();

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${srNo++}</td>
                <td>${data.billType}</td>
                <td>${data.details}</td>
                <td>
                    <input type="checkbox"
                    ${data.status ? "checked" : ""}
                    onchange="updateTreasuryStatus('${billSnap.id}', this.checked)">
                    ${data.status ? "Complete" : "Pending"}
                </td>
            `;

            row.innerHTML += `
                <td style="white-space:nowrap;">
                    <button onclick="editTreasuryBill('${billSnap.id}')">Edit</button>
                    <button onclick="deleteTreasuryBill('${billSnap.id}')">Delete</button>
                </td>
            `;

            tbody.appendChild(row);

        });

    } catch (error) {
        console.error(error);
        alert("Unable to load bills: " + error.message);
    }

};
window.updateTreasuryStatus = async function(id, status) {

    try {

        await updateDoc(doc(db, "treasury_bills", id), {
            status: status
        });

        loadTreasuryBills();

    } catch (error) {
        console.error(error);
        alert("Unable to update status");
    }

};
window.editTreasuryBill = async function(id) {

    const ref = doc(db, "treasury_bills", id);
    const snapshot = await getDoc(ref);

    if (!snapshot.exists()) return;

    const data = snapshot.data();

    const billType = prompt("Bill Type", data.billType);
    if (billType === null) return;

    const details = prompt("Details", data.details);
    if (details === null) return;

    if (!billType.trim() || !details.trim()) {
        alert("Fields cannot be empty");
        return;
    }

    try {

        await updateDoc(ref, {
            billType: billType.trim(),
            details: details.trim()
        });

        alert("Bill updated successfully");
        loadTreasuryBills();

    } catch (error) {
        console.error(error);
        alert("Unable to update bill");
    }

};
window.deleteTreasuryBill = async function(id) {

    if (!confirm("Are you sure you want to delete this bill?")) {
        return;
    }

    try {

        await deleteDoc(doc(db, "treasury_bills", id));

        alert("Bill deleted successfully");
        loadTreasuryBills();

    } catch (error) {
        console.error(error);
        alert("Unable to delete bill");
    }

};


// =================================
// IMPORTANT CONTACTS MANAGEMENT
// =================================

const importantContactsCollection = collection(db, "important_contacts");
let importantContactEditingId = null;
// OPEN MODULE
window.openImportantContacts = async function() {
    
    document.getElementById("home").style.display = "none";
    
    document.getElementById("importantContactsModule").style.display = "block";
    
    await loadImportantContacts();
};
// LOAD CONTACTS
async function loadImportantContacts() {

    const list = document.getElementById("importantContactsList");

    list.innerHTML = "";

    try {

        const snapshot = await getDocs(importantContactsCollection);

        const contacts = snapshot.docs.map(item => ({
    ...item.data(),
    id: item.id
}));

contacts.sort((a, b) => Number(a.srNo) - Number(b.srNo));

contacts.forEach((contact, index) => {
    contact.srNo = index + 1;
});

        contacts.sort((a, b) => Number(a.srNo) - Number(b.srNo));

        contacts.forEach(contact => {

            const tr = document.createElement("tr");

            const values = [
                contact.srNo,
                contact.name,
                contact.number,
                contact.details,
                contact.remarks
            ];

            values.forEach((value, index) => {

                const td = document.createElement("td");
                td.textContent = value ?? "";

                // Contact number remains on one line
                if (index === 2) {
                    td.style.whiteSpace = "nowrap";
                }

                tr.appendChild(td);

            });

            // ACTION COLUMN

            const actionTd = document.createElement("td");

            const editBtn = document.createElement("button");
            editBtn.textContent = "EDIT";
            editBtn.className = "important-edit-btn";

            editBtn.onclick = () => editImportantContact(contact);

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "DELETE";
            deleteBtn.className = "important-delete-btn";

            deleteBtn.onclick = () => deleteImportantContact(contact.id);

            const moveBtn = document.createElement("button");
moveBtn.textContent = "MOVE";
moveBtn.className = "important-edit-btn";
moveBtn.onclick = () => moveImportantContact(contact.id);

const whatsappBtn = document.createElement("button");
whatsappBtn.textContent = "WHATSAPP";
whatsappBtn.style.background = "#25D366";

whatsappBtn.onclick = () => {
    const phone = String(contact.number).replace(/\D/g, "");
    
    if (!phone) {
        alert("Contact number is missing");
        return;
    }
    
    const fullNumber = phone.length === 10 ? "91" + phone : phone;
    
    window.open(
        "https://wa.me/" + fullNumber,
        "_blank"
    );
};

actionTd.appendChild(editBtn);
actionTd.appendChild(deleteBtn);
actionTd.appendChild(moveBtn);
actionTd.appendChild(whatsappBtn);

            tr.appendChild(actionTd);

            list.appendChild(tr);

        });

    } catch (error) {

        alert("Unable to load contacts: " + error.message);

    }

}
// ADD / UPDATE CONTACT
window.saveImportantContact = async function() {

    const snapshot = await getDocs(importantContactsCollection);
    const srNo = importantContactEditingId ?
    document.getElementById("contactSrNo").value :
    String(snapshot.size + 1);
    const name = document.getElementById("contactName").value.trim();
    const number = document.getElementById("contactNumber").value.trim();
    const details = document.getElementById("contactDetails").value.trim();
    const remarks = document.getElementById("contactRemarks").value.trim();

    if (!srNo || !name || !number) {

        alert("Please enter Sr. No., Name and Contact No.");

        return;
    }

    const contactData = {
        srNo,
        name,
        number,
        details,
        remarks
    };

    try {

        if (importantContactEditingId) {

            await updateDoc(
                doc(db, "important_contacts", importantContactEditingId),
                contactData
            );

            alert("Contact updated successfully!");

        } else {

            await addDoc(
                importantContactsCollection,
                contactData
            );

            alert("Contact added successfully!");

        }

        clearImportantContactForm();

        await loadImportantContacts();

    } catch (error) {

        alert("Unable to save contact: " + error.message);

    }

};
// EDIT CONTACT
window.editImportantContact = function(contact) {

    document.getElementById("contactSrNo").value = contact.srNo ?? "";
    document.getElementById("contactName").value = contact.name ?? "";
    document.getElementById("contactNumber").value = contact.number ?? "";
    document.getElementById("contactDetails").value = contact.details ?? "";
    document.getElementById("contactRemarks").value = contact.remarks ?? "";

    importantContactEditingId = contact.id;

    document.getElementById("saveContactBtn").textContent = "UPDATE";

    document.getElementById("contactSrNo").focus();

};
// DELETE CONTACT
window.deleteImportantContact = async function(id) {

    if (!confirm("Are you sure you want to delete this contact?")) {
        return;
    }

    try {

        await deleteDoc(
            doc(db, "important_contacts", id)
        );

        alert("Contact deleted successfully!");

        await loadImportantContacts();

    } catch (error) {

        alert("Unable to delete contact: " + error.message);

    }

};
// CLEAR FORM
function clearImportantContactForm() {

    document.getElementById("contactSrNo").value = "";
    document.getElementById("contactName").value = "";
    document.getElementById("contactNumber").value = "";
    document.getElementById("contactDetails").value = "";
    document.getElementById("contactRemarks").value = "";

    importantContactEditingId = null;

    document.getElementById("saveContactBtn").textContent = "ADD";

}
window.clearImportantContactForm = clearImportantContactForm;
// IMPORTANT CONTACTS FIREBASE
window.moveImportantContact = async function(id) {

    try {
        const snapshot = await getDocs(importantContactsCollection);

        let contacts = snapshot.docs.map(item => ({
            ...item.data(),
            id: item.id
        }));

        contacts.sort((a, b) => Number(a.srNo) - Number(b.srNo));

        const oldIndex = contacts.findIndex(c => c.id === id);

        const newPosition = Number(
            prompt("Enter new Sr. No. (1 to " + contacts.length + ")")
        );

        if (!Number.isInteger(newPosition) ||
            newPosition < 1 ||
            newPosition > contacts.length) {
            alert("Invalid Sr. No.");
            return;
        }

        const movedContact = contacts.splice(oldIndex, 1)[0];

        contacts.splice(newPosition - 1, 0, movedContact);

        for (let i = 0; i < contacts.length; i++) {
            await updateDoc(
                doc(db, "important_contacts", contacts[i].id),
                { srNo: String(i + 1) }
            );
        }

        alert("Contact moved successfully!");

        await loadImportantContacts();

    } catch (error) {
        alert("Unable to move contact: " + error.message);
    }
};






// ==========================================
// PENDING WORK MANAGEMENT
// FIREBASE 10.14.1 MODULAR SDK
// ==========================================

let pwWorks = [];
let pwCurrentId = null;
let pwEditingId = null;

const pwCollection = () => collection(db, "pending_works");

// SAFE TEXT
function pwEscape(value) {
    const element = document.createElement("div");
    element.textContent = value ?? "";
    return element.innerHTML;
}

// OPEN PAGE
window.openPendingWork = function() {
    document.getElementById("home").style.display = "none";
    document.getElementById("pendingWorkPage").style.display = "block";
    pwLoadWorks();
};

window.closePendingWork = function() {
    document.getElementById("pendingWorkPage").style.display = "none";
    document.getElementById("home").style.display = "grid";
};

// LOAD WORKS
async function pwLoadWorks() {
    try {
        const snapshot = await getDocs(pwCollection());

        pwWorks = [];

        snapshot.forEach(function(documentSnapshot) {
            pwWorks.push({
                id: documentSnapshot.id,
                ...documentSnapshot.data()
            });
        });

        pwRender();

    } catch (error) {
        console.error("Pending Work Error:", error);
        alert("Unable to load work: " + error.message);
    }
}

// RENDER ALL WORKS
function pwRender() {

    const activeWorks = pwWorks.filter(work => !work.isTemplate);

    const completed = activeWorks.filter(work =>
        work.steps &&
        work.steps.length > 0 &&
        work.steps.every(step => step.done === true)
    );

    const pending = activeWorks.filter(work =>
        !completed.includes(work)
    );

    document.getElementById("pwTotal").textContent = activeWorks.length;
    document.getElementById("pwPending").textContent = pending.length;
    document.getElementById("pwCompleted").textContent = completed.length;

    document.getElementById("pwPendingList").innerHTML =
        pending.map(pwWorkCard).join("") ||
        '<p class="pw-empty">No pending work</p>';

    document.getElementById("pwCompletedList").innerHTML =
        completed.map(pwWorkCard).join("") ||
        '<p class="pw-empty">No completed work</p>';

    const templates = pwWorks.filter(work => work.isTemplate === true);

    document.getElementById("pwTemplates").innerHTML =
        templates.map(pwTemplateCard).join("") ||
        '<p class="pw-empty">No saved templates</p>';

    if (pwCurrentId) {
        pwRefreshDetails();
    }
}

// WORK CARD
function pwWorkCard(work) {

    const steps = work.steps || [];
    const done = steps.filter(step => step.done === true).length;
    const total = steps.length;
    const percent = total ? Math.round(done / total * 100) : 0;
    const next = steps.find(step => !step.done);

    return `
        <div class="pw-work-card">
            <h4>${pwEscape(work.name)}</h4>
            <p>${done} of ${total} steps completed</p>

            <div class="pw-progress-track">
                <div style="width:${percent}%"></div>
            </div>

            <p><b>Progress:</b> ${percent}%</p>
            <p><b>Next Step:</b>
                ${next ? pwEscape(next.text) : "All steps completed"}
            </p>

            <div class="pw-work-actions">
                <button onclick="pwOpenDetails('${work.id}')">VIEW</button>
                <button onclick="pwEditWork('${work.id}')">EDIT</button>
                <button class="pw-delete"
                    onclick="pwDeleteWork('${work.id}')">DELETE</button>
            </div>
        </div>
    `;
}

// TEMPLATE CARD
function pwTemplateCard(work) {

    return `
        <div class="pw-work-card">
            <h4>${pwEscape(work.name)}</h4>
            <p>Reusable Work Template</p>
            <p>${(work.steps || []).length} steps</p>

            <div class="pw-work-actions">
                <button onclick="pwCreateFromTemplate('${work.id}')">
                    CREATE NEW WORK
                </button>

                <button onclick="pwEditWork('${work.id}')">EDIT</button>

                <button class="pw-delete"
                    onclick="pwDeleteWork('${work.id}')">DELETE</button>
            </div>
        </div>
    `;
}

// SHOW ADD FORM
window.pwShowAddForm = function() {

    pwEditingId = null;

    document.getElementById("pwFormTitle").textContent = "Add New Work";
    document.getElementById("pwWorkName").value = "";
    document.getElementById("pwWorkType").value = "one-time";
    document.getElementById("pwWorkSteps").value = "";

    document.getElementById("pwWorkForm").style.display = "block";

    document.getElementById("pwWorkForm").scrollIntoView({
        behavior: "smooth"
    });
};

// CANCEL FORM
window.pwCancelForm = function() {
    pwEditingId = null;
    document.getElementById("pwWorkForm").style.display = "none";
};

// SAVE WORK
window.pwSaveWork = async function() {

    const name = document.getElementById("pwWorkName").value.trim();
    const type = document.getElementById("pwWorkType").value;
    const stepsText = document.getElementById("pwWorkSteps").value.trim();

    if (!name) {
        alert("Please enter Work Name.");
        return;
    }

    const lines = stepsText.split("\n")
        .map(text => text.trim())
        .filter(Boolean);

    if (lines.length === 0) {
        alert("Please enter at least one step.");
        return;
    }

    try {

        if (pwEditingId) {

            const oldWork = pwWorks.find(work => work.id === pwEditingId);
            const oldSteps = oldWork.steps || [];

            const updatedSteps = lines.map((text, index) => ({
                id: oldSteps[index]?.id || String(Date.now() + index),
                text: text,
                done: oldSteps[index]?.done || false
            }));

            await updateDoc(doc(db, "pending_works", pwEditingId), {
                name: name,
                type: type,
                isTemplate: type === "reusable",
                steps: updatedSteps,
                updatedAt: serverTimestamp()
            });

            pwEditingId = null;

        } else {

            const newWork = {
                name: name,
                type: type,
                isTemplate: type === "reusable",

                steps: lines.map((text, index) => ({
                    id: String(Date.now() + index),
                    text: text,
                    done: false
                })),

                createdAt: serverTimestamp()
            };

            await addDoc(pwCollection(), newWork);
        }

        document.getElementById("pwWorkForm").style.display = "none";

        await pwLoadWorks();

        alert("Work saved successfully.");

    } catch (error) {
        console.error("Save Work Error:", error);
        alert("Unable to save work: " + error.message);
    }
};

// OPEN DETAILS
window.pwOpenDetails = function(id) {
    pwCurrentId = id;
    
    const work = pwWorks.find(item => item.id === id);
    if (!work) return;
    
    document.getElementById("pwDetails").style.display = "block";
    
    pwRefreshDetails();
};

// REFRESH DETAILS
function pwRefreshDetails() {

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const steps = work.steps || [];

    const done = steps.filter(step => step.done === true).length;
    const total = steps.length;
    const percent = total ? Math.round(done / total * 100) : 0;

    document.getElementById("pwDetailsName").textContent = work.name;

    document.getElementById("pwDetailsType").textContent =
        work.isTemplate ? "Reusable Template" : "Active Work";

    document.getElementById("pwProgressText").textContent = percent + "%";
    document.getElementById("pwProgressBar").style.width = percent + "%";

    document.getElementById("pwStepCount").textContent =
        done + " of " + total + " steps completed";

    document.getElementById("pwStepsList").innerHTML =
        steps.map((step, index) => `
            <div class="pw-step">

                <input type="checkbox"
                    ${step.done ? "checked" : ""}
                    onchange="pwToggleStep(${index}, this.checked)">

                <div class="pw-step-text">
                    ${index + 1}. ${pwEscape(step.text)}

                    <div class="pw-step-actions">
                        <button onclick="pwEditStep(${index})">EDIT</button>
                        <button onclick="pwMoveStep(${index}, -1)">↑</button>
                        <button onclick="pwMoveStep(${index}, 1)">↓</button>
                        <button class="pw-delete"
                            onclick="pwDeleteStep(${index})">DELETE</button>
                    </div>
                </div>

            </div>
        `).join("") || "<p>No steps available.</p>";
}

// UPDATE STEPS
async function pwUpdateSteps(steps) {

    await updateDoc(doc(db, "pending_works", pwCurrentId), {
        steps: steps,
        updatedAt: serverTimestamp()
    });

    await pwLoadWorks();
}

// TOGGLE STEP
window.pwToggleStep = async function(index, checked) {

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const steps = work.steps.slice();
    steps[index].done = checked;

    try {
        await pwUpdateSteps(steps);
    } catch (error) {
        console.error(error);
        alert("Unable to update step: " + error.message);
    }
};

// ADD STEP
window.pwAddStep = async function() {

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const text = prompt("Enter new step:");

    if (!text || !text.trim()) return;

    const steps = (work.steps || []).slice();

    steps.push({
        id: String(Date.now()),
        text: text.trim(),
        done: false
    });

    try {
        await pwUpdateSteps(steps);
    } catch (error) {
        console.error(error);
        alert("Unable to add step: " + error.message);
    }
};

// EDIT STEP
window.pwEditStep = async function(index) {

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const steps = work.steps.slice();

    const text = prompt("Edit step:", steps[index].text);

    if (!text || !text.trim()) return;

    steps[index].text = text.trim();

    try {
        await pwUpdateSteps(steps);
    } catch (error) {
        console.error(error);
        alert("Unable to edit step: " + error.message);
    }
};

// DELETE STEP
window.pwDeleteStep = async function(index) {

    if (!confirm("Are you sure you want to delete this step?")) return;

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const steps = work.steps.slice();
    steps.splice(index, 1);

    try {
        await pwUpdateSteps(steps);
    } catch (error) {
        console.error(error);
        alert("Unable to delete step: " + error.message);
    }
};

// MOVE STEP
window.pwMoveStep = async function(index, direction) {

    const work = pwWorks.find(item => item.id === pwCurrentId);
    if (!work) return;

    const steps = work.steps.slice();
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= steps.length) return;

    const temp = steps[index];
    steps[index] = steps[newIndex];
    steps[newIndex] = temp;

    try {
        await pwUpdateSteps(steps);
    } catch (error) {
        console.error(error);
        alert("Unable to change step order: " + error.message);
    }
};

// EDIT WORK
window.pwEditWork = function(id) {

    const workId = id || pwCurrentId;
    const work = pwWorks.find(item => item.id === workId);

    if (!work) return;

    pwEditingId = workId;

    document.getElementById("pwFormTitle").textContent = "Edit Work";
    document.getElementById("pwWorkName").value = work.name;
    document.getElementById("pwWorkType").value = work.type || "one-time";

    document.getElementById("pwWorkSteps").value =
        (work.steps || []).map(step => step.text).join("\n");

    document.getElementById("pwWorkForm").style.display = "block";

    document.getElementById("pwWorkForm").scrollIntoView({
        behavior: "smooth"
    });
};

// DELETE WORK
window.pwDeleteWork = async function(id) {

    const workId = id || pwCurrentId;

    if (!workId) return;

    if (!confirm("Are you sure you want to delete this entire work?")) return;

    try {

        await deleteDoc(doc(db, "pending_works", workId));

        if (pwCurrentId === workId) {
            pwCloseDetails();
        }

        await pwLoadWorks();

        alert("Work deleted successfully.");

    } catch (error) {
        console.error(error);
        alert("Unable to delete work: " + error.message);
    }
};

// CREATE WORK FROM TEMPLATE
window.pwCreateFromTemplate = async function(id) {

    const template = pwWorks.find(work => work.id === id);
    if (!template) return;

    const name = prompt("Enter new work name:", template.name);

    if (!name || !name.trim()) return;

    try {

        const newWork = {
            name: name.trim(),
            type: "one-time",
            isTemplate: false,

            steps: (template.steps || []).map((step, index) => ({
                id: String(Date.now() + index),
                text: step.text,
                done: false
            })),

            createdAt: serverTimestamp()
        };

        await addDoc(pwCollection(), newWork);

        await pwLoadWorks();

        alert("New work created successfully.");

    } catch (error) {
        console.error(error);
        alert("Unable to create work: " + error.message);
    }
};

// CLOSE DETAILS
window.pwCloseDetails = function() {

    pwCurrentId = null;
    document.getElementById("pwDetails").style.display = "none";
};
function openANORefresher() {
    document.getElementById("anoRefresherModule").style.display = "block";
}

function closeANORefresher() {
    document.getElementById("anoRefresherModule").style.display = "none";
}

window.calculateANORefresher = function() {
    
    const name = document.getElementById("anoRefName").value.trim();
    const division = document.getElementById("anoRefDivision").value;
    const dateValue = document.getElementById("anoRefDate").value;
    const result = document.getElementById("anoRefResult");
    
    if (!name || !division || !dateValue) {
        alert("Please fill all details.");
        return;
    }
    
    const commissionDate = new Date(dateValue + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (isNaN(commissionDate.getTime()) || commissionDate > today) {
        alert("Please enter a valid Commission Date.");
        return;
    }
    
    // Calculate eligibility dates
    function addYears(date, years) {
        const newDate = new Date(date);
        const month = newDate.getMonth();
        const day = newDate.getDate();
        
        newDate.setDate(1);
        newDate.setFullYear(newDate.getFullYear() + years);
        newDate.setMonth(month);
        
        const lastDay = new Date(
            newDate.getFullYear(),
            month + 1,
            0
        ).getDate();
        
        newDate.setDate(Math.min(day, lastDay));
        
        return newDate;
    }
    
    function formatDate(date) {
        return date.toLocaleDateString("en-GB");
    }
    
    function calculateCourse(minYears, maxYears) {
        
        const fromDate = addYears(commissionDate, minYears);
        const toDate = addYears(commissionDate, maxYears);
        
        let status;
        
        if (today < fromDate) {
            status = "NOT YET ELIGIBLE";
        } else if (today <= toDate) {
            status = "ELIGIBLE";
        } else {
            status = "ELIGIBILITY PERIOD COMPLETED";
        }
        
        return `
            <div class="ano-ref-result-card">
                <h3>${formatDate(fromDate)} to ${formatDate(toDate)}</h3>
                <p><b>From Date:</b> ${formatDate(fromDate)}</p>
                <p><b>To Date:</b> ${formatDate(toDate)}</p>
                <h3>${status}</h3>
            </div>
        `;
    }
    
    let ref1Min, ref1Max;
    
    if (division === "JD" || division === "JW") {
        ref1Min = 3;
        ref1Max = 8;
    } else {
        ref1Min = 2;
        ref1Max = 4;
    }
    
    const ref2Min = 10;
    const ref2Max = 15;
    
    result.innerHTML = `
        <div class="ano-ref-result-card">

            <h2>${name}</h2>
            <p><b>Division:</b> ${division}</p>
            <p><b>Commission Date:</b> ${formatDate(commissionDate)}</p>

            <hr>

            <h3>REFRESHER COURSE I</h3>
            <p>Eligibility: ${ref1Min} to ${ref1Max} Years</p>
            ${calculateCourse(ref1Min, ref1Max)}

            <hr>

            <h3>REFRESHER COURSE II</h3>
            <p>Eligibility: ${ref2Min} to ${ref2Max} Years</p>
            ${calculateCourse(ref2Min, ref2Max)}

        </div>
    `;
};
window.openANORefresher = function () {
    const module = document.getElementById("anoRefresherModule");

    if (module) {
        module.style.display = "block";
    } else {
        alert("ANO Refresher screen not found.");
    }
};

window.closeANORefresher = function () {
    document.getElementById("anoRefresherModule").style.display = "none";
};
window.openANORefresher = function () {
    document.getElementById("anoMenuPage").style.display = "none";
    document.getElementById("anoPromotionPage").style.display = "none";
    document.getElementById("anoRefresherModule").style.display = "block";
};

window.closeANORefresher = function () {
    document.getElementById("anoRefresherModule").style.display = "none";
    document.getElementById("anoMenuPage").style.display = "block";
};

window.openANOPromotion = function () {
    document.getElementById("anoMenuPage").style.display = "none";
    document.getElementById("anoRefresherModule").style.display = "none";
    document.getElementById("anoPromotionPage").style.display = "block";
};

window.backToANOMenu = function () {
    document.getElementById("anoPromotionPage").style.display = "none";
    document.getElementById("anoMenuPage").style.display = "block";
};



/* =========================================
   WORK FLOW MODULE - FIREBASE V10
========================================= */

let workflowData = [];
let wfEditingStepIndex = -1;

// HTML ESCAPE
function wfEscape(value) {
    let text = String(value ?? "");

    text = text.replace(/&/g, "&amp;");
    text = text.replace(/</g, "&lt;");
    text = text.replace(/>/g, "&gt;");
    text = text.replace(/"/g, "&quot;");
    text = text.replace(/'/g, "&#39;");

    return text;
}

// POPUP
function wfOpenModal() {
    document.getElementById("workflowOverlay").style.display = "flex";
}

function wfClosePopup() {
    document.getElementById("workflowOverlay").style.display = "none";
}

/* =========================================
   OPEN MODULE
========================================= */

window.openWorkflowModule = async function() {
    
    goHome();
    
    document.getElementById("home").style.display = "none";
    document.getElementById("workflowModule").style.display = "block";
    
    await wfLoadWorkflows();
    
};

/* =========================================
   LOAD WORKFLOWS
========================================= */

async function wfLoadWorkflows() {

    const list = document.getElementById("workflowList");

    list.innerHTML = '<p class="wf-loading">Loading workflows...</p>';

    try {

        const snapshot = await getDocs(
            collection(db, "workflow_templates")
        );

        workflowData = [];

        snapshot.forEach((item) => {

            workflowData.push({
                id: item.id,
                ...item.data()
            });

        });

        workflowData.sort((a, b) =>
            (Number(a.order) || 0) - (Number(b.order) || 0)
        );

        wfRenderList();

    } catch (error) {

        console.error("Workflow loading error:", error);

        list.innerHTML =
            '<p class="wf-loading">Unable to load workflows.</p>';

        alert("Unable to load workflows: " + error.message);
    }
}

/* =========================================
   DISPLAY MAIN WORKFLOW LIST
========================================= */

function wfRenderList() {

    const list = document.getElementById("workflowList");

    if (workflowData.length === 0) {

        list.innerHTML = `
            <div class="wf-loading">
                No workflows added yet.
            </div>
        `;

        return;
    }

    list.innerHTML = workflowData.map((w, i) => {

        const stepCount = Array.isArray(w.steps)
            ? w.steps.length
            : 0;

        return `
            <div class="wf-row-scroll">
                <div class="wf-row">

                    <span class="wf-number">
                        ${String(i + 1).padStart(2, "0")}
                    </span>

                    <span class="wf-name"
                        title="${wfEscape(w.name)}">
                        ${wfEscape(w.name)}
                    </span>

                    <span class="wf-count">
                        ${stepCount} Steps
                    </span>

                    <button class="wf-icon-btn wf-view"
                        onclick="wfView('${w.id}')"
                        title="View Steps">👁️</button>

                    <button class="wf-icon-btn wf-edit"
                        onclick="wfOpenWorkflowForm('${w.id}')"
                        title="Edit Workflow">✏️</button>

                    <button class="wf-icon-btn wf-delete"
                        onclick="wfDeleteWorkflow('${w.id}')"
                        title="Delete Workflow">🗑️</button>

                    <button class="wf-icon-btn wf-move"
                        onclick="wfMoveWorkflow('${w.id}', -1)"
                        title="Move Up"
                        ${i === 0 ? "disabled" : ""}>↑</button>

                    <button class="wf-icon-btn wf-move"
                        onclick="wfMoveWorkflow('${w.id}', 1)"
                        title="Move Down"
                        ${i === workflowData.length - 1 ? "disabled" : ""}>↓</button>

                </div>
            </div>
        `;

    }).join("");
}

/* =========================================
   ADD / EDIT WORKFLOW
========================================= */

function openWorkflowForm() {
    wfOpenWorkflowForm("");
}

function wfOpenWorkflowForm(id) {

    const existing = workflowData.find(w => w.id === id);

    document.getElementById("workflowPopupContent").innerHTML = `

        <div class="wf-popup-header">

            <h3>${existing ? "EDIT WORKFLOW" : "ADD NEW WORKFLOW"}</h3>

            <button class="wf-close"
                onclick="wfClosePopup()">×</button>

        </div>

        <div class="wf-form-group">

            <label>Workflow Name</label>

            <input type="text"
                id="wfWorkflowName"
                maxlength="150"
                placeholder="Enter workflow name"
                value="${wfEscape(existing?.name || "")}">

        </div>

        <div class="wf-form-group">

            <label>Description (Optional)</label>

            <textarea id="wfWorkflowDescription"
                placeholder="Enter short description">${wfEscape(existing?.description || "")}</textarea>

        </div>

        <button class="wf-save-btn"
            onclick="wfSaveWorkflow('${id}')">
            SAVE WORKFLOW
        </button>

        <button class="wf-cancel-btn"
            onclick="wfClosePopup()">
            CANCEL
        </button>
    `;

    wfOpenModal();
}

/* =========================================
   SAVE WORKFLOW
========================================= */

async function wfSaveWorkflow(id) {

    const name = document.getElementById("wfWorkflowName").value.trim();

    const description = document.getElementById("wfWorkflowDescription").value.trim();

    if (!name) {
        alert("Please enter workflow name.");
        return;
    }

    try {

        if (id) {

            await updateDoc(doc(db, "workflow_templates", id), {
                name: name,
                description: description
            });

        } else {

            await addDoc(collection(db, "workflow_templates"), {

                name: name,
                description: description,
                steps: [],
                order: workflowData.length

            });

        }

        wfClosePopup();

        await wfLoadWorkflows();

        alert("Workflow saved successfully.");

    } catch (error) {

        console.error("Workflow save error:", error);

        alert("Unable to save workflow: " + error.message);
    }
}

/* =========================================
   DELETE WORKFLOW
========================================= */

async function wfDeleteWorkflow(id) {

    if (!confirm("Are you sure you want to delete this workflow?")) {
        return;
    }

    try {

        await deleteDoc(doc(db, "workflow_templates", id));

        await wfLoadWorkflows();

        await wfRenumberWorkflows();

        alert("Workflow deleted successfully.");

    } catch (error) {

        console.error(error);

        alert("Unable to delete workflow: " + error.message);
    }
}

/* =========================================
   RENUMBER WORKFLOWS
========================================= */

async function wfRenumberWorkflows() {

    try {

        await Promise.all(

            workflowData.map((w, i) =>
                updateDoc(doc(db, "workflow_templates", w.id), {
                    order: i
                })
            )

        );

        await wfLoadWorkflows();

    } catch (error) {

        console.error(error);
        alert("Unable to renumber workflows.");
    }
}

/* =========================================
   MOVE WORKFLOW UP / DOWN
========================================= */

async function wfMoveWorkflow(id, direction) {

    const index = workflowData.findIndex(w => w.id === id);

    const newIndex = index + direction;

    if (index < 0 || newIndex < 0 || newIndex >= workflowData.length) {
        return;
    }

    const updated = [...workflowData];

    const temp = updated[index];

    updated[index] = updated[newIndex];

    updated[newIndex] = temp;

    try {

        await Promise.all(

            updated.map((w, i) =>
                updateDoc(doc(db, "workflow_templates", w.id), {
                    order: i
                })
            )

        );

        await wfLoadWorkflows();

    } catch (error) {

        console.error(error);
        alert("Unable to change workflow order.");
    }
}

/* =========================================
   VIEW WORKFLOW STEPS
========================================= */

function wfView(id) {

    const workflow = workflowData.find(w => w.id === id);

    if (!workflow) return;

    if (!Array.isArray(workflow.steps)) {
        workflow.steps = [];
    }

    wfRenderSteps(workflow);

    wfOpenModal();
}



function wfRenderSteps(workflow) {

    const steps = workflow.steps || [];

    const stepHTML = steps.map((step, i) => `

        <div class="wf-step-scroll">

            <div class="wf-step-row">

                <input type="checkbox"
                    class="wf-step-checkbox"
                    ${step.completed === true ? "checked" : ""}
                    onchange="wfUpdateStepStatus('${workflow.id}', ${i}, this.checked, this)">

                <span class="wf-step-number">
                    ${String(i + 1).padStart(2, "0")}
                </span>

                <span class="wf-step-text"
                    title="${wfEscape(step.text)}">
                    ${wfEscape(step.text)}
                </span>

                <button class="wf-action-btn wf-edit"
                    onclick="wfOpenStepForm('${workflow.id}', ${i})"
                    title="Edit Step">✏️</button>

                <button class="wf-action-btn wf-delete"
                    onclick="wfDeleteStep('${workflow.id}', ${i})"
                    title="Delete Step">🗑️</button>

                <button class="wf-action-btn wf-move"
                    onclick="wfMoveStep('${workflow.id}', ${i}, -1)"
                    title="Move Up"
                    ${i === 0 ? "disabled" : ""}>↑</button>

                <button class="wf-action-btn wf-move"
                    onclick="wfMoveStep('${workflow.id}', ${i}, 1)"
                    title="Move Down"
                    ${i === steps.length - 1 ? "disabled" : ""}>↓</button>

            </div>
        </div>

    `).join("");

    document.getElementById("workflowPopupContent").innerHTML = `

        <div class="wf-popup-header">

            <h3>${wfEscape(workflow.name)}</h3>

            <button class="wf-close"
                onclick="wfClosePopup()">×</button>

        </div>

        <div class="wf-popup-subtitle">
            WORKFLOW PROCEDURE • ${steps.length} STEPS
        </div>

        ${workflow.description ? `
            <p style="color:#475569;font-size:13px;">
                ${wfEscape(workflow.description)}
            </p>
        ` : ""}

        <div id="wfStepList">

            ${stepHTML || `
                <p class="wf-loading">No steps added yet.</p>
            `}

        </div>

        <button class="wf-add-step"
            onclick="wfOpenStepForm('${workflow.id}', -1)">
            + ADD NEW STEP
        </button>

        <button class="wf-save-btn"
            onclick="wfClosePopup()">
            CLOSE
        </button>
    `;
}


// SAVE CHECKBOX STATUS IN FIREBASE

window.wfUpdateStepStatus = async function(id, index, checked, checkbox) {

    try {

        const workflow = workflowData.find(item => item.id === id);

        if (!workflow) return;

        const updatedSteps = workflow.steps.map((step, i) => {

            if (i === index) {
                return {
                    ...step,
                    completed: checked
                };
            }

            return step;

        });

        await updateDoc(
            doc(db, "workflow_templates", id),
            {
                steps: updatedSteps
            }
        );

        workflow.steps = updatedSteps;

    } catch (error) {

        console.error("Checkbox save error:", error);

        if (checkbox) {
            checkbox.checked = !checked;
        }

        alert("Unable to save checkbox status: " + error.message);

    }

};



/* =========================================
   ADD / EDIT STEP FORM
========================================= */

function wfOpenStepForm(workflowId, index) {

    const workflow = workflowData.find(w => w.id === workflowId);

    if (!workflow) return;

    wfEditingStepIndex = index;

    const step = index >= 0
        ? workflow.steps[index]
        : null;

    document.getElementById("workflowPopupContent").innerHTML = `

        <div class="wf-popup-header">

            <h3>${step ? "EDIT STEP" : "ADD NEW STEP"}</h3>

            <button class="wf-close"
                onclick="wfView('${workflowId}')">×</button>

        </div>

        <div class="wf-popup-subtitle">
            ${wfEscape(workflow.name)}
        </div>

        <div class="wf-form-group">

            <label>Step Number</label>

            <input type="text"
                value="${String(index >= 0 ? index + 1 : workflow.steps.length + 1).padStart(2, "0")}"
                disabled>

        </div>

        <div class="wf-form-group">

            <label>Step Description</label>

            <input type="text"
                id="wfStepDescription"
                maxlength="500"
                placeholder="Enter step description"
                value="${wfEscape(step?.text || "")}">

        </div>

        <button class="wf-save-btn"
            onclick="wfSaveStep('${workflowId}')">
            SAVE STEP
        </button>

        <button class="wf-cancel-btn"
            onclick="wfView('${workflowId}')">
            CANCEL
        </button>
    `;
}

/* =========================================
   SAVE STEP
========================================= */

async function wfSaveStep(workflowId) {

    const workflow = workflowData.find(w => w.id === workflowId);

    if (!workflow) return;

    const description = document.getElementById("wfStepDescription").value.trim();

    if (!description) {
        alert("Please enter step description.");
        return;
    }

    const steps = [...(workflow.steps || [])];

    if (wfEditingStepIndex >= 0) {

        steps[wfEditingStepIndex] = {
            text: description
        };

    } else {

        steps.push({
            text: description
        });
    }

    try {

        await updateDoc(doc(db, "workflow_templates", workflowId), {
            steps: steps
        });

        await wfLoadWorkflows();

        wfView(workflowId);

    } catch (error) {

        console.error(error);

        alert("Unable to save step: " + error.message);
    }
}

/* =========================================
   DELETE STEP
========================================= */

async function wfDeleteStep(workflowId, index) {

    if (!confirm("Are you sure you want to delete this step?")) {
        return;
    }

    const workflow = workflowData.find(w => w.id === workflowId);

    if (!workflow) return;

    const steps = [...(workflow.steps || [])];

    steps.splice(index, 1);

    try {

        await updateDoc(doc(db, "workflow_templates", workflowId), {
            steps: steps
        });

        await wfLoadWorkflows();

        wfView(workflowId);

    } catch (error) {

        console.error(error);

        alert("Unable to delete step: " + error.message);
    }
}

/* =========================================
   MOVE STEP UP / DOWN
========================================= */

async function wfMoveStep(workflowId, index, direction) {

    const workflow = workflowData.find(w => w.id === workflowId);

    if (!workflow) return;

    const steps = [...(workflow.steps || [])];

    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= steps.length) {
        return;
    }

    const temp = steps[index];

    steps[index] = steps[newIndex];

    steps[newIndex] = temp;

    try {

        await updateDoc(doc(db, "workflow_templates", workflowId), {
            steps: steps
        });

        await wfLoadWorkflows();

        wfView(workflowId);

    } catch (error) {

        console.error(error);

        alert("Unable to change step order: " + error.message);
    }
}

/* =========================================
   MAKE FUNCTIONS AVAILABLE TO HTML BUTTONS
========================================= */

window.openWorkflowModule = openWorkflowModule;
window.openWorkflowForm = openWorkflowForm;
window.wfOpenWorkflowForm = wfOpenWorkflowForm;
window.wfSaveWorkflow = wfSaveWorkflow;
window.wfDeleteWorkflow = wfDeleteWorkflow;
window.wfMoveWorkflow = wfMoveWorkflow;
window.wfView = wfView;
window.wfOpenStepForm = wfOpenStepForm;
window.wfSaveStep = wfSaveStep;
window.wfDeleteStep = wfDeleteStep;
window.wfMoveStep = wfMoveStep;
window.wfClosePopup = wfClosePopup;


