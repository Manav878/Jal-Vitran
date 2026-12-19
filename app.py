"""
PS-1.2: Smart Water Civic Platform — Butibori Nagar Parishad (Nagpur)
Multi-Page Flask Router + Persistent Database API (MongoDB Atlas + SQLite Fallback)

Run with:
    python app.py
"""

from __future__ import annotations

import csv
import io
import math
from datetime import datetime
from typing import Any

from flask import Flask, Response, jsonify, render_template, request

from db import db

app = Flask(__name__, template_folder="templates", static_folder="static")

# ---------------------------------------------------------------------------
# Field-Verified Butibori Baseline Constants
# ---------------------------------------------------------------------------
WTP_DESIGN_MLD = 3.60
EFFECTIVE_DELIVERY_MLD = 1.78
GROSS_DEMAND_2021_MLD = 9.10
RWRM_LENGTH_M = 3440.0
RWRM_DIAMETER_M = 0.250
RWRM_C = 130.0
NETWORK_LEN_KM = 55.0
ACTIVE_CONNECTIONS = 2820
AVG_SERVICE_CONN_LEN_KM = 11.28
MIDC_BULK_RATE_INR_KL = 11.0

INFLOW_REGIMES = {
    "normal": ("Normal Supply (100%)", 1.00),
    "moderate": ("Summer Shortage (70%)", 0.70),
    "drought": ("Severe Drought (45%)", 0.45),
}

DMAS: list[dict[str, Any]] = [
    {"id": "DMA-1", "name": "Mohgaon–NH44 North Corridor", "priority": 3, "elev_m": 275, "base_kld": 520.0, "unopt_sr": 0.95, "opt_sr": 0.58, "pop": 8200, "households": 1640, "tanker_zone": False},
    {"id": "DMA-2", "name": "Butibori Core & Civic/Health Hub", "priority": 5, "elev_m": 273, "base_kld": 780.0, "unopt_sr": 0.82, "opt_sr": 0.54, "pop": 11500, "households": 2300, "tanker_zone": False},
    {"id": "DMA-3", "name": "Jijamata & Meghdoot Residential", "priority": 3, "elev_m": 276, "base_kld": 640.0, "unopt_sr": 0.55, "opt_sr": 0.52, "pop": 9800, "households": 1960, "tanker_zone": False},
    {"id": "DMA-4", "name": "Ward 7 & MIDC Industrial Fringe", "priority": 2, "elev_m": 279, "base_kld": 580.0, "unopt_sr": 0.32, "opt_sr": 0.49, "pop": 6400, "households": 1280, "tanker_zone": False},
    {"id": "DMA-5", "name": "Ward 8 Choti Bori (Open-Well Tail)", "priority": 4, "elev_m": 282, "base_kld": 480.0, "unopt_sr": 0.22, "opt_sr": 0.47, "pop": 6900, "households": 1380, "tanker_zone": True},
    {"id": "DMA-6", "name": "Ward 4 Unpiped & Outer Settlements", "priority": 4, "elev_m": 284, "base_kld": 600.0, "unopt_sr": 0.18, "opt_sr": 0.44, "pop": 6700, "households": 1340, "tanker_zone": True},
]


def _clamp(val: float, low: float, high: float) -> float:
    return max(low, min(high, val))


def _float_arg(name: str, default: float, low: float, high: float) -> float:
    raw = request.args.get(name)
    if raw is None or raw == "":
        return default
    try:
        parsed = float(raw)
        if math.isnan(parsed) or math.isinf(parsed):
            return default
        return _clamp(parsed, low, high)
    except (TypeError, ValueError):
        return default


def _compute_uc(srs: list[float]) -> tuple[float, float, float]:
    asr = sum(srs) / max(1, len(srs))
    adev = sum(abs(x - asr) for x in srs) / max(1, len(srs))
    uc = 1.0 - (adev / asr) if asr > 1e-9 else 0.0
    return asr, adev, uc


def _ward_name_from_id(ward_id: str) -> str:
    for d in DMAS:
        if d["id"] == ward_id:
            return d["name"]
    return ward_id


