# AUD/SUD Objective Monitoring and Clinical Intelligence System

## Final Integrated Blueprint — v1.9

**Date:** 3 December 2026  
**Document type:** Authoritative system architecture and technical specification  
**Application:** Longitudinal clinical review during supervised AUD/SUD monitoring

This blueprint defines the selected seven-bucket architecture, its operating mechanisms, shared evidence contracts and clinical review workflow. Experimental findings are consolidated in Section 11, with their respective evaluation scopes. It supersedes the earlier integrated blueprint for system design; the original research and experimental reports remain the records of their respective studies.

## Contents

1. System purpose and technical contributions
2. Integrated architecture and ownership
3. Buckets 1–3: sensing, synchronization and recording infrastructure
4. Bucket 4: signal processing and quality
5. Bucket 5: physiological context and personalization
6. Bucket 6: physiological ML and clinical intelligence
7. Shared evidence model and revision propagation
8. Bucket 7: longitudinal review and interfaces
9. Application architecture and technology stack
10. Integrated clinical review workflow
11. Experimental foundation and results
12. Source documents and technical references

---

## 1. System purpose and technical contributions

The system combines wearable physiological monitoring, reliable multimodal recording reconstruction, personalized physiological evidence, machine learning and language-model-assisted clinical intelligence. Its purpose is to help clinicians navigate a longitudinal monitoring course, identify informative physiological intervals, investigate their relationship to documented clinical events and prepare source-linked clinical handoffs.

The initial application is review of a documented alcohol-withdrawal monitoring course. Clinicians can examine continuous physiological trends, repeated standardized assessments, patient-reported symptoms, documented observations and medication or intervention records within the same temporal evidence framework. The system supports clinical review; diagnosis, withdrawal severity assessment and treatment decisions remain with the clinician.

### 1.1 Technical contributions

| Contribution | Mechanism | Operational value |
|---|---|---|
| Source-authoritative multimodal recording preservation and reconstruction | Independent durable recording, verified archive custody, inventory-based selective recovery and revision-aware time mapping | Preserves authentic recordings and reconstructs corresponding physiological evidence following communication or archival interruptions |
| Assessment-based physiological personalization | Documented standardized assessments, named personal references and context-qualified longitudinal comparisons | Makes within-person changes interpretable without relying on generic population normality or automatic rest discovery |
| Personalized multimodal physiological episode discovery and prioritization (M1) | Condition-aware gradient boosting, personalized ECG/EDA inputs, temporal consolidation and learned-pattern ranking | Surfaces candidate physiological intervals for focused longitudinal inspection |
| Source-grounded clinical intelligence (D1/D2/D3) | Structured clinical extraction, constrained evidence investigation, independent handoff evidence selection and verified composition | Connects physiological and documentary evidence through interpretable clinical investigation and synthesis |

The contributions share the same recording, time, quality, reference and provenance contracts. The learned physiological pattern score drives review navigation; deterministic operations establish numerical evidence; language models interpret clinical text, questions and evidence-linked narratives.

## 2. Integrated architecture and ownership

```mermaid
flowchart TD
  B1["B1 · Chest and wrist sensing / durable source recording"] --> B2["B2 · Android gateway / synchronization / transfer"]
  B2 --> B3["B3 · RADAR / Kafka / verified archive / reconciliation"]
  B3 --> B4["B4 · Signal reconstruction / quality / features"]
  B4 --> B5["B5 · Context / assessment references / changes"]
  B5 --> E["Shared longitudinal evidence layer"]
  E --> M1["B6 M1 · Personalized physiological ML"]
  C["Clinical notes / structured records / patient reports"] --> D1["B6 D1 · Clinical extraction"]
  D1 --> E
  M1 --> O["B6 · Shared deterministic evidence operations"]
  E --> O
  O --> P["Ranked physiological review episodes"]
  O --> D2["B6 D2 · Clinician-directed investigation"]
  E --> D3["B6 D3 · Independent handoff selection / synthesis"]
  P --> D3
  P --> B7["B7 · Clinician workspace / patient companion"]
  D2 --> B7
  D3 --> B7
  B7 -. guided assessment metadata .-> B5
  B7 -. authorized clinical input .-> C
```

The diagram expresses logical information flow, not a requirement for a microservice per component. D2 and D3 can work with authorized evidence independently of M1 and each other. D3 selects its own evidence bundle; ranked episodes are one input category rather than a filter on the whole clinical record.

| Bucket | Responsibility | Primary output |
|---|---|---|
| 1. Sensing & Hardware | Acquire and timestamp original chest and wrist signals; maintain first durable copies and source inventories | Immutable source recording blocks and metadata |
| 2. Synchronization & Data Communication | Manage two BLE links, separate clock mappings, durable phone journal and indexed live/backfill transfer | Authorized original recordings, clock and inventory records |
| 3. Data Infrastructure & Management | Authenticated ingestion, independent broker observation, verified archival, selective reconciliation and availability revisions | Authentic accessible recording evidence and source-time support |
| 4. Signal Processing & Quality | Reconstruct streams, assess quality and derive method-specific measurements | Qualified physiological features, timing, support and provenance |
| 5. Physiological Context & Personalization | Annotate movement/environment context, construct personal reference projections and compare observations | Context-qualified physiological evidence and named references |
| 6. Multimodal Inference & Interpretation | M1 physiological pattern inference and prioritization; D1 extraction, D2 investigation, D3 synthesis; shared deterministic evidence operations | Learned pattern evidence, review episodes, clinical assertions, investigations and handoffs |
| 7. Longitudinal Review & Interface | Role-specific presentation, guided assessment, clinical/patient information contribution and evidence review | Clinician workspace and patient companion |

Buckets 1–3 preserve measurements, Bucket 4 determines their physiological usability, Bucket 5 establishes personal context, Bucket 6 discovers and investigates evidence, and Bucket 7 makes it accessible. None of the downstream operations changes original recorded values.

---

## 3. Buckets 1–3 — Sensing, synchronization and recording infrastructure

### 3.1 Bucket 1: Sensing & Hardware

The system uses two independently recording wearable nodes with ESP32-S3-WROOM-1-N16R8 controllers and local eMMC storage. Each node acquires and timestamps its own sensor streams, maintains a durable indexed recording log and communicates with the Android gateway over BLE.

| Node | Selected component | Nominal recording configuration |
|---|---|---|
| Chest | MAX30005 | Single-lead ECG, 512 samples/s |
| Chest | ICM-42688-P | Three-axis accelerometer and gyroscope, 200 Hz |
| Wrist/forearm | MAX86173 optical AFE, SFH7016 emitters, two VEMD8080 photodiodes | Multichannel green/red/IR optical acquisition, 200 frames/s; retain actual channel/slot identity |
| Wrist/forearm | **ProtoCentral tinyGSR v3** | DC skin conductance, 4 recorded samples/s |
| Wrist/forearm | TMP117 | Local skin-surface temperature, 1 sample/s with averaging |
| Wrist/forearm | ICM-42688-P | Three-axis accelerometer and gyroscope, 200 Hz |
| Wrist/forearm | Ambient temperature/humidity sensor | Environmental context, with configuration and units recorded |

The nominal rates define the selected acquisition plan. Actual sample/frame descriptors, channel configuration and original timestamps accompany recorded values. Physical assembly follows a documented battery-powered, electrically safe sensing arrangement; the electrode interfaces are subject to the applicable human-use safety procedure.

#### 3.1.1 DC electrodermal sensing

ProtoCentral tinyGSR **v3** provides conventional DC skin-conductance measurement. The manufacturer describes an approximately 0.5 V constant-voltage transimpedance front end with an OPA2333 amplifier, 39.2 kΩ feedback resistor and differential TLA2022 12-bit ADC. The board communicates over I²C, with a default address of 0x48, and includes a 100 kΩ calibration resistor corresponding to 10 µS [H1–H3]. The system selects 3.3 V operation and a nominal 4 Hz recording cadence, consistent with the WESAD wrist EDA sampling rate used by the ML recipe.

| Item | Design specification |
|---|---|
| Electrode arrangement | Two Ag/AgCl electrodes at a documented wrist/forearm skin site, secured with consistent placement and contact |
| Recorded quantity | Original signed differential ADC counts, acquisition timestamps and quality/diagnostic metadata; converted conductance is reproducible from the recorded configuration |
| Conversion | DC skin conductance in µS using differential voltage, excitation voltage, feedback resistance and calibration scale |
| Calibration | Board revision, ADC range/scale, calibration identity and resistor self-check recorded; known resistance standards establish the usable range |
| Acquisition quality | Retain contact, over-range/saturation and invalid-reading states; preserve original counts before software smoothing or clamping |

