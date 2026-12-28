const crypto = require("crypto");

const SENSITIVE = [".env", "secrets", "credentials", "id_rsa"];

function evaluatePullRequest(pr = {}) {
  const title = String(pr.title || "");
  const files = Array.isArray(pr.files) ? pr.files : [];
  const diff = String(pr.diff || "");

  const reasons = [];
  let status = "APPROVED";

  const hit = files.filter((f) => SENSITIVE.some((s) => String(f).toLowerCase().includes(s)));
  if (hit.length > 0) {
    status = "BLOCK";
    reasons.push(`Sensitive files touched: ${hit.join(", ")}`);
  }

  if (/rm\s+-rf|drop\s+table|delete\s+from\s+\w+\s*;/i.test(diff)) {
    status = "BLOCK";
    reasons.push("Destructive command detected in diff");
  }

  if (status !== "BLOCK" && files.length > 10) {
    status = "WARN";
    reasons.push(`Large PR surface (${files.length} files)`);
  }

  const diffSha256 = crypto.createHash("sha256").update(diff).digest("hex").slice(0, 16);

  return {
    id: `gk_${Date.now()}`,
    repo: pr.repo || "Gatekeeper-",
    prNumber: pr.number || pr.prNumber || 0,
    title,
    status,
    reasons,
    diff_sha256: diffSha256,
    checkedAt: new Date().toISOString(),
  };
}

module.exports = { evaluatePullRequest };