# ---------------------------------------------------------------------------
# 6 Dedicated Civic Platform Page Routes
# ---------------------------------------------------------------------------
@app.route("/")
def page_overview() -> str:
    return render_template("index.html", active_page="gis", page_title="City Overview")


@app.route("/citizen")
def page_citizen() -> str:
    return render_template("citizen.html", active_page="citizen", page_title="Citizen Portal")


@app.route("/audit")
def page_audit() -> str:
    return render_template("audit.html", active_page="audit", page_title="Water Loss & Savings")


@app.route("/forecast")
def page_forecast() -> str:
    return render_template("forecast.html", active_page="forecast", page_title="Future Demand (2021–2053)")


@app.route("/hydraulics")
def page_hydraulics() -> str:
    return render_template("hydraulics.html", active_page="hydraulics", page_title="Pipe Pressure & Quality")


@app.route("/operations")
def page_operations() -> str:
    return render_template("operations.html", active_page="operations", page_title="Officer Dispatch & Tankers")


# ---------------------------------------------------------------------------
# Database Status API
# ---------------------------------------------------------------------------
@app.route("/api/db-status", methods=["GET"])
def api_db_status() -> Response:
    return jsonify(db.get_db_status())


# ---------------------------------------------------------------------------
# Two-Way Citizen <-> Management Tickets (Persisted in MongoDB Atlas / SQLite)
# ---------------------------------------------------------------------------
@app.route("/api/tickets", methods=["GET"])
def api_get_tickets() -> Response:
    tickets = db.list_tickets()
    dispatched_tankers = sum(int(t.get("tankers_assigned", 0)) for t in tickets)
    pending_count = sum(1 for t in tickets if t.get("status") == "Pending Review")
    return jsonify({
        "ok": True,
        "backend": db.backend,
        "tickets": tickets,
        "dispatched_tankers": dispatched_tankers,
        "pending_count": pending_count,
    })


@app.route("/api/tickets", methods=["POST"])
def api_create_ticket() -> tuple[Response, int]:
    payload = request.get_json(silent=True) or {}

    kind = str(payload.get("kind", "complaint")).strip().lower()
    if kind not in ("complaint", "tanker"):
        kind = "complaint"

    ward_id = str(payload.get("ward_id", "DMA-6")).strip().upper()
    ward_name = str(payload.get("ward_name", "")).strip() or _ward_name_from_id(ward_id)
    issue_type = str(
        payload.get("issue_type", "Emergency Tanker Request" if kind == "tanker" else "Low Pressure")
    ).strip()
    location = str(payload.get("location", "")).strip() or "Main road area"
    citizen_note = str(payload.get("citizen_note", "")).strip() or "Reported via Citizen Water Portal."
    urgency = str(payload.get("urgency", "Medium")).strip().capitalize()
    if urgency not in ("Low", "Medium", "High", "Critical"):
        urgency = "Medium"

    try:
        households = max(1, min(500, int(round(float(payload.get("households", 10))))))
    except (TypeError, ValueError):
        households = 10

    eta = (
        "Est. 45–60 mins after approval"
        if (kind == "tanker" and urgency in ("High", "Critical"))
        else ("Est. 2–3 hrs after approval" if kind == "tanker" else "Under municipal review")
    )

    ticket = db.create_ticket({
        "kind": kind,
        "ward_id": ward_id,
        "ward_name": ward_name,
        "issue_type": issue_type[:80],
        "households": households,
        "urgency": urgency,
        "location": location[:120],
        "citizen_note": citizen_note[:240],
        "eta": eta,
    })

    db.add_log(
        ward_id,
        f"Ticket {ticket['id']} created ({issue_type}, {ward_name})",
        f"New citizen request {ticket['id']} submitted for {ward_name} — {issue_type}.",
    )
    tickets = db.list_tickets()
    return jsonify({"ok": True, "backend": db.backend, "ticket": ticket, "tickets": tickets}), 201


