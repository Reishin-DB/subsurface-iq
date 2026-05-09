# Databricks notebook source
# MAGIC %md
# MAGIC # Subsurface IQ - 02 Generate synthetic PDFs to UC volume
# MAGIC ~80 PDFs across 4 doc types: well_report, reservoir_study,
# MAGIC geological_survey, hse_compliance. Land metadata in docs.documents.

# COMMAND ----------

# MAGIC %pip install -q reportlab==4.2.5 mimesis==18.0.0
# MAGIC dbutils.library.restartPython()

# COMMAND ----------

import io
import os
import random
import shutil
import textwrap
from datetime import date, timedelta
from pathlib import Path

from mimesis import Person, Generic
from mimesis.locales import Locale
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                 PageBreak, Table, TableStyle)
from reportlab.lib import colors

CATALOG = "oil_pump_monitor_catalog"
SCHEMA = "subsurface_iq"
DOCS_SCHEMA = f"{CATALOG}.{SCHEMA}"
VOLUME = f"/Volumes/{CATALOG}/{SCHEMA}/raw"

random.seed(7)
gen = Generic(locale=Locale.EN)
person = Person(locale=Locale.EN)

styles = getSampleStyleSheet()
H1 = ParagraphStyle("h1", parent=styles["Heading1"], fontSize=18, spaceAfter=14)
H2 = ParagraphStyle("h2", parent=styles["Heading2"], fontSize=13, spaceAfter=8, textColor=colors.HexColor("#1f2937"))
P  = ParagraphStyle("p",  parent=styles["BodyText"], fontSize=10, spaceAfter=6, leading=14)
SMALL = ParagraphStyle("s", parent=styles["BodyText"], fontSize=8, textColor=colors.grey)

# COMMAND ----------

# Pull wells back from UC for grounding doc metadata
wells_df = spark.table(f"{CATALOG}.{SCHEMA}.wells").toPandas()
print(f"Loaded {len(wells_df)} wells")

# COMMAND ----------

def well_report(out_path: str, well: dict, doc_id: str, authored: date) -> int:
    doc = SimpleDocTemplate(out_path, pagesize=letter,
                            leftMargin=0.7*inch, rightMargin=0.7*inch,
                            topMargin=0.7*inch, bottomMargin=0.7*inch)
    elems = []
    elems.append(Paragraph(f"WELL COMPLETION REPORT - {well['well_id']}", H1))
    elems.append(Paragraph(f"Operator: {well['operator']} | Basin: {well['basin']} | Formation: {well['formation']}", SMALL))
    elems.append(Spacer(1, 12))

    elems.append(Paragraph("1. Executive Summary", H2))
    elems.append(Paragraph(
        f"Well {well['well_id']} was spudded on {well['spud_date']} and completed on "
        f"{well['completion_date']}. Total measured depth was {well['depth_md_ft']:.0f} ft "
        f"with {well['lateral_length_ft']:.0f} ft of lateral. Initial production averaged "
        f"{well['initial_oil_bbl_d']:.0f} bbl/day of {well['api_gravity']:.1f} API oil.",
        P,
    ))

    elems.append(Paragraph("2. Drilling Performance", H2))
    elems.append(Paragraph(textwrap.dedent(f"""
        Drilling conditions in the {well['formation']} formation were nominal.
        Average ROP of {random.uniform(45, 110):.1f} ft/hr was achieved across the
        lateral. Mud weight ranged from {random.uniform(8.6, 11.2):.1f} ppg to
        {random.uniform(11.5, 14.2):.1f} ppg. {random.choice(['No','Two','One'])} sidetrack(s) were required.
        """).strip(), P))

    elems.append(Paragraph("3. Completion Design", H2))
    stages = random.randint(28, 60)
    proppant = random.uniform(8e6, 22e6)
    elems.append(Paragraph(textwrap.dedent(f"""
        The well was completed with a plug-and-perf design across {stages} stages.
        Total proppant placed was {proppant:,.0f} lbs of {random.choice(['100 mesh','40/70','30/50'])} sand.
        Cluster spacing averaged {random.uniform(15, 28):.0f} ft. Pumping rate averaged
        {random.uniform(80, 110):.0f} bbl/min at a treating pressure of {random.uniform(7800, 10500):.0f} psi.
        """).strip(), P))

    elems.append(Paragraph("4. Initial Production", H2))
    elems.append(Paragraph(textwrap.dedent(f"""
        IP30 oil rate was {well['initial_oil_bbl_d']:.0f} bbl/day with a gas-oil
        ratio of {random.uniform(0.6, 2.4):.2f} Mcf/bbl. Initial water cut was
        {random.uniform(15, 50):.0f}%. Decline behaviour over the first 90 days
        is consistent with the regional type curve.
        """).strip(), P))

    elems.append(PageBreak())
    elems.append(Paragraph("5. Recommendations", H2))
    recs = [
        f"Continue monitoring tubing pressure for early indication of artificial lift requirement.",
        f"Schedule first chemical treatment within {random.randint(40, 90)} days to manage scale risk.",
        f"Review production interference with offset wells in {well['lease']} pad after 120 days.",
        f"Plan reservoir pressure survey at month {random.randint(6, 12)} of production.",
    ]
    for r in recs:
        elems.append(Paragraph(f"- {r}", P))

    elems.append(Spacer(1, 14))
    elems.append(Paragraph(f"Authored: {authored}  |  Doc ID: {doc_id}", SMALL))
    doc.build(elems)
    return _page_count(out_path)


