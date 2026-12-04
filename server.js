const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const publicDir = path.join(__dirname, "public");
const port = Number(process.env.PORT) || 3000;
const adminPassword = process.env.ADMIN_PASSWORD;
const sessions = new Set();
let currentQuestion = null;

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 16_384) {
        reject(new Error("Request is too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function isAdmin(req) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  return Boolean(token && sessions.has(token));
}

function questionForPlayers() {
  if (!currentQuestion) return null;
  return { id: currentQuestion.id, text: currentQuestion.text, active: currentQuestion.active };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname;

  try {
    if (pathname === "/api/state" && req.method === "GET") {
      return sendJson(res, 200, { question: questionForPlayers() });
    }

    if (pathname === "/api/answer" && req.method === "POST") {
      const { name, answer, participantId } = await readJson(req);
      if (!currentQuestion?.active) return sendJson(res, 409, { error: "There isn't an open question right now." });
      if (typeof name !== "string" || !name.trim() || name.trim().length > 40 ||
          typeof answer !== "string" || !answer.trim() || answer.trim().length > 500 ||
          typeof participantId !== "string" || participantId.length > 80) {
        return sendJson(res, 400, { error: "Please enter your name and an answer." });
      }
      if (currentQuestion.answers.some(item => item.participantId === participantId)) {
        return sendJson(res, 409, { error: "You've already answered this question." });
      }
      currentQuestion.answers.push({ name: name.trim(), answer: answer.trim(), participantId, submittedAt: new Date().toISOString() });
      return sendJson(res, 201, { ok: true });
    }

    if (pathname === "/api/admin/login" && req.method === "POST") {
      const { password } = await readJson(req);
      if (!adminPassword) return sendJson(res, 503, { error: "Admin access isn't set up yet. Set the ADMIN_PASSWORD environment variable and restart the server." });
      const supplied = Buffer.from(typeof password === "string" ? password : "");
      const expected = Buffer.from(adminPassword);
      if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
        return sendJson(res, 401, { error: "That password didn't match." });
      }
      const token = crypto.randomBytes(32).toString("hex");
      sessions.add(token);
      return sendJson(res, 200, { token });
    }

    if (pathname.startsWith("/api/admin/") && !isAdmin(req)) {
      return sendJson(res, 401, { error: "Please sign in as the host." });
    }

    if (pathname === "/api/admin/state" && req.method === "GET") {
      return sendJson(res, 200, { question: currentQuestion });
    }

    if (pathname === "/api/admin/question" && req.method === "POST") {
      const { question } = await readJson(req);
      if (typeof question !== "string" || !question.trim() || question.trim().length > 300) {
        return sendJson(res, 400, { error: "Write a question (up to 300 characters)." });
      }
      currentQuestion = { id: crypto.randomUUID(), text: question.trim(), active: true, answers: [] };
      return sendJson(res, 201, { question: currentQuestion });
    }

    if (pathname === "/api/admin/close" && req.method === "POST") {
      if (currentQuestion) currentQuestion.active = false;
      return sendJson(res, 200, { ok: true });
    }

    if (pathname.startsWith("/api/")) return sendJson(res, 404, { error: "Not found." });

    const requestedPath = pathname === "/" ? "/index.html" : pathname;
    const filePath = path.resolve(publicDir, `.${requestedPath}`);
    if (!filePath.startsWith(publicDir + path.sep)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    fs.readFile(filePath, (error, content) => {
      if (error) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("404 — page not found");
      }
      const extension = path.extname(filePath);
      const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
      res.writeHead(200, { "Content-Type": types[extension] || "application/octet-stream" });
      res.end(content);
    });
  } catch (error) {
    if (!res.headersSent) sendJson(res, 400, { error: error.message || "Something went wrong." });
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Site is listening on port ${port}`);
  if (!adminPassword) console.warn("Set ADMIN_PASSWORD to enable the host page.");
});