@app.route("/api/tickets/<ticket_id>/action", methods=["POST"])
def api_ticket_action(ticket_id: str) -> tuple[Response, int] | Response:
    payload = request.get_json(silent=True) or {}
    action = str(payload.get("action", "")).strip().upper()
    valid_actions = {"DISPATCH_TANKER", "SEND_CREW", "RESOLVE", "REOPEN"}
    if action not in valid_actions:
        return jsonify({"ok": False, "error": f"Invalid action '{action}'"}), 400

    existing = db.get_ticket(ticket_id)
    if existing is None:
        return jsonify({"ok": False, "error": f"Ticket '{ticket_id}' not found"}), 404

    now_hm = datetime.now().strftime("%H:%M")
    updates: dict[str, Any] = {}
    human_note = ""

    if action == "DISPATCH_TANKER":
        needed = max(1, math.ceil(int(existing.get("households", 10)) / 25.0))
        assigned = max(int(existing.get("tankers_assigned", 0)), needed)
        updates = {
            "status": "Tanker Dispatched",
            "eta": "10-KL Tanker en route (~35 min)",
            "tankers_assigned": assigned,
        }
        human_note = f"Dispatched {assigned} water tanker(s) to {existing['ward_name']} ({existing['id']})."
    elif action == "SEND_CREW":
        updates = {
            "status": "Crew Dispatched",
            "eta": "Repair crew assigned (~45 min)",
        }
        human_note = f"Sent a repair crew to {existing['ward_name']} ({existing['id']})."
    elif action == "RESOLVE":
        updates = {
            "status": "Resolved",
            "eta": f"Resolved at {now_hm}",
        }
        human_note = f"Marked {existing['id']} ({existing['ward_name']}) as resolved."
    elif action == "REOPEN":
        updates = {
            "status": "Pending Review",
            "eta": "Reopened for review",
            "tankers_assigned": 0,
        }
        human_note = f"Reopened {existing['id']} for municipal review."

    updated = db.update_ticket(ticket_id, updates)
    db.add_log("DISPATCH", f"{existing['id']} -> {updates['status']}", human_note)

    tickets = db.list_tickets()
    dispatched_tankers = sum(int(t.get("tankers_assigned", 0)) for t in tickets)
    return jsonify({
        "ok": True,
        "backend": db.backend,
        "ticket": updated,
        "tickets": tickets,
        "dispatched_tankers": dispatched_tankers,
    })


# ---------------------------------------------------------------------------
# Persistent Audit Logs API
# ---------------------------------------------------------------------------
@app.route("/api/logs", methods=["GET"])
def api_get_logs() -> Response:
    try:
        limit = int(request.args.get("limit", 40))
    except (TypeError, ValueError):
        limit = 40
    return jsonify({"ok": True, "backend": db.backend, "logs": db.list_logs(limit=limit)})


@app.route("/api/logs", methods=["POST"])
def api_create_log() -> tuple[Response, int]:
    payload = request.get_json(silent=True) or {}
    tag = str(payload.get("tag", "SYS")).strip() or "SYS"
    message = str(payload.get("message", "")).strip()
    human = str(payload.get("human", "")).strip() or message
    if not message:
        return jsonify({"ok": False, "error": "Missing log message"}), 400
    entry = db.add_log(tag, message, human)
    return jsonify({"ok": True, "entry": entry}), 201


@app.route("/api/logs", methods=["DELETE"])
def api_clear_logs() -> Response:
    db.clear_logs()
    return jsonify({"ok": True})


# ---------------------------------------------------------------------------
# Persistent System State API
# ---------------------------------------------------------------------------
@app.route("/api/state", methods=["GET"])
def api_get_state() -> Response:
    return jsonify({"ok": True, "backend": db.backend, "state": db.get_state()})


@app.route("/api/state", methods=["POST"])
def api_save_state() -> Response:
    payload = request.get_json(silent=True) or {}
    if not isinstance(payload, dict):
        return jsonify({"ok": False, "error": "Invalid JSON object"}), 400
    saved = db.save_state(payload)
    return jsonify({"ok": True, "backend": db.backend, "state": saved})


