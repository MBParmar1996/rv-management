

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
    setDoc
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
const voucherCollection = collection(db, "rv_vouchers");
const ivCollection = collection(db, "iv_vouchers");
const campDocumentCollection = collection(db, "camp_documents");
const treasuryBillCollection =collection(db, "treasury_bills");
const stateFundCollection = collection(db, "state_fund_tables");

// SSCD COLLECTIONS
const sscdFundCollection = collection(db, "sscd_funds");
const sscdExpCollection = collection(db, "sscd_expenditures");
let sscdFunds = [];
let sscdExpenses = [];
let sscdFundEditingId = null;
let sscdExpEditingId = null;
let vouchers = [];
let ivVouchers = [];
let itemCount = 0;
let ivItemCount = 0;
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

        await loadVouchers();
        await loadIVVouchers();
        await loadSSCDRecords();
        

        document.getElementById("loginButton").disabled = false;

    } else {

        vouchers = [];
        ivVouchers = [];
        sscdFunds = [];
sscdExpenses = [];

document.getElementById("sscdArea").style.display = "none";
document.getElementById("sscdPrintArea").style.display = "none";



        document.getElementById("loginArea").style.display = "block";
        document.getElementById("home").style.display = "none";
        document.getElementById("formArea").style.display = "none";
        document.getElementById("ivFormArea").style.display = "none";
        document.getElementById("previewArea").style.display = "none";
        document.getElementById("ivPreviewArea").style.display = "none";

        document.getElementById("loginButton").disabled = false;
    }
});
// LOAD RV RECORDS
async function loadVouchers() {

    try {

        const snapshot = await getDocs(voucherCollection);

        vouchers = snapshot.docs.map(item => ({
            ...item.data(),
            id: item.id
        }));

        renderHistory();

    } catch (error) {
        alert("Unable to load RV history: " + error.message);
    }
}
// LOAD IV RECORDS
async function loadIVVouchers() {

    try {

        const snapshot = await getDocs(ivCollection);

        ivVouchers = snapshot.docs.map(item => ({
            ...item.data(),
            id: item.id
        }));

        renderIVHistory();

    } catch (error) {
        alert("Unable to load IV history: " + error.message);
    }
}
// LOGOUT
window.logoutUser = async function() {
    await signOut(auth);
};
// OPEN RV
window.openRV = function() {

    document.getElementById("home").style.display = "none";
    

    document.getElementById("formArea").style.display = "block";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("sscdArea").style.display = "none";

    if (itemCount === 0) addItem();

    renderHistory();
};
// OPEN IV
window.openIV = function() {

    document.getElementById("home").style.display = "none";
    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "block";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("sscdArea").style.display = "none";

    if (ivItemCount === 0) addIVItem();

    renderIVHistory();
};

// BACK HOME

window.goHome = function() {

    document.getElementById("home").style.display = "grid";
    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";
    document.getElementById("monthlyTasksPage").style.display = "none";
    document.getElementById("stationeryPage").style.display = "none";
    document.getElementById("stationeryMenu").style.display = "none";
    document.getElementById("anoModule").style.display = "none";
    document.getElementById("campModule").style.display = "none";
    document.getElementById("campDocuments").style.display = "none";
    document.getElementById("treasuryModule").style.display = "none";

    editingId = null;
    ivEditingId = null;
};

