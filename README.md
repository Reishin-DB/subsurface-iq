# Subsurface IQ

Multi-agent AI assistant for upstream engineers and geoscientists, built on
Databricks for the SLB Innovation Factory hackathon.

> Plain-English Q&A across well reports, reservoir studies, geological
> surveys, HSE compliance documents, and structured production data. One
> chat surface, one synchronized cited answer.

## Architecture

```
User -> Orchestrator (Claude Sonnet 4.6 router)
            |
            +-> RAG Agent  -> Vector Search (storage-optimized) -> UC volume PDFs
            +-> Genie Agent -> Genie Conversation API -> UC tables
            v
        Synthesizer (Claude) -> cited Markdown answer
```

Everything is governed by a single Unity Catalog (`subsurface_iq`).

## Stack

| Layer | Component |
|---|---|
| Frontend | React 18 + Vite + TypeScript + Recharts + react-leaflet |
| Backend  | FastAPI + sse-starlette + databricks-sdk |
| LLM      | Foundation Model API: `databricks-claude-sonnet-4-6` |
| Embeddings | `databricks-bge-large-en` |
| Vector Search | `subsurface-advisor-vs-endpoint` (storage-optimized) |
| Structured | UC Delta tables, queried via SQL warehouse + Genie |
| Storage  | UC volume `oil_pump_monitor_catalog.subsurface_iq.raw` |

## Repo layout

```
app/                FastAPI backend
  main.py           Endpoints + chat SSE
  config.py         Env-driven config
  llm_client.py     Foundation Model client
  db.py             SQL warehouse + Vector Search clients
  genie_client.py   Genie Conversation API
  agents/           orchestrator, rag, genie, synthesizer
  static/           Built React assets (created at deploy time)
ui/                 React + Vite frontend
ddl/                UC catalog + table DDL
notebooks/          UC provisioning, data + PDF gen, VS index build
scripts/            Deploy + Genie space instructions
app.yaml            Databricks Apps config
```

## One-time provisioning

1. **Provision UC**
   - Run `notebooks/00_provision_uc.py` in the workspace (point `WORKSPACE_DDL_DIR` at the location of `ddl/`).
2. **Generate structured data**
   - Run `notebooks/01_generate_data.py`.
3. **Generate PDFs to the volume**
   - Run `notebooks/02_generate_pdfs.py`.
4. **Chunk + index**
   - Run `notebooks/03_chunk_embed_index.py`. Reuses the existing endpoint `subsurface-advisor-vs-endpoint`.
5. **Create the Genie space**
   - Follow `scripts/create_genie_space.md`. Capture the space id.
6. **Set the Genie space id**
   - Edit `app.yaml` -> env `GENIE_SPACE_ID`.

## Deploy

```
./scripts/deploy.sh
```

Then grant the app's SP using `scripts/grant_sp.sql`.

URL: https://subsurface-iq-7474647106303257.aws.databricksapps.com

## Local dev

Backend:

```
cd app
pip install -r requirements.txt
DATABRICKS_CONFIG_PROFILE=fe-vm-oil-pump-monitor uvicorn main:app --reload --port 8000
```

UI:

```
cd ui
npm install
npm run dev
```

The Vite dev server proxies `/api` to `:8000`.
