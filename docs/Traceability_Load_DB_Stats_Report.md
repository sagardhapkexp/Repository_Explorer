# Traceability Load Database Statistics Report

| Field | Detail |
|---|---|
| **Prepared for** | Management review |
| **Prepared on** | 15 October 2026 |
| **SQL Server** | `NOVATECH112\S22` |
| **Purpose** | Verify actual record and link volumes in existing load / merge / branch test databases, to support planning for large-scale traceability data generation |
| **Scope** | Three databases analysed with the same counting rules |

---

## 1. Executive Summary

Three existing TopTeam databases were reviewed to understand **how many projects, records, diagrams, and formal trace links** they actually contain, and **how densely records are linked**.

| Database | Projects | Records | Formal Trace Links | Diagrams | Avg Traces / Record | Nature of Data |
|---|---:|---:|---:|---:|---:|---|
| **MergeLinksV17_21July22** | 41 | 45,418 | 523,029 | ~81 | **~11.5** | Bulk merge / link performance sample |
| **MBranch_12May_15.42out18** | 17 | 3,206 | 4,702 | ~199 | **~1.5** | Small branch / merge functional test |
| **LoadTestTraceability_05_02** | 37 | 143,442 | 576,504 | ~287 | **~4.0** | Traceability load test |

**Key takeaways for management**

1. None of these three databases match the earlier CIBC-scale target figures (~903k artifacts, ~3.8k projects, ~2.66M traces).
2. Link density is **not uniform**. Averages hide a common pattern: many records have few or no links; a smaller set of “hub” records carries most of the link volume.
3. Link *style* differs by database:
   - **MergeLinks** → almost all Business Requirement → Use Case (heavy fan-out).
   - **MBranch** → light, mixed link types (branch-test style).
   - **LoadTestTraceability** → mostly Minutes of Meeting → Business Requirement; one small project holds the majority of links.

---

## 2. Counting Rules (same for all three DBs)

| Metric | How it was counted |
|---|---|
| **Projects** | Current, not deleted rows in `UNF_PRO` |
| **Records / artifacts** | Current, not deleted rows in `UNF_ELM_IBR` |
| **Formal trace links** | Current, not deleted rows in `UNF_ELA_IBR` with association type **Traces Into** (`SAT_IND = TRC`) |
| **All links** | All current, not deleted association rows (includes child/structure, ownership, etc.) |
| **Diagrams** | Records whose type is in the diagram family (diagrams, wireframes, mind maps, etc.) |
| **Largest project** | Project with the highest current artifact count |
| **Orphans** | Current, not deleted records with **no parent**, excluding project rows themselves |
| **Links per record (distribution)** | For each record that participates in at least one formal trace, count of trace endpoints (outbound + inbound) |

---

## 3. Database 1 — MergeLinksV17_21July22

### 3.1 Overall size

| Item | Count |
|---|---:|
| Projects | **41** |
| Records (artifacts) | **45,418** |
| Formal trace links (Traces Into) | **523,029** |
| All links (every type) | **575,282** |
| Diagrams | **~81** |
| Largest project | **12,020** records (`11K_RECORDS_1.5L LINKS`, DispId 13481) |
| Orphan records (non-project) | **0** |

### 3.2 Links per record

| View | Value |
|---|---:|
| Average formal traces per record | **~11.5** |
| Average all links per record | **~12.7** |
| Records with at least one trace | **9,057** of 45,418 |
| Records with outbound traces | **2,936** (average **~178** outbound each) |
| Highest outbound from one record | **~3,168** |

### 3.3 How many records have how many links?

| Number of records | Links on that record |
|---:|---|
| **176** | Exactly **1** link |
| **1,377** | **2–5** links |
| **1,462** | **6–10** links |
| **343** | **11–20** links |
| **2,035** | **21–50** links |
| **509** | **51–100** links |
| **3,012** | **101–500** links |
| **143** | **More than 500** links |

### 3.4 Link pattern (how links were created)