def reservoir_study(out_path: str, basin: str, doc_id: str, authored: date) -> int:
    doc = SimpleDocTemplate(out_path, pagesize=letter,
                            leftMargin=0.7*inch, rightMargin=0.7*inch,
                            topMargin=0.7*inch, bottomMargin=0.7*inch)
    elems = []
    elems.append(Paragraph(f"RESERVOIR STUDY - {basin} Basin", H1))
    elems.append(Paragraph(f"Authored: {authored}  |  Doc ID: {doc_id}", SMALL))
    elems.append(Spacer(1, 14))

    sections = [
        ("Geological Setting", f"The {basin} basin is characterised by stacked unconventional plays. The principal reservoir intervals exhibit total organic carbon (TOC) of {random.uniform(2.5, 7):.1f}% and average porosity of {random.uniform(6, 12):.1f}%. Net pay thickness ranges from {random.randint(80,180)} to {random.randint(220, 380)} ft across the type area."),
        ("Petrophysical Analysis", f"Permeability estimates from pulse-decay measurements range from {random.uniform(50, 350):.0f} to {random.uniform(400, 1200):.0f} nano-darcies. Water saturation calculated using a modified Archie equation averages {random.uniform(28, 42):.0f}%."),
        ("Production Behaviour", f"Operators in the basin report IP30 oil rates between {random.randint(450, 800)} and {random.randint(1400, 2100)} bbl/day. Hyperbolic decline (b in 0.6 to 1.2 range) is typical for the first 18 months, followed by exponential terminal decline near {random.uniform(0.06, 0.12)*100:.0f}% per year."),
        ("Recovery Estimates", f"Estimated ultimate recovery (EUR) per well is {random.uniform(0.55, 1.4):.2f} MMBO oil and {random.uniform(1.4, 4.2):.2f} BCF gas based on type-curve analysis of analogue wells. Field-wide recovery factor is {random.uniform(7, 14):.1f}%."),
        ("Risks and Uncertainties", f"Key uncertainties include parent-child interference in stacked development, water management costs (currently {random.uniform(0.6, 2.1):.2f} USD/bbl produced), and price exposure to in-basin differentials of {random.uniform(2, 8):.1f} USD/bbl."),
        ("Recommended Next Steps", "Recommend acquiring a 3-D seismic reprocessing package across the eastern third of the play; targeted pilot completion variations on next 4 development pads; review of artificial lift triggers."),
    ]
    for title, body in sections:
        elems.append(Paragraph(title, H2))
        elems.append(Paragraph(body, P))
        if random.random() < 0.5:
            elems.append(PageBreak())
    doc.build(elems)
    return _page_count(out_path)