The conversion is

`G_µS = 10^6 × V_diff / (V_exc × R_f) × calibration_scale`.

The ADC configuration supplies the counts-to-voltage scale. Raw counts and diagnostic flags remain authoritative; a clipped or saturated reading is not converted into an accepted physiological zero. Sampling/aggregation is timestamped and versioned; any filtering or decimation has a defined response and does not fabricate samples across gaps.

The EDA pathway uses a DC conductance measurement class consistent with the selected model's training modality. Measurement site, calibration, support and method compatibility remain part of the model's normal input-admission contract. This makes the system internally consistent without treating a sensor model name as a guarantee of numerical interchangeability.

#### 3.1.2 Independent recording and source inventory

Each node owns the first durable copy of the authentic measurement. It seals approximately one-second recording blocks containing actual sample counts, channel identities, native time descriptors and immutable recording identity. Blocks are retrievable by indexed ranges, including after reboot. The same block is used for live and historical delivery.

A block identity binds authorized recording session, physical source/device role, boot/clock epoch and monotonic block sequence. A digest covers the canonical immutable header and payload, including original sample timing, modality/channel counts and configuration/calibration references. Transport serialization is separate from the canonical identity. A clock-map correction changes mapped event time, not original bytes.

The persistent source inventory describes committed IDs/digests or compact indexed ranges with individual digest lookup, original sample extents, explicit acquisition gaps, custody/retirement state and inventory revision. A declared complete-through sequence/tick or sealed epoch defines completeness only within that extent. Metadata survives authorized raw retirement and has reserved storage. Unknown inventory is distinct from an explicit acquisition gap. Storage-pressure events retain loss/admission status rather than silently overwriting originals.

### 3.2 Bucket 2: Synchronization & Data Communication

The gateway is a custom RADAR passive Remote Monitoring Technology (pRMT) Android integration with chest and wrist source providers and common BLE, time and recovery code. It reuses RADAR enrollment, source management, authorization, connectivity and Commons submission mechanisms. Both wearables are BLE GATT peripherals using the ESP-IDF NimBLE baseline, and Android is the central.

```mermaid
flowchart LR
  C[Chest eMMC log] -->|BLE blocks and index| A[Android pRMT]
  W[Wrist eMMC log] -->|BLE blocks and index| A
  A --> J[(Private SQLite raw journal)]
  J --> S[Controlled Commons REST sender]
  S --> G[Authenticated RADAR Gateway]
  G --> K[(Persistent Kafka)]
  A -. inventory and clock maps .-> G
```

#### 3.2.1 Transfer and durability

- Both sources continue acquiring locally during disconnection within their recording/storage policies. Live blocks and indexed historical blocks have identical immutable identities.
- The gateway reconstructs fragmented control and data messages within negotiated ATT payload limits, validates complete blocks and commits them transactionally to one private SQLite raw journal before issuing a phone-durable acknowledgement. Fragment transfer, retries and acknowledgements are idempotent at block identity level.
- The controlled uploader reads this journal directly and calls the version-matched authenticated Commons REST sender, bypassing the stock raw-data cache/uploader path. Reuse normal pRMT lifecycle and authorization. Wi-Fi is preferred; cellular use follows configured authorization and connectivity policy.
- Prioritize ongoing recording while allocating spare transfer capacity to indexed historical recovery. Retry ambiguous or partial server delivery with the same original identity/digest, never new synthetic identities.
- Device identity is bound to authorized project, participant, recording session and source role. Enrollment/binding history is retained; a participant change cannot relabel pending originals.

#### 3.2.2 Independent clock mapping

The chest and wrist clocks are separate domains, with original monotonic ticks and a new epoch on reset. Gateway time exchanges establish per-node clock-map observations linking native ticks to event time, with offset/drift estimates, mapping revision, validity interval and uncertainty. Phone wall-clock changes are represented as mapping context rather than modifications of source ticks.

All mapped intervals retain the map used and its uncertainty. Time-sensitive cross-node or clinical comparisons require compatible time alignment; node-relative measurements can remain available when absolute mapping is uncertain. Late maps may revise the affected event-time range without changing the native recordings.

### 3.3 Bucket 3: Data Infrastructure & Management

The recording pipeline combines selected RADAR components with the source-authoritative preservation mechanism. The reference integration baseline is pRMT v1.3.6, Commons Android v1.6.6 and Commons v0.15.0; Gateway commit `1273e15c1860c5b347d89025eb5e4355a1ecfbd4`, catalog baseline `a05361538391f7a4b8765588a501fe1f85f523ea`, and compatible Portal 2.0.0 / Confluent 7.6.0 lab components [P2, P3]. The Management Portal handles study/source registration and authorization. Avro and the schema registry define versioned recording envelopes, inventory and clock-map records. The Gateway produces natively to a persistent Kafka broker with explicit producer acknowledgement/idempotence configuration. MinIO holds original recordings; PostgreSQL holds queryable manifests, evidence metadata and revision state.

```mermaid
flowchart LR
  G[RADAR Gateway] --> K[(Kafka)]
  K --> O[Independent metadata observer]
  K --> A[Verified archive consumer]
  A --> M[(MinIO originals)]
  O --> P[(PostgreSQL recording manifest)]
  A --> P
  P --> R[Coverage and selective reconciliation]
  R -. repair / retirement eligibility .-> J[Phone and source logs]
  K --> B4[Bucket 4 live reader]
  M --> B4
  R -->|Affected intervals / revision| B4
```

#### 3.3.1 Receipt and custody semantics

| Checkpoint | Definition |
|---|---|
| L0 — radio received | Fragments arrived in Android memory |
| L1 — validated | Complete block identity, encoding and digest validated in memory |
| L2 — phone durable | Original block committed under its authorized binding in the SQLite journal |
| L3 — server accepted | Independent observation of matching canonical identity/digest/binding in Kafka |
| L4 — archive verified | Original bytes written to immutable object storage, independently read back and verified, and the manifest reference committed |

The system uses at-least-once delivery and digest-based idempotence. An HTTP success is a request-level outcome, not an individual L3 or L4 receipt. Normal upload ends on observed L3, but source and phone retain authentic originals until matching L4, minimum age and the explicit retirement policy authorize deletion. Known invalidation prevents further retirement. A historical receipt records what happened at its issue time; current retrievability is separately represented.

The archive worker advances its Kafka offset after verification/manifest commit or a durable conflict decision. An orphan object after a crash can be reconciled; replay after a completed manifest commit is idempotent. Initial archive objects use block-level identity; immutable packing retains per-block digests and offsets. No raw waveform arrays are duplicated in PostgreSQL.

#### 3.3.2 Source-authoritative availability

For a source `s`, inventory revision `r` and observation snapshot `q`:

- `I_s(r)` is the set of known committed original identities/digests in the declared inventory extent.
- `K_s(q)` is the set of matching originals currently retrievable through Kafka (including a validated live record held by the active processing operation).
- `V_s(q)` is the set of independently verified archive originals with successful resolution at the observation.
- `P_s(q) = K_s(q) ∪ V_s(q)` is current processing access through the authorized live/historical paths.
- `D_s(q) = I_s(r) − V_s(q)` is the known archive deficit, not necessarily an unavailable processing interval.

These sets separate recorded existence, processing access and verified archival coverage. A stored offset/object locator is a candidate until resolved. A valid original received before its inventory association can support explicitly provisional processing; later authoritative inventory conflict invalidates or supersedes its dependent evidence. A never-recorded acquisition gap is not a transport deficit. Pending, confirmed unavailable, conflicting and unknown states are distinct.

Source-time support is the union of actual recorded sample/frame intervals for each stream, using its native descriptors and the specified clock mapping. Joint support is the intersection of compatible mapped stream support. Nominal block span, acquisition support and measurement quality are distinct. The ECG–PPG experimental endpoint measures corresponding recording availability, not a universal downstream requirement.

#### 3.3.3 Independent broker observation and selective reconciliation

A metadata-only observer consumes Kafka independently of the archive worker. It validates canonical identity/digest/binding, records topic incarnation, partition, offset, observation time and L3/checkpoint, and commits its metadata before consumer offset advancement. It retains candidate locations for valid duplicates and compact historical acceptance. Raw record bodies are discarded after observation. Fresh broker boundaries and bounded exact reads distinguish candidate locations, expired history and current matching originals; raw topics use delete retention rather than compaction.

