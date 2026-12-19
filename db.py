"""
Database Persistence Layer for Butibori Smart Water Platform.

Primary Backend : MongoDB Atlas (when MONGODB_URI is set & pymongo is installed)
Local Fallback  : SQLite file (`butibori_water.db`) — zero extra installs, persists across restarts

Collections / Tables:
  - tickets       : Citizen leak reports, no-water complaints, tanker requests, statuses
  - audit_logs    : Human-readable & technical operator timeline
  - system_state  : Saved supply scenario, optimizer, sliders, valve overrides
  - counters      : Sequential ticket IDs (BNP-1041, BNP-1042, BNP-1043, ...)
"""

from __future__ import annotations

import json
import os
import sqlite3
import threading
from datetime import datetime
from pathlib import Path
from typing import Any

# Optionally load .env if python-dotenv is installed, else minimal safe parser
_BASE_DIR = Path(__file__).resolve().parent
_ENV_FILE = _BASE_DIR / ".env"


def _load_dotenv_safe() -> None:
    try:
        from dotenv import load_dotenv  # type: ignore
        load_dotenv(_ENV_FILE, override=False)
        return
    except Exception:
        pass
    if not _ENV_FILE.exists():
        return
    try:
        for line in _ENV_FILE.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            k, v = stripped.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v
    except Exception:
        pass


_load_dotenv_safe()

MONGODB_URI = os.environ.get("MONGODB_URI", "").strip()
MONGODB_DB_NAME = os.environ.get("MONGODB_DB_NAME", "butibori_water").strip() or "butibori_water"
SQLITE_PATH = _BASE_DIR / os.environ.get("SQLITE_DB_FILE", "butibori_water.db")

DEFAULT_TICKETS: list[dict[str, Any]] = [
    {
        "id": "BNP-1041",
        "kind": "tanker",
        "ward_id": "DMA-6",
        "ward_name": "Ward 4 Outer Settlements",
        "issue_type": "Emergency Tanker Request",
        "households": 35,
        "urgency": "High",
        "location": "Near ZP Primary School Lane, Ward 4",
        "citizen_note": "No tap connection in this lane; households waiting since yesterday morning.",
        "status": "Pending Review",
        "eta": "Est. 45–60 mins after approval",
        "tankers_assigned": 0,
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
    },
    {
        "id": "BNP-1042",
        "kind": "complaint",
        "ward_id": "DMA-5",
        "ward_name": "Ward 8 Choti Bori",
        "issue_type": "Low Pressure",
        "households": 18,
        "urgency": "Medium",
        "location": "Behind Hanuman Temple, Choti Bori",
        "citizen_note": "Water flow became very weak today morning; suspect underground pipe leak near culvert.",
        "status": "Pending Review",
        "eta": "Under municipal inspection",
        "tankers_assigned": 0,
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
    },
]

DEFAULT_LOGS: list[dict[str, Any]] = [
    {
        "time": datetime.now().strftime("%H:%M:%S"),
        "iso": datetime.now().isoformat(timespec="seconds"),
        "tag": "SYS",
        "human": "Live water status started for Mohgaon & Butibori.",
        "message": "Butibori Digital Twin initialized — Mohgaon home [20.9596, 79.0173]",
    },
    {
        "time": datetime.now().strftime("%H:%M:%S"),
        "iso": datetime.now().isoformat(timespec="seconds"),
        "tag": "IWA",
        "human": "Morning leak check completed across 55 km of town pipes.",
        "message": "Baseline UARL calibrated: 63.50 KLD (Lm=55 km, Nc=2,820, P=18 m)",
    },
]

DEFAULT_STATE: dict[str, Any] = {
    "regime": "normal",
    "optimized": True,
    "prvHeadM": 18.0,
    "favadN1": 1.2,
    "hwC": 130,
    "meteringPct": 35.46,
    "alcPct": 20.0,
    "unauthRecoveryPct": 15.0,
    "continuity": "intermittent",
    "dayType": "weekday",
    "hour": 7,
    "burstDma5": False,
    "augWadgaon": True,
    "augRwh": True,
    "augStpReuse": True,
    "augNrw15": True,
    "valveOverrides": {
        "DMA-1": "AUTO",
        "DMA-2": "AUTO",
        "DMA-3": "AUTO",
        "DMA-4": "AUTO",
        "DMA-5": "AUTO",
        "DMA-6": "AUTO",
    },
}