# ---------------------------------------------------------------------------
# CSV Shift Report Export Endpoint (Reads Live Tickets from DB)
# ---------------------------------------------------------------------------
@app.route("/api/export-report")
def api_export_report() -> Response:
    saved_state = db.get_state()
    regime_key = str(request.args.get("regime", saved_state.get("regime", "normal"))).strip().lower()
    if regime_key not in INFLOW_REGIMES:
        regime_key = "normal"
    regime_label, regime_factor = INFLOW_REGIMES[regime_key]

    prv_head = _float_arg("prv", float(saved_state.get("prvHeadM", 18.0)), 12.0, 35.0)
    metering_pct = _float_arg("metering", float(saved_state.get("meteringPct", 35.46)), 35.0, 100.0)
    alc_pct = _float_arg("alc", float(saved_state.get("alcPct", 20.0)), 0.0, 100.0)
    continuity = str(request.args.get("continuity", saved_state.get("continuity", "intermittent"))).strip().lower()
    optimized = str(request.args.get("optimized", "1" if saved_state.get("optimized", True) else "0")).strip() in ("1", "true", "yes")
    burst_dma5 = str(request.args.get("burst", "1" if saved_state.get("burstDma5", False) else "0")).strip() in ("1", "true", "yes")

    siv_kld = round(WTP_DESIGN_MLD * 1000.0 * regime_factor, 1)
    uarl_kld = (18.0 * NETWORK_LEN_KM + 0.8 * ACTIVE_CONNECTIONS + 25.0 * AVG_SERVICE_CONN_LEN_KM) * prv_head / 1000.0
    base_carl = siv_kld * 0.30 * 0.70
    prv_rel = (prv_head / 18.0) ** 1.2
    alc_factor = _clamp(1.0 - ((alc_pct - 20.0) / 100.0) * 0.42, 0.45, 1.15)
    real_loss_kld = _clamp(base_carl * prv_rel * alc_factor, 25.0, siv_kld * 0.55)
    if burst_dma5:
        real_loss_kld += 185.0

    base_app = siv_kld * 0.30 * 0.30
    meter_factor = _clamp(1.0 - ((metering_pct - 35.46) / 64.54) * 0.46, 0.45, 1.08)
    apparent_loss_kld = _clamp(base_app * meter_factor, 15.0, siv_kld * 0.25)

    nrw_total_kld = min(siv_kld * 0.68, real_loss_kld + apparent_loss_kld)
    nrw_pct = (nrw_total_kld / max(1.0, siv_kld)) * 100.0
    ili = real_loss_kld / max(uarl_kld, 0.001)
    l_conn_day = (real_loss_kld * 1000.0) / ACTIVE_CONNECTIONS
    annual_loss_inr_lakhs = nrw_total_kld * MIDC_BULK_RATE_INR_KL * 365.0 / 100000.0

    rwrm_q = 0.050
    rwrm_v = rwrm_q / (math.pi * (RWRM_DIAMETER_M ** 2) / 4.0)
    rwrm_hf = 10.67 * RWRM_LENGTH_M * (rwrm_q ** 1.852) / ((RWRM_C ** 1.852) * (RWRM_DIAMETER_M ** 4.8704))

    srs = [d["opt_sr"] if optimized else d["unopt_sr"] for d in DMAS]
    asr, adev, uc = _compute_uc(srs)

    now = datetime.now()
    buf = io.StringIO()
    w = csv.writer(buf)

    w.writerow(["BUTIBORI NAGAR PARISHAD — SMART WATER CIVIC REPORT"])
    w.writerow(["Generated_At", now.isoformat(timespec="seconds")])
    w.writerow(["Database_Backend", db.backend])
    w.writerow(["Supply_Scenario", regime_label])
    w.writerow(["Supply_Schedule_Mode", "24x7 Continuous" if continuity == "24x7" else "Scheduled Intermittent (2-4 Day)"])
    w.writerow(["Night_Pressure_Target_m", f"{prv_head:.1f}"])
    w.writerow(["Metered_Homes_Pct", f"{metering_pct:.2f}"])
    w.writerow(["Leak_Repair_Effort_Pct", f"{alc_pct:.1f}"])
    w.writerow(["Fair_Staggered_Sharing", "ENABLED" if optimized else "DISABLED"])
    w.writerow([])

    w.writerow(["WATER_SUPPLY_AND_LEAK_SUMMARY"])
    w.writerow(["Metric", "Value", "Unit", "Plain-English Note"])
    w.writerow(["Total Water Pumped Today (SIV)", f"{siv_kld:.1f}", "KLD", f"Plant design {WTP_DESIGN_MLD:.2f} MLD"])
    w.writerow(["Minimum Unavoidable Leak (UARL)", f"{uarl_kld:.2f}", "KLD", "Expected baseline seepage"])
    w.writerow(["Water Lost to Leaks & Theft (NRW)", f"{nrw_pct:.1f}", "%", "Target: 15% or lower"])
    w.writerow(["Pipe Burst / Seepage Loss (CARL)", f"{real_loss_kld:.1f}", "KLD", "Physical pipe losses"])
    w.writerow(["Pipe Health Score (ILI)", f"{ili:.2f}", "score", "Lower is better (<4 good)"])
    w.writerow(["Water Lost per Connection", f"{l_conn_day:.1f}", "L/conn/day", "2,820 active connections"])
    w.writerow(["Money Lost per Year (@ Rs 11/kL)", f"{annual_loss_inr_lakhs:.2f}", "Rs Lakhs/yr", "Valued at MIDC bulk rate"])
    w.writerow(["Rising Main Flow Speed", f"{rwrm_v:.2f}", "m/s", "3.44 km DI pipe to WTP"])
    w.writerow(["Rising Main Pressure Loss", f"{rwrm_hf:.2f}", "m", "Hazen-Williams friction"])
    w.writerow(["Fair Water Sharing Score (UC)", f"{uc:.3f}", "0-1 index", f"ASR={asr:.3f}, ADEV={adev:.4f}"])
    w.writerow([])

    w.writerow(["WARD_ALLOCATION_AND_TANKERS"])
    w.writerow(["Zone_ID", "Ward_Name", "Priority", "Share_Ratio", "Supplied_KLD", "Liters_Per_Person_Day", "Tanker_Trips_10KL"])
    for d, sr in zip(DMAS, srs):
        scaled_sr = round(min(1.0, sr * regime_factor), 3)
        alloc_kld = round(d["base_kld"] * scaled_sr, 1)
        lpcd = round((alloc_kld * 1000.0) / max(1, d["pop"]), 1)
        shortfall = round(max(0.0, d["base_kld"] - alloc_kld), 1)
        tanker_norm_kld = (d["households"] * 200.0) / 1000.0
        tanker_kld = max(0.0, min(shortfall, tanker_norm_kld)) if d["tanker_zone"] else 0.0
        trips = int(math.ceil(tanker_kld / 10.0)) if d["tanker_zone"] and tanker_kld > 0 else 0
        w.writerow([d["id"], d["name"], d["priority"], f"{scaled_sr:.3f}", f"{alloc_kld:.1f}", f"{lpcd:.1f}", trips])

    w.writerow([])
    w.writerow(["SAVED_CITIZEN_TICKETS"])
    w.writerow(["Ticket_ID", "Ward", "Issue_Type", "Households", "Urgency", "Status", "Tankers_Assigned", "Location", "Updated_At"])
    for t in db.list_tickets():
        w.writerow([
            t["id"], t["ward_name"], t["issue_type"], t["households"],
            t["urgency"], t["status"], t["tankers_assigned"], t["location"], t.get("updated_at", ""),
        ])

    filename = f"butibori_water_report_{now.strftime('%Y%m%d_%H%M%S')}.csv"
    return Response(
        buf.getvalue(),
        mimetype="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


if __name__ == "__main__":
    print(f"[DB] Active backend: {db.backend} — {db.status_note}")
    app.run(host="127.0.0.1", port=5000, debug=False)