Reconciliation compares source inventory with archive verification and current access observations. Normal initial upload, indexed backfill and broker replay have priority. When a recoverable archive deficit requires repair, the backend requests the retained original from the phone journal first, then the source index. Requests are bounded and deduplicated per identity/digest; progress checks and finite retry backoff avoid indefinite waiting and redundant bulk transfer. Repair completion is verified archival, not broker acceptance. Confirmed missing/corrupt archive content revokes current verification; transient access failure is represented as uncertainty and rechecked. An actual acquisition gap is never filled by generated samples.

#### 3.3.4 Raw reader and change contract

Bucket 3 exposes an authorized live Kafka reader, verified historical resolver, recording manifest query and revision cursor. The handoff includes original identity/digest, source binding, sample/channel descriptors, native and mapped timing, calibration/configuration, inventory extent, receipt history, access status and uncertainty.

Each material change records a monotonically increasing per-session revision, parent revision, affected streams/native intervals, old/new mapped extent, reason and as-of time. The durable change row is committed with the manifest and can be polled by downstream consumers. Bucket 4 determines method-dependent affected-window recomputation. An archive-only provenance change with unchanged accessible input does not require recomputing physiology.

---

## 4. Bucket 4 — Signal Processing & Quality

Bucket 4 is the deterministic measurement layer. It reads authentic source recordings, reconstructs streams on their native and mapped time axes, performs modality-specific quality assessment, and publishes defined physiological features with actual support and provenance. It owns signal processing and feature acceptance; personal comparison eligibility belongs to Bucket 5.

### 4.1 Measurement inventory

| Modality | Selected outputs | Measurement semantics |
|---|---|---|
| Chest ECG | Accepted QRS/beat intervals, ECG heart rate, conditional NN-qualified RMSSD and SDNN | Beat validity, waveform quality and normal-interval eligibility are separate; HRV uses an explicitly defined compatible observation window |
| Wrist multichannel PPG | Quality-qualified pulse rate, optical-channel identity and pulse/channel support | Retain LED/photodiode/slot streams and gains; use suitable quality-qualified optical channels; pulse rate is not interchangeable with ECG HR |
| Wrist DC EDA | Conductance level, median, endpoint trend and compatible temporal changes; tonic/phasic features where method-qualified | Convert original ADC measurements to µS, preserve calibration/site/contact and support; distinguish missingness from observed zero |
| Chest/wrist IMU | Per-node acceleration, gravity and angular-velocity summaries, movement intensity; qualified wrist oscillatory-motion descriptors | Independent sensor frames and mounting; oscillatory movement is not clinical tremor severity; 10 s windows / 5 s stride, 0.25 Hz gravity separation baseline |
| Skin temperature | Local skin-surface temperature and supported trends | Site/contact and thermal context; not core temperature |
| Environment | Ambient temperature/humidity summaries | Measured contextual information, not automatic compensation or clinical inference |

Signal processing uses method-specific feature definitions and quality criteria. Original recordings are preserved before conditioning. Beat detection, waveform artifact checks, optical selection, conductance range/contact checks, IMU filtering and thermal support are traceable to their respective method/configuration versions. Features are reported only within their actual measurement meaning.

### 4.2 Quality and support contract

| Level | Meaning |
|---|---|
| Recording availability | Authentic original exists and is accessible within the observed inventory/access scope |
| Acquisition/signal validity | Contact, artifact, range, saturation, lead/channel and timing status |
| Beat/pulse/event validity | Accepted detected events supporting a particular estimator |
| Feature acceptance | Accepted measurement or explicit rejected/insufficient/not-applicable state with reasons |
| Context and comparability | Bucket 5 annotation and policy-specific eligibility; not inferred solely from signal acceptance |

Every feature includes its nominal interval, actual support geometry where available, valid sample/event counts or fractions with denominator, measurement method/site/unit, clock/map uncertainty, quality decisions and resolvable source IDs. Sparse samples, valid beat intervals and continuous high-rate streams have different support semantics. An accepted feature window is not necessarily full raw-sample support throughout that window. Overlapping windows are never double-counted in coverage calculations.

### 4.3 Exact ML-compatible feature projection

Alongside ordinary measurement features, Bucket 4 produces fixed, non-overlapping, aligned 60-second windows for M1. The projection reproduces the selected experimental recipe [P6, P7]. Its grid is anchored to the recording session/assessment time contract; window boundaries and processing definitions remain fixed for the relevant model/reference epoch.

For each window `w`:

| Quantity | Definition |
|---|---|
| `H_w` | Median of eligible 10-second ECG subwindow heart rates; each rate = 60 / median valid RR interval in seconds |
| `G_w` | Median valid DC conductance in µS over the 60-second window |
| `G_first`, `G_last` | Median valid conductance in the first and last 15 seconds, respectively |
| PPG qualification | Preserve the original paired PPG eligibility gate as part of the evaluated recipe; PPG pulse rate is not a model predictor |

The frozen cardiac qualification applies to ECG and PPG separately: at least 90% finite support per 10-second subwindow; flatline longer than one second is invalid; maximum gap one second; detection on valid runs of at least three seconds; plausible adjacent RR or pulse intervals of 0.30–2 seconds; at least four valid intervals and at least 80% plausible contiguous intervals, without bridging unsupported gaps. Count-rate consistency requires agreement within the greater of 12 bpm and 20% of interval rate. At least five of six subwindows must qualify for each cardiac modality. The ECG detector uses NeuroKit cleaning and peak detection without artifact-correction substitution; PPG uses Elgendi cleaning and peak detection. Each modality aggregates its own accepted subwindow rates by median. EDA requires at least 90% finite nonnegative support over the window and in both endpoint segments, with device/contact/range qualification. Constant conductance is flagged and interpreted with contact evidence rather than assumed invalid by itself. These are classifier-specific engineering eligibility definitions, not clinical thresholds or a replacement for other Bucket 4 feature rules.

The projection carries the underlying observation IDs, alignment support, site/method/configuration and reference eligibility metadata. ECG and PPG remain distinct measurements. Native valid support is preserved; disconnected samples are not bridged, missing predictors are not imputed, and arbitrary overlapping feature summaries do not replace the specified minute aggregation.

### 4.4 Live and replay consistency

Processing uses versioned definitions over known source evidence at a declared snapshot. On source recovery, clock correction, quality revision or authoritative invalidation, recompute affected windows with the method's required surrounding context. Superseding observations link back to their prior revisions. A replay over the same compatible original input and definitions yields the same deterministic features, independent of delivery order.

## 5. Bucket 5 — Physiological Context & Personalization

Bucket 5 organizes reliable measurements around each individual's documented reference condition. Continuous passive recording is complemented by standardized assessments. This supports within-person longitudinal interpretation without requiring automatic rest discovery or mandatory multi-day history.

### 5.1 Context annotation

Associate physiological observations with supported same-node chest/wrist movement, time and available environmental context using compatible temporal overlap. Preserve contact, site, method and relevant context qualifications. Motion descriptors provide evidence about movement, not proof of rest, sleep or a particular clinical state. Unknown context remains explicit.

### 5.2 Guided assessment and reference establishment

The clinician or authorized patient initiates an assessment in the existing interface. The selected workflow uses five minutes of seated acclimatization followed by five minutes of seated recording. The assessment records its actual start/end, condition, procedure, interruptions and completion/adherence. Wearables continue normal recording. The initial reference is the person's observed condition at that assessment, not a declaration of pre-withdrawal health or physiological normality.

Two distinct reference projections can be created from the same assessment recording. They are independent in eligibility and purpose.

| Policy | Construction | Consumer |
|---|---|---|
| General descriptive reference | Median of accepted, compatible non-overlapping feature estimates in the designated recording interval; ECG HR is primary | Descriptive comparisons, D2 and D3 |
| Classifier-specific reference | Mean of qualified 60-second HR summaries and mean of qualified 60-second conductance medians in the designated five-minute recording interval; at least 3 of 5 original paired-qualified slots | M1 input projection |

The classifier reference uses the paired ECG/PPG/EDA admission policy of the selected recipe. For each valid slot, retain its input IDs and support. Let `H_r` and `G_r` be the resulting means. The general HR reference may remain valid when the classifier-specific reference cannot be constructed. Neither policy substitutes for the other.