class WaterDatabase:
    """Unified persistence adapter: MongoDB Atlas first, SQLite local fallback."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.backend: str = "sqlite"
        self.status_note: str = "Local SQLite database active (add MONGODB_URI in .env for MongoDB Atlas)"
        self.mongo_client = None
        self.mongo_db = None

        if MONGODB_URI:
            self._try_connect_mongo()

        if self.backend == "sqlite":
            self._init_sqlite()

    def _try_connect_mongo(self) -> None:
        try:
            from pymongo import MongoClient, ReturnDocument  # type: ignore
            client = MongoClient(
                MONGODB_URI,
                serverSelectionTimeoutMS=4000,
                connectTimeoutMS=4000,
            )
            client.admin.command("ping")
            db = client[MONGODB_DB_NAME]
            self.mongo_client = client
            self.mongo_db = db
            self._return_after = ReturnDocument.AFTER
            self.backend = "mongodb_atlas"
            self.status_note = f"Connected to MongoDB Atlas ({MONGODB_DB_NAME})"
            self._seed_mongo()
        except ImportError:
            self.status_note = "MONGODB_URI set, but pymongo not installed (run: pip install -r requirements.txt). Using SQLite fallback."
        except Exception as exc:
            self.status_note = f"MongoDB Atlas unreachable ({type(exc).__name__}). Using SQLite fallback."

    def _seed_mongo(self) -> None:
        assert self.mongo_db is not None
        if self.mongo_db.counters.count_documents({"_id": "ticket_seq"}) == 0:
            self.mongo_db.counters.insert_one({"_id": "ticket_seq", "seq": 1042})
        if self.mongo_db.tickets.count_documents({}) == 0:
            for t in DEFAULT_TICKETS:
                doc = dict(t)
                doc["_id"] = doc["id"]
                self.mongo_db.tickets.insert_one(doc)
        if self.mongo_db.audit_logs.count_documents({}) == 0:
            for row in reversed(DEFAULT_LOGS):
                self.mongo_db.audit_logs.insert_one(dict(row))
        if self.mongo_db.system_state.count_documents({"_id": "current"}) == 0:
            self.mongo_db.system_state.insert_one({"_id": "current", "state": dict(DEFAULT_STATE), "updated_at": datetime.now().isoformat(timespec="seconds")})

    # ------------------------------------------------------------------
    # SQLite Setup
    # ------------------------------------------------------------------
    def _sqlite_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(SQLITE_PATH), timeout=10.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_sqlite(self) -> None:
        with self._sqlite_conn() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS counters (
                    name TEXT PRIMARY KEY,
                    seq INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS tickets (
                    id TEXT PRIMARY KEY,
                    kind TEXT NOT NULL,
                    ward_id TEXT NOT NULL,
                    ward_name TEXT NOT NULL,
                    issue_type TEXT NOT NULL,
                    households INTEGER NOT NULL DEFAULT 10,
                    urgency TEXT NOT NULL DEFAULT 'Medium',
                    location TEXT NOT NULL,
                    citizen_note TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'Pending Review',
                    eta TEXT NOT NULL,
                    tankers_assigned INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    sort_order INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS audit_logs (
                    seq_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    time TEXT NOT NULL,
                    iso TEXT NOT NULL,
                    tag TEXT NOT NULL,
                    human TEXT NOT NULL,
                    message TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS system_state (
                    key TEXT PRIMARY KEY,
                    json_value TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
                """
            )
            cur = conn.execute("SELECT seq FROM counters WHERE name='ticket_seq'").fetchone()
            if cur is None:
                conn.execute("INSERT INTO counters (name, seq) VALUES ('ticket_seq', 1042)")
            t_count = conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
            if t_count == 0:
                for idx, t in enumerate(DEFAULT_TICKETS):
                    conn.execute(
                        """
                        INSERT INTO tickets (id, kind, ward_id, ward_name, issue_type, households, urgency,
                                             location, citizen_note, status, eta, tankers_assigned,
                                             created_at, updated_at, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            t["id"], t["kind"], t["ward_id"], t["ward_name"], t["issue_type"],
                            t["households"], t["urgency"], t["location"], t["citizen_note"],
                            t["status"], t["eta"], t["tankers_assigned"],
                            t["created_at"], t["updated_at"], 100 - idx,
                        ),
                    )
            l_count = conn.execute("SELECT COUNT(*) FROM audit_logs").fetchone()[0]
            if l_count == 0:
                for row in reversed(DEFAULT_LOGS):
                    conn.execute(
                        "INSERT INTO audit_logs (time, iso, tag, human, message) VALUES (?, ?, ?, ?, ?)",
                        (row["time"], row["iso"], row["tag"], row["human"], row["message"]),
                    )
            s_row = conn.execute("SELECT json_value FROM system_state WHERE key='current'").fetchone()
            if s_row is None:
                conn.execute(
                    "INSERT INTO system_state (key, json_value, updated_at) VALUES ('current', ?, ?)",
                    (json.dumps(DEFAULT_STATE), datetime.now().isoformat(timespec="seconds")),
                )

    # ------------------------------------------------------------------
    # Status / Diagnostics
    # ------------------------------------------------------------------
    def get_db_status(self) -> dict[str, Any]:
        tickets = self.list_tickets()
        logs = self.list_logs(limit=100)
        return {
            "backend": self.backend,
            "connected": True,
            "is_cloud": self.backend == "mongodb_atlas",
            "database_name": MONGODB_DB_NAME if self.backend == "mongodb_atlas" else SQLITE_PATH.name,
            "note": self.status_note,
            "collections": ["tickets", "audit_logs", "system_state", "counters"],
            "ticket_count": len(tickets),
            "log_count": len(logs),
        }

    # ------------------------------------------------------------------
    # Tickets CRUD
    # ------------------------------------------------------------------
    def _next_ticket_id(self) -> tuple[str, int]:
        if self.backend == "mongodb_atlas" and self.mongo_db is not None:
            doc = self.mongo_db.counters.find_one_and_update(
                {"_id": "ticket_seq"},
                {"$inc": {"seq": 1}},
                upsert=True,
                return_document=self._return_after,
            )
            seq = int(doc["seq"])
            return f"BNP-{seq}", seq

        with self._sqlite_conn() as conn:
            conn.execute("UPDATE counters SET seq = seq + 1 WHERE name = 'ticket_seq'")
            seq = int(conn.execute("SELECT seq FROM counters WHERE name = 'ticket_seq'").fetchone()[0])
            return f"BNP-{seq}", seq

    def list_tickets(self) -> list[dict[str, Any]]:
        if self.backend == "mongodb_atlas" and self.mongo_db is not None:
            docs = list(self.mongo_db.tickets.find({}, {"_id": 0}).sort("sort_order", -1))
            return docs

        with self._sqlite_conn() as conn:
            rows = conn.execute(
                """
                SELECT id, kind, ward_id, ward_name, issue_type, households, urgency,
                       location, citizen_note, status, eta, tankers_assigned,
                       created_at, updated_at
                FROM tickets
                ORDER BY sort_order DESC, id DESC
                """
            ).fetchall()
            return [dict(r) for r in rows]

    def create_ticket(self, ticket_fields: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            tid, seq = self._next_ticket_id()
            now_str = datetime.now().strftime("%Y-%m-%d %H:%M")
            ticket = {
                "id": tid,
                "kind": ticket_fields["kind"],
                "ward_id": ticket_fields["ward_id"],
                "ward_name": ticket_fields["ward_name"],
                "issue_type": ticket_fields["issue_type"],
                "households": int(ticket_fields["households"]),
                "urgency": ticket_fields["urgency"],
                "location": ticket_fields["location"],
                "citizen_note": ticket_fields["citizen_note"],
                "status": "Pending Review",
                "eta": ticket_fields["eta"],
                "tankers_assigned": 0,
                "created_at": now_str,
                "updated_at": now_str,
            }

            if self.backend == "mongodb_atlas" and self.mongo_db is not None:
                doc = dict(ticket)
                doc["_id"] = tid
                doc["sort_order"] = seq
                self.mongo_db.tickets.insert_one(doc)
            else:
                with self._sqlite_conn() as conn:
                    conn.execute(
                        """
                        INSERT INTO tickets (id, kind, ward_id, ward_name, issue_type, households, urgency,
                                             location, citizen_note, status, eta, tankers_assigned,
                                             created_at, updated_at, sort_order)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            ticket["id"], ticket["kind"], ticket["ward_id"], ticket["ward_name"],
                            ticket["issue_type"], ticket["households"], ticket["urgency"],
                            ticket["location"], ticket["citizen_note"], ticket["status"],
                            ticket["eta"], ticket["tankers_assigned"],
                            ticket["created_at"], ticket["updated_at"], seq,
                        ),
                    )
            return ticket

    def get_ticket(self, ticket_id: str) -> dict[str, Any] | None:
        tid = ticket_id.strip().upper()
        if self.backend == "mongodb_atlas" and self.mongo_db is not None:
            doc = self.mongo_db.tickets.find_one({"_id": tid}, {"_id": 0, "sort_order": 0})
            return doc

        with self._sqlite_conn() as conn:
            row = conn.execute(
                """
                SELECT id, kind, ward_id, ward_name, issue_type, households, urgency,
                       location, citizen_note, status, eta, tankers_assigned,
                       created_at, updated_at
                FROM tickets WHERE id = ?
                """,
                (tid,),
            ).fetchone()
            return dict(row) if row else None

    def update_ticket(self, ticket_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        tid = ticket_id.strip().upper()
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M")
        updates = dict(updates)
        updates["updated_at"] = now_str

        with self._lock:
            if self.backend == "mongodb_atlas" and self.mongo_db is not None:
                doc = self.mongo_db.tickets.find_one_and_update(
                    {"_id": tid},
                    {"$set": updates},
                    projection={"_id": 0, "sort_order": 0},
                    return_document=self._return_after,
                )
                return doc

            with self._sqlite_conn() as conn:
                existing = conn.execute("SELECT id FROM tickets WHERE id = ?", (tid,)).fetchone()
                if not existing:
                    return None
                set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
                params = list(updates.values()) + [tid]
                conn.execute(f"UPDATE tickets SET {set_clause} WHERE id = ?", params)
                row = conn.execute(
                    """
                    SELECT id, kind, ward_id, ward_name, issue_type, households, urgency,
                           location, citizen_note, status, eta, tankers_assigned,
                           created_at, updated_at
                    FROM tickets WHERE id = ?
                    """,
                    (tid,),
                ).fetchone()
                return dict(row) if row else None

    # ------------------------------------------------------------------
    # Audit Logs
    # ------------------------------------------------------------------
    def add_log(self, tag: str, message: str, human: str | None = None) -> dict[str, Any]:
        now = datetime.now()
        entry = {
            "time": now.strftime("%H:%M:%S"),
            "iso": now.isoformat(timespec="seconds"),
            "tag": str(tag)[:24],
            "human": str(human or message)[:280],
            "message": str(message)[:280],
        }
        with self._lock:
            if self.backend == "mongodb_atlas" and self.mongo_db is not None:
                self.mongo_db.audit_logs.insert_one(dict(entry))
            else:
                with self._sqlite_conn() as conn:
                    conn.execute(
                        "INSERT INTO audit_logs (time, iso, tag, human, message) VALUES (?, ?, ?, ?, ?)",
                        (entry["time"], entry["iso"], entry["tag"], entry["human"], entry["message"]),
                    )
        return entry

    def list_logs(self, limit: int = 50) -> list[dict[str, Any]]:
        lim = max(1, min(200, int(limit)))
        if self.backend == "mongodb_atlas" and self.mongo_db is not None:
            return list(self.mongo_db.audit_logs.find({}, {"_id": 0}).sort("iso", -1).limit(lim))

        with self._sqlite_conn() as conn:
            rows = conn.execute(
                "SELECT time, iso, tag, human, message FROM audit_logs ORDER BY seq_id DESC LIMIT ?",
                (lim,),
            ).fetchall()
            return [dict(r) for r in rows]

    def clear_logs(self) -> None:
        with self._lock:
            if self.backend == "mongodb_atlas" and self.mongo_db is not None:
                self.mongo_db.audit_logs.delete_many({})
            else:
                with self._sqlite_conn() as conn:
                    conn.execute("DELETE FROM audit_logs")

    # ------------------------------------------------------------------
    # Saved System State (Supply Scenario, Optimizer, Valves, Sliders)
    # ------------------------------------------------------------------
    def get_state(self) -> dict[str, Any]:
        if self.backend == "mongodb_atlas" and self.mongo_db is not None:
            doc = self.mongo_db.system_state.find_one({"_id": "current"})
            if doc and isinstance(doc.get("state"), dict):
                merged = dict(DEFAULT_STATE)
                merged.update(doc["state"])
                return merged
            return dict(DEFAULT_STATE)

        with self._sqlite_conn() as conn:
            row = conn.execute("SELECT json_value FROM system_state WHERE key = 'current'").fetchone()
            if row:
                try:
                    data = json.loads(row[0])
                    merged = dict(DEFAULT_STATE)
                    merged.update(data)
                    return merged
                except Exception:
                    pass
            return dict(DEFAULT_STATE)

    def save_state(self, patch: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            current = self.get_state()
            for k, v in patch.items():
                if k in DEFAULT_STATE:
                    if k == "valveOverrides" and isinstance(v, dict):
                        ov = dict(current.get("valveOverrides", {}))
                        ov.update(v)
                        current["valveOverrides"] = ov
                    else:
                        current[k] = v

            now_iso = datetime.now().isoformat(timespec="seconds")
            if self.backend == "mongodb_atlas" and self.mongo_db is not None:
                self.mongo_db.system_state.update_one(
                    {"_id": "current"},
                    {"$set": {"state": current, "updated_at": now_iso}},
                    upsert=True,
                )
            else:
                with self._sqlite_conn() as conn:
                    conn.execute(
                        """
                        INSERT INTO system_state (key, json_value, updated_at)
                        VALUES ('current', ?, ?)
                        ON CONFLICT(key) DO UPDATE SET json_value = excluded.json_value, updated_at = excluded.updated_at
                        """,
                        (json.dumps(current), now_iso),
                    )
            return current


# Singleton database instance
db = WaterDatabase()
