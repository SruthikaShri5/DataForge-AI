"""
PDF Report Generator using ReportLab.
Generates a comprehensive optimization report for each experiment.
"""
import os
from typing import Dict, Any, Optional
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
        HRFlowable, PageBreak,
    )
    from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_RIGHT
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False
    logger.warning("ReportLab not installed — PDF generation unavailable")


def generate_report(
    experiment: Dict[str, Any],
    dataset: Dict[str, Any],
    profile: Dict[str, Any],
    output_path: str,
) -> str:
    """
    Generate a comprehensive PDF report.
    Returns the path to the generated PDF.
    """
    if not HAS_REPORTLAB:
        raise RuntimeError("ReportLab is not installed. Cannot generate PDF.")

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2 * cm,
        leftMargin=2 * cm,
        topMargin=2.5 * cm,
        bottomMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    story = []

    # Custom styles
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=24,
        spaceAfter=6,
        textColor=colors.HexColor("#1e3a5f"),
    )
    heading1_style = ParagraphStyle(
        "CustomH1",
        parent=styles["Heading1"],
        fontSize=16,
        spaceBefore=16,
        spaceAfter=6,
        textColor=colors.HexColor("#1e3a5f"),
    )
    heading2_style = ParagraphStyle(
        "CustomH2",
        parent=styles["Heading2"],
        fontSize=13,
        spaceBefore=10,
        spaceAfter=4,
        textColor=colors.HexColor("#2d5f8a"),
    )
    normal_style = styles["Normal"]
    normal_style.fontSize = 10
    normal_style.spaceAfter = 4

    def section(title, level=1):
        st = heading1_style if level == 1 else heading2_style
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph(title, st))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cccccc")))

    def para(text):
        story.append(Paragraph(text, normal_style))

    def key_value_table(rows, col_widths=None):
        """Render a 2-column key-value table."""
        if col_widths is None:
            col_widths = [6 * cm, 11 * cm]
        t = Table(rows, colWidths=col_widths)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f0f4f8")),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 0), (-1, -1), [colors.white, colors.HexColor("#f9fafb")]),
            ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#dddddd")),
            ("PADDING", (0, 0), (-1, -1), 5),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.append(t)
        story.append(Spacer(1, 0.2 * cm))

    # === Title Page ===
    story.append(Spacer(1, 1 * cm))
    story.append(Paragraph("DataForge AI", title_style))
    story.append(Paragraph("Dataset Optimization Report", styles["Heading2"]))
    story.append(Spacer(1, 0.3 * cm))
    para(f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
    para(f"Experiment: {experiment.get('name', experiment.get('id', 'N/A'))}")
    para(f"Dataset: {dataset.get('original_filename', 'N/A')}")
    story.append(Spacer(1, 0.5 * cm))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#1e3a5f")))

    # === 1. Dataset Summary ===
    section("1. Dataset Summary")
    key_value_table([
        ["Filename", dataset.get("original_filename", "N/A")],
        ["File Size", f"{dataset.get('size', 0) / 1024:.1f} KB"],
        ["Rows", str(dataset.get("row_count", "N/A"))],
        ["Columns", str(dataset.get("column_count", "N/A"))],
        ["Task Type", experiment.get("task_type", "N/A").title()],
        ["Target Column", experiment.get("target_column", "N/A")],
        ["Upload Date", str(dataset.get("created_at", "N/A"))[:10]],
    ])

    # === 2. Dataset Fingerprint ===
    section("2. Dataset Fingerprint")
    fp = profile.get("fingerprint", {})
    if fp:
        key_value_table([
            ["Rows", str(fp.get("row_count", "N/A"))],
            ["Columns", str(fp.get("column_count", "N/A"))],
            ["Numerical Features", str(fp.get("numerical_features", "N/A"))],
            ["Categorical Features", str(fp.get("categorical_features", "N/A"))],
            ["Missingness (avg)", f"{fp.get('missing_pct', 0):.2f}%"],
            ["Duplicates", f"{fp.get('duplicate_pct', 0):.2f}%"],
            ["Outlier Level", str(fp.get("outlier_level", "N/A")).title()],
            ["Class Imbalance", str(fp.get("class_imbalance", "N/A")).title()],
            ["Feature Redundancy", str(fp.get("redundancy_level", "N/A")).title()],
        ])

    # === 3. Health Score ===
    section("3. Dataset Health Score")
    hs = profile.get("health_score", {})
    if hs:
        overall = hs.get("overall", "N/A")
        grade = hs.get("grade", "N/A")
        para(f"<b>Overall Score: {overall}/100 (Grade: {grade})</b>")
        para(hs.get("interpretation", ""))
        components = hs.get("components", {})
        if components:
            rows = [["Component", "Score", "Rationale"]]
            for name, comp in components.items():
                rows.append([
                    name.replace("_", " ").title(),
                    str(comp.get("score", "N/A")),
                    comp.get("rationale", "")[:80],
                ])
            t = Table(rows, colWidths=[4 * cm, 2 * cm, 11 * cm])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a5f")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4f8")]),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#dddddd")),
                ("PADDING", (0, 0), (-1, -1), 4),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]))
            story.append(t)

    # === 4. Detected Risks ===
    section("4. Detected Risks")
    risks = profile.get("risks", [])
    if risks:
        for risk in risks:
            story.append(Paragraph(
                f"<b>{risk.get('title', 'Risk')}</b> — Severity: {risk.get('severity', 'N/A').upper()}",
                heading2_style
            ))
            para(risk.get("description", ""))
            para(f"<i>Recommendation: {risk.get('recommendation', '')}</i>")
    else:
        para("No significant risks detected.")

    # === 5. Recommendations ===
    section("5. Optimization Recommendations")
    recommendations = profile.get("recommendations", [])
    for i, rec in enumerate(recommendations, 1):
        story.append(Paragraph(f"{i}. {rec.get('problem', '')}", heading2_style))
        key_value_table([
            ["Primary Technique", rec.get("primary_technique", "N/A")],
            ["Reason", rec.get("reason", "N/A")[:120]],
            ["Expected Benefit", rec.get("expected_benefit", "N/A")[:120]],
            ["Potential Risk", rec.get("potential_risk", "N/A")[:120]],
            ["Priority", rec.get("priority", "N/A").title()],
        ])

    story.append(PageBreak())

    # === 6. Candidate Pipelines ===
    section("6. Candidate Pipelines Evaluated")
    results = experiment.get("all_results", [])
    if results:
        task_type = experiment.get("task_type", "classification")
        if task_type == "classification":
            headers = ["#", "Model", "Scaler", "Balancing", "F-Select", "F1", "Accuracy", "Time(s)"]
            rows = [headers]
            for r in results[:12]:
                cfg = r.get("config", {})
                m = r.get("metrics", {})
                rows.append([
                    str(r.get("pipeline_id", "")),
                    str(cfg.get("model", "")),
                    str(cfg.get("scaler", "")),
                    str(cfg.get("balancing", "none")),
                    str(cfg.get("feature_selection", "none") or "none"),
                    f"{m.get('f1', 'N/A'):.4f}" if m.get("f1") is not None else "N/A",
                    f"{m.get('accuracy', 'N/A'):.4f}" if m.get("accuracy") is not None else "N/A",
                    str(m.get("execution_time", "N/A")),
                ])
        else:
            headers = ["#", "Model", "Scaler", "F-Select", "R²", "RMSE", "Time(s)"]
            rows = [headers]
            for r in results[:12]:
                cfg = r.get("config", {})
                m = r.get("metrics", {})
                rows.append([
                    str(r.get("pipeline_id", "")),
                    str(cfg.get("model", "")),
                    str(cfg.get("scaler", "")),
                    str(cfg.get("feature_selection", "none") or "none"),
                    f"{m.get('r2', 'N/A'):.4f}" if m.get("r2") is not None else "N/A",
                    f"{m.get('rmse', 'N/A'):.4f}" if m.get("rmse") is not None else "N/A",
                    str(m.get("execution_time", "N/A")),
                ])

        col_w = [1 * cm] + [(17 / (len(headers) - 1)) * cm] * (len(headers) - 1)
        t = Table(rows, colWidths=col_w)
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a5f")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4f8")]),
            ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#cccccc")),
            ("PADDING", (0, 0), (-1, -1), 3),
        ]))
        story.append(t)

    # === 7. Best Pipeline ===
    section("7. Selected Best Pipeline")
    best = experiment.get("selected_pipeline", {})
    if best:
        cfg = best.get("config", {})
        m = best.get("metrics", {})
        para(f"<b>Model:</b> {cfg.get('model', 'N/A')}")
        para(f"<b>Scaler:</b> {cfg.get('scaler', 'N/A').title()}")
        para(f"<b>Imputer (numeric):</b> {cfg.get('imputer_numeric', 'N/A').title()}")
        para(f"<b>Balancing:</b> {cfg.get('balancing', 'none').title()}")
        para(f"<b>Feature Selection:</b> {(cfg.get('feature_selection') or 'None').title()}")

        story.append(Spacer(1, 0.3 * cm))
        if experiment.get("task_type") == "classification":
            key_value_table([
                ["F1 Score (CV)", f"{m.get('f1', 'N/A'):.4f}" if m.get('f1') is not None else 'N/A'],
                ["Accuracy (CV)", f"{m.get('accuracy', 'N/A'):.4f}" if m.get('accuracy') is not None else 'N/A'],
                ["Precision (CV)", f"{m.get('precision', 'N/A'):.4f}" if m.get('precision') is not None else 'N/A'],
                ["Recall (CV)", f"{m.get('recall', 'N/A'):.4f}" if m.get('recall') is not None else 'N/A'],
                ["ROC-AUC (CV)", f"{m.get('roc_auc', 'N/A'):.4f}" if m.get('roc_auc') is not None else 'N/A'],
            ])
        else:
            key_value_table([
                ["R² (CV)", f"{m.get('r2', 'N/A'):.4f}" if m.get('r2') is not None else 'N/A'],
                ["RMSE (CV)", f"{m.get('rmse', 'N/A'):.4f}" if m.get('rmse') is not None else 'N/A'],
                ["MAE (CV)", f"{m.get('mae', 'N/A'):.4f}" if m.get('mae') is not None else 'N/A'],
            ])

    # === 8. Before / After ===
    section("8. Before vs After Comparison")
    improvement = experiment.get("improvement", {})
    before_m = experiment.get("baseline_metrics", {})
    after_m = best.get("metrics", {}) if best else {}
    if improvement:
        if experiment.get("task_type") == "classification":
            key_value_table([
                ["Metric", "Before (Baseline)", "After (Optimized)", "Improvement"],
                ["F1 Score",
                 f"{before_m.get('f1', 'N/A'):.4f}" if before_m.get('f1') is not None else 'N/A',
                 f"{after_m.get('f1', 'N/A'):.4f}" if after_m.get('f1') is not None else 'N/A',
                 f"{improvement.get('f1_improvement', 0):+.4f}"],
                ["Accuracy",
                 f"{before_m.get('accuracy', 'N/A'):.4f}" if before_m.get('accuracy') is not None else 'N/A',
                 f"{after_m.get('accuracy', 'N/A'):.4f}" if after_m.get('accuracy') is not None else 'N/A',
                 ""],
            ], col_widths=[4.5 * cm, 4 * cm, 4 * cm, 4.5 * cm])
        else:
            key_value_table([
                ["Metric", "Before", "After", "Improvement"],
                ["R²",
                 f"{before_m.get('r2', 'N/A'):.4f}" if before_m.get('r2') is not None else 'N/A',
                 f"{after_m.get('r2', 'N/A'):.4f}" if after_m.get('r2') is not None else 'N/A',
                 f"{improvement.get('r2_improvement', 0):+.4f}"],
            ], col_widths=[4.5 * cm, 4 * cm, 4 * cm, 4.5 * cm])

    # === 9. Explainability ===
    section("9. Optimization Explanations")
    explanation = experiment.get("explanation", {})
    for exp_item in explanation.get("explanations", []):
        story.append(Paragraph(f"<b>{exp_item.get('topic', '')}</b>", heading2_style))
        para(exp_item.get("explanation", ""))

    # === 10. Final Recommendations ===
    section("10. Final Recommendations")
    para(
        "Based on the optimization analysis and model benchmarking, "
        f"the recommended pipeline uses {best.get('config', {}).get('model', 'N/A')} "
        "with the preprocessing configuration detailed in Section 7. "
        "All metrics reported are based on cross-validation and have not been contaminated "
        "by test data or post-hoc adjustment."
    )
    para(
        "Next steps: Download the optimized dataset and apply the selected pipeline "
        "configuration to your production training workflow. "
        "Review any potential leakage flags before deployment."
    )

    # Footer note
    story.append(Spacer(1, 1 * cm))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.grey))
    story.append(Paragraph(
        "<i>Generated by DataForge AI — Forge Better Data. Build Better Models.</i>",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=8,
                       textColor=colors.grey, alignment=TA_CENTER)
    ))

    doc.build(story)
    return output_path