Each reference records participant, assessment ID, named policy, metric/method/site/unit, interval and condition, actual support, calibration and feature versions, reference ID/version, effective epoch and as-of availability. A single supported session is sufficient to establish an initial descriptive reference. Authorized selection of a new reference creates a new epoch; historical results retain their original reference. Automatic rolling adaptation is not part of the selected design.

### 5.3 Longitudinal comparison

The general descriptive change is `target measurement or assessment median − selected personal reference`, expressed in the original physical unit.

| Comparison type | Meaning |
|---|---|
| Matched assessment | Same participant, compatible measurement method/site, supported target and reference, documented comparable procedure and adequate adherence |
| Passive descriptive | Compatible passive observation relative to the named personal reference, with different/unknown condition stated |
| Unavailable or indeterminate | Required support, comparability or reference unavailable; retain eligible underlying measurements and reason |

The classifier uses its own mean reference differences as model inputs; these are not promoted to matched assessment changes. A passive walking observation can be described relative to the reference without implying a comparable seated assessment. Timing, medication documentation and context remain visible for interpretation.

### 5.4 Output contract

Bucket 5 publishes the accepted feature or reference-linked projection with context, assessment ID/condition, applicable named reference and version, comparison type/status, signed difference when defined, actual support and source lineage. It does not construct review episodes or perform arbitrary query-dependent aggregations; these belong to Bucket 6 shared evidence operations.

---

## 6. Bucket 6 — Multimodal Inference & Interpretation

Bucket 6 provides one clinical-intelligence subsystem with four complementary capabilities. M1 interprets physiological feature combinations through a trained model. D1 extracts source-linked clinical information. D2 investigates clinician questions using constrained deterministic operations. D3 selects and synthesizes longitudinal evidence. All four consume common authorized evidence interfaces.

### 6.1 M1 — Personalized Multimodal Physiological Episode Discovery and Prioritization

M1's dedicated responsibility is to **surface and prioritize physiological intervals for longitudinal clinical review**. It operates as qualified windows become available and is independent of a clinician initiating an investigation. Its learned signal is the resemblance of the combined physiological response to the controlled acute mental-stressor task used for model training. This is a review-discovery criterion, not a clinical risk score or a diagnosis.

#### 6.1.1 Selected model and exact inference contract

The selected model is the condition-aware, four-feature gradient boosting classifier with a five-minute mean reference and an unadjusted population operating threshold. The evaluated identifiers are `R5_mean_GBT_pooled` (Stage 2F) and `GBT_mean_pooled_global` (Stage 2G). The model uses WESAD chest ECG and wrist EDA; TSST task windows are the positive experimental condition, and baseline, amusement and meditation are non-target conditions. The training objective gives weight to discrimination across all these conditions.

The ordered input vector is:

`x_w = [H_w, H_w − H_r, G_w − G_r, G_last − G_first]`

| Input | Unit | Meaning |
|---|---|---|
| `H_w` | bpm | Current qualified ECG heart rate |
| `H_w − H_r` | bpm | Change from the classifier-specific HR reference |
| `G_w − G_r` | µS | Change from the classifier-specific EDA reference |
| `G_last − G_first` | µS | Conductance endpoint trend within the minute |

| Parameter | Selected specification |
|---|---|
| Preprocessing | Training-weighted StandardScaler, fitted only on training rows |
| Estimator | Scikit-learn GradientBoostingClassifier, binary log loss |
| Number of stages | 50 |
| Maximum tree depth | 2 |
| Minimum samples per leaf | 8 |
| Learning rate | 0.05 |
| Seed | 20261125 |
| Weighting | Equal participant mass; half target stress and one sixth each non-target phase per participant; normalize mean weight to one |
| Operating-point selection | Participant-cross-fitted logit scores; threshold search from −4 to 4 in 0.25 increments, maximizing condition-aware balanced accuracy; ties nearest zero, then lower |
| Score adjustment | None; one frozen population threshold for the exported model |

The model package consists of scaler, fitted estimator, numeric threshold, ordered feature schema, reference/qualification policy, training configuration and immutable version/hash. Use the frozen recipe to derive the operating threshold from development-participant cross-fitted scores, then fit the package on the eligible development participants. Experimental outer-fold thresholds are not deployment constants.

For an eligible minute, the model produces `p_w` as its target-class probability-like output. Clip to `[10^-7, 1 − 10^-7]` and compute:

`u_w = log(p_w / (1 − p_w))`

`m_w = u_w − τ`, where `τ` is the frozen operating threshold.

A margin `m_w ≥ 0` qualifies the window under the M1 learned episode predicate. A larger margin indicates greater model preference for the trained target pattern. Neither `p_w` nor `m_w` is a calibrated probability of withdrawal, clinical stress severity, or clinical urgency. The model evaluates nonlinear combinations of current HR, reference-relative HR/EDA and EDA trend. Movement, HRV, temperature and PPG are not predictors; they remain available as independent quality/context evidence.

#### 6.1.2 Model applicability

Inference requires the exact ordered inputs, a valid classifier-specific named reference, the original paired PPG gate, compatible measurement method/site/configuration, accepted signal support and sufficient cross-node timing. Missing or incompatible input produces an explicit unavailable/not-applicable learned-evidence state, while independently valid physiological observations remain accessible. Supported movement and uncertain context accompany the score; the review can distinguish activity-associated patterns without labeling them as withdrawal or presuming motion is the cause. The first eligible target window follows the five-minute reference recording; it is not part of that reference.

#### 6.1.3 Learned episode construction

M1 calls the same deterministic episode-construction utility used by D2 Q3 (Section 6.2), using a fixed named rule:

| Rule field | M1 review policy |
|---|---|
| Predicate | Accepted model margin ≥ 0 |
| Input cadence | Non-overlapping 60-second windows |
| Minimum group span | One qualified minute window |
| Maximum grouping gap | Zero seconds |
| Boundary conditions | Below-threshold, unavailable, incompatible, or missing windows break the group; reference/model/measurement epoch changes also break the group |
| Result | Candidate learned-pattern episode, constituent score IDs, interval, qualified-window coverage, actual per-modality measurement support and provenance |

A group of adjacent qualified windows expresses persistence of **window-level learned pattern evidence**, not an assertion that a clinical state or the underlying waveform was continuously present throughout the group. The group span and qualifying-window union are distinct from actual valid sample support. A threshold-positive isolated window is retained for review; no arbitrary minimum of several minutes suppresses it.

#### 6.1.4 Review prioritization

For an episode `E`, its default review score is the cumulative positive model margin:

`P(E) = Σ_(w ∈ E) max(0, m_w) × Δt_w`, where `Δt_w = 1 minute` for a full qualified model window.

This is a score in margin-minutes based on the window-level estimator. It favors patterns with stronger model preference and greater persistence, without claiming an integral of continuous physiology. The calculation uses each eligible, non-overlapping window once. Episode records also retain peak margin, mean margin, qualified-window count/coverage, grouping span, actual modality-specific support and recency.

Default order is descending cumulative margin, then peak margin, then recency, with stable evidence ID as final tie-breaker. Clinicians can also sort by peak margin, duration or recency, so brief pronounced responses remain easy to find. Ranking applies within one patient, compatible model version, measurement configuration and reference epoch. The chosen review period determines the included eligible windows; partial boundary windows are identified separately and are not silently prorated. Distinct epochs are presented separately, rather than assigned one standardized clinical scale.

#### 6.1.5 Context and workflow

The engine associates candidate episodes with supported motion, symptoms, patient reports, documented assessments, medication/intervention records and other physiological features using the shared time/evidence operations. Clinical information contextualizes the pattern; it does not change the fixed physiological model score. Event-time uncertainty and action/occurrence semantics are preserved. An absence of linked symptom reports is described as no corresponding documented report in the searched scope, not evidence that symptoms did not occur.

M1 publishes its ranked episode set to the clinician workspace and the shared evidence layer. D2 can investigate a selected episode, compare compatible earlier patterns and compute coverage or event-anchored observations. D3 can include learned-pattern episodes in its independent evidence selection. Clinician-marked intervals, documented clinical events and deterministic physiological findings remain independently accessible, including intervals that M1 does not prioritize. The model is a review-navigation mechanism rather than a triage or alerting policy.

### 6.2 Shared deterministic physiological evidence operations

The engine is a logical module in Bucket 6, reused by M1, D2 and D3. It prevents duplicate interval, episode and clinical association implementations. Bucket 4 remains the authority on measurement acceptance and Bucket 5 on reference eligibility. The shared layer applies the requested admissibility policy to those existing records; it does not reprocess raw signals.

