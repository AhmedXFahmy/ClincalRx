# ClinicalRx Empirical Treatment Source Master Plan

Last verified against official source pages: 2026-05-23.

## Purpose

This document merges the current guideline source collection plan with the expanded empirical-treatment coverage needed for ClinicalRx.

Scope here is empirical antimicrobial treatment, not surgical prophylaxis. Surgical and non-surgical prophylaxis remain separate modules. This plan answers: what source families and local policies are needed so the system can recommend an empirical line safely while cultures are pending.

Core rule principle:

```text
diagnosis
+ infection site/source
+ severity
+ care setting
+ patient risk factors
+ allergy
+ renal/hepatic function
+ pregnancy/lactation
+ age/weight
+ recent antibiotics/colonization
+ culture status
+ local resistance/formulary
= empirical recommendation + dose + route + duration/review point + safety flags
```

No rule should become Active because an international guideline says "use antibiotic X" alone. It must pass through local formulary, antibiogram, safety, dose, and human-review gates.

## Hierarchy When Sources Conflict

1. Local hospital antibiogram, formulary, restriction policy, microbiology reporting policy.
2. Egyptian national or EDA guidance when available and relevant.
3. Specialty society guideline directly matching the infection syndrome.
4. WHO sources for global stewardship, AWaRe classification, and broad public-health framing.
5. NICE or other national guidelines as comparators or workflow references.
6. Licensed drug information sources for dosing, renal/hepatic adjustment, contraindications, DDI, pregnancy/lactation, monitoring.

Important: empirical hospital treatment cannot safely depend on global guidelines alone if the local antibiogram or formulary differs.

## Minimum Local Sources Required

These are mandatory before broad empirical activation:

| Local source | Why it is required |
| --- | --- |
| Hospital antibiogram | Converts guideline options into locally appropriate choices. |
| Unit-specific antibiogram if available | ICU, neonatal, pediatric, surgical ward, oncology may differ from hospital-wide rates. |
| Formulary | Prevents recommending unavailable drugs. |
| Restricted antimicrobial list | Flags carbapenems, linezolid, daptomycin, ceftazidime-avibactam, colistin, etc. |
| Preauthorization criteria | Defines who can approve restricted drugs. |
| Microbiology/culture policy | Determines cultures before antibiotics and how results are reported. |
| Cascade/selective reporting policy | Explains why some susceptibilities are hidden or shown. |
| Renal dosing table | Required for dosing and redosing safety. |
| Hepatic dosing table | Required for hepatic impairment flags. |
| Allergy pathway | Especially beta-lactam allergy and cross-reactivity. |
| DDI reference | Required before recommending combinations or checking current meds. |
| IV-to-PO switch criteria | Required for stewardship and discharge planning. |
| De-escalation policy | Required after culture results. |
| Duration/review policy | Required to prevent unnecessarily long empirical courses. |

## Empirical Coverage Map

The current plan already covers pneumonia, AMR/MDRO, SSTI/DFI, TB, CNS, UTI, and intra-abdominal sources partially. The missing improvement is the implementation order: several high-risk empirical syndromes must move earlier.

| Infection area | Coverage status in old plan | Decision in merged plan |
| --- | --- | --- |
| Sepsis / septic shock | Present, but not early enough | Move to first clinical empirical phase. |
| Febrile neutropenia | Under-emphasized | Add as first-tier emergency empirical module. |
| Meningitis / CNS | Present later | Move earlier because empiric delay is high risk. |
| CAP/HAP/VAP/AECOPD/empyema | Strong | Keep early; respiratory remains core. |
| UTI / pyelonephritis / urosepsis / CAUTI | Present as future | Move earlier after respiratory and emergency modules. |
| Intra-abdominal / biliary | Present but incomplete | Split diagnostic/microbiology source from treatment source. |
| CDI | Missing from empirical treatment phases | Add GI infection module. |
| SSTI / DFI / necrotizing infection | Present | Keep early; include necrotizing infection and bite/trauma branches. |
| Bloodstream / catheter-related infection | Missing as independent module | Add dedicated BSI/CRBSI phase. |
| Endocarditis | Missing as independent module | Add source registry now; implement after BSI. |
| Bone/joint infections | Partial under DFI | Add osteomyelitis, septic arthritis, prosthetic joint infection. |
| STI/PID | Missing | Add lower-priority empirical module for ED/outpatient use. |
| AMR/MDRO | Strong | Keep as overlay, not isolated disease module only. |

