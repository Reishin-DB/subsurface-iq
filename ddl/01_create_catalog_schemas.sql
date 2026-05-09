-- Subsurface IQ: schema + volume under existing catalog.
-- The user does not have CREATE_CATALOG on the metastore, so everything lives
-- under oil_pump_monitor_catalog (which already exists and is shared with the
-- ESP-PM and Subsea Drone Autopilot apps).

USE CATALOG oil_pump_monitor_catalog;

CREATE SCHEMA IF NOT EXISTS subsurface_iq
COMMENT 'Subsurface IQ: synthetic upstream O&G data + documents for the SLB hackathon demo';

CREATE VOLUME IF NOT EXISTS oil_pump_monitor_catalog.subsurface_iq.raw
COMMENT 'Raw synthetic PDFs (well reports, reservoir studies, geological surveys, HSE)';
