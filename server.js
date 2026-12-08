// CloudOrder - starter app for the Cloud Computing deployment assignment.
// Plain Node.js (no framework). Serves the web page in /public and a small REST API.

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const db = require("./db");

const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const STARTED_AT = new Date().toISOString();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

function serveStatic(req, res) {
  const publicDir = path.join(__dirname, "public");
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.normalize(path.join(publicDir, urlPath));
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    res.end(data);
  });
}

const STATUSES = ["New", "In progress", "Done"];

async function handleApi(req, res) {
  const url = req.url.split("?")[0];
  const idMatch = url.match(/^\/api\/orders\/(\d+)$/);

  // Health check: proves the deployment is live and shows where it runs.
  if (url === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, {
      status: "ok",
      app: "CloudOrder",
      student: process.env.STUDENT_NAME || "(set STUDENT_NAME)",
      studentId: process.env.STUDENT_ID || "(set STUDENT_ID)",
      business: process.env.BUSINESS_NAME || "(set BUSINESS_NAME)",
      storage: db.type(),
      host: os.hostname(),
      startedAt: STARTED_AT,
      uptimeSeconds: Math.round(process.uptime()),
    });
  }

  if (url === "/api/orders" && req.method === "GET") {
    return sendJson(res, 200, await db.listOrders());
  }

  if (url === "/api/orders" && req.method === "POST") {
    const body = await readBody(req);
    const customer = String(body.customer || "").trim();
    const item = String(body.item || "").trim();
    const quantity = parseInt(body.quantity, 10);
    if (!customer || !item || !(quantity > 0)) {
      return sendJson(res, 400, { error: "customer, item and a quantity above 0 are required" });
    }
    const order = await db.createOrder({ customer, item, quantity });
    return sendJson(res, 201, order);
  }

  if (idMatch && req.method === "PUT") {
    const body = await readBody(req);
    if (!STATUSES.includes(body.status)) {
      return sendJson(res, 400, { error: "status must be one of: " + STATUSES.join(", ") });
    }
    const order = await db.updateStatus(Number(idMatch[1]), body.status);
    return order ? sendJson(res, 200, order) : sendJson(res, 404, { error: "Order not found" });
  }

  if (idMatch && req.method === "DELETE") {
    const ok = await db.deleteOrder(Number(idMatch[1]));
    return ok ? sendJson(res, 200, { deleted: true }) : sendJson(res, 404, { error: "Order not found" });
  }

  return sendJson(res, 404, { error: "Unknown API route" });
}

const server = http.createServer(async (req, res) => {
  // Allow the frontend to be hosted on a different domain (split architecture).
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }
  try {
    if (req.url.startsWith("/api/")) return await handleApi(req, res);
    return serveStatic(req, res);
  } catch (err) {
    console.error(err);
    return sendJson(res, 500, { error: err.message });
  }
});

db.init()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`CloudOrder running on port ${PORT} (storage: ${db.type()})`);
    });
  })
  .catch((err) => {
    console.error("Could not start database:", err.message);
    process.exit(1);
  });
