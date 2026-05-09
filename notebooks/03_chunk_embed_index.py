# Databricks notebook source
# MAGIC %md
# MAGIC # Subsurface IQ - 03 Chunk PDFs and build Vector Search index
# MAGIC Reads PDFs from the UC volume, extracts text per page, chunks, writes
# MAGIC docs.chunks (Delta + CDF), then creates / syncs the VS index.

# COMMAND ----------

# MAGIC %pip install -q pypdf==5.1.0 databricks-vectorsearch==0.49
# MAGIC dbutils.library.restartPython()

# COMMAND ----------

import os
import re
import uuid

from pypdf import PdfReader
import polars as pl

CATALOG = "oil_pump_monitor_catalog"
SCHEMA = "subsurface_iq"
DOCS = f"{CATALOG}.{SCHEMA}"
VOLUME = f"/Volumes/{CATALOG}/{SCHEMA}/raw"
ENDPOINT = "subsurface-advisor-vs-endpoint"
INDEX = f"{DOCS}.chunks_index"

documents = spark.table(f"{DOCS}.documents").toPandas()
print(f"Documents: {len(documents)}")

# COMMAND ----------

def chunk_text(text: str, max_chars: int = 1100) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    if not text:
        return []
    parts = []
    cur = []
    cur_len = 0
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if cur_len + len(sent) > max_chars and cur:
            parts.append(" ".join(cur))
            cur, cur_len = [], 0
        cur.append(sent)
        cur_len += len(sent) + 1
    if cur:
        parts.append(" ".join(cur))
    return parts

# COMMAND ----------

rows = []
for _, d in documents.iterrows():
    path = d["source_path"].replace("/Volumes/", "/Volumes/")  # keep dbfs path
    try:
        # Read directly from UC volume mount path
        with open(path, "rb") as f:
            reader = PdfReader(f)
            for pi, page in enumerate(reader.pages, 1):
                text = page.extract_text() or ""
                for ci, chunk in enumerate(chunk_text(text)):
                    rows.append({
                        "chunk_id": f"{d['doc_id']}-p{pi:03d}-c{ci:02d}",
                        "doc_id": d["doc_id"],
                        "doc_type": d["doc_type"],
                        "doc_title": d["doc_title"],
                        "well_id": d["well_id"],
                        "basin": d["basin"],
                        "page": pi,
                        "chunk_text": chunk,
                        "source_path": d["source_path"],
                    })
    except Exception as e:
        print(f"WARN: failed to read {path}: {e}")

print(f"Chunks: {len(rows)}")

# COMMAND ----------

if rows:
    pdf = pl.DataFrame(rows).to_pandas()
    spark.createDataFrame(pdf).write.mode("overwrite").saveAsTable(f"{DOCS}.chunks")
    spark.sql(f"ALTER TABLE {DOCS}.chunks SET TBLPROPERTIES (delta.enableChangeDataFeed = true)")
    print(f"Wrote {DOCS}.chunks: {spark.table(f'{DOCS}.chunks').count()} rows")
else:
    print("No chunks produced")

# COMMAND ----------

from databricks.vector_search.client import VectorSearchClient

vsc = VectorSearchClient(disable_notice=True)

endpoints = [e["name"] for e in vsc.list_endpoints().get("endpoints", [])]
if ENDPOINT not in endpoints:
    print(f"Creating endpoint {ENDPOINT}")
    vsc.create_endpoint(name=ENDPOINT, endpoint_type="STORAGE_OPTIMIZED")
else:
    print(f"Endpoint {ENDPOINT} exists")

# COMMAND ----------

try:
    existing = vsc.get_index(endpoint_name=ENDPOINT, index_name=INDEX)
    print(f"Index {INDEX} exists, syncing")
    existing.sync()
except Exception:
    print(f"Creating index {INDEX}")
    vsc.create_delta_sync_index(
        endpoint_name=ENDPOINT,
        index_name=INDEX,
        source_table_name=f"{DOCS}.chunks",
        pipeline_type="TRIGGERED",
        primary_key="chunk_id",
        embedding_source_column="chunk_text",
        embedding_model_endpoint_name="databricks-bge-large-en",
    )
    print("Index created. Initial sync will run automatically.")

print("Done. Index name:", INDEX)
