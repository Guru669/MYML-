# core/reports/pdf_generator.py
try:
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False

import os

REPORTS_DIR = "storage/reports"

def generate_report(project_name: str, metrics: dict, filename: str):
    os.makedirs(REPORTS_DIR, exist_ok=True)
    output_path = os.path.join(REPORTS_DIR, filename)
    if not HAS_REPORTLAB:
        # Fallback to text file when reportlab is unavailable
        txt_path = output_path.replace(".pdf", ".txt")
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(f"MyML Studio Report — {project_name}\n\n")
            for key, value in metrics.items():
                f.write(f"{key}: {value}\n")
        return txt_path

    c = canvas.Canvas(output_path, pagesize=letter)
    c.drawString(50, 750, f"MyML Studio Report — {project_name}")
    y = 700
    for key, value in metrics.items():
        if y < 50:
            c.showPage()
            y = 750
        c.drawString(50, y, f"{key}: {value}")
        y -= 20
    c.save()
    return output_path