```mermaid
flowchart LR
  S[M1 qualified score records] --> P[Learned margin predicate]
  Q[D2 validated investigation plan] --> R[Configured feature/context predicate]
  P --> X[Shared episode and interval operations]
  R --> X
  X --> A[M1 prioritization policy]
  X --> B[D2 typed computed facts]
  X --> C[D3 evidence selection and aggregates]
```

| Operation | Shared contract |
|---|---|
| Evidence retrieval | Authorized participant/time scope, compatible metric/method/version, available records and exclusions |
| Rule evaluation | Typed, named and versioned predicate over accepted observation or score records, with required context/reference eligibility |
| Temporal grouping | Sort qualifying intervals; merge overlaps/touching intervals; group permitted intervening gaps only under the declared rule; retain constituent records |
| Interval operations | Union/intersection, time bounding, interval membership and explicitly defined denominators |
| Coverage | Requested interval, qualifying-window union, grouping span, actual valid support and unobserved/bridged gaps represented separately |
| Historical comparison | Same or explicitly compatible rule, method and reference policy over defined earlier scope; coverage and missingness retained |
| Clinical association | Source-attributed event selection, supported temporal anchors, possible/certain ordering and documented action/occurrence status |
| Evidence resolution | Stable IDs and as-used versions of features, scores, assessments, source records and clinical assertions |

A typed `EpisodeRule` specifies rule ID/version, metric or learned-score type, comparator and threshold, admissibility/context constraints, minimum grouping span and maximum gap, relevant reference/model configuration and authorized scope. `construct_episodes(observations, rule, scope)` returns typed episode groups and coverage/exclusion information. The M1-specific ranking is a separate deterministic operation on those groups; the general constructor does not encode the clinical meaning of the predicate.

For example, a clinician-configured rule may group accepted ECG HR windows meeting a specified threshold and movement condition, whereas M1 groups qualifying GBT scores. Both use one engine. The same grouping code serves different scientific meanings without conflating their definitions. D2 can also explicitly query the named M1 rule and return the persisted or reproducibly computed matching episode evidence.

### 6.3 D1 — Source-linked clinical-event extraction and patient-journey reconstruction

Clinical information enters through structured clinician forms, imported structured records, uploaded clinical notes and attributed patient self-reports. Structured records are imported directly with source paths and action statuses; narrative information is processed using a hosted language model under a strict extraction schema.

```mermaid
flowchart LR
  A[Notes / patient reports] --> B[Structured LLM extraction]
  C[Structured clinical records] --> D[Direct normalized import]
  B --> V[Schema and source validation / semantic support]
  D --> V
  V --> E[Versioned clinical assertions and supported occurrences]
  E --> T[Clinical timeline / D2 / D3]
```

The language model extracts atomic assertions, concept and original wording, experiencer, assertion status, documented time versus occurrence time, time precision, action state and explicitly supported relationships. Each assertion links to an exact source span or structured field. A source-locator check establishes that the source exists; semantic assessment establishes whether that source supports the specific claim; clinical review is separately recorded. Unassessed or ambiguous extractions remain inspectable candidates.

Clinical chronology preserves distinctions between symptoms reported by the patient, observed signs and clinician assessments; between a medication order, completed administration, held/not-done action and reported use; and between documentation time and event time. Multiple mentions are linked to one occurrence only where identity is supported. Unresolved links and contradictions remain visible.

D1 can run independently of wearable availability. Its output is a source-linked clinical timeline and event evidence, not an inferred causal reconstruction from sensor measurements.

### 6.4 D2 — Clinician-directed longitudinal evidence investigation

D2 maps natural-language questions to typed, bounded evidence operations. It is the central interactive capability. The LLM interprets the intent and prepares a dependency-aware plan; deterministic tools select admissible records and calculate results; a composer explains the verified evidence. The LLM does not calculate unsupported values, invent anchors or define arbitrary medical thresholds.

#### 6.4.1 Question families

| Class | Capability | Typical question |
|---|---|---|
| Q1 — Observation and coverage | Query qualified physiology/context, aggregates, measurement support and gaps | What accepted heart-rate observations were available during this interval? |
| Q2 — Named personal-reference comparison | Compare a supported target with an explicitly selected assessment reference | How did the follow-up seated HR differ from the initial assessment? |
| Q3 — Feature-defined episodes and recurrence | Apply an authorized episode rule, including the M1 learned predicate, and compare compatible history | Which qualifying episodes occurred earlier under the same definition? |
| Q4 — Clinical chronology and event-anchored multimodal investigation | Resolve supported clinical anchors, then compose Q1–Q3 operations | What physiological changes were recorded between reported symptom onset and a documented completed administration? |

Q3 includes learned-pattern recurrence and ranked episode retrieval; this extends the existing operations without adding a new investigation agent. Q4 can use a selected M1 episode as an interval anchor and inspect documentary context. Comparisons retain the requested measurement method and reference type.

#### 6.4.2 Typed tool interface

| Tool family | Deterministic responsibility |
|---|---|
| `query_observations` | Select compatible feature, personal-reference, learned-score and episode evidence within authorized time/metric scope; return accepted/eligible/excluded states, support and source versions |
| `analyze_intervals` | Interval bounds, union/intersection, statistics, named-reference comparisons, shared episode construction, recurrence, coverage and M1 ranking retrieval/calculation |
| `query_clinical_events` | Select clinical assertions and supported occurrences using concept, source, experiencer, assertion, action status and time; resolve authorized anchors |
| `resolve_evidence` | Resolve typed evidence IDs to underlying authorized sources, original recording locators, method and revision context |

The allowed metric, rule, statistic and filter types are controlled by a schema/registry. Each step uses validated parameters and typed references to prior results; the model cannot supply arbitrary SQL or execute unrestricted analysis code. Scope is set by the authenticated application, not by text inside a source or question. Numerical values, time ranges and selected source IDs are produced by the tools.

#### 6.4.3 Execution and composition

1. Bind the authorized participant, review period, evidence snapshot and effective question.
2. Generate a strict-schema plan with named operations, input/output types and dependencies.
3. Validate scope, metric/rule/reference compatibility, arguments, result references and dependency order.
4. Execute deterministic tools, assembling a compact evidence bundle of typed computed facts, source IDs, exclusions and limitations.
5. Compose a readable answer from the bundle; validate each typed finding against its exact computed fact, including units, interval, denominator, reference, operation and source revision.
6. Return the answer, computed results, evidence links and answerability status. The deterministic result remains accessible independently of narrative composition.

For exact clinical-event-bounded computations, the anchors must be unique, supported and appropriately time-resolved. Approximate or contradictory event times produce qualified ordering/bounds, supported sub-results or an explicit limitation, rather than an invented exact interval. A passive period between clinical events is not a matched assessment by default. A rule's grouping span is never mislabeled as continuously observed physiology. Fractions state their denominator, and overlapping windows are not counted twice.

### 6.5 D3 — Source-linked longitudinal synthesis and handoff

D3 creates a coherent account of an authorized review period and focus. It independently compiles an evidence bundle rather than summarizing an earlier D2 answer or only the highest-ranked M1 intervals.

1. The clinician selects participant, period and focus.
2. A deterministic selector compiles physiological trends, matched assessment changes, passive observations, relevant deterministic and learned episodes, documentary clinical assertions, missingness and conflicts. A selection/coverage manifest identifies included and excluded categories, policy, selected source IDs and known coverage.
3. Produce a deterministic structured handoff from the same bundle.
4. The hosted LLM composes an evidence-linked draft organized in a readable clinical chronology, using only that bundle.
5. Check fact preservation, numbers, event class/status, time ordering, reference/method identity, source citations and selection completeness. A correct citation is not by itself proof of semantic support.
6. Present the draft and source evidence for clinician review, edits and revision-specific approval.

The standard handoff covers the review period and monitoring coverage; key physiological changes and context; relevant learned-pattern episodes and their qualifying-window support; documented symptoms, assessments and interventions with their actual action status; supported temporal associations; uncertainties, contradictions and source limitations; and claim-level references. It reports learned patterns as model-derived evidence, not inferred causes or clinical severity. Episode frequencies and total qualified-window coverage may be summarized within compatible model/reference epochs, alongside eligible monitoring denominators. Clinical documentation remains included according to its own relevance rules even when the corresponding physiology is not M1-positive.

---

## 7. Shared evidence model and revision propagation