## Phase 0: Source Registry, Licensing, and Local Data

Goal: build a source registry before adding more rules.

Needed:

- Add source metadata fields: sourceId, title, organization, version/year, URL, file path, checksum, scope, patient population, sections to extract, source type, license status, AI extraction permission, last verified date, review owner, status.
- Classify each source as TreatmentRule, DoseTable, SafetyRule, StewardshipMetadata, Governance, DiagnosticWorkflow, or MicrobiologyWorkflow.
- Add local antibiogram, formulary, restricted list, preauthorization policy, renal dosing, hepatic dosing, allergy pathway, DDI source.
- Mark sources that cannot be used for AI extraction unless permission is confirmed.

Exit criteria:

- Every protocol source has owner, version, license status, and review status.
- No guideline is imported directly into Active rules.
- Local antibiogram and formulary are represented as first-class sources.

## Phase 1: Empirical Rule Data Structure

Goal: create a stable structure that can support all empirical lines.

Each empirical protocol rule needs:

```text
diagnosis_code
infection_site_or_source
care_setting: outpatient | ward | ICU | ED | oncology | neonatal | pediatric
severity_score_or_category
source_control_required: yes/no/unknown
risk_factors
mdro_risk_factors
recent_antibiotics
recent_culture_or_colonization
allergy_profile
renal_function_rules
hepatic_function_rules
pregnancy_lactation_rules
age_weight_population
culture_status: not_collected | collected_pending | preliminary | final
local_resistance_thresholds
formulary_status
recommended_regimens
alternative_regimens
avoid_or_review_required_regimens
duration
review_timepoint
de_escalation_trigger
iv_to_po_trigger
source_references
human_review_status
test_cases
```

Exit criteria:

- The engine can explain why a regimen was selected.
- The engine can reject or downgrade a recommendation because of allergy, renal function, local resistance, non-formulary status, or missing cultures.
- The UI can show one selected protocol source without mixing multiple protocols.

## Phase 2: Emergency Empirical Treatment

Goal: cover high-risk cases where delay or wrong initial spectrum is dangerous.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Sepsis / septic shock | Surviving Sepsis Campaign 2026; local sepsis bundle; local antibiogram | timing, culture-before-antibiotic logic, septic shock pathway, source control, MRSA/MDR risk, reassessment/de-escalation. |
| Febrile neutropenia | IDSA neutropenic fever guideline; ASCO/IDSA outpatient fever/neutropenia update; local oncology policy | high-risk vs low-risk, time-to-antibiotic, antipseudomonal coverage, vancomycin triggers, outpatient eligibility, persistent fever logic. |
| Bacterial meningitis | WHO meningitis 2025; local microbiology policy; local formulary | age/risk-based empiric regimen, Listeria risk, dexamethasone workflow, culture/LP timing, ICU/referral flags. |

Exit criteria:

- At least 5 test cases for each module.
- Hard stop if emergency module has missing age, renal function, allergy, or culture status where required.
- Output includes review timepoint and culture/de-escalation instruction.

## Phase 3: Respiratory Empirical Treatment

Goal: complete the strongest existing area and connect it to local resistance.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| CAP | ATS/IDSA CAP 2019; NICE pneumonia guidance as comparator; local antibiogram | outpatient/inpatient/ICU, MRSA/Pseudomonas risk, severity, comorbidities, cultures, duration. |
| HAP/VAP | ATS/IDSA HAP/VAP 2016; local ICU antibiogram | MRSA risk, dual antipseudomonal criteria, late-onset/ventilator risk, de-escalation. |
| AECOPD | GOLD 2026; local formulary | when antibiotics are indicated, route, duration, differential diagnosis flags. |
| Empyema / pleural infection | BTS Pleural Disease 2023; local thoracic/surgical pathway | drainage/source control flags, anaerobic coverage, culture workflow. |

Exit criteria:

