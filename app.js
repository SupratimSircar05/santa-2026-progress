"use strict";
const $ = id => document.getElementById(id);
const display = n => Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString() : "Unavailable";
const when = value => { const n = Date.parse(value); return Number.isFinite(n) ? new Date(n).toLocaleString() : "Unknown"; };
let busy = false;
function render(data) {
  const age = Date.now() - Date.parse(data.asOf);
  const fresh = Number.isFinite(age) && age >= 0 && age < 25 * 60 * 1000;
  $("freshness").classList.toggle("fresh", fresh);
  $("freshness").textContent = (fresh ? "Last cloud check: " : "Status may be stale · Last check: ") + when(data.asOf);
  $("verified").textContent = display(data.verifiedScore);
  $("verified-note").textContent = "Last verified " + when(data.verifiedAt);
  $("accepted").textContent = display(data.acceptedScore);
  $("leader").textContent = display(data.leaderScore);
  $("checkpoint").textContent = display(data.nextCheckpoint);
  const gap = data.verifiedScore - data.nextCheckpoint;
  $("remaining").textContent = Number.isSafeInteger(gap) ? Math.max(0, gap).toLocaleString() + " cuts remaining" : "";
  $("auto").textContent = data.autoSubmit === "UNARMED" ? "UNARMED" : "UNKNOWN · review required";
  const practice = data.practice;
  if (practice && Number.isSafeInteger(practice.candidate) && Number.isSafeInteger(practice.priorPortfolio) && Number.isSafeInteger(practice.delta)) {
    $("practice").textContent = display(practice.candidate) + " vs " + display(practice.priorPortfolio) + " (" + practice.delta.toLocaleString() + ")";
    $("practice-note").textContent = (practice.audit === "CONFIRMED" ? "Independent audit confirmed; promoted to practice portfolio" : practice.audit === "PENDING" ? "Independent audit pending" : "Audit status unknown") + " · Observed " + when(practice.observedAt) + " · Practice only; scored portfolio unchanged.";
  } else { $("practice").textContent = "Unavailable"; $("practice-note").textContent = "Practice results do not change the scored portfolio."; }
  const jobs = Array.isArray(data.notebooks) ? data.notebooks : [];
  $("notebooks").replaceChildren(...(jobs.length ? jobs.map(job => {
    const item = document.createElement("li"), label = document.createTextNode(String(job.label || "Notebook") + " · ");
    const state = document.createElement("span"); state.className = "status " + (/^(RUNNING|COMPLETE)$/.test(job.status) ? "good" : "warn");
    state.textContent = String(job.status || "UNREPORTED").replaceAll("_", " "); item.append(label, state);
    const observed = document.createElement("small"); observed.className = "job-time";
    observed.textContent = job.observedAt ? " · Last checked " + when(job.observedAt) : " · Check unavailable";
    item.append(observed);
    if (job.superseded === true) item.append(document.createTextNode(" · Retried in v2"));
    return item;
  }) : [Object.assign(document.createElement("li"), {textContent: "Notebook status unavailable."})]));
  const alerts = Array.isArray(data.alerts) ? data.alerts : [];
  $("alerts").replaceChildren(...(alerts.length ? alerts : ["No reported connection problems."]).map(text => Object.assign(document.createElement("li"), {textContent: String(text)})));
}
async function refresh() {
  if (busy) return; busy = true; $("refresh").disabled = true;
  try {
    const response = await fetch("https://raw.githubusercontent.com/SupratimSircar05/santa-2026-progress/main/status.json?t=" + Date.now(), {cache:"no-store", signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error("status unavailable");
    const data = await response.json();
    if (data.schema !== 1 || !Number.isFinite(Date.parse(data.asOf))) throw new Error("invalid status");
    render(data);
  } catch { $("freshness").classList.remove("fresh"); $("freshness").textContent = "Status unavailable · Retry with Refresh"; }
  finally { busy = false; $("refresh").disabled = false; }
}
$("refresh").addEventListener("click", refresh);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 60000); refresh();
