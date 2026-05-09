-- Subsurface IQ: structured Delta tables. UC governed.
-- Single schema oil_pump_monitor_catalog.subsurface_iq holds everything
-- (production tables + document metadata + chunks).

USE CATALOG oil_pump_monitor_catalog;
USE SCHEMA subsurface_iq;

CREATE TABLE IF NOT EXISTS wells (
  well_id          STRING NOT NULL COMMENT 'Synthetic well identifier (WELL-0XX)',
  basin            STRING NOT NULL COMMENT 'Permian | Bakken | Eagle Ford | Marcellus | DJ',
  operator         STRING COMMENT 'Operator name (synthetic)',
  lease            STRING COMMENT 'Lease block / pad name',
  well_type        STRING COMMENT 'Horizontal | Vertical | Directional',
  formation        STRING COMMENT 'Producing formation',
  status           STRING COMMENT 'Producing | Shut-in | Plugged | Drilling',
  spud_date        DATE,
  completion_date  DATE,
  lat              DOUBLE,
  lon              DOUBLE,
  depth_tvd_ft     DOUBLE COMMENT 'True vertical depth (ft)',
  depth_md_ft      DOUBLE COMMENT 'Measured depth (ft)',
  lateral_length_ft DOUBLE,
  api_gravity      DOUBLE COMMENT 'API gravity of produced oil',
  initial_oil_bbl_d DOUBLE COMMENT 'IP30 oil rate (bbl/day)',
  CONSTRAINT pk_subsurface_iq_wells PRIMARY KEY (well_id) RELY
)
USING DELTA
COMMENT 'Master well list (50 synthetic wells across 5 US basins)';

CREATE TABLE IF NOT EXISTS production_daily (
  well_id          STRING NOT NULL,
  prod_date        DATE NOT NULL,
  oil_bbl          DOUBLE,
  gas_mcf          DOUBLE,
  water_bbl        DOUBLE,
  choke_size       DOUBLE COMMENT 'Choke size (64ths of an inch)',
  tubing_pressure  DOUBLE,
  casing_pressure  DOUBLE,
  downtime_hours   DOUBLE,
  CONSTRAINT fk_subsurface_iq_prod_well FOREIGN KEY (well_id) REFERENCES wells(well_id) RELY
)
USING DELTA
PARTITIONED BY (prod_date)
COMMENT 'Daily production volumes per well, 90 days history';

CREATE TABLE IF NOT EXISTS equipment (
  equipment_id     STRING NOT NULL,
  well_id          STRING,
  equipment_type   STRING COMMENT 'ESP | Rod Pump | Compressor | Separator | Heater Treater',
  manufacturer     STRING,
  model            STRING,
  install_date     DATE,
  reliability_score DOUBLE COMMENT '0..1, lower = more incidents',
  status           STRING COMMENT 'Operational | Degraded | Failed',
  hours_in_service DOUBLE,
  CONSTRAINT pk_subsurface_iq_equipment PRIMARY KEY (equipment_id) RELY,
  CONSTRAINT fk_subsurface_iq_equipment_well FOREIGN KEY (well_id) REFERENCES wells(well_id) RELY
)
USING DELTA
COMMENT 'Surface + downhole equipment with reliability scores';

CREATE TABLE IF NOT EXISTS hse_incidents (
  incident_id      STRING NOT NULL,
  well_id          STRING,
  incident_date    DATE NOT NULL,
  incident_type    STRING COMMENT 'Spill | Near-miss | Injury | Equipment failure | Emission',
  severity         STRING COMMENT 'Low | Medium | High | Critical',
  status           STRING COMMENT 'Open | Investigating | Mitigated | Closed',
  reported_by      STRING,
  narrative        STRING COMMENT 'Short narrative of the event',
  root_cause       STRING,
  CONSTRAINT pk_subsurface_iq_hse PRIMARY KEY (incident_id) RELY,
  CONSTRAINT fk_subsurface_iq_hse_well FOREIGN KEY (well_id) REFERENCES wells(well_id) RELY
)
USING DELTA
COMMENT 'HSE incident records (synthetic)';

CREATE TABLE IF NOT EXISTS maintenance_logs (
  work_order_id    STRING NOT NULL,
  well_id          STRING,
  equipment_id     STRING,
  work_order_date  DATE NOT NULL,
  technician       STRING,
  parts            STRING COMMENT 'Comma-separated part list',
  cost_usd         DOUBLE,
  downtime_hours   DOUBLE,
  task_type        STRING COMMENT 'Preventive | Corrective | Inspection',
  notes            STRING,
  CONSTRAINT pk_subsurface_iq_wo PRIMARY KEY (work_order_id) RELY
)
USING DELTA
COMMENT 'Maintenance work orders (synthetic)';

-- Documents and chunks live in the same schema for simplicity.
CREATE TABLE IF NOT EXISTS documents (
  doc_id           STRING NOT NULL,
  doc_type         STRING NOT NULL COMMENT 'well_report | reservoir_study | geological_survey | hse_compliance',
  doc_title        STRING,
  well_id          STRING,
  basin            STRING,
  date_authored    DATE,
  author           STRING,
  page_count       INT,
  source_path      STRING COMMENT 'UC volume path /Volumes/oil_pump_monitor_catalog/subsurface_iq/raw/...',
  CONSTRAINT pk_subsurface_iq_documents PRIMARY KEY (doc_id) RELY
)
USING DELTA
COMMENT 'Catalog of synthetic upstream documents';

CREATE TABLE IF NOT EXISTS chunks (
  chunk_id         STRING NOT NULL,
  doc_id           STRING NOT NULL,
  doc_type         STRING NOT NULL,
  doc_title        STRING,
  well_id          STRING,
  basin            STRING,
  page             INT,
  chunk_text       STRING,
  source_path      STRING,
  CONSTRAINT pk_subsurface_iq_chunks PRIMARY KEY (chunk_id) RELY
)
USING DELTA
TBLPROPERTIES (delta.enableChangeDataFeed = true)
COMMENT 'Chunked document text. Vector Search source via Delta Sync.';