- CAP/HAP/VAP never mix guideline outputs in a single evaluation.
- ICU respiratory recommendations use ICU antibiogram if available.
- AECOPD does not recommend antibiotics unless criteria are met.

## Phase 4: UTI, Pyelonephritis, Urosepsis, and CAUTI

Goal: move UTI from "future" into early empirical coverage because it is common and high-volume.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Complicated UTI / systemic UTI | IDSA cUTI 2025; EAU Urological Infections 2025 | classification, empiric selection, IV-to-PO timing, duration, sepsis branch. |
| Uncomplicated cystitis | EAU 2025; NICE lower UTI as comparator; local resistance | outpatient first-line options, pregnancy branch, avoid unnecessary broad-spectrum therapy. |
| Pyelonephritis | IDSA cUTI 2025; EAU 2025 | oral vs IV, admission criteria, bacteremia risk, duration. |
| CAUTI | NICE CAUTI; EAU 2025; local catheter policy | catheter change/removal, culture collection, empiric therapy, duration. |

Exit criteria:

- System distinguishes cystitis from systemic/complicated UTI.
- Urosepsis is routed through sepsis safety logic.
- Local E. coli resistance thresholds influence first-line choice.

## Phase 5: Intra-Abdominal, Biliary, and CDI

Goal: cover common source-control infections without pretending incomplete sources are enough.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Complicated intra-abdominal infection | IDSA cIAI 2024 Part 1 for diagnostic/microbiology only; older SIS/IDSA or local surgical/ID policy for treatment if approved; WSES or local source if selected | community vs healthcare-associated, severity, source control, culture rules, Enterococcus/MRSA/Candida risk. |
| Cholangitis/cholecystitis | Tokyo Guidelines 2018; local surgery/GI policy | severity grading, biliary drainage/source control, empiric therapy, duration after source control. |
| Clostridioides difficile infection | SHEA/IDSA 2021 focused update; local infection-control policy | initial vs recurrent CDI, severity, fulminant branch, isolation/stewardship flags. |

Exit criteria:

- cIAI treatment rules are not built from IDSA 2024 Part 1 alone because it is not a full antimicrobial treatment update.
- Every intra-abdominal recommendation shows source-control status.
- CDI rules distinguish treatment from colonization/testing stewardship.

## Phase 6: SSTI, Diabetic Foot, Bone and Joint

Goal: cover common pharmacy consult scenarios and severe soft-tissue emergencies.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Cellulitis / abscess / necrotizing infection | IDSA SSTI 2014; EDA SSTI if available; local MRSA data | purulent vs non-purulent, severity, MRSA risk, necrotizing red flags, I&D/source control. |
| Diabetic foot infection | IWGDF/IDSA 2023; local diabetes/vascular/surgery pathway | mild/moderate/severe, osteomyelitis suspicion, culture collection, pseudomonas risk, duration. |
| Osteomyelitis / septic arthritis / prosthetic joint infection | IDSA and local orthopedic/ID pathways | need for surgery, culture before antibiotics when stable, empiric choices by source and hardware. |

Exit criteria:

- Abscess does not become antibiotic-only when drainage is primary treatment.
- DFI severity is structured and testable.
- Bone/joint modules identify when expert ID/orthopedic review is mandatory.

## Phase 7: Bloodstream, Catheter-Related Infection, and Endocarditis

Goal: add bloodstream-source logic that many infection modules depend on.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Bloodstream infection, unknown source | local microbiology policy; IDSA/ASM microbiology guide; local antibiogram | blood culture workflow, contamination vs true bacteremia, empirical coverage by severity. |
| Catheter-related bloodstream infection | IDSA CRBSI guideline or local updated policy | catheter removal/salvage criteria, organism-specific pathways, empiric vancomycin/Gram-negative logic. |
| Infective endocarditis | AHA/ESC/ID sources selected by local committee | when empirical therapy is appropriate, blood cultures before antibiotics, prosthetic valve/device risk, referral. |

Exit criteria:

- System can distinguish "culture pending" from "final organism identified".
- Empiric endocarditis rules require blood cultures unless unstable/emergency exception is documented.
- Catheter-related infection includes line management advice, not antibiotic choice only.

## Phase 8: STI, PID, and Selected Outpatient Empirical Modules

