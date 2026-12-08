const API = (window.API_BASE || "") + "/api";
const STATUSES = ["New", "In progress", "Done"];

async function request(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function loadHealth() {
  try {
    const h = await request("/health");
    document.getElementById("business").textContent = h.business.startsWith("(") ? "CloudOrder" : h.business;
    document.getElementById("deployInfo").textContent =
      `Server: ${h.host} | Storage: ${h.storage} | Started: ${new Date(h.startedAt).toLocaleString()}`;
    document.getElementById("footer").textContent = `Deployed by ${h.student} (${h.studentId})`;
  } catch (e) {
    document.getElementById("deployInfo").textContent = "Cannot reach the API: " + e.message;
  }
}

async function loadOrders() {
  const orders = await request("/orders");
  const tbody = document.getElementById("orders");
  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="muted">No orders yet.</td></tr>';
    return;
  }
  tbody.innerHTML = orders
    .map(
      (o) => `
      <tr>
        <td>${o.id}</td>
        <td>${escapeHtml(o.customer)}</td>
        <td>${escapeHtml(o.item)}</td>
        <td>${o.quantity}</td>
        <td>
          <select data-id="${o.id}" class="status">
            ${STATUSES.map((s) => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
        <td>${new Date(o.created_at).toLocaleString()}</td>
        <td><button data-id="${o.id}" class="delete">Delete</button></td>
      </tr>`
    )
    .join("");
}

document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = document.getElementById("message");
  try {
    await request("/orders", {
      method: "POST",
      body: JSON.stringify({
        customer: document.getElementById("customer").value,
        item: document.getElementById("item").value,
        quantity: document.getElementById("quantity").value,
      }),
    });
    e.target.reset();
    msg.textContent = "Order added.";
    loadOrders();
  } catch (err) {
    msg.textContent = "Error: " + err.message;
  }
});

document.getElementById("orders").addEventListener("change", async (e) => {
  if (!e.target.classList.contains("status")) return;
  await request("/orders/" + e.target.dataset.id, {
    method: "PUT",
    body: JSON.stringify({ status: e.target.value }),
  });
});

document.getElementById("orders").addEventListener("click", async (e) => {
  if (!e.target.classList.contains("delete")) return;
  if (!confirm("Delete this order?")) return;
  await request("/orders/" + e.target.dataset.id, { method: "DELETE" });
  loadOrders();
});

loadHealth();
loadOrders().catch((e) => {
  document.getElementById("orders").innerHTML = `<tr><td colspan="7">Error: ${escapeHtml(e.message)}</td></tr>`;
});
