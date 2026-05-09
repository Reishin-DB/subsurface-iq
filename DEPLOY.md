# Deploy: Subsurface IQ

Profile: `fe-vm-oil-pump-monitor`. App: `subsurface-iq`. Workspace user dir:
`/Workspace/Users/reishin.toolsi@databricks.com/subsurface-iq`.

## Step 0: Auth

```
databricks auth login --profile fe-vm-oil-pump-monitor
databricks current-user me --profile fe-vm-oil-pump-monitor
```

## Step 1: Provision Unity Catalog + data

In the workspace, import this repo into a Repos folder, then open and run:

```
notebooks/00_provision_uc.py
notebooks/01_generate_data.py
notebooks/02_generate_pdfs.py
notebooks/03_chunk_embed_index.py
```

The third notebook reuses `subsurface-advisor-vs-endpoint` (already online).

## Step 2: Create the Genie space

Follow `scripts/create_genie_space.md`. Edit `app.yaml`:

```
env:
  - name: GENIE_SPACE_ID
    value: "<copy-from-the-genie-space-URL>"
```

## Step 3: Deploy the app

```
./scripts/deploy.sh
```

The script:

1. Builds the React UI (output goes to `app/static/`).
2. Stages a clean tree under `_deploy/` (no `__pycache__`, no `node_modules`).
3. Imports to `/Workspace/Users/reishin.toolsi@databricks.com/subsurface-iq`.
4. Runs `databricks apps deploy subsurface-iq`.

## Step 4: Grant the app's service principal

```
databricks apps get subsurface-iq --profile=fe-vm-oil-pump-monitor
```

Copy the `service_principal_name`. Then in any SQL warehouse window:

```sql
GRANT USE CATALOG ON CATALOG oil_pump_monitor_catalog TO `<APP_SP>`;
GRANT USE SCHEMA  ON SCHEMA  oil_pump_monitor_catalog.subsurface_iq TO `<APP_SP>`;
GRANT SELECT      ON SCHEMA  oil_pump_monitor_catalog.subsurface_iq TO `<APP_SP>`;
GRANT READ VOLUME ON VOLUME  oil_pump_monitor_catalog.subsurface_iq.raw TO `<APP_SP>`;
```

You also need the Genie space share: open the Genie space, **Share**, add
the SP with **Can run** permission.

## Step 5: Smoke test

```
curl -s https://subsurface-iq-7474647106303257.aws.databricksapps.com/api/health
```

Then open the URL and try:

- "Top 5 wells by oil production this quarter" (Genie path)
- "Summarise the latest reservoir study for the Permian" (RAG path)
- "Compare Well-014 production to its completion design" (both)