def geological_survey(out_path: str, basin: str, doc_id: str, authored: date) -> int:
    doc = SimpleDocTemplate(out_path, pagesize=letter,
                            leftMargin=0.7*inch, rightMargin=0.7*inch,
                            topMargin=0.7*inch, bottomMargin=0.7*inch)
    elems = []
    elems.append(Paragraph(f"GEOLOGICAL SURVEY - {basin}", H1))
    elems.append(Paragraph(f"Authored: {authored}  |  Doc ID: {doc_id}", SMALL))
    elems.append(Spacer(1, 14))

    body = [
        ("Stratigraphy", f"The {basin} sedimentary section comprises {random.choice(['marine shale','carbonate ramp','interbedded sand-shale','organic-rich mudstone'])} sequences deposited during the {random.choice(['Mississippian','Late Cretaceous','Permian','Pennsylvanian'])} period. Maximum measured section is {random.randint(900, 1800)} ft."),
        ("Structural Framework", "The structural setting is dominated by gentle homoclinal dip with localised wrench-style features. Faulting is sparse and where mapped, throw is generally less than 50 ft and not considered hydrocarbon-significant."),
        ("Source Rock Maturity", f"Vitrinite reflectance values of {random.uniform(0.8, 1.4):.2f} Ro indicate peak oil to wet gas window across most of the play. Hydrogen index averages {random.randint(180, 320)} mg HC/g TOC."),
        ("Heat Flow", f"Bottom hole temperature gradients average {random.uniform(1.7, 2.4):.2f} F/100 ft. Estimated present-day heat flow is {random.randint(54, 72)} mW/m^2."),
        ("Implications for Development", "These results support continued lateral landing in the lower portion of the principal interval. Recommend tighter cluster spacing in over-pressured zones and revisit of completions design where reservoir pressure exceeds 9000 psi."),
    ]
    for title, txt in body:
        elems.append(Paragraph(title, H2))
        elems.append(Paragraph(txt, P))
    doc.build(elems)
    return _page_count(out_path)


def hse_compliance(out_path: str, well: dict | None, doc_id: str, authored: date) -> int:
    doc = SimpleDocTemplate(out_path, pagesize=letter,
                            leftMargin=0.7*inch, rightMargin=0.7*inch,
                            topMargin=0.7*inch, bottomMargin=0.7*inch)
    elems = []
    title = "HSE COMPLIANCE - QUARTERLY REVIEW" if well is None else f"HSE COMPLIANCE - {well['well_id']}"
    elems.append(Paragraph(title, H1))
    elems.append(Paragraph(f"Authored: {authored}  |  Doc ID: {doc_id}", SMALL))
    elems.append(Spacer(1, 14))

    sections = [
        ("Scope", f"This document records HSE compliance status for {('the field' if well is None else well['well_id'] + ' (' + well['basin'] + ')')} during the quarter ending {authored}."),
        ("Air Emissions", f"Methane emissions monitored at {random.randint(2,6)} fixed sensors and {random.randint(1,3)} mobile leak surveys. {random.choice(['No exceedances reported','One exceedance detected at the separator vent and remediated within 24 hours','Trace fugitive emissions found at flange A; gasket replaced'])}."),
        ("Water Management", f"Produced water disposal volumes were {random.randint(8000, 22000)} bbl/day. Recycle rate stood at {random.randint(35, 75)}%. {random.choice(['No spills','One small spill (1.2 bbl) contained on pad','Two near-misses on water transfer hoses'])}."),
        ("Worker Safety", f"Total recordable incident rate (TRIR) was {random.uniform(0.4, 1.6):.2f}. Days away, restricted, transferred (DART) rate was {random.uniform(0.1, 0.9):.2f}. {random.choice(['No injuries','One first-aid case (slip on icy walkway)','One DOT recordable vehicle incident, no injury'])}."),
        ("Compliance Findings", "All required EPA and state filings have been submitted on time. Internal audit identified two low-risk findings (PPE signage refresh, hot work permit logging) which have been closed."),
        ("Action Items", "Schedule refresher training on hydrogen sulphide safety for crews assigned to sour-trending wells. Update spill response plan for produced water transfer system."),
    ]
    for t, txt in sections:
        elems.append(Paragraph(t, H2))
        elems.append(Paragraph(txt, P))
    doc.build(elems)
    return _page_count(out_path)


def _page_count(path: str) -> int:
    # Cheap page count without pulling another library: read pdf trailer for /Count
    try:
        with open(path, "rb") as f:
            data = f.read()
        n = data.count(b"/Type /Page") + data.count(b"/Type/Page")
        return max(n, 1)
    except Exception:
        return 1

# COMMAND ----------

# Stage to local tmp first, then copy to UC volume in bulk
LOCAL_DIR = "/tmp/subsurface_iq_pdfs"
shutil.rmtree(LOCAL_DIR, ignore_errors=True)
os.makedirs(LOCAL_DIR, exist_ok=True)

docs_meta = []
doc_seq = 1

