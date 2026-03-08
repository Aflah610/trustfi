/* ---------------------------------------------------
   Helpers & Constants
--------------------------------------------------- */
const $ = (id) => document.getElementById(id);
const API_BASE = "http://127.0.0.1:8000/api";

/* Toast */
function showToast(type = "info", title = "", msg = "", ttl = 4000) {
    const c = $("toastContainer");
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `
      <div style="flex:1">
        <div class="title">${title}</div>
        <div class="msg">${msg}</div>
      </div>
      <button class="close">&times;</button>
    `;
    c.appendChild(t);
    t.querySelector(".close").onclick = () => t.remove();
    setTimeout(() => t.remove(), ttl);
}

const state = {
    connected: false,
    address: null,
    last_request_id: null,
};

/* ---------------------------------------------------
   Init
--------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
    $("year").textContent = new Date().getFullYear();

    $("connectBtn").onclick = connectWallet;
    $("requestBtn").onclick = requestVerification;
    $("previewPassportBtn").onclick = previewPassport;
    $("lookupBtn").onclick = lookupWallet;
    $("clearLookup").onclick = clearLookup;

    $("uploader").onclick = () => $("fileInput").click();
    $("fileInput").onchange = fileSelected;

    $("collapseBtn").onclick = collapsePassport;
    $("expandBtn").onclick = expandPassport;
    $("renewBtn").onclick = renewPassport;

    // AUTO CHECK BACKEND EVERY 3 SECONDS
    setInterval(fetchLatestPassport, 3000);
});

/* ---------------------------------------------------
   Connect Wallet
--------------------------------------------------- */
async function connectWallet() {
    const btn = $("connectBtn");
    btn.disabled = true;
    btn.textContent = "Connecting...";
    await sleep(600);

    const addr = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
    state.address = addr;
    state.connected = true;

    $("wallet-label").textContent = addr.slice(0, 6) + "..." + addr.slice(-4);
    $("wallet-dot").classList.add("connected");
    btn.style.display = "none";

    showToast("success", "Wallet connected", addr);
}

function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
}

/* ---------------------------------------------------
   File Upload
--------------------------------------------------- */
let uploadedFile = null;

function fileSelected(e) {
    uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    if (uploadedFile.size > 5 * 1024 * 1024) {
        showToast("error", "Too Large", "Max 5MB allowed");
        uploadedFile = null;
        return;
    }

    document.querySelector(".upload-text").textContent =
        "Selected: " + uploadedFile.name;
}

/* ---------------------------------------------------
   Request Verification
--------------------------------------------------- */
async function requestVerification() {
    if (!state.connected) {
        showToast("error", "Wallet Not Connected", "Connect first");
        return;
    }

    const btn = $("requestBtn");
    btn.disabled = true;
    btn.textContent = "Submitting...";

    let form = new FormData();
    form.append("wallet", state.address);
    if (uploadedFile) form.append("document", uploadedFile);

    try {
        const res = await fetch(`${API_BASE}/request-verification/`, {
            method: "POST",
            body: form,
        });

        const data = await res.json();
        if (!res.ok) {
            showToast("error", "Failed", data.error || "Unknown error");
            btn.disabled = false;
            btn.textContent = "Request verification";
            return;
        }

        state.last_request_id = data.request_id;

        $("statusBadge").className = "status badge-pending";
        $("statusBadge").textContent = "⏳ Verification pending";

        $("txBlock").style.display = "block";
        btn.textContent = "Pending...";

        showToast("success", "Request Submitted", "Waiting for admin approval");

    } catch (err) {
        showToast("error", "Network Error", err.message);
        btn.disabled = false;
        btn.textContent = "Request verification";
    }
}

