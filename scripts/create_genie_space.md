# Subsurface IQ - Create the Genie Space

There is no public REST API to create a Genie space programmatically. Do it
once in the workspace UI:

1. Open the workspace (profile `fe-vm-oil-pump-monitor`).
2. Side bar → **Genie**.
3. **Create new Genie space**.
4. Name: `Subsurface IQ - Wells & Production`.
5. Description: `Multi-agent assistant data plane. Wells, daily production, equipment, HSE incidents, maintenance.`
6. Add tables (click **Add tables**):
   - `oil_pump_monitor_catalog.subsurface_iq.wells`
   - `oil_pump_monitor_catalog.subsurface_iq.production_daily`
   - `oil_pump_monitor_catalog.subsurface_iq.equipment`
   - `oil_pump_monitor_catalog.subsurface_iq.hse_incidents`
   - `oil_pump_monitor_catalog.subsurface_iq.maintenance_logs`
7. Pick the Subsurface IQ SQL warehouse (`87e069097741b56c`).
8. Add **Sample questions**:
   - Top 5 wells by oil production this quarter
   - Average water cut by basin in the last 90 days
   - Open HSE incidents grouped by severity
   - Equipment reliability scores by manufacturer
   - Which wells in the Permian basin had the most downtime last 30 days
9. Add **Instructions**:
   - "Use `production_daily` joined to `wells` on `well_id`. `production_daily` is partitioned by `prod_date`. `wells.basin` is one of: Permian, Bakken, Eagle Ford, Marcellus, DJ. Avoid synthetic dates outside the last 90 days."
10. Save. Copy the **space id** from the URL (after `/genie/spaces/`).
11. Update `app.yaml` env `GENIE_SPACE_ID` and redeploy.

Verify with the CLI:

```
databricks api get /api/2.0/genie/spaces/<SPACE_ID> --profile=fe-vm-oil-pump-monitor
```