The shared evidence layer is a logical set of typed queryable projections and source resolvers backed by the existing PostgreSQL and original-record archive. It is not a duplicate waveform warehouse. Evidence types share participant scope, event time, availability/as-of, provenance and revision fields; each retains its specific scientific meaning.

### 7.1 Core records

| Record | Minimum information |
|---|---|
| Recording evidence | Participant/source/session/role/epoch/block identity and digest, native sample/stream descriptors, map/version/uncertainty, calibration/configuration, inventory extent/revision, current access and historical receipt states |
| Physiological feature | Metric, modality, method, site, channel, value/unit or explicit status, nominal interval, actual support geometry/count/fraction and denominator, quality/reasons, source IDs, definition and processing revisions |
| Assessment and personal reference | Documented condition/procedure, actual time/adherence, policy, metric/site/method/unit, value/support, selected reference ID/epoch/version and source links |
| Personalized observation | Feature ID, supported context, named reference and comparison eligibility/type, signed difference if defined, source and version binding |
| Learned-pattern observation | Exact minute interval and input IDs/vector/units, reference ID/version, model/scaler/threshold version, method/compatibility/quality gates, score/margin/decision or unavailable status, timing and source revisions |
| Episode evidence | Rule ID/version, participant and scope, model/reference epoch when applicable, group interval, qualifying observation IDs/union, actual modality support, exclusions/gaps, ranking components, provenance and episode revision |
| Clinical assertion | Mention ID, patient/encounter scope, concept and wording, source class, experiencer/assertion/action status, event-time bounds and precision, documentation time, exact source locator, semantic/review status and supported occurrence link |
| Investigation / handoff artifact | Effective scope, evidence-selection manifest or validated plan, typed computed facts, source versions, answer/draft and generation metadata, check results and artifact-specific review state |

EDA physiological records use `dc_skin_conductance` in µS and method/site-specific conductance features. Original ADC counts and calibration parameters remain resolvable from the source recording. Model evidence links to the exact `H_w`, `G_w`, endpoint features, PPG qualification and classifier reference. The ordinary physiological metric and the learned score are separate types.

### 7.2 Clinical evidence-use rule

An authorized record supports only the source-attributed assertion, action state, experiencer, occurrence identity and time precision established by the source and assessed semantic support. A source pointer, structural validation and clinician approval are distinct evidence states. The backend keeps negative, uncertain and historical assertions as their documented meanings. Orders and held actions never become completed administrations; reported use never becomes an independently verified administration merely through extraction. Known occurrence links prevent duplicate counting; unresolved mentions retain their identity. Clinical temporal association is not causal inference.

This rule applies uniformly to D1 publication, contextual associations with M1 episodes, D2 calculations and D3 evidence selection/composition.

### 7.3 Temporal, support and authorization semantics

- Use original acquisition time and versioned event-time mapping, not arrival time. Bind computations to an authorized evidence snapshot and preserve event-time bounds, documentation time and available-as-of time separately.
- Distinguish raw recording coverage, feature-window coverage, actual supported measurement intervals and episode grouping span. Missing or unqualified data is not a negative physiological finding.
- General matched-assessment and passive-descriptive comparisons are separately typed. Model comparisons retain the correct classifier-specific reference epoch and model version.
- Apply server-side participant and role authorization to every read, source resolution, submission, model context and review action. Uploaded text is untrusted data and cannot expand permissions or alter the allowed tool set.
- Every displayed fact is traceable to a specific computed result or admitted documentary assertion; source-access states indicate what can be resolved at the observation.

### 7.4 Revision propagation

```mermaid
flowchart TD
  R[Source recovery / clock or authority revision] --> F[Recompute affected Bucket 4 features]
  F --> P[Refresh affected Bucket 5 context / reference projections]
  P --> S[Recompute affected M1 scores]
  S --> E[Reconstruct affected episode groups and rankings]
  E --> V[Current evidence view for review / D2 / D3]
  F --> V
  P --> V
  C[Clinical assertion correction] --> V
```

A changed feature invalidates or supersedes dependent learned evidence. When a reference's constituent evidence changes, all scores using that affected reference version are recomputed for the current projection. A deliberate new reference selection creates a new epoch rather than retroactively changing historical comparison identity. Episode recomputation includes adjacent groups so newly recovered qualifying windows can join groups, and invalidated windows can split them. Recompute ranking aggregates from the current constituent score IDs, not by adding duplicate replay results. Context changes may update episode annotations independently of the physiological margin. Changes solely to archive receipt/provenance do not alter scores when their actual input and applicability remain unchanged.

The current view resolves the latest applicable evidence revisions; saved investigations, handoffs and clinical review records retain the as-used inputs and artifact revision. A revised artifact does not inherit a prior approval. Historical facts and review lineage remain inspectable even if current source access changes. This extends the same recording reconstruction principle across the entire evidence lifecycle.

---

## 8. Bucket 7 — Longitudinal Review & Interface

Bucket 7 presents the shared evidence through a desktop-first clinician workspace and mobile-first patient companion, backed by the same authorized application services. It provides evidence access and information contribution rather than separate clinical inference.

### 8.1 Clinician workspace

| Area | Selected functionality |
|---|---|
| Overview | Monitoring course, metric-specific data availability, personal assessment changes, prioritized physiological episodes and recent documented clinical events |
| Timeline | Synchronized ECG/PPG/EDA, movement/temperature context, reference/assessment intervals, clinical events, learned and deterministic episode overlays, missingness and uncertainty |
| Investigation | Contextual D2 panel entered from any selected episode, feature, clinical event or review period; display the effective scope, computed facts, limitations and evidence links |
| Clinical records | Structured record entry, note upload, source-linked D1 extraction review and patient-report inspection |
| Longitudinal handoff | Independent D3 evidence selection, deterministic handoff and source-linked AI draft, editing and revision-specific approval |

The overview and timeline both expose the M1 review queue. A card displays interval, qualified-window duration, model-pattern ranking order, cumulative and peak margin on inspection, movement/coverage context, linked clinical events and evidence revision. The clinician can navigate directly to the matching time range, inspect original measurements and reference context, and initiate D2. Alternate sorting by peak, duration and recency supports different review goals. The interface labels the queue as **learned physiological pattern prioritization**, not clinical risk or urgency.

The workspace maintains three independently visible evidence streams: ranked M1 episodes, deterministic physiological findings and documentary clinical events. Overlapping findings can be shown together on the same time axis while retaining distinct rules and sources. The full timeline, clinician-marked intervals and other evidence remain accessible regardless of rank. Display model-eligible coverage and unavailable reasons alongside the requested monitoring period.

Progressive disclosure moves from monitoring overview to time-range trends, individual measurements/episodes and original sources. Ordinary summaries and chart data are deterministic queries; they do not require an LLM request. Clinical investigation and handoff generation use their respective bounded evidence workflows. Review actions apply to the actual version being inspected.

### 8.2 Patient companion

| View | Function |
|---|---|
| Today | Recent recording availability, selected descriptive measurements and guided assessment/check-in actions |
| Trends | Understandable personal ECG HR trends, simplified movement information and optional local skin-temperature detail with coverage qualifications |
| Check-ins | Attributed patient reports and submission history; authorized guided assessment progress and completion |

The patient or clinician may initiate the documented assessment workflow. The application records actual interval and adherence rather than inferring completion from the intended schedule. Submitted reports preserve original text, author, subject and event/documentation time. Receipt, data availability and clinician review are distinct interface states. Learned scores, clinical judgments and automated risk labels are not presented as patient measurements. The patient experience supports supervised monitoring without implying an emergency response service.

---

## 9. Application architecture and technology stack

The system uses established wearable, Android and RADAR components upstream and a shared Python application backend downstream. The logical modules can run within one backend; separate deployments are not required per bucket or intelligence capability.

| Area | Selected technology or approach |
|---|---|
| Embedded acquisition | ESP32-S3, ESP-IDF/NimBLE, local eMMC, sensor-specific drivers |
| Mobile gateway | Android RADAR pRMT and version-matched Commons, private SQLite journal |
| Ingestion and study management | RADAR Management Portal, Gateway, Avro schemas and registry, persistent Kafka |
| Archive and queryable metadata | MinIO original objects, PostgreSQL recording manifest and clinical/evidence projections |
| Processing and application | Python, FastAPI-compatible backend, Pydantic typed contracts, deterministic signal and interval operations |
| Physiological ML | Scikit-learn weighted StandardScaler and GradientBoostingClassifier, CPU inference in the application backend |
| Clinical language model | Hosted structured-output/tool-capable LLM API for authorized data, bounded Python workflow |
| Clinical ingestion | Structured forms, CSV/FHIR JSON import, narrative note upload and attributed patient reports |
| Interface | Shared backend; desktop-first clinician web workspace and mobile-first patient web companion |

