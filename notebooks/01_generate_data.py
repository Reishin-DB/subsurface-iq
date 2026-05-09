# Databricks notebook source
# MAGIC %md
# MAGIC # Subsurface IQ - 01 Generate synthetic upstream data
# MAGIC Wells, daily production (Arps decline), equipment, HSE, maintenance.

# COMMAND ----------

# MAGIC %pip install -q polars==1.18.0 mimesis==18.0.0
# MAGIC dbutils.library.restartPython()

# COMMAND ----------

import math
import random
from datetime import date, timedelta

import polars as pl
from mimesis import Person, Generic
from mimesis.locales import Locale

CATALOG = "oil_pump_monitor_catalog"
SCHEMA = "subsurface_iq"
PROD = f"{CATALOG}.{SCHEMA}"

random.seed(42)
gen = Generic(locale=Locale.EN)
person = Person(locale=Locale.EN)

# COMMAND ----------

BASINS = {
    "Permian":     {"lat": (31.5, 33.5), "lon": (-103.5, -101.5), "form": ["Wolfcamp A","Wolfcamp B","Bone Spring","Spraberry"], "wells": 18},
    "Bakken":      {"lat": (47.0, 48.5), "lon": (-104.0, -102.0), "form": ["Middle Bakken","Three Forks"], "wells": 10},
    "Eagle Ford":  {"lat": (28.0, 29.5), "lon": (-99.5, -97.5),   "form": ["Lower Eagle Ford","Upper Eagle Ford"], "wells": 9},
    "Marcellus":   {"lat": (39.5, 41.5), "lon": (-80.5, -77.5),   "form": ["Marcellus Shale"], "wells": 7},
    "DJ":          {"lat": (39.5, 41.0), "lon": (-105.0, -104.0), "form": ["Niobrara","Codell"], "wells": 6},
}
OPERATORS = ["Cardinal Energy", "Sundance Resources", "Lone Star Operating",
             "Pinnacle Petroleum", "Northwind E&P"]

wells = []
wid = 1
for basin, b in BASINS.items():
    for _ in range(b["wells"]):
        spud = date(2021, 1, 1) + timedelta(days=random.randint(0, 1400))
        comp = spud + timedelta(days=random.randint(45, 120))
        depth_tvd = random.uniform(7000, 12500)
        lateral = random.uniform(7500, 12000)
        ip30 = random.uniform(450, 1900) * (1.2 if basin == "Permian" else 1.0)
        wells.append({
            "well_id": f"WELL-{wid:03d}",
            "basin": basin,
            "operator": random.choice(OPERATORS),
            "lease": f"{random.choice(['North','South','East','West'])} {random.choice(['Ridge','Fork','Plains','Mesa','Run'])} {random.randint(1,99)}",
            "well_type": random.choices(["Horizontal","Vertical","Directional"], weights=[0.85,0.05,0.10])[0],
            "formation": random.choice(b["form"]),
            "status": random.choices(["Producing","Shut-in","Drilling"], weights=[0.86,0.10,0.04])[0],
            "spud_date": spud,
            "completion_date": comp,
            "lat": random.uniform(*b["lat"]),
            "lon": random.uniform(*b["lon"]),
            "depth_tvd_ft": round(depth_tvd, 1),
            "depth_md_ft": round(depth_tvd + lateral, 1),
            "lateral_length_ft": round(lateral, 1),
            "api_gravity": round(random.uniform(35, 45), 1),
            "initial_oil_bbl_d": round(ip30, 1),
        })
        wid += 1
print(f"Wells generated: {len(wells)}")

# COMMAND ----------

# Daily production with Arps hyperbolic decline + correlated water cut
END = date.today()
START = END - timedelta(days=89)
days = [(START + timedelta(days=i)) for i in range(90)]

prod = []
for w in wells:
    if w["status"] != "Producing":
        continue
    qi = w["initial_oil_bbl_d"]
    di = random.uniform(0.0015, 0.004)  # daily decline
    bb = random.uniform(0.5, 1.2)
    age_days = (END - w["completion_date"]).days
    base_age = max(age_days - 90, 30)
    gor = random.uniform(0.6, 2.4)  # gas-oil ratio (Mcf/bbl)
    base_wc = random.uniform(0.15, 0.55)
    for i, d in enumerate(days):
        t = base_age + i
        decline = (1 + bb * di * t) ** (-1 / max(bb, 0.01))
        oil = max(qi * decline + random.gauss(0, qi * 0.05), 0)
        gas = oil * gor * random.uniform(0.9, 1.1)
        wc = min(base_wc + 0.0008 * t + random.gauss(0, 0.02), 0.92)
        water = oil * (wc / max(1 - wc, 0.05))
        downtime = max(random.gauss(0.4, 1.5), 0)
        if random.random() < 0.02:
            downtime = random.uniform(6, 24)
            oil *= 0.2
            gas *= 0.2
        prod.append({
            "well_id": w["well_id"],
            "prod_date": d,
            "oil_bbl": round(oil, 1),
            "gas_mcf": round(gas, 1),
            "water_bbl": round(water, 1),
            "choke_size": round(random.uniform(20, 64), 1),
            "tubing_pressure": round(random.uniform(800, 3200), 1),
            "casing_pressure": round(random.uniform(200, 1500), 1),
            "downtime_hours": round(downtime, 2),
        })