# 1) 1 well_report per producing well (caps at ~40)
for _, w in wells_df.iterrows():
    if w["status"] != "Producing":
        continue
    if doc_seq > 40:
        break
    did = f"DOC-{doc_seq:04d}"
    fname = f"{did}_well_report_{w['well_id']}.pdf"
    out = f"{LOCAL_DIR}/{fname}"
    authored = date.today() - timedelta(days=random.randint(0, 540))
    pc = well_report(out, w.to_dict(), did, authored)
    docs_meta.append({
        "doc_id": did, "doc_type": "well_report",
        "doc_title": f"Well Completion Report - {w['well_id']}",
        "well_id": w["well_id"], "basin": w["basin"],
        "date_authored": authored, "author": person.full_name(),
        "page_count": pc, "source_path": f"{VOLUME}/{fname}",
    })
    doc_seq += 1

# 2) 3 reservoir studies per basin (15 total)
for basin in ["Permian","Bakken","Eagle Ford","Marcellus","DJ"]:
    for _ in range(3):
        did = f"DOC-{doc_seq:04d}"
        fname = f"{did}_reservoir_study_{basin.replace(' ','_')}.pdf"
        authored = date.today() - timedelta(days=random.randint(60, 720))
        pc = reservoir_study(f"{LOCAL_DIR}/{fname}", basin, did, authored)
        docs_meta.append({
            "doc_id": did, "doc_type": "reservoir_study",
            "doc_title": f"Reservoir Study - {basin}",
            "well_id": None, "basin": basin,
            "date_authored": authored, "author": person.full_name(),
            "page_count": pc, "source_path": f"{VOLUME}/{fname}",
        })
        doc_seq += 1

# 3) 2 geological surveys per basin (10 total)
for basin in ["Permian","Bakken","Eagle Ford","Marcellus","DJ"]:
    for _ in range(2):
        did = f"DOC-{doc_seq:04d}"
        fname = f"{did}_geological_survey_{basin.replace(' ','_')}.pdf"
        authored = date.today() - timedelta(days=random.randint(120, 1100))
        pc = geological_survey(f"{LOCAL_DIR}/{fname}", basin, did, authored)
        docs_meta.append({
            "doc_id": did, "doc_type": "geological_survey",
            "doc_title": f"Geological Survey - {basin}",
            "well_id": None, "basin": basin,
            "date_authored": authored, "author": person.full_name(),
            "page_count": pc, "source_path": f"{VOLUME}/{fname}",
        })
        doc_seq += 1

# 4) HSE compliance: 10 quarterly + 5 per-well incident reports
for _ in range(10):
    did = f"DOC-{doc_seq:04d}"
    fname = f"{did}_hse_quarterly.pdf"
    authored = date.today() - timedelta(days=random.randint(0, 365))
    pc = hse_compliance(f"{LOCAL_DIR}/{fname}", None, did, authored)
    docs_meta.append({
        "doc_id": did, "doc_type": "hse_compliance",
        "doc_title": f"HSE Quarterly Review",
        "well_id": None, "basin": None,
        "date_authored": authored, "author": person.full_name(),
        "page_count": pc, "source_path": f"{VOLUME}/{fname}",
    })
    doc_seq += 1

for w_idx in random.sample(range(len(wells_df)), 5):
    w = wells_df.iloc[w_idx]
    did = f"DOC-{doc_seq:04d}"
    fname = f"{did}_hse_{w['well_id']}.pdf"
    authored = date.today() - timedelta(days=random.randint(0, 365))
    pc = hse_compliance(f"{LOCAL_DIR}/{fname}", w.to_dict(), did, authored)
    docs_meta.append({
        "doc_id": did, "doc_type": "hse_compliance",
        "doc_title": f"HSE Compliance - {w['well_id']}",
        "well_id": w["well_id"], "basin": w["basin"],
        "date_authored": authored, "author": person.full_name(),
        "page_count": pc, "source_path": f"{VOLUME}/{fname}",
    })
    doc_seq += 1

print(f"Generated {len(docs_meta)} PDFs in {LOCAL_DIR}")

# COMMAND ----------

# Copy all PDFs to UC volume
dbutils.fs.mkdirs(VOLUME)
for f in os.listdir(LOCAL_DIR):
    src = f"file:{LOCAL_DIR}/{f}"
    dst = f"{VOLUME}/{f}"
    dbutils.fs.cp(src, dst)
print("Uploaded to volume")

# COMMAND ----------

import polars as pl
meta_pdf = pl.DataFrame(docs_meta).to_pandas()
spark.createDataFrame(meta_pdf).write.mode("overwrite").saveAsTable(f"{DOCS_SCHEMA}.documents")
print(f"Wrote {DOCS_SCHEMA}.documents with {len(docs_meta)} rows")
