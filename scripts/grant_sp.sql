-- Subsurface IQ - grant the app's service principal access to the schema.
-- Replace <APP_SP> with the actual service principal email shown in:
--   databricks apps get subsurface-iq --profile=fe-vm-oil-pump-monitor
-- Then run this in a SQL warehouse query window.
--
-- Subsurface IQ lives under the existing oil_pump_monitor_catalog catalog
-- (we do not have CREATE_CATALOG on the metastore). All Subsurface IQ
-- assets are scoped to the subsurface_iq schema.

GRANT USE CATALOG ON CATALOG oil_pump_monitor_catalog TO `<APP_SP>`;
GRANT USE SCHEMA  ON SCHEMA  oil_pump_monitor_catalog.subsurface_iq TO `<APP_SP>`;
GRANT SELECT      ON SCHEMA  oil_pump_monitor_catalog.subsurface_iq TO `<APP_SP>`;
GRANT READ VOLUME ON VOLUME  oil_pump_monitor_catalog.subsurface_iq.raw TO `<APP_SP>`;