### 9.1 Logical backend modules and storage

| Module | Records / operations |
|---|---|
| Recording infrastructure | Source inventory, canonical block identities/digests, broker locations/checkpoints, archive verification, clock maps, reconciliation/change rows |
| Physiological processing | Feature projections, definition/quality/processing versions and original source references |
| Personalization | Assessment and reference records, compatible context and comparison projections |
| Learned evidence | Model package metadata, versioned minute-score observations, episode membership and ranking projection |
| Shared evidence operations | Authorized retrieval, interval/support computation, named rules, episode construction, clinical temporal association and source resolution |
| Clinical intelligence | Original clinical document metadata, extracted assertions/occurrence links, investigation plans/results and handoff evidence bundles/drafts |
| Review/access | Roles, patient assignment/scope, attributed submissions and artifact-specific clinical review |

Original physiological bytes remain in the source/archive path. PostgreSQL stores the queryable metadata and necessary derived evidence, including source locators and immutable version links. Document import is idempotent on stable source identity plus version/digest; retrying a document does not create duplicate mentions. Model computation is idempotent on window, input/reference/model versions and snapshot. Episode ranking is derived from its constituent score records. Authorization and data-use restrictions apply before model invocation; provider inputs contain only the evidence needed for the authorized operation.

### 9.2 Application interfaces

| Application operation | Output |
|---|---|
| `GET /participants/{id}/timeline` | Authorized method-specific observations, context, reference/assessment overlays, clinical events, episodes and coverage |
| `GET /participants/{id}/review-episodes` | Scoped, versioned M1 episode ranking with eligibility/coverage and alternate sorting |
| `POST /assessments` | Attributed guided assessment metadata and completion state |
| `POST /clinical-documents/ingest` | Source record, accepted/flagged D1 assertions and source IDs |
| `POST /investigations` | D2 structured answer, computed facts, evidence and answerability |
| `POST /handoffs/generate` | D3 selection manifest, deterministic baseline and source-linked draft |
| `POST /patient-reports` | Attributed report and receipt state |
| `POST /reviews` | Review/correction tied to specific source/evidence/artifact revision |

These names specify the logical application boundary. Each resolves scope server-side. The four typed D2 tool families call internal evidence operations; the model has no direct database, archive, ingestion or repair privileges. Upstream readers and reconciliation tasks have their own narrow authorized interfaces.

---

## 10. Integrated clinical review workflow

A single longitudinal review illustrates the connection between the contributions.

1. The patient completes a documented initial seated assessment while the chest and wrist nodes record continuously. Bucket 5 constructs the general descriptive HR reference and the classifier-specific HR/EDA mean reference from the same supported assessment.
2. The patient continues the monitoring course. The nodes record independent streams and the gateway synchronizes and transfers original blocks. Recording interruptions are handled through the durable journal, source inventory and verified archive recovery.
3. Bucket 4 reconstructs quality-qualified features, including the minute-level model projection. M1 generates scores from compatible inputs, constructs learned-pattern episodes using shared operations and orders them by cumulative margin.
4. Patient-reported symptoms, structured medication administration records and clinician notes enter D1/direct import. Their source-attributed event evidence appears on the same timeline and contextualizes candidate physiological episodes.
5. The clinician opens a ranked episode, examines movement and actual measurement support, then asks D2 how its ECG HR and conductance differed from the named reference and whether comparable episodes were present in an earlier eligible period. D2 resolves the relevant interval/rule/reference and returns source-linked computed results.
6. A delayed original recording arrives. Affected physiological features and learned scores are recomputed; adjacent episode groups and ranking are revised where appropriate. The current timeline reflects the new evidence while earlier saved investigation records retain their as-used revisions.
7. At the end of the review period, D3 compiles its own evidence bundle, including documented assessments, symptoms, interventions, accepted physiological changes, learned-pattern episodes and recording coverage. The clinician reviews the handoff against its underlying evidence.

### 10.1 Illustrative review episode calculation

The following values are constructed solely to explain the selected episode policy. All windows are assumed eligible under one model/reference epoch, with one-minute cadence.

| Window (start) | ECG HR (bpm) | Learned margin | M1 predicate |
|---|---:|---:|---|
| 10:00 | 80 | −1.2 | Negative |
| 10:01 | 96 | −0.4 | Negative |
| 10:02 | 99 | +1.4 | Positive |
| 10:03 | 92 | +2.1 | Positive |
| 10:04 | 89 | +1.3 | Positive |
| 10:05 | 78 | −0.8 | Negative |
| 10:06 | 102 | +0.9 | Positive |
| 10:07 | 105 | −0.3 | Negative |

M1 identifies `[10:02, 10:05)` with cumulative margin 4.8 margin-minutes and peak 2.1, and `[10:06, 10:07)` with cumulative margin 0.9 and peak 0.9. The first episode ranks higher under the default policy. A clinician-configured HR ≥ 95 bpm rule instead groups `[10:01, 10:03)` and `[10:06, 10:08)`. Both results use the same interval constructor, with different predicates. The example demonstrates the distinct behavior of learned multivariate and conventional single-feature selection, not a measured model prediction or clinical threshold.

The clinician can inspect either type of episode, the associated documentary context and every underlying qualified observation. D2 computes exact requested facts and D3 includes relevant episode evidence under its independent selection policy.

---

## 11. Experimental foundation and results

The experimental work evaluates complementary mechanisms under their defined conditions. Quantitative results below retain the datasets, units, comparison systems and evaluation scope of the source reports. The selected integrated architecture uses those mechanisms together; the experiments are component-level evidence rather than a single system accuracy measure.

### 11.1 Source-authoritative recording preservation and reconstruction

**Source:** Upstream Architecture Experimental Data & Results, final revised report, 26 November 2026 [P3].

The completed 44-run controlled software-infrastructure evaluation compared archive-confirmed retention and selective repair with broker-confirmed retirement, holding the other architecture components fixed. Independent synthetic recording sources, authenticated RADAR/Kafka ingestion, MinIO, PostgreSQL, retention and reconciliation mechanisms exercised real software recording paths. The primary condition combined delayed wrist delivery, an archival interruption and bounded broker history, with a genuine wrist acquisition gap.

| Primary C2 outcome | Reference | Proposed | Difference |
|---|---:|---:|---:|
| Exact committed original preservation | 2,240 / 2,390 (93.72%) | 2,390 / 2,390 (100%) | +150 original blocks |
| Joint ECG–PPG support | 1,050 s (87.50%) | 1,190 s (99.17%) | +140 s; +11.67 percentage points |

Three fixed C2 repetitions per configuration agreed. Across 12 paired stress schedules, eight improved and four tied, with a mean gain of 10.29 percentage points. Additional C2 sender payload was 5.02% (0.629 MB), with peak retained upstream canonical payload increasing by 7.866 MB. Longer broker history removed the comparative advantage; severe storage pressure reversed it. The genuine ten-second acquisition gap remained absent.

**Design implication:** retain authentic originals until verified archival custody, then use inventory-based repair and revision-aware reconstruction. Exact preservation and corresponding recording support are the evaluated endpoints. The M1 projection consumes compatible quality-qualified recovered evidence under the same revision mechanism; the C2 ECG–PPG result is not a measured change in model-qualified ECG/EDA windows.

### 11.2 Assessment-based personal HR reference

**Source:** Bucket 5 Final Architecture & Experimental Validation Report, 25 November 2026 [P4].

PPG-DaLiA synchronized chest ECG and activity annotations were analyzed using accepted non-overlapping 30-second HR blocks, curated R-peaks and actual RR support. S1–S3 served development; ten of the twelve intended held-out participants were evaluable. The analysis compared documented sitting reference selection with heterogeneous histories and a forward-time within-session personal-reference comparison.

| Retrospective reference method | Mean absolute error (bpm) |
|---|---:|
| Heterogeneous median | 26.21 |
| Motion-conditioned median | 22.97 |
| HR-only 10th percentile | 13.74 |
| Documented sitting median | 2.03 |

Documented-condition selection reduced error by 92.25% relative to the heterogeneous median. In the forward-time comparison on disjoint earlier/later sitting blocks, the participant's own earlier median achieved 2.03 bpm MAE compared with 9.44 bpm for the other-participant median: a 78.49% reduction, with lower personal error for eight of ten participants. These are complementary analyses of the same participant records under the recorded conditions.

