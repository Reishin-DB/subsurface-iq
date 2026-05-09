# Databricks notebook source
# MAGIC %md
# MAGIC # Subsurface IQ - 00 Provision UC
# MAGIC Run as a workspace user with CREATE CATALOG on the metastore. Idempotent.

# COMMAND ----------

import os
DDL_DIR = "/Workspace" + os.environ.get("WORKSPACE_DDL_DIR", "/Repos/subsurface-iq/ddl")

# COMMAND ----------

with open(f"{DDL_DIR}/01_create_catalog_schemas.sql") as f:
    for stmt in [s.strip() for s in f.read().split(";") if s.strip()]:
        spark.sql(stmt)

with open(f"{DDL_DIR}/02_create_tables.sql") as f:
    sql = f.read()

# Run statement-by-statement, skipping USE statements (Spark SQL session-only)
for raw in sql.split(";"):
    s = raw.strip()
    if not s:
        continue
    if s.upper().startswith("USE "):
        spark.sql(s)
        continue
    spark.sql(s)

print("OK: catalog, schemas, volume, tables")
