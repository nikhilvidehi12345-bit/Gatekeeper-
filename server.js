const fs = require("fs");
const path = require("path");
const http = require("http");
const { evaluatePullRequest } = require("./risk_gate");

const ledgerDir = path.join(process.cwd(), "ledger");
const ledgerFile = path.join(ledgerDir, "proof_cards.jsonl");
fs.mkdirSync(ledgerDir, { recursive: true });

const server = http.createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/evaluate") {
    res.writeHead(404).end("Not found");
    return;
  }

  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    try {
      const payload = JSON.parse(body || "{}");
      const card = evaluatePullRequest(payload);
      fs.appendFileSync(ledgerFile, JSON.stringify(card) + "\n", "utf8");
      res.writeHead(card.status === "BLOCK" ? 409 : 200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(card, null, 2));
    } catch {
      res.writeHead(400).end("Invalid JSON");
    }
  });
});

server.listen(8787, () => console.log("Gatekeeper listening on :8787"));
