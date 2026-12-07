# core/reports/pdf_generator.py
import os
import time

try:
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False

REPORTS_DIR = "storage/reports"

def generate_report(project_name: str, metrics: dict, filename: str):
    os.makedirs(REPORTS_DIR, exist_ok=True)
    output_path = os.path.join(REPORTS_DIR, filename)

    if not HAS_REPORTLAB:
        # Fallback to text file when reportlab is unavailable
        txt_path = output_path.replace(".pdf", ".txt")
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(f"=== MyML Studio Executive Report ===\n")
            f.write(f"Project Name: {project_name}\n")
            f.write(f"Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}\n\n")
            f.write("--- Metrics & Summary ---\n")
            if isinstance(metrics, dict):
                for key, value in metrics.items():
                    f.write(f"{key}: {value}\n")
        return txt_path

    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#64748b'),
        spaceAfter=15
    )
    section_style = ParagraphStyle(
        'DocSection',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#2563eb'),
        spaceBefore=12,
        spaceAfter=8
    )
    normal_style = ParagraphStyle(
        'DocNormal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#334155'),
        spaceBefore=4,
        spaceAfter=4
    )

    story = []

    # Title & Header
    story.append(Paragraph("MyML Studio — Executive Report", title_style))
    story.append(Paragraph(f"Project: <b>{project_name}</b> | Generated: {time.strftime('%Y-%m-%d %H:%M:%S')}", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#cbd5e1'), spaceAfter=15))

    # Metrics Summary Section
    story.append(Paragraph("Performance Metrics & Evaluation", section_style))

    table_data = [["Metric", "Value"]]

    if isinstance(metrics, dict):
        for k, v in metrics.items():
            if k in ['audit', 'roc_curve', 'confusion_matrix', 'feature_importance']:
                continue
            val_str = f"{v:.4f}" if isinstance(v, float) else str(v)
            table_data.append([str(k).replace('_', ' ').title(), val_str])

    if len(table_data) > 1:
        t = Table(table_data, colWidths=[250, 250])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#2563eb')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,0), 10),
            ('BOTTOMPADDING', (0,0), (-1,0), 8),
            ('TOPPADDING', (0,0), (-1,0), 8),
            ('BACKGROUND', (0,1), (-1,-1), colors.HexColor('#f8fafc')),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
            ('FONTNAME', (0,1), (-1,-1), 'Helvetica'),
            ('FONTSIZE', (0,1), (-1,-1), 9),
            ('TOPPADDING', (0,1), (-1,-1), 6),
            ('BOTTOMPADDING', (0,1), (-1,-1), 6),
        ]))
        story.append(t)

    # Audit section if present
    if isinstance(metrics, dict) and 'audit' in metrics and isinstance(metrics['audit'], dict):
        audit = metrics['audit']
        story.append(Paragraph("AI Reliability & Integrity Audit", section_style))
        story.append(Paragraph(f"Health Score: <b>{audit.get('health_score', 'N/A')}/100</b> | Status: <b>{str(audit.get('status', 'N/A')).upper()}</b>", normal_style))

        findings = audit.get('findings', [])
        if findings:
            story.append(Spacer(1, 6))
            audit_table = [["Category", "Severity", "Finding", "Details"]]
            for f in findings:
                audit_table.append([
                    str(f.get('category', '')),
                    str(f.get('severity', '')).upper(),
                    str(f.get('message', '')),
                    str(f.get('details', ''))
                ])
            at = Table(audit_table, colWidths=[100, 70, 180, 150])
            at.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
                ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,0), 9),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
                ('FONTSIZE', (0,1), (-1,-1), 8),
            ]))
            story.append(at)

    story.append(Spacer(1, 20))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor('#cbd5e1'), spaceAfter=10))
    story.append(Paragraph("End of Report — Generated automatically by MyML Studio AI Engine", ParagraphStyle('Footer', parent=normal_style, fontSize=8, textColor=colors.HexColor('#94a3b8'), alignment=1)))

    doc.build(story)
    return output_path
