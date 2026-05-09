"""Subsurface IQ configuration. All knobs are env-driven so app.yaml owns them."""
import os

WAREHOUSE_ID = os.getenv("DATABRICKS_WAREHOUSE_ID", "87e069097741b56c")
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "databricks-claude-sonnet-4-6")
EMBED_MODEL = os.getenv("EMBED_MODEL", "databricks-bge-large-en")

VS_ENDPOINT = os.getenv("VS_ENDPOINT", "subsurface-advisor-vs-endpoint")
VS_INDEX = os.getenv("VS_INDEX", "oil_pump_monitor_catalog.subsurface_iq.chunks_index")

GENIE_SPACE_ID = os.getenv("GENIE_SPACE_ID", "")

UC_CATALOG = os.getenv("UC_CATALOG", "oil_pump_monitor_catalog")
UC_SCHEMA = os.getenv("UC_SCHEMA", "subsurface_iq")

DATABRICKS_HOST = os.getenv("DATABRICKS_HOST", "")
DATABRICKS_TOKEN = os.getenv("DATABRICKS_TOKEN", "")
