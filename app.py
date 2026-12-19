import os
import sys
import json
import sqlite3
import datetime
import shutil
from pathlib import Path
import webview

from savvy_guard import install_crash_guard
from savvy_license import (
    APP_DATA_DIR,
    PRODUCT_CODE,
    get_machine_id,
    check_license,
    activate_key,
)

APP_NAME = "Vendora PRO"
COMPANY = "Savvy Soft Technologies"
PHONES = "0770960837 / 0702788215"

install_crash_guard(product_name=APP_NAME)

APP_DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_FILE = APP_DATA_DIR / "vendora.db"
BACKUP_DIR = APP_DATA_DIR / "backups"
BACKUP_DIR.mkdir(parents=True, exist_ok=True)


def resource_path(relative_path):
    base_path = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_path, relative_path)


def migrate_legacy_db():
    legacy_db = Path.home() / ".VendoraPRO" / "vendora.db"
    if legacy_db.exists() and not DB_FILE.exists():
        try:
            shutil.copy2(legacy_db, DB_FILE)
        except Exception:
            pass


def auto_daily_backup():
    if not DB_FILE.exists():
        return
    try:
        today = datetime.date.today().isoformat()
        target = BACKUP_DIR / f"vendora_auto_{today}.db"
        if not target.exists():
            shutil.copy2(DB_FILE, target)
        backups = sorted(BACKUP_DIR.glob("vendora_auto_*.db"))
        for old_file in backups[:-14]:
            old_file.unlink(missing_ok=True)
    except Exception:
        pass


def init_db():
    migrate_legacy_db()
    con = sqlite3.connect(DB_FILE)
    con.execute("CREATE TABLE IF NOT EXISTS kv_store(k TEXT PRIMARY KEY, v TEXT)")
    con.commit()
    con.close()
    auto_daily_backup()
# --- API ---
class Api:
    def get_status(self):
        info = check_license()
        status = info.get("status", "trial")
        return {
            "locked": status in ("expired", "tampered"),
            "licensed": status == "licensed",
            "status": status,
            "days_left": info.get("days_left", 0),
            "product": PRODUCT_CODE,
            "company": COMPANY,
            "phones": PHONES,
            "machine": info.get("machine_id") or get_machine_id(),
            "message": info.get("message", ""),
        }

    def activate(self, key):
        if activate_key(key):
            return {"ok": True}
        return {"ok": False, "msg": f"Invalid Key. Buy original from {COMPANY} ({PHONES})"}

    def get_machine_id(self):
        return get_machine_id()

    def load_all_data(self):
        con = sqlite3.connect(DB_FILE)
        rows = con.execute("SELECT k, v FROM kv_store").fetchall()
        con.close()
        return {k: v for k, v in rows}

    def set_item(self, key, value):
        to_save = value if isinstance(value, str) else json.dumps(value)
        con = sqlite3.connect(DB_FILE)
        con.execute("INSERT OR REPLACE INTO kv_store(k, v) VALUES (?, ?)", (str(key), to_save))
        con.commit()
        con.close()
        return True

    def remove_item(self, key):
        con = sqlite3.connect(DB_FILE)
        con.execute("DELETE FROM kv_store WHERE k = ?", (str(key),))
        con.commit()
        con.close()
        return True

    def clear_all_data(self):
        auto_daily_backup()
        con = sqlite3.connect(DB_FILE)
        con.execute("DELETE FROM kv_store")
        con.commit()
        con.close()
        return True

    def backup_database_file(self):
        if not webview.windows:
            return {"ok": False}
        stamp = datetime.date.today().isoformat()
        target = webview.windows[0].create_file_dialog(
            webview.SAVE_DIALOG,
            save_filename=f"VendoraPRO_FullBackup_{stamp}.db"
        )
        if target:
            dest = target[0] if isinstance(target, (list, tuple)) else target
            shutil.copy2(DB_FILE, dest)
            return {"ok": True, "path": dest}
        return {"ok": False}

if __name__ == "__main__":
    init_db()
    api = Api()
    st = api.get_status()
    start_page = "lock.html" if st["locked"] else "index.html"
    html = resource_path(start_page)
    win = webview.create_window(APP_NAME, url=html, js_api=api, width=1280, height=800)
    webview.start()
    
            

    
    

    
    
    
