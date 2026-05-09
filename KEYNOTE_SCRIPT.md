# Keynote Script: Subsurface IQ (5-minute hackathon demo)

Open with the chat surface. Dark theme. No props.

## 0:00 - 0:30 - Set the stage

> "Upstream engineers spend hours hunting through scattered well reports,
> reservoir studies, and HSE files, then jump to a SQL tool to pull
> production data, then assemble an answer in their head. Subsurface IQ
> collapses that into one chat. Watch."

Click **Chat**.

## 0:30 - 1:30 - Doc-only path (RAG)

Type:

> Summarise the latest reservoir study for the Permian basin.

Point out the agent trace chips firing left to right:

- Routing: doc
- Querying documents...
- Docs: 6 chunks
- Synthesizing

Show the cited answer. Click a citation -> opens the actual PDF in the UC
volume. Say:

> "Real synthetic doc, real Vector Search, real citation back to a
> governed UC volume. No mocks."

## 1:30 - 2:30 - Data-only path (Genie)

Type:

> Top 5 wells by oil production this quarter.

Show:

- Routing: data
- Querying Genie...
- Genie: 5 rows
- Synthesizing

Expand **Show generated SQL**. Point at the SQL Genie wrote against the UC
tables. Say:

> "The agent never wrote SQL by hand. Genie did. Every query is auditable
> and lineage-tracked because everything is one UC."

## 2:30 - 3:30 - Multi-agent fan-out

Type:

> Compare Well-014 production to its completion design.

Show:

- Routing: doc + data
- Both agents fire in parallel
- Synthesizer merges into one answer with both PDF citations and a small
  result table inline.

> "This is the part that's hard to do without Databricks: the agent reads
> the well report, queries the production table, and grounds both into one
> synchronized answer. Every agent step ran on Databricks. The model is
> Claude Sonnet 4.6 served on the Mosaic AI Gateway."

## 3:30 - 4:30 - Show the platform

Click **Wells**. Show 50 wells across 5 basins on a dark map. Click a marker.

Click **Production**. Show realistic Arps decline curves.

Click **Documents**. Show ~80 PDFs by type and basin.

Click **Governance**. Hit the punchline:

> "Tables, schemas, the Vector Search index, the Genie space, the model
> serving endpoint - one catalog. Lineage, access control, audit, all
> uniform. This is the part the team gets for free with UC."

Click **Architecture**. Animated SVG.

## 4:30 - 5:00 - Land it

> "What you just saw was built in a day, on the same primitives the
> Innovation Factory engineers will use tomorrow. Genie. Vector Search.
> Foundation Model API. Unity Catalog. That's the stack. That's the bar."

End on the Architecture slide.