Goal: cover ED/outpatient syndromes after hospital high-risk modules are stable.

Modules:

| Module | Primary sources to register | What to extract |
| --- | --- | --- |
| Gonorrhea/chlamydia/syphilis/PID | CDC STI Treatment Guidelines 2021; local public-health policy | pregnancy branch, partner management flags, test-of-cure/retesting, resistance notes. |
| ENT infections | NICE/IDSA/local protocols | avoid antibiotics where not indicated, red flags, first-line narrow therapy. |
| Bite wounds | IDSA SSTI plus local ED policy | animal/human bite coverage, tetanus/rabies workflow flags. |

Exit criteria:

- STI rules include public-health and follow-up actions where relevant.
- Outpatient modules prioritize "no antibiotic indicated" when guideline criteria are not met.

## Phase 9: AMR/MDRO and Stewardship Overlay

Goal: make AMR guidance work across all infections, not as a separate standalone disease only.

Sources:

- IDSA AMR Gram-negative guidance 2024.
- EDA MDRO guidance if available.
- WHO AWaRe classification.
- WHO bacterial priority pathogens list.
- CDC hospital stewardship core elements.
- Local restriction/preauthorization policy.

What to implement:

- ESBL, AmpC, CRE, DTR Pseudomonas, CRAB, Stenotrophomonas flags.
- Previous culture/colonization logic.
- Recent broad-spectrum antibiotic exposure logic.
- Reserve antibiotic warnings.
- Duplicate therapy warnings.
- De-escalation prompts when susceptibilities return.
- IV-to-PO switch prompts.

Exit criteria:

- AMR rules can modify any empirical recommendation.
- Restricted drugs are never shown as routine first-line without the local approval flag.
- The output separates "recommended", "alternative", "restricted/review required", and "avoid".

## Phase 10: Dose, Safety, and Culture-Directed Layer

Goal: connect empirical treatment to pharmacist-critical checks.

Sources:

- Licensed drug database, e.g. Micromedex if the license permits internal use.
- Local renal dosing table.
- Local hepatic dosing table.
- Pregnancy/lactation source.
- DDI source.
- Allergy cross-reactivity source.
- IDSA/ASM microbiology laboratory guide.

What to implement:

- Weight/age-based dosing.
- Adult, pediatric, infant, neonate population handling.
- Renal and hepatic dose adjustment.
- Maximum dose limits.
- DDI checks against current medications.
- Pregnancy/lactation warnings.
- Allergy alternatives.
- Culture-directed narrowing.
- Stop/review dates and duration checks.

Exit criteria:

- Protocol chooses the drug; dose engine verifies/calculates the patient-specific dose.
- Original source dose is preserved in audit metadata even if UI shows calculated dose.
- Culture results can change recommendation from empirical to directed therapy.

## Recommended Execution Order

1. Phase 0: Source registry, licensing, local antibiogram/formulary.
2. Phase 1: Empirical rule structure.
3. Phase 2: Sepsis, febrile neutropenia, meningitis.
4. Phase 3: Respiratory empirical treatment.
5. Phase 4: UTI/urosepsis/CAUTI.
6. Phase 9: AMR/MDRO overlay, because it affects Phases 2-4 immediately.
7. Phase 10: dose/safety/culture-directed layer.
8. Phase 5: intra-abdominal, biliary, CDI.
9. Phase 6: SSTI/DFI/bone-joint.
10. Phase 7: BSI/CRBSI/endocarditis.
11. Phase 8: STI/PID/outpatient modules.

## Source Registry Starter List