- Almost all formal traces are **Business Requirement → Use Case** (~99.7%).
- Created mainly in bulk during **July–September 2022**.
- Pattern is **fan-out**: a smaller set of requirements each links to hundreds or thousands of use cases.
- Example hub: one Business Requirement (`CHANGE REQUEST 014`) links to **3,168** distinct Use Cases.

### 3.5 Plain-language summary

This database was built as a **merge / link volume sample**.  
On paper it averages about **12 links per record**, but most records have no links. Among linked records, density is high — many sit in the **100–500** range, and a few hubs exceed **500**.

---

## 4. Database 2 — MBranch_12May_15.42out18

### 4.1 Overall size

| Item | Count |
|---|---:|
| Projects | **17** |
| Records (artifacts) | **3,206** |
| Formal trace links (Traces Into) | **4,702** |
| All links (every type) | **14,530** |
| Diagrams | **~199** |
| Largest project | **593** records (`TRUNK` and its clones) |
| Orphan records (non-project) | **4** |

### 4.2 Links per record

| View | Value |
|---|---:|
| Average formal traces per record | **~1.5** |
| Average all links per record | **~4.5** |
| Records with at least one trace | **2,191** of 3,206 |
| Records with outbound traces | **769** (average **~6** outbound each) |
| Highest outbound from one record | **~1,028** |

### 4.3 How many records have how many links?

| Number of records | Links on that record |
|---:|---|
| **873** | Exactly **1** link |
| **1,232** | **2–5** links |
| **64** | **6–10** links |
| **4** | **11–20** links |
| **16** | **101–500** links |
| **2** | **More than 500** links |

### 4.4 Link pattern

Mixed functional patterns (not a single bulk type), for example:

- Business Requirement → User Story  
- Business Requirement → Use Case  
- Minutes of Meeting → Business Requirement  
- Business Requirement → Business Process  
- Use Case → Test Case  

A large share of *all* links are **child / structure** links (normal for packages and hierarchy in a branch test database).

### 4.5 Main projects

| Project | Records |
|---|---:|
| TRUNK | 593 |
| CLONE OF TRUNK | 593 |
| CLONE OF TRUNK 2 | 593 |
| KITCHEN-SINK | 499 |
| CLONE OF KITCHEN-SINK 3 | 498 |

### 4.6 Plain-language summary

This is a **small branch / merge test** database.  
Average is only about **1–2 formal traces per record**. Most linked records have just **1 to 5** links. It is useful for branch behaviour, not for large link-volume planning.

---

## 5. Database 3 — LoadTestTraceability_05_02

*(Registered SQL name: `LoadTestTraceability_05_02`)*

### 5.1 Overall size

| Item | Count |
|---|---:|
| Projects | **37** |
| Records (artifacts) | **143,442** |
| Formal trace links (Traces Into) | **576,504** |
| All links (every type) | **581,612** |
| Diagrams | **~287** |
| Largest project | **30,964** records (`PROJECT HAVING 5000 RECORDS` and clones / branches) |
| Orphan records (non-project) | **1** |

### 5.2 Links per record

| View | Value |
|---|---:|
| Average formal traces per record | **~4.0** |
| Average all links per record | **~4.1** |
| Records with at least one trace | **58,788** of 143,442 |
| Records with outbound traces | **13,288** (average **~43** outbound each) |
| Highest outbound from one record | **~499** |
| Highest inbound to one record | **~1,110** |

### 5.3 How many records have how many links?

| Number of records | Links on that record |
|---:|---|
| **45,273** | Exactly **1** link |
| **7,844** | **2–5** links |
| **2,154** | **6–10** links |
| **445** | **11–20** links |
| **1,554** | **21–50** links |
| **1,020** | **101–500** links |
| **498** | **More than 500** links |

### 5.4 Link pattern

Dominant pattern:

- **Minutes of Meeting → Business Requirement** — **481,867** links (~84% of all formal traces)

Other notable patterns:

- Product Requirement → Business Requirement (~25,400)  
- Business Requirement → Functional Requirement (~24,664)  
- Feature → Business Requirement (~12,426)  
- Business Requirement → Use Case (~5,860)  

Nearly all associations in this database are formal traces (very little non-trace noise).

### 5.5 Project distribution (important)

| Project | Records | Formal Traces | Avg Traces / Record |
|---|---:|---:|---:|
| Unnamed project (DispId 10206) | 1,548 | **507,602** | **~328** |
| PROJECT HAVING 10000 RECORDS | 10,698 | 20,502 | ~1.9 |
| PROJECT HAVING 5000 RECORDS (+ clones) | 30,964 each | 11,050 each | ~0.4 |
| PROJECT HAVING 2000 RECORDS | 2,050 | 1,996 | ~1.0 |
| PROJECT HAVING 1000 RECORDS | 1,057 | 1,006 | ~1.0 |

**Note:** Project names such as “5000 RECORDS” do **not** match current counts; those projects now hold ~31k records each.  
One relatively small project holds most of the link volume.

### 5.6 Plain-language summary

This is a **traceability load-test** database with the **largest record count** of the three (~143k) and ~577k formal traces.  
Overall average is about **4 links per record**. Most linked records have **exactly one** link; density is concentrated in one small, heavily linked project.

---

## 6. Side-by-Side Comparison

| Metric | MergeLinks | MBranch | LoadTest Traceability |
|---|---:|---:|---:|
| Projects | 41 | 17 | 37 |
| Records | 45,418 | 3,206 | **143,442** |
| Formal traces | 523,029 | 4,702 | **576,504** |
| All links | 575,282 | 14,530 | 581,612 |
| Diagrams | ~81 | ~199 | ~287 |
| Max records in one project | 12,020 | 593 | 30,964 |
| Orphans (non-project) | 0 | 4 | 1 |
| Avg traces / record | **11.5** | **1.5** | **4.0** |
| Records with exactly 1 link | 176 | 873 | **45,273** |
| Records with 500+ links | 143 | 2 | 498 |
| Dominant link style | REQ → Use Case (bulk fan-out) | Mixed, light | MoM → Business Requirement |

---

## 7. Reference vs Target (context)

Earlier planning discussed approximate **CIBC-scale** targets:

| Target item | Approximate target | Closest observed in these 3 DBs |
|---|---:|---|
| Projects | ~3,867 | 41 (MergeLinks) |
| Artifacts | ~903,386 | 143,442 (LoadTest) |
| Formal traces | ~2,666,363 | 576,504 (LoadTest) |
| Diagrams | ~12,400 | ~287 (LoadTest) |
| Max records in one project | ~6,479 | 30,964 (LoadTest) / 12,020 (MergeLinks) |
| Orphans | ~940 | 0–4 |

**Conclusion:** These three databases are valuable **reference patterns** for how links were historically created, but they do **not** currently contain CIBC-scale volume. Achieving those targets requires a dedicated generation approach (not reuse of these DBs as-is).

---

## 8. Recommendations for Planning

1. **Use MergeLinks** as the model for **dense REQ → Use Case fan-out** (~10–12 traces/record overall; much higher on hub records).
2. **Use LoadTestTraceability** as the model for **large record count with moderate average density** (~4 traces/record), noting that volume may be concentrated in few projects.
3. **Do not use MBranch** for volume targets — it is a functional branch-test set only.
4. For any new large dataset, define acceptance counts with the **same counting rules** listed in Section 2, so reported numbers stay comparable.

---

## 9. Document Control

| Item | Value |
|---|---|
| Report title | Traceability Load Database Statistics Report |
| Databases covered | MergeLinksV17_21July22; MBranch_12May_15.42out18; LoadTestTraceability_05_02 |
| Server | NOVATECH112\S22 |
| Analysis date | 15 October 2026 |
| Method | Direct SQL verification against live database tables |

---

*End of report*