print(f"Production rows: {len(prod)}")

# COMMAND ----------

# Equipment: 1-3 units per producing well
EQ_TYPES = ["ESP", "Rod Pump", "Compressor", "Separator", "Heater Treater"]
MFRS = {
    "ESP": ["Baker Hughes", "Schlumberger", "Halliburton", "Borets"],
    "Rod Pump": ["Lufkin", "Weatherford", "Apergy"],
    "Compressor": ["Caterpillar", "Ariel", "Waukesha"],
    "Separator": ["Sivalls", "Kimray", "Exterran"],
    "Heater Treater": ["Sivalls", "Exterran", "Croft Production"],
}
equipment = []
eid = 1
for w in wells:
    if w["status"] not in ("Producing", "Shut-in"):
        continue
    for _ in range(random.randint(1, 3)):
        et = random.choice(EQ_TYPES)
        install = w["completion_date"] + timedelta(days=random.randint(0, 60))
        rel = round(min(max(random.gauss(0.85, 0.1), 0.3), 0.99), 3)
        equipment.append({
            "equipment_id": f"EQP-{eid:04d}",
            "well_id": w["well_id"],
            "equipment_type": et,
            "manufacturer": random.choice(MFRS[et]),
            "model": f"{random.choice(['XR','HP','TX','MK'])}-{random.randint(100,999)}",
            "install_date": install,
            "reliability_score": rel,
            "status": random.choices(["Operational","Degraded","Failed"], weights=[0.82, 0.13, 0.05])[0],
            "hours_in_service": round(random.uniform(2000, 18000), 1),
        })
        eid += 1
print(f"Equipment: {len(equipment)}")

# COMMAND ----------

INC_TYPES = ["Spill", "Near-miss", "Injury", "Equipment failure", "Emission"]
SEVERITIES = ["Low","Medium","High","Critical"]
STATUSES  = ["Open","Investigating","Mitigated","Closed"]
ROOT = ["Hose rupture", "Pump seal failure", "Operator error", "Inadequate PPE",
        "Pressure spike", "Lightning strike", "Vehicle backing incident",
        "Valve mis-alignment", "Flange leak", "Tank overfill"]

incidents = []
for i in range(1, 81):
    w = random.choice(wells)
    sev = random.choices(SEVERITIES, weights=[0.55,0.28,0.13,0.04])[0]
    inc_type = random.choice(INC_TYPES)
    status = random.choices(STATUSES, weights=[0.18,0.20,0.32,0.30])[0]
    incidents.append({
        "incident_id": f"INC-{i:04d}",
        "well_id": w["well_id"],
        "incident_date": END - timedelta(days=random.randint(0, 365)),
        "incident_type": inc_type,
        "severity": sev,
        "status": status,
        "reported_by": person.full_name(),
        "narrative": f"{inc_type} reported at {w['well_id']} ({w['basin']}). Initial assessment indicates {random.choice(ROOT).lower()}.",
        "root_cause": random.choice(ROOT),
    })

# COMMAND ----------

PARTS = ["seal kit","stator","rotor","drive belt","pressure transducer",
         "shaft coupling","bearing assembly","control card","filter element",
         "flange gasket","relief valve","instrumentation cable"]

maintenance = []
for i in range(1, 161):
    e = random.choice(equipment) if equipment else None
    if not e:
        break
    task = random.choices(["Preventive","Corrective","Inspection"], weights=[0.45,0.40,0.15])[0]
    nparts = random.randint(0, 3)
    cost = round(random.uniform(500, 22000), 2)
    maintenance.append({
        "work_order_id": f"WO-{i:05d}",
        "well_id": e["well_id"],
        "equipment_id": e["equipment_id"],
        "work_order_date": END - timedelta(days=random.randint(0, 365)),
        "technician": person.full_name(),
        "parts": ", ".join(random.sample(PARTS, nparts)) if nparts else "",
        "cost_usd": cost,
        "downtime_hours": round(random.uniform(0, 12), 2),
        "task_type": task,
        "notes": f"{task} on {e['equipment_type']} at {e['well_id']}. {random.choice(['Completed without issue','Follow-up scheduled','Replaced consumables','Calibration verified'])}",
    })

# COMMAND ----------

def to_spark_df(rows, schema_hints: dict | None = None):
    pdf = pl.DataFrame(rows).to_pandas()
    return spark.createDataFrame(pdf)

(to_spark_df(wells)).write.mode("overwrite").saveAsTable(f"{PROD}.wells")
(to_spark_df(prod)).write.mode("overwrite").partitionBy("prod_date").saveAsTable(f"{PROD}.production_daily")
(to_spark_df(equipment)).write.mode("overwrite").saveAsTable(f"{PROD}.equipment")
(to_spark_df(incidents)).write.mode("overwrite").saveAsTable(f"{PROD}.hse_incidents")
(to_spark_df(maintenance)).write.mode("overwrite").saveAsTable(f"{PROD}.maintenance_logs")

print("Tables written:")
for t in ["wells","production_daily","equipment","hse_incidents","maintenance_logs"]:
    n = spark.table(f"{PROD}.{t}").count()
    print(f"  {PROD}.{t}: {n:,}")