| Source ID | Source | Role |
| --- | --- | --- |
| SEPSIS-SSC-2026 | Surviving Sepsis Campaign adult guidelines 2026 | Emergency empirical workflow and stewardship. |
| SEPSIS-SSC-2021 | Surviving Sepsis Campaign adult guidelines 2021 | Previous comparison/archived reference. |
| FN-IDSA-2010 | IDSA neutropenic fever guideline | Inpatient febrile neutropenia base; marked archived. |
| FN-ASCO-IDSA-2018 | ASCO/IDSA outpatient fever and neutropenia update | Low-risk/outpatient branch. |
| NCCN-FN-2025 | NCCN Prevention and Treatment of Cancer-Related Infections | Annual update, primary oncology standard. |
| MENINGITIS-WHO-2025 | WHO meningitis diagnosis, treatment and care | CNS emergency empirical pathway. |
| CAP-ATS-IDSA-2019 | ATS/IDSA CAP guideline | CAP treatment. |
| HAPVAP-ATS-IDSA-2016 | ATS/IDSA HAP/VAP guideline | HAP/VAP treatment. |
| AECOPD-GOLD-2026 | GOLD 2026 report | COPD exacerbation antibiotic indication. |
| PLEURAL-BTS-2023 | BTS pleural disease guideline | Empyema/pleural infection workflow. |
| UTI-IDSA-CUTI-2025 | IDSA complicated UTI guideline | cUTI/systemic UTI empirical treatment. |
| UTI-EAU-2025 | EAU urological infections guideline | UTI classification and treatment comparator. |
| SIS-IAI-2024 | Surgical Infection Society IAI guidelines | Intra-abdominal treatment source. |
| CIAI-IDSA-2024-P1 | IDSA cIAI Part 1 | Diagnostic/microbiology only, not full treatment rules. |
| BILIARY-TG18 | Tokyo Guidelines 2018 | Cholangitis/cholecystitis antimicrobial/source-control pathway. |
| CDI-SHEA-IDSA-2021 | SHEA/IDSA CDI focused update | CDI treatment. |
| SSTI-IDSA-2014 | IDSA SSTI guideline | Cellulitis, abscess, necrotizing infection. |
| DFI-IWGDF-IDSA-2023 | IWGDF/IDSA diabetic foot infection guideline | DFI severity and treatment. |
| BJI-IDSA-2013 | IDSA Prosthetic Joint Infection guideline 2013 | Bone/Joint treatment source. |
| CRBSI-IDSA-2009 | IDSA Intravascular Catheter-Related Infection guideline | Catheter-related bloodstream infections. |
| IE-ESC-2023 | European Society of Cardiology Endocarditis guidelines | Infective endocarditis empirical treatment. |
| STI-CDC-2021 | CDC STI Treatment Guidelines | STI/PID outpatient/ED module. |
| AMR-IDSA-2024 | IDSA AMR Gram-negative guidance | MDRO overlay. |
| MDRO-EDA-2024 | EDA National Guidance for MDROs | Egypt national MDRO treatment guidelines. |
| SSTI-EDA-2025 | EDA Skin and Soft Tissue Infections guidance | Egypt national SSTI treatment guidelines. |
| IVPO-EDA-2022 | EDA IV-to-PO switch guidance | National IV-to-PO switch criteria. |
| PREAUTH-EDA-2022 | EDA Restricted Antimicrobials Preauthorization | Restricted list management. |
| DUPLICATE-EDA-2024 | EDA Duplicate Therapy guidance | Duplicate therapy alerts. |
| ANTIFUNGAL-EDA-2024 | EDA Rational Antifungal Use guidance | Antifungal stewardship. |
| MICRO-IDSA-ASM-2024 | IDSA/ASM microbiology lab guide | Culture and microbiology workflow. |
| WHO-AWARE | WHO AWaRe | Stewardship metadata. |

## Acceptance Checklist Before Activating Any Empirical Module

- Source version and license status recorded.
- Local formulary mapping completed.
- Local antibiogram impact reviewed.
- Allergy alternatives reviewed.
- Renal/hepatic dose rules available.
- Age/weight population rules available.
- Culture collection and follow-up logic included.
- De-escalation and duration rules included.
- At least 5 clinical test cases written.
- Human reviewer approved the rule.
- Rule is tied to one selected protocol source and does not mix protocols.

## Practical Phase 1 Build Target

For the next implementation step, do not try to import all diseases. Build the shared empirical framework first, then activate one narrow module.

Suggested first real module:

```text
Sepsis / septic shock empirical framework
with source selection
with local antibiogram placeholder
with culture status
with renal/allergy checks
with de-escalation review point
```

Reason: the same structure will then support pneumonia, UTI/urosepsis, intra-abdominal infection, and febrile neutropenia without rebuilding the engine.