/* ---------------------------------------------------
   AUTO CHECK STATUS (Fix for Pending → Verified)
--------------------------------------------------- */
async function fetchLatestPassport() {
    if (!state.address) return;

    try {
        const res = await fetch(`${API_BASE}/status/${state.address}/`);
        const data = await res.json();

        if (!data || !data.status) return;

        /* --- PENDING --- */
        if (data.status === "pending") {
            $("statusBadge").className = "status badge-pending";
            $("statusBadge").textContent = "⏳ Verification pending";
            $("requestBtn").textContent = "Pending...";
            $("requestBtn").disabled = true;
            return;
        }

        /* --- VERIFIED --- */
        if (data.status === "verified") {
            $("statusBadge").className = "status badge-verified";
            $("statusBadge").textContent = "✅ Verified";

            $("requestBtn").textContent = "Verified";
            $("requestBtn").disabled = true;

            revealPassport({
                token_id: data.token_id,
                verified: data.verified,
                expiry: data.expiry,
                trust_score: data.trust_score,
            });

            return;
        }

        /* --- UNVERIFIED --- */
        if (data.status === "unverified") {
            $("statusBadge").className = "status badge-unverified";
            $("statusBadge").textContent = "❌ Not verified";
            $("requestBtn").textContent = "Request verification";
            $("requestBtn").disabled = false;
        }

    } catch (err) {
        console.log("Status check error:", err);
    }
}

/* ---------------------------------------------------
   Lookup Wallet
--------------------------------------------------- */
async function lookupWallet() {
    const wallet = $("lookupInput").value.trim();
    if (!wallet.startsWith("0x")) {
        showToast("error", "Invalid", "Wallet must start with 0x");
        return;
    }

    const btn = $("lookupBtn");
    btn.disabled = true;
    btn.textContent = "Checking...";

    try {
        const res = await fetch(`${API_BASE}/lookup/?wallet=${wallet}`);
        const data = await res.json();

        $("lr-status").textContent = data.status;
        $("lr-date").textContent = data.verified_date || "—";
        $("lr-risk").textContent = data.trust_score || "—";
        $("lookupResult").style.display = "block";

    } catch (e) {
        showToast("error", "Lookup failed", e.message);
    }

    btn.disabled = false;
    btn.textContent = "Lookup";
}

function clearLookup() {
    $("lookupInput").value = "";
    $("lookupResult").style.display = "none";
}

/* ---------------------------------------------------
   Preview Passport
--------------------------------------------------- */
function previewPassport() {
    if (!state.address) {
        state.address = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb";
    }

    revealPassport({
        token_id: "DEMO",
        verified: "Not issued",
        expiry: "—",
        trust_score: 90,
    });

    showToast("info", "Preview Mode", "This is demo only");
}

/* ---------------------------------------------------
   Renew Passport
--------------------------------------------------- */
async function renewPassport() {
    if (!state.connected) {
        showToast("error", "Wallet not connected", "Connect first");
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/renew/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ wallet: state.address }),
        });

        const data = await res.json();
        if (!res.ok) {
            showToast("error", "Renew failed", data.error);
            return;
        }

        revealPassport(data);
        showToast("success", "Renewed", "Passport expiry extended");

    } catch (err) {
        showToast("error", "Network error", err.message);
    }
}

/* ---------------------------------------------------
   Render Passport UI
--------------------------------------------------- */
function revealPassport(data) {
    $("pc-wallet").textContent =
        state.address.slice(0, 6) + "..." + state.address.slice(-4);

    $("pc-token").textContent = "#" + data.token_id;
    $("pc-date").textContent = data.verified;
    $("pc-expiry").textContent = data.expiry;

    $("scoreFill").style.width = `${data.trust_score}%`;
    $("scoreText").textContent = `${data.trust_score}/100`;

    $("passportCard").style.display = "flex";
    $("passportCollapsed").classList.add("hidden");
}

/* ---------------------------------------------------
   Collapse / Expand
--------------------------------------------------- */
function collapsePassport() {
    $("passportCard").style.display = "none";
    $("passportCollapsed").classList.remove("hidden");
}

function expandPassport() {
    $("passportCard").style.display = "flex";
    $("passportCollapsed").classList.add("hidden");
}
