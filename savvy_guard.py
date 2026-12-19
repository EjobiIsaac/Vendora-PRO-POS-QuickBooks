import sys
import traceback
import datetime
from pathlib import Path
import tkinter as tk
from tkinter import messagebox

def install_crash_guard(product_name="SavvySoft App", root=None):
    log_dir = Path.home() / "SavvySoft_Logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / f"{product_name.replace(' ', '_')}_errors.log"

    def handle_exception(exc_type, exc_value, exc_tb):
        if issubclass(exc_type, KeyboardInterrupt):
            sys.__excepthook__(exc_type, exc_value, exc_tb)
            return
        ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        details = "".join(traceback.format_exception(exc_type, exc_value, exc_tb))
        try:
            with open(log_file, "a", encoding="utf-8") as f:
                f.write(f"\n{'='*50}\n[{ts}] {product_name}\n{details}")
        except Exception:
            pass
        try:
            if root is None:
                r = tk.Tk()
                r.withdraw()
            messagebox.showerror(
                f"{product_name} — Safe Error Catch",
                f"An unexpected issue was safely caught and logged.\n\n"
                f"Details: {exc_value}\n\n"
                f"Log saved to:\n{log_file}\n\n"
                f"Savvy Soft Support: 0770 960 837 / 0702 788 215",
            )
            if root is None:
                r.destroy()
        except Exception:
            pass

    sys.excepthook = handle_exception
    if root is not None:
        root.report_callback_exception = handle_exception
        