window.openMonthlyTasks = function() {

    document.getElementById("home").style.display = "none";

    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("sscdArea").style.display = "none";
    document.getElementById("sscdPrintArea").style.display = "none";

    document.getElementById("monthlyTasksPage").style.display = "block";
};
// ================= RV FUNCTIONS =================
// ADD RV ITEM
window.addItem = function(data = {}) {

    itemCount++;

    const row = document.createElement("div");
    row.className = "item-row";

    const fields = [
        ["Item Name", "itemName", data.name || ""],
        ["Quantity", "itemQty", data.qty || ""],
        ["Ledger Name", "itemLedger", data.ledger || ""],
        ["Page No.", "itemPage", data.page || ""]
    ];

    fields.forEach((field, index) => {

        const div = document.createElement("div");

        const heading = document.createElement("div");
        heading.className = "item-heading";
        heading.textContent = field[0];

        const input = document.createElement("input");
        input.type = "text";
        input.className = field[1];
        input.value = field[2];


        div.appendChild(heading);

if (index === 3) {
    const pageRow = document.createElement("div");
    pageRow.style.display = "flex";
    pageRow.style.alignItems = "center";
    pageRow.style.gap = "5px";

    pageRow.appendChild(input);

    const remove = document.createElement("button");
    remove.className = "delete-item";
    remove.textContent = "X";
    remove.onclick = () => row.remove();

    pageRow.appendChild(remove);
    div.appendChild(pageRow);

} else {
    div.appendChild(input);
}

        row.appendChild(div);
    });

    document.getElementById("itemsContainer").appendChild(row);
};
// GET RV FORM DATA
function getFormData() {

    const items = [];

    document.querySelectorAll("#itemsContainer .item-row").forEach(row => {

        items.push({
            name: row.querySelector(".itemName").value,
            qty: row.querySelector(".itemQty").value,
            ledger: row.querySelector(".itemLedger").value,
            page: row.querySelector(".itemPage").value
        });
    });

    return {
        rvNumber: document.getElementById("rvNumber").value.trim(),
        receivedFrom: document.getElementById("receivedFrom").value.trim(),
        date: document.getElementById("rvDate").value.trim(),
        billNo: document.getElementById("billNo").value.trim(),
        items: items
    };
}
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
// SAVE RV
window.saveVoucher = async function() {

    const data = getFormData();

    if (!data.rvNumber) {
        alert("Please enter RV Number");
        return;
    }

    if (!validDate(data.date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    const duplicate = vouchers.some(v =>
        v.rvNumber.toLowerCase() === data.rvNumber.toLowerCase() &&
        v.id !== editingId
    );

    if (duplicate) {
        alert("This RV Number already exists");
        return;
    }

    const button = document.getElementById("saveButton");
    button.disabled = true;
    button.textContent = "Saving...";

    try {

        if (editingId) {
            await updateDoc(doc(db, "rv_vouchers", editingId), data);
        } else {
            await addDoc(voucherCollection, data);
        }

        alert("RV Saved Successfully");

        editingId = null;
        resetForm();

        await loadVouchers();

    } catch (error) {

        alert("Save failed: " + error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Save";
    }
};
// RESET RV FORM
function resetForm() {

    document.getElementById("rvNumber").value = "RV/Ex/2026/01";
    document.getElementById("receivedFrom").value = "";
    document.getElementById("rvDate").value = "";
    document.getElementById("billNo").value = "";
    document.getElementById("itemsContainer").innerHTML = "";

    itemCount = 0;
    editingId = null;

    addItem();
}
// RV HISTORY
function renderHistory() {

    const list = document.getElementById("historyList");
    list.innerHTML = "";

    if (vouchers.length === 0) {
        list.textContent = "No saved RV records.";
        return;
    }

    vouchers.sort((a, b) =>
        String(b.rvNumber).localeCompare(String(a.rvNumber))
    );

    vouchers.forEach(voucher => {

        const div = document.createElement("div");
        div.className = "history-item";

        const details = document.createElement("div");
        details.textContent = voucher.rvNumber + " | " + voucher.date;

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const edit = document.createElement("button");
        edit.className = "edit-button";
        edit.textContent = "Edit";
        edit.onclick = () => editVoucher(voucher.id);

        const remove = document.createElement("button");
        remove.className = "delete-button";
        remove.textContent = "Delete";
        remove.onclick = () => deleteVoucher(voucher.id);

        actions.appendChild(edit);
        actions.appendChild(remove);

        div.appendChild(details);
        div.appendChild(actions);

        list.appendChild(div);
    });
}
// EDIT RV
window.editVoucher = function(id) {

    const voucher = vouchers.find(v => v.id === id);
    if (!voucher) return;

    editingId = id;

    document.getElementById("rvNumber").value = voucher.rvNumber;
    document.getElementById("receivedFrom").value = voucher.receivedFrom;
    document.getElementById("rvDate").value = voucher.date;
    document.getElementById("billNo").value = voucher.billNo;

    document.getElementById("itemsContainer").innerHTML = "";
    itemCount = 0;

    (voucher.items || []).forEach(item => addItem(item));

    if (!voucher.items || voucher.items.length === 0) addItem();

    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("formArea").style.display = "block";
    document.getElementById("home").style.display = "none";

    window.scrollTo(0, 0);
};
// DELETE RV
window.deleteVoucher = async function(id) {

    if (!confirm("Are you sure you want to delete this RV?")) return;

    try {

        await deleteDoc(doc(db, "rv_vouchers", id));

        await loadVouchers();

        alert("RV Deleted Successfully");

    } catch (error) {
        alert("Delete failed: " + error.message);
    }
};
// RV PREVIEW
window.showPreview = function() {

    const data = getFormData();

    if (!data.rvNumber) {
        alert("Please enter RV Number");
        return;
    }

    if (!validDate(data.date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    document.getElementById("pRVNumber").textContent = data.rvNumber;
    document.getElementById("pReceivedFrom").textContent = data.receivedFrom;
    document.getElementById("pDate").textContent = data.date;
    document.getElementById("pBillNo").textContent = data.billNo;

    const tbody = document.getElementById("previewItems");
    tbody.innerHTML = "";

    data.items.forEach((item, index) => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td style="text-align:center">${index + 1}</td>
            <td>${escapeHTML(item.name)}</td>
            <td style="text-align:center">${escapeHTML(item.qty)}</td>
            <td>${escapeHTML(item.ledger)}</td>
            <td style="text-align:center">${escapeHTML(item.page)}</td>
        `;

        tbody.appendChild(tr);
    });

    document.getElementById("home").style.display = "none";
    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("previewArea").style.display = "block";

    window.scrollTo(0, 0);
};
// BACK RV FORM
window.backToForm = function() {

    document.getElementById("previewArea").style.display = "none";
    document.getElementById("formArea").style.display = "block";

    window.scrollTo(0, 0);
};
// ================= IV FUNCTIONS =================
// ADD IV ITEM
window.addIVItem = function(data = {}) {

    ivItemCount++;

    const row = document.createElement("div");
    row.className = "item-row";

    const fields = [
        ["Item Name", "ivItemName", data.name || ""],
        ["Quantity", "ivItemQty", data.qty || ""],
        ["Ledger Name", "ivItemLedger", data.ledger || ""],
        ["Page No.", "ivItemPage", data.page || ""]
    ];

    fields.forEach((field, index) => {

        const div = document.createElement("div");

        const heading = document.createElement("div");
        heading.className = "item-heading";
        heading.textContent = field[0];

        const input = document.createElement("input");
        input.type = "text";
        input.className = field[1];
        input.value = field[2];

        div.appendChild(heading);
        div.appendChild(input);

        if (index === 3) {
            const remove = document.createElement("button");
            remove.className = "delete-item";
            remove.textContent = "X";
            remove.onclick = () => row.remove();
            div.appendChild(remove);
        }

        row.appendChild(div);
    });

    document.getElementById("ivItemsContainer").appendChild(row);
};
// GET IV FORM DATA
function getIVFormData() {

    const items = [];

    document.querySelectorAll("#ivItemsContainer .item-row").forEach(row => {

        items.push({
            name: row.querySelector(".ivItemName").value,
            qty: row.querySelector(".ivItemQty").value,
            ledger: row.querySelector(".ivItemLedger").value,
            page: row.querySelector(".ivItemPage").value
        });
    });

    return {
        ivNumber: document.getElementById("ivNumber").value.trim(),
        date: document.getElementById("ivDate").value.trim(),
        issuedBy: document.getElementById("issuedBy").value.trim(),
        issuedTo: document.getElementById("issuedTo").value.trim(),
        items: items
    };
}
// SAVE IV
window.saveIVVoucher = async function() {

    const data = getIVFormData();

    if (!data.ivNumber) {
        alert("Please enter IV Number");
        return;
    }

    if (!validDate(data.date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    if (!data.issuedTo) {
        alert("Please enter Issued To");
        return;
    }

    const duplicate = ivVouchers.some(v =>
        v.ivNumber.toLowerCase() === data.ivNumber.toLowerCase() &&
        v.id !== ivEditingId
    );

    if (duplicate) {
        alert("This IV Number already exists");
        return;
    }

    const button = document.getElementById("ivSaveButton");
    button.disabled = true;
    button.textContent = "Saving...";

    try {

        if (ivEditingId) {

            await updateDoc(doc(db, "iv_vouchers", ivEditingId), data);

        } else {

            await addDoc(ivCollection, data);
        }

        alert("IV Saved Successfully");

        ivEditingId = null;
        resetIVForm();

        await loadIVVouchers();

    } catch (error) {

        alert("IV Save failed: " + error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Save";
    }
};
// RESET IV FORM
function resetIVForm() {

    document.getElementById("ivNumber").value = "IV/Ex/2026/01";
    document.getElementById("ivDate").value = "";
    document.getElementById("issuedBy").value = "3 Guj Air Sqn NCC";
    document.getElementById("issuedTo").value = "";
    document.getElementById("ivItemsContainer").innerHTML = "";

    ivItemCount = 0;
    ivEditingId = null;

    addIVItem();
}
// IV HISTORY
function renderIVHistory() {

    const list = document.getElementById("ivHistoryList");
    list.innerHTML = "";

    if (ivVouchers.length === 0) {
        list.textContent = "No saved IV records.";
        return;
    }

    ivVouchers.sort((a, b) =>
        String(b.ivNumber).localeCompare(String(a.ivNumber))
    );

    ivVouchers.forEach(voucher => {

        const div = document.createElement("div");
        div.className = "history-item";

        const details = document.createElement("div");
        details.textContent = voucher.ivNumber + " | " + voucher.date;

        const actions = document.createElement("div");
        actions.className = "history-actions";

        const edit = document.createElement("button");
        edit.className = "edit-button";
        edit.textContent = "Edit";
        edit.onclick = () => editIVVoucher(voucher.id);

        const remove = document.createElement("button");
        remove.className = "delete-button";
        remove.textContent = "Delete";
        remove.onclick = () => deleteIVVoucher(voucher.id);

        actions.appendChild(edit);
        actions.appendChild(remove);

        div.appendChild(details);
        div.appendChild(actions);

        list.appendChild(div);
    });
}
// EDIT IV
window.editIVVoucher = function(id) {

    const voucher = ivVouchers.find(v => v.id === id);
    if (!voucher) return;

    ivEditingId = id;

    document.getElementById("ivNumber").value = voucher.ivNumber;
    document.getElementById("ivDate").value = voucher.date;
    document.getElementById("issuedBy").value = voucher.issuedBy;
    document.getElementById("issuedTo").value = voucher.issuedTo;

    document.getElementById("ivItemsContainer").innerHTML = "";
    ivItemCount = 0;

    (voucher.items || []).forEach(item => addIVItem(item));

    if (!voucher.items || voucher.items.length === 0) addIVItem();

    document.getElementById("home").style.display = "none";
    document.getElementById("formArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "block";

    window.scrollTo(0, 0);
};
// DELETE IV
window.deleteIVVoucher = async function(id) {

    if (!confirm("Are you sure you want to delete this IV?")) return;

    try {

        await deleteDoc(doc(db, "iv_vouchers", id));

        await loadIVVouchers();

        alert("IV Deleted Successfully");

    } catch (error) {
        alert("Delete failed: " + error.message);
    }
};
// IV PREVIEW
window.showIVPreview = function() {

    const data = getIVFormData();

    if (!data.ivNumber) {
        alert("Please enter IV Number");
        return;
    }

    if (!validDate(data.date)) {
        alert("Enter a valid date in DD/MM/YYYY format");
        return;
    }

    if (!data.issuedTo) {
        alert("Please enter Issued To");
        return;
    }

    document.getElementById("pIVNumber").textContent = data.ivNumber;
    document.getElementById("pIVDate").textContent = data.date;
    document.getElementById("pIssuedBy").textContent = data.issuedBy;
    document.getElementById("pIssuedTo").textContent = data.issuedTo;

    const tbody = document.getElementById("ivPreviewItems");
    tbody.innerHTML = "";

    data.items.forEach((item, index) => {

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td style="text-align:center">${index + 1}</td>
            <td>${escapeHTML(item.name)}</td>
            <td style="text-align:center">${escapeHTML(item.qty)}</td>
            <td>${escapeHTML(item.ledger)}</td>
            <td style="text-align:center">${escapeHTML(item.page)}</td>
        `;

        tbody.appendChild(tr);
    });

    document.getElementById("home").style.display = "none";
    document.getElementById("formArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "block";

    window.scrollTo(0, 0);
};
// BACK TO IV FORM
window.backToIVForm = function() {

    document.getElementById("ivPreviewArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "block";

    window.scrollTo(0, 0);
};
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
   
    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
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

    document.getElementById("formArea").style.display = "none";
    document.getElementById("ivFormArea").style.display = "none";
    document.getElementById("previewArea").style.display = "none";
    document.getElementById("ivPreviewArea").style.display = "none";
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



//STATE FUND
window.openStateFund = async function() {
    
    document.getElementById("home").style.display = "none";
    document.getElementById("stateFund").style.display = "block";
    
    await loadStateFundTables();
    
};
window.closeStateFund = function() {
    document.getElementById("stateFund").style.display = "none";
    document.getElementById("home").style.display = "grid";
};
let stateFundTableCount = 0;
window.createBlankTable = function(savedData = null) {

    let selectedClass;
    let expenditureHead;

    if (savedData) {
        const parts = (savedData.heading || "").split(" - ");
        selectedClass = parts[0] || "";
        expenditureHead = parts.slice(1).join(" - ");
    } else {
        selectedClass = document.getElementById("fundClass").value;
        expenditureHead = document.getElementById("expenditureHead").value;

        if (!selectedClass || !expenditureHead.trim()) {
            alert("Please select Class and enter Expenditure Head");
            return;
        }
    }

    stateFundTableCount++;

    const tableId = "fundTable" + stateFundTableCount;
    const savedDocId = savedData ? savedData.docId : "";

    let tableHTML = `
    <div id="${tableId}" style="overflow-x:auto; margin-top:20px;">

    <table border="1" style="
        width:100%;
        border-collapse:collapse;
        min-width:850px;
        text-align:center;
    ">

    <thead>
        <tr>
            <th colspan="7" style="padding:12px;">
                ${selectedClass} - ${expenditureHead}
            </th>
        </tr>

        <tr>
            <th colspan="3">GRANT RECEIVED</th>
            <th colspan="4">EXPENDITURE</th>
        </tr>

        <tr>
            <th>Date</th>
            <th>Details</th>
            <th>Amount</th>
            <th>Date</th>
            <th>Bill No.</th>
            <th>Details</th>
            <th>Amount</th>
        </tr>
    </thead>

    <tbody class="fundRows">
    `;

    for (let i = 1; i <= 5; i++) {
        tableHTML += `
        <tr>
            <td><input type="text" class="fundDate" placeholder="DD-MM-YYYY"></td>
            <td><input type="text"></td>
            <td><input type="number" class="grantAmount" oninput="calculateFundTotal('${tableId}')"></td>

            <td><input type="text" class="fundDate" placeholder="DD-MM-YYYY"></td>
            <td><input type="text"></td>
            <td><input type="text"></td>
            <td><input type="number" class="expenditureAmount" oninput="calculateFundTotal('${tableId}')"></td>
        </tr>
        `;
    }

    tableHTML += `
    </tbody>

    <tfoot>
        <tr style="font-weight:bold; background:#e8e8e8;">
            <td colspan="2">TOTAL</td>
            <td class="grantTotal">0.00</td>
            <td colspan="3">TOTAL</td>
            <td class="expenditureTotal">0.00</td>
        </tr>
    </tfoot>

    </table>

    <button type="button" onclick="addFundRow('${tableId}')">
        + ADD ONE ROW
    </button>

    <button type="button"
        onclick="saveStateFundTable('${tableId}')"
        style="background:green;color:white;padding:10px 18px;border:none;border-radius:5px;margin-top:10px;cursor:pointer;">
        SAVE TABLE
    </button>
    <button type="button"
    onclick="deleteStateFundTable('${tableId}')"
    style="background:red;color:white;padding:10px 18px;border:none;border-radius:5px;margin-top:10px;cursor:pointer;">
    DELETE TABLE
</button>

    </div>
    `;

    document.getElementById("stateFundTable")
        .insertAdjacentHTML("beforeend", tableHTML);
        const createdTable = document.getElementById(tableId);

if (savedDocId) {
    createdTable.dataset.docId = savedDocId;
}

    initializeFundDates(tableId);

    // Restore saved entries when loading from Firebase
    if (savedData) {

        const grants = savedData.grantEntries || [];
        const expenses = savedData.expenditureEntries || [];

        const totalRows = Math.max(5, grants.length, expenses.length);

        for (let i = 5; i < totalRows; i++) {
            addFundRow(tableId);
        }

        const rows = document.querySelectorAll(`#${tableId} .fundRows tr`);

        rows.forEach((row, i) => {

            const cells = row.querySelectorAll("input");

            const grant = grants[i] || {};
            const expense = expenses[i] || {};

            cells[0].value = grant.date || "";
            cells[1].value = grant.details || "";
            cells[2].value = grant.amount ?? "";

            cells[3].value = expense.date || "";
            cells[4].value = expense.billNo || "";
            cells[5].value = expense.details || "";
            cells[6].value = expense.amount ?? "";

        });
    }

    calculateFundTotal(tableId);
};
window.addFundRow = function(tableId) {

    const table = document.getElementById(tableId);

    const tbody = table.querySelector(".fundRows");

    const row = document.createElement("tr");

    row.innerHTML = `
        <td><input type="text" class="fundDate" placeholder="DD-MM-YYYY"></td>
        <td><input type="text"></td>
        <td><input type="number" class="grantAmount" oninput="calculateFundTotal('${tableId}')"></td>

        <td><input type="text" class="fundDate" placeholder="DD-MM-YYYY"></td>
        <td><input type="text"></td>
        <td><input type="text"></td>
        <td><input type="number" class="expenditureAmount" oninput="calculateFundTotal('${tableId}')"></td>
    `;

    tbody.appendChild(row);

    initializeFundDates(tableId);

};
window.initializeFundDates = function(tableId) {
    
    const table = document.getElementById(tableId);
    
    table.querySelectorAll(".fundDate").forEach(input => {
        
        if (input._flatpickr) {
            input._flatpickr.destroy();
        }
        
        flatpickr(input, {
    dateFormat: "d-m-Y",
    allowInput: true,
    clickOpens: true,
    disableMobile: true,
    locale: {
        firstDayOfWeek: 1
    }
});
        
    });
    
};
window.calculateFundTotal = function(tableId) {

    const table = document.getElementById(tableId);

    let grantTotal = 0;
    let expenditureTotal = 0;

    table.querySelectorAll(".grantAmount").forEach(input => {
        grantTotal += Number(input.value) || 0;
    });

    table.querySelectorAll(".expenditureAmount").forEach(input => {
        expenditureTotal += Number(input.value) || 0;
    });

    table.querySelector(".grantTotal").textContent =
        grantTotal.toFixed(2);

    table.querySelector(".expenditureTotal").textContent =
        expenditureTotal.toFixed(2);

};
window.saveStateFundTable = async function(tableId) {

    const table = document.getElementById(tableId);
    const heading = table.querySelector("th").textContent;
    const rows = table.querySelectorAll(".fundRows tr");

    const grantEntries = [];
    const expenditureEntries = [];

    rows.forEach(row => {

        const cells = row.querySelectorAll("input");
        console.log("ROW HTML:", row.innerHTML);
        const grantDate = cells[0].value.trim();
        const grantDetails = cells[1].value.trim();
        const grantAmount = Number(cells[2].value) || 0;

        const expenditureDate = cells[3].value.trim();
        const billNo = cells[4].value.trim();
        const expenditureDetails = cells[5].value.trim();
        const expenditureAmount = Number(cells[6].value) || 0;

        if (grantDate || grantDetails || grantAmount) {
            grantEntries.push({
                date: grantDate,
                details: grantDetails,
                amount: grantAmount
            });
        }

        if (expenditureDate || billNo || expenditureDetails || expenditureAmount) {
            expenditureEntries.push({
                date: expenditureDate,
                billNo: billNo,
                details: expenditureDetails,
                amount: expenditureAmount
            });
        }

    });

    const data = {
        heading: heading,
        grantEntries: grantEntries,
        expenditureEntries: expenditureEntries
    };

    const documentId = table.dataset.docId;

    try {

        if (documentId) {

            await updateDoc(
                doc(db, "state_fund_tables", documentId),
                data
            );

            alert("State Fund table updated successfully!");

        } else {

            const newDoc = await addDoc(stateFundCollection, data);

            table.dataset.docId = newDoc.id;

            alert("State Fund table saved successfully!");
        }

    } catch(error) {

        alert("Save failed: " + error.message);

    }

};
window.loadStateFundTables = async function() {

    try {

        const snapshot = await getDocs(stateFundCollection);

        const container = document.getElementById("stateFundTable");

        container.innerHTML = "";
        stateFundTableCount = 0;

        snapshot.forEach(docSnapshot => {

            const data = docSnapshot.data();

            window.createBlankTable({
                ...data,
                docId: docSnapshot.id
            });

        });

    } catch (error) {

        alert("State Fund loading failed: " + error.message);

    }

};
window.deleteStateFundTable = async function(tableId) {

    const table = document.getElementById(tableId);

    const documentId = table.dataset.docId;

    if (!documentId) {
        alert("This table has not been saved yet.");
        return;
    }

    if (!confirm("Are you sure you want to permanently delete this table?")) {
        return;
    }

    try {

        await deleteDoc(
            doc(db, "state_fund_tables", documentId)
        );

        table.remove();

        alert("State Fund table deleted successfully!");

    } catch(error) {

        alert("Delete failed: " + error.message);

    }

};