**Design implication:** use explicitly documented assessment references and distinguish matched assessments from passive descriptive comparisons. This study evaluates ECG HR reference fidelity within a session; the classifier-specific EDA/HR mean projection is supported by its separate model research.

### 11.3 Physiological ML: selected model and ranking signal

**Sources:** Comprehensive Research and Experimental Dossier and Final ML Approach and Integration Assessment, technical documentation release 1.0, 26 November 2026 [P6, P7].

The research evaluated ECG/EDA and wrist features, cross-dataset augmentation, nonlinear models, fusion, condition-aware objectives, reference policies and score adjustment. The selected configuration uses the four-feature, five-minute mean reference GBT with the pooled condition-aware weighting and global operating policy (Section 6.1). The final results were recalculated from archived held-out predictions; model and reference design decisions reflect the exploratory research on the public dataset.

| Metric | Selected candidate |
|---|---:|
| Participants / evaluation windows | 14 / 529 |
| Binary comparison windows | 300 (182 baseline + 118 target) |
| Binary balanced accuracy | 96.66% |
| Condition-aware balanced accuracy | 93.68% |
| Target-task sensitivity | 93.31% |
| Baseline specificity | 100.00% |
| Amusement rejection | 92.86% |
| Meditation rejection | 89.29% |
| Target versus baseline AUROC | 98.47% |
| Target versus amusement AUROC | 98.47% |
| Target versus meditation AUROC | 98.20% |
| Mean worst reference-minute omission CA (13 participants) | 90.93% |

The AUROC values support ranking observations by target-task-pattern preference within the evaluated comparisons; the balanced accuracy values describe thresholded classification. These are exploratory participant-macro results from the selected recipe, with participant-held-out fitting/threshold selection in each evaluation fold, not independent clinical validation. The selected model is small and CPU-compatible. The documented deterministic-comparator evidence lacking original standalone artifacts is not used as a verified improvement claim here.

**Design implication:** use the existing learned physiological margin for proactive interval discovery. The M1 episode consolidation and cumulative-margin review policy are the architectural application of this score; the table measures window-level discrimination, not episode-level clinical relevance or review-time reduction.

### 11.4 D2 constrained longitudinal evidence investigation

**Sources:** LLM Experimental Protocol Finalization Dossier v1.2 [P5] and D2 Final Revised Experimental Report, 26 November 2026 [P8].

The experiment used 24 held-out fictional monitoring scenarios, 120 distinct investigation questions spanning Q1–Q4, three same-model configurations, 360 primary answers and 72 repeat answers. The configurations were A (direct LLM with review), C (general-purpose program-assisted LLM) and B (constrained D2 with typed planning, deterministic tools and evidence-linked composition). The paired primary endpoint was strict grounded investigation success. D1 assertions were supplied as fixtures; D3 and physiological model ranking were outside this comparison.

| Primary/secondary metric | A — Direct | C — Program-assisted | B — Constrained D2 |
|---|---:|---:|---:|
| Strict grounded investigation success | 58/120 (48.3%) | 109/120 (90.8%) | 109/120 (90.8%) |
| Required grounded fact recall | 78.5% | 96.8% | 95.4% |
| Required numerical correctness | 82.4% | 97.3% | 90.5% |
| Grounded-claim precision | 78.5% | 96.8% | 99.4% |
| Answerability handling | 63.3% | 95.0% | 95.0% |
| Consequential-error incidence | 62/120 (51.7%) | 11/120 (9.2%) | 0/120 (0%) |

B improved strict success by 42.5 percentage points versus A and tied C on that endpoint. Compared with C, B had +2.6 percentage points grounded-claim precision and −9.2 percentage points consequential-error incidence, with lower numerical correctness and fact recall. Q3 success was 95.8% for B (+12.5 percentage points versus C). These results support the selected grounding and episode/recurrence operations in the evaluated evidence-investigation tasks.

**Design implication:** retain bounded typed plans and deterministic evidence execution, and reuse the Q3 episode operations as the common constructor for M1 and D2. Adding learned-pattern evidence extends the supported workflow without attributing those new queries to the original D2 benchmark.

### 11.5 Integrated technical contribution

| Mechanism | Direct empirical evidence | Role in the integrated solution |
|---|---|---|
| Upstream reconstruction | Exact original and corresponding ECG–PPG availability under controlled faults | Reliable source-time recordings and revision-aware downstream inputs |
| Physiological personalization | Documented-condition and within-person ECG HR reference fidelity | Interpretable named personal comparisons |
| Physiological learning | Condition-aware ECG/EDA window discrimination and AUROC | Learned score for candidate interval prioritization |
| D2 investigation | Same-model comparison of grounded investigation correctness and error behavior | Reliable clinician-directed access to contextualized evidence |

The final architecture connects these results through a shared evidence lifecycle: authentic source recording, supported features, individual references, learned discovery, clinical extraction, constrained investigation and longitudinal synthesis. The integrated specification is for clinician-support engineering, and the evaluation figures retain their specific software, public-dataset or fictional-scenario meanings.

---

## 12. Source documents and technical references

### 12.1 Project design and experimental records

- **[P1]** AUD/SUD Clinical Intelligence — Final Integrated Blueprint v1.8, 25 November 2026. Basis for retained seven-bucket architecture and evidence contracts; superseded for current design by this document.
- **[P2]** AUD/SUD Upstream Architecture Novelty and Experimental Finalization Report, 25 November 2026. Source-authoritative preservation and reconstruction architecture, recording availability and recovery contracts.
- **[P3]** AUD/SUD Upstream Experimental Data and Results, Final Revised Report, 26 November 2026. Completed 44-run software-infrastructure experiment.
- **[P4]** Bucket 5 Final Architecture and Experimental Validation Report, 25 November 2026. Documented-condition and personal ECG HR reference analyses.
- **[P5]** AUD/SUD LLM Experimental Protocol Finalization Dossier v1.2, 25 November 2026. D2 benchmark, typed operation and evidence semantics.
- **[P6]** Research, Development and Experimental Evaluation of Personalized Multimodal Physiological Learning for AUD/SUD Clinical Intelligence — Comprehensive Research and Experimental Dossier, release 1.0, 26 November 2026.
- **[P7]** Final Technical Assessment, Model Selection and Architectural Integration of Personalized Physiological ML for AUD/SUD Clinical Intelligence — Final ML Approach and Integration Assessment, release 1.0, 26 November 2026.
- **[P8]** AUD/SUD D2 Final Revised Experimental Report, 26 November 2026. Comparative evaluation of constrained longitudinal evidence investigation.

### 12.2 Hardware and software references

- **[H1]** ProtoCentral tinyGSR v3 product documentation: https://protocentral.com/product/protocentral-tinygsr-gsr-eda-digital-output-sensor-board-qwiic-stemma-qt/
- **[H2]** ProtoCentral tinyGSR v3 getting started and specifications: https://protocentral.com/product/protocentral-tinygsr-gsr-eda-digital-output-sensor-board-qwiic-stemma-qt/docs/getting-started/
- **[H3]** ProtoCentral tinyGSR Arduino library, including v3 transfer function, counts access and calibration: https://github.com/Protocentral/protocentral_tinygsr_arduino
- RADAR-base platform: https://radar-base.org/ ; source repositories: https://github.com/RADAR-base
- WESAD dataset: https://archive.ics.uci.edu/dataset/465/wesad+wearable+stress+and+affect+detection
- PPG-DaLiA dataset: https://archive.ics.uci.edu/dataset/495/ppg+dalia
- Hongn et al., wearable physiological stress and exercise dataset: https://doi.org/10.13026/he0v-tf17 (research comparator in [P6]).
- Synthea: https://github.com/synthetichealth/synthea
- HL7 FHIR R4 MedicationRequest: https://hl7.org/fhir/R4/medicationrequest.html ; MedicationAdministration: https://hl7.org/fhir/R4/medicationadministration.html
- PostgreSQL range/multirange operations: https://www.postgresql.org/docs/current/functions-range.html
- EHRSQL: https://github.com/glee4810/EHRSQL ; M3 clinical database querying reference: https://github.com/rafiattrach/m3
- Scikit-learn: https://scikit-learn.org/ ; NeuroKit2: https://neuropsychology.github.io/NeuroKit/

**End of blueprint — v1.9.**
