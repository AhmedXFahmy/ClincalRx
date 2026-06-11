# خطة جمع واعتماد مصادر الـ Guidelines

آخر تحقق من المصادر الرسمية: 2026-05-05.

## 0. تصحيح نطاق الخطة

النسخة السابقة كانت مركزة على antimicrobial stewardship لأن المشروع الحالي يحتوي بالفعل على CAP/HAP/VAP وقواعد مضادات وجرعات وسلامة. هذا لا يعني أن IDSA/CDC/WHO/EDA هي كل مصادر ClinicalRx، بل يعني أنها كانت أول دفعة تنفيذية مناسبة للكود الحالي.

الخطة الصحيحة يجب أن تعمل على مستويين:

1. Master Guideline Registry: كل الجمعيات والجهات المرجعية الكبرى حسب التخصص، حتى لو لن ننفذها في أول sprint.
2. Protocol Implementation Queue: ما نبدأ بتحويله فعليا إلى rules حسب diagnoses الموجودة، المخاطر، وتوفر مصادر محلية.

إذن وجود ACC/AHA/ESC, ADA/IDF, KDIGO/KDOQI, AASLD/EASL, ACG/BSG ليس اختياريا. هذه مصادر أساسية في الـ registry، لكن تحويلها إلى بروتوكولات يتم على مراحل.

## 1. هدف الخطة

هذه الخطة تحدد كيف نجمع أحدث مصادر الـ guidelines التي يمكن تحويلها إلى بروتوكولات داخل ClinicalRx، وكيف نوثقها ونرتبها ونمنع تفعيل أي قاعدة علاجية قبل المراجعة البشرية.

ClinicalRx لا يجب أن يكون Infection-only. الـ Infection module هو البداية التنفيذية فقط، بينما المرجعية العامة يجب أن تغطي Cardiology, Diabetes/Endocrine, Nephrology, Hepatology, Gastroenterology, Infectious Diseases، ثم باقي التخصصات حسب توسع التشخيصات.

المبدأ الأساسي: أي guideline خارجي هو مادة مصدر للمراجعة المحلية، وليس قاعدة علاج فعالة تلقائيا.

```text
مصدر رسمي حديث
-> فحص الترخيص وحقوق الاستخدام
-> نسخة محفوظة PDF/HTML/Text مع metadata
-> استخراج الأقسام القابلة للتحويل
-> Draft Rule Engine JSON
-> AI review report
-> مراجعة صيدلي إكلينيكي / Infectious Diseases
-> test cases
-> Approved / Active protocol
```

## 2. ما كشفه المشروع الحالي

المشروع الحالي مبني كـ clinical rule engine محلي، ويحتاج مصادر تغطي:

- اختيار العلاج حسب التشخيص وبيانات المريض.
- الجرعات، التكرار، الطريق، والمدة.
- renal/hepatic dose adjustment.
- pregnancy/lactation, allergy, DDI, age checks.
- stewardship labels مثل Access / Watch / Reserve.
- قيود المستشفى: formulary, restriction, preauthorization.
- culture-directed therapy و de-escalation.
- local antibiogram وسياسة الميكروبيولوجي.

التشخيصات الموجودة حاليا في seed data:

- CAP
- HAP
- VAP
- COPD exacerbation
- Pulmonary TB
- Acute bronchitis
- Pleural effusion
- Lung abscess
- Empyema
- ARDS
- Heart failure

الأولوية العملية الأولى: CAP, HAP, VAP, AECOPD antibiotic triggers, AMR/MDRO, SSTI/diabetic foot, TB، ثم pleural infection/empyema، ثم UTI/CNS/intra-abdominal لاحقا.

## 3. هرم الاعتماد عند التعارض

عند وجود اختلاف بين المصادر، نعتمد الترتيب التالي:

1. Local hospital antibiogram + formulary + restriction policy.
2. Egyptian national / EDA guidance عند وجود guideline مناسب للحالة.
3. Specialty society guideline حديث ومباشر للحالة، مثل IDSA/ATS أو IWGDF/IDSA.
4. WHO sources للتصنيف العالمي والحوكمة والتغطية العامة عند غياب مصدر محلي/تخصصي.
5. NICE أو مصادر وطنية عالية الجودة كمرجع مقارن، خصوصا لو تغطي نقطة غير موجودة في IDSA/EDA.
6. Drug labels أو drug information references المعتمدة محليا للجرعات، التحذيرات، الحمل، الرضاعة، والتداخلات.
7. Review articles أو UpToDate/Lexicomp/Sanford/Micromedex فقط إذا كانت مرخصة وموافقا على استخدامها داخليا، ولا تستخدم كمصدر وحيد للتفعيل.

قاعدة مهمة: العلاج التجريبي داخل المستشفى لا يعتمد على guideline عالمي وحده إذا كان local antibiogram أو formulary يخالفه.

## 4. أسس اختيار مصادر الـ Guidelines

أي guideline يدخل الخطة بناء على score عملي، وليس لأن الجهة مشهورة فقط.

### A. Authority

- جهة رسمية أو جمعية علمية كبرى.
- guideline أو practice statement منشور رسميا.
- له تاريخ نشر أو آخر تحديث واضح.

### B. Recency

- نفضل أحدث إصدار رسمي.
- إذا كان guideline أقدم لكنه ما زال marked current من الجهة الرسمية، يبقى صالحا مع تسجيل تاريخ آخر تحقق.
- إذا وُجد guideline أحدث لكنه لا يعطي توصيات علاجية قابلة للتحويل، يسجل كـ governance أو diagnostic workflow وليس TreatmentRule.

### C. Local Applicability

- هل يناسب مصر/المستشفى/الأدوية المتاحة؟
- هل يحتاج تعديله حسب formulary أو local antibiogram؟
- هل يتطلب specialist approval قبل الاستخدام؟

### D. Rule Convertibility

المصدر يكون أولوية أعلى إذا كان يحتوي:

- inclusion/exclusion criteria.
- clear treatment pathways.
- doses/duration/route.
- monitoring and stopping criteria.
- safety exceptions.
- severity or risk stratification.

### E. Clinical Risk and Volume

نبدأ بالحالات:

- عالية الخطورة، مثل sepsis, ACS, heart failure, DKA, hyperkalemia, severe infection.
- كثيرة الاستخدام، مثل CAP, diabetes, hypertension, CKD, GERD, UTI.
- التي تسبب أخطاء دوائية شائعة، مثل renal dosing, anticoagulation, duplicate antibiotics.

### F. Licensing and AI Use

- لا يدخل المصدر في AI extraction إلا بعد فحص الترخيص.
- إذا كان الترخيص يمنع text/data mining أو automated extraction، يستخدم كمصدر مراجعة بشرية فقط.

### G. Fit With Current Product Phase

وجود مصدر في الـ registry لا يعني أنه سيدخل التنفيذ فورا. الترتيب التنفيذي الحالي يبدأ بما يدعمه الكود والبيانات الموجودة، لكن الـ registry يجب أن يكون شاملا منذ البداية.

## 5. بوابة الترخيص قبل الجمع

قبل حفظ أو إدخال أي مصدر في AI-assisted extraction:

- نسجل هل المصدر يسمح بالاستخدام الداخلي، والاقتباس المحدود، والتخزين المحلي.
- نسجل هل يوجد منع صريح لـ text/data mining أو training أو automated extraction.
- إذا كان المصدر يقيد الاستخدام الآلي، نستخدمه كمرجع مراجعة بشرية فقط أو نحصل على تصريح.
- لا نخزن نصوصا طويلة من مصادر محمية داخل EvidenceText؛ نستخدم snippet قصير، section title، URL، ورقم الصفحة/الجدول.
- المصادر ذات ترخيص مفتوح مثل كثير من WHO publications تكون أسهل للتحويل، لكن يظل مطلوبا تسجيل الترخيص.

حقول إضافية مطلوبة في source registry:

```text
license_checked: yes/no
license_summary:
ai_extraction_allowed: yes/no/unknown
snapshot_allowed: yes/no/unknown
copyright_owner:
permission_required_before_ai: yes/no
```

## 6. Master Specialty Guideline Registry

هذه هي المظلة التي يجب أن تسجل كل مصادر ClinicalRx الكبرى. لا يتم تحويل كل هذه المصادر في نفس الوقت؛ لكنها يجب أن تكون موجودة في registry حتى لا يصبح المشروع منحازا لتخصص واحد.

### Cardiology

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| CARDIO-AHA-HUB | AHA/ASA guidelines and statements | https://professional.heart.org/en/guidelines-and-statements | stroke prevention, resuscitation, cardiovascular statements, quality metrics | US primary / statements |
| CARDIO-ACC-HUB | ACC clinical guidelines and policy | https://www.acc.org/Guidelines | ACC/AHA joint pathways, HF, ACS, AF, valvular disease, prevention, decision pathways | US primary |
| CARDIO-ESC-HUB | ESC Clinical Practice Guidelines | https://www.escardio.org/Guidelines/Clinical-Practice-Guidelines | ESC 2025 CVD/pregnancy, dyslipidaemias, myocarditis/pericarditis, valvular disease, plus HF/ACS/AF modules | European primary |

Implementation note:

- لا نخلط ACC/AHA وESC داخل rule واحد بدون conflict policy.
- لكل cardiac module يجب تحديد: US-first أم Europe-first أم local committee preference.
- أولويات Cardio المقترحة لاحقا: heart failure, ACS/chest pain, atrial fibrillation anticoagulation, hypertension, dyslipidemia, valvular disease.

### Diabetes / Endocrine

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| DM-ADA-SOC-2026 | ADA Standards of Care in Diabetes | https://professional.diabetes.org/standards-of-care | diagnosis, targets, pharmacologic therapy, CKD/CVD comorbidity, insulin, inpatient diabetes, DKA/HHS links | Primary annual standard |
| DM-IDF-T2D-2025 | IDF Global Clinical Recommendations for Type 2 Diabetes | https://idf.org/what-we-do/education/idf-clinical-practice-recommendations-for-type-2-diabetes-2025/ | globally adaptable T2D management, primary-care algorithms, resource-sensitive recommendations | Global comparator |
| DM-IDF-HUB | IDF diabetes resources | https://idf.org/about-diabetes/types-of-diabetes/type-2/ | patient categories, global diabetes framing, implementation resources | Registry / implementation |

Implementation note:

- ADA is updated annually and should be checked every January.
- Diabetes rules need drug availability, renal function, ASCVD/HF/CKD status, hypoglycemia risk, pregnancy status, weight, and cost/access constraints.

### Renal / Nephrology

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| RENAL-KDIGO-HUB | KDIGO guidelines | https://kdigo.org/guidelines/ | CKD evaluation, diabetes in CKD, BP in CKD, AKI/AKD, anemia, CKD-MBD, glomerular diseases, transplant | Global primary |
| RENAL-KDOQI-HUB | NKF KDOQI guidelines | https://www.kidney.org/professionals/kdoqi | CKD quality initiative, vascular access, nutrition/dialysis implementation, US practice commentaries | US comparator / implementation |

Implementation note:

- KDIGO is usually the primary renal source.
- KDOQI is useful for US implementation, dialysis/vascular access, and quality measures.
- Renal rules must connect to eGFR/CrCl calculation, dialysis status, albuminuria, potassium, bicarbonate, BP, diabetes, HF, and medication renal dosing.

### Liver / Hepatology

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| LIVER-AASLD-HUB | AASLD practice guidelines/guidance | https://www.aasld.org/practice-guidelines | HBV/HCV, cirrhosis complications, ascites/SBP/HRS, variceal bleeding, HE, MASLD, HCC, transplant | US primary |
| LIVER-EASL-HUB | EASL clinical practice guidelines | https://easl.eu/publication-category/clinical-practice-guidelines/ | HBV 2025, AIH 2025, TIPS 2025, vascular liver disease 2025, HCC 2024/2025, MASLD 2024, ACLF | European primary |

Implementation note:

- AASLD page explicitly states copyright/permission limits; keep snippets short and avoid bulk extraction unless cleared.
- EASL/Journal of Hepatology pages may reserve rights for text/data mining and AI training; license check is mandatory before AI extraction.
- Liver rules need Child-Pugh, MELD/MELD-Na, INR, bilirubin, albumin, platelets, ascites, encephalopathy, renal function, pregnancy, and transplant/referral flags.

### Infectious Diseases

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| ID-IDSA-HUB | IDSA practice guidelines | https://www.idsociety.org/practice-guideline/ | infection-specific treatment rules, AMR guidance, CAP/HAP/VAP, DFI, UTI when updated | Specialty primary |
| ID-CDC-HUB | CDC clinical/stewardship resources | https://www.cdc.gov/antibiotic-use/hcp/core-elements/index.html | stewardship, infection control, immunization-linked logic, reporting metrics | Governance / public health |
| ID-WHO-HUB | WHO AMR/AWaRe resources | https://www.who.int/teams/integrated-health-services/antimicrobial-resistance | AWaRe, AMR governance, global treatment book, essential medicines | Global metadata |
| ID-EDA-HUB | Egyptian Drug Authority antimicrobial guidance | https://edaegypt.gov.eg/en/laws-decrees-regulatory-guidelines-and-notices/regulatory-guidelines/regulatory-guideline-for-central-administration-of-pharmaceutical-care/ | Egypt-specific antimicrobial restrictions, IV-to-PO, prophylaxis, MDRO, SSTI | National primary |

### Gastroenterology

| Code | Source family | Latest verified entry point | What to extract later | Registry role |
| --- | --- | --- | --- | --- |
| GI-ACG-HUB | American College of Gastroenterology guidelines | https://gi.org/journals-publications/egbi/guideline/ | GERD, H. pylori, IBD, IBS, GI bleeding, pancreatitis, liver-nutrition overlap | US primary |
| GI-ACG-IBD-2025 | ACG IBD updates | https://gi.org/journals-publications/egbi/ibd/ | Crohn's disease 2025, ulcerative colitis 2025, biologic/small-molecule positioning | US primary / IBD |
| GI-BSG-HUB | British Society of Gastroenterology guidelines | https://www.bsg.org.uk/clinical-resource/guidelines | IBD 2025, autoimmune hepatitis 2025, coeliac disease, endoscopy/service standards | UK/European comparator |

Implementation note:

- ACG/BSG are essential for GI disease modules.
- For overlapping liver topics, hepatology source hierarchy is AASLD/EASL first, then ACG/BSG for GI-facing implementation.

## 7. أحدث مصادر Infection/Antimicrobial قابلة للاعتماد كبداية

### Respiratory / Pneumonia

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| CAP-IDSA-ATS-2019 | ATS/IDSA CAP adults: https://www.idsociety.org/practice-guideline/community-acquired-pneumonia-cap-in-adults/ | Published 2019, still marked current on IDSA page | CAP adult diagnosis, severity, outpatient/inpatient/ICU therapy, MRSA/Pseudomonas risk, duration | Primary specialty |
| PNEUMONIA-NICE-NG250-2025 | NICE NG250 Pneumonia: https://www.nice.org.uk/guidance/ng250 | Published 2025-09-02, minor update 2026-01 | CAP/HAP comparator, consolidated antimicrobial prescribing, adult/pediatric scope, corticosteroid note | Comparator / gap fill |
| HAP-VAP-IDSA-ATS-2016 | ATS/IDSA HAP/VAP adults: https://www.idsociety.org/practice-guideline/hap_vap/ | Published 2016, current IDSA guideline page | HAP/VAP empiric therapy, local antibiogram dependency, MRSA/Pseudomonas risk, de-escalation, 7-day duration | Primary specialty |
| AECOPD-GOLD-2026 | GOLD 2026 Report: https://goldcopd.org/2026-gold-report-and-pocket-guide/ | 2026 report released 2025-11 | COPD exacerbation antibiotic triggers, local resistance dependency, duration guardrails | Respiratory comparator |
| PLEURAL-BTS-2023 | BTS Pleural Disease Guideline: https://thorax.bmj.com/content/78/Suppl_3/s1 | 2023 | Empyema/pleural infection diagnostics, drainage criteria, microbiology sample workflow | Primary for empyema workflow |

Notes:

- NICE NG250 does not cover ventilator-associated pneumonia; keep IDSA/ATS HAP/VAP for VAP.
- HAP/VAP therapy must be parameterized by local ICU/ward antibiogram.
- GOLD is not an antibiotic guideline by itself; use it to decide when antibiotics are indicated in COPD exacerbation, then map antibiotic choice to local formulary/resistance.

### AMR / MDRO

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| AMR-IDSA-2024 | IDSA AMR Gram-negative guidance: https://www.idsociety.org/practice-guideline/amr-guidance | Published 2024-07-12 | ESBL, AmpC, CRE, DTR Pseudomonas, CRAB, Stenotrophomonas; adult dosing table assuming normal renal/hepatic function | Primary specialty |
| MDRO-EDA-2024 | EDA MDRO guidance PDF: https://edaegypt.gov.eg/media/zsck5to0/11-national-guidance-for-antimicrobial-use-in-infections-with-mdros-_33.pdf | Version 1, issue date 2024-05 | Egypt-available options, MDRO definitions, organism-specific recommendations, dosing tables | National primary |
| WHO-BPPL-2024 | WHO Bacterial Priority Pathogens List: https://www.who.int/publications/i/item/9789240093461 | 2024-05-17 | AMR prioritization and pathogen risk tiers | Prioritization / governance |
| WHO-AWARE-CLASS-2025 | WHO AWaRe classification 2025: https://www.who.int/publications/i/item/B09489 | 2025-09-05 | Access/Watch/Reserve labels and stewardship flags | Stewardship metadata |
| WHO-AWARE-BOOK-2022 | WHO AWaRe antibiotic book: https://www.who.int/publications/i/item/9789240062382 | 2022-12-09 | Empiric antibiotic choice/dose/duration when local/specialty source is absent | Secondary global |

Notes:

- Use IDSA AMR for organism-treatment logic.
- Use EDA MDRO to adjust for Egypt availability and national recommendations.
- Use WHO AWaRe 2025 for labels, not as a replacement for local therapy rules.

### Stewardship / Global Governance

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| CDC-CORE-INDEX-2025 | CDC Core Elements index: https://www.cdc.gov/antibiotic-use/hcp/core-elements/index.html | Updated 2025-09-10 | stewardship program structure across settings | Governance |
| CDC-HOSP-CORE-2025 | CDC Hospital Core Elements: https://www.cdc.gov/antibiotic-use/hcp/core-elements/hospital.html | Updated 2025-09-15 | hospital stewardship components, audit, tracking, reporting, education | Governance |
| CDC-STEWARD-REPORT-2026 | CDC Antibiotic Use and Stewardship in the US 2025 update: https://www.cdc.gov/antibiotic-use/hcp/data-research/stewardship-report.html | Published 2026-02-09 | benchmark trends, stewardship opportunities, CAP quality measure context | Governance / benchmark |
| WHO-AMR-PEOPLE-2023 | WHO people-centred AMR core package: https://www.who.int/publications/i/item/9789240082496 | 2023 | AMR program design and intervention package | Governance |
| WHO-EML-2025 | WHO Model List of Essential Medicines 2025: https://www.who.int/publications/i/item/B09474 | 2025-09-05 | formulary comparison and essential-medicine flags | Formulary metadata |

Notes:

- CDC and WHO governance sources do not create treatment rules by themselves.
- Use them to define audit fields, approval workflow, stewardship dashboards, and outcome metrics.

### Egyptian / EDA Antimicrobial Governance

| Code | Source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| EDA-CARE-INDEX | EDA Pharmaceutical Care regulatory guideline index: https://edaegypt.gov.eg/en/laws-decrees-regulatory-guidelines-and-notices/regulatory-guidelines/regulatory-guideline-for-central-administration-of-pharmaceutical-care/ | Active index, includes 2022-2025 guidance | Master index for official EDA antimicrobial documents | National registry |
| PREAUTH-EDA-2022 | Preauthorization of Restricted Antimicrobials: https://edaegypt.gov.eg/media/pffhcfdy/5-national-guidance-for-preauthorization-of-restricted-antimicrobials-in-hospitals_3.pdf | Version 1, 2022-12 | restricted list, approval form fields, renewal every 7 days, KPIs | Governance |
| IVPO-EDA-2022 | Switching Antibiotics from IV to Oral: https://edaegypt.gov.eg/media/kndhhqx1/3-national-guidance-for-switching-antibiotics-from-iv-to-oral_3.pdf | 2022 | IV-to-PO switch criteria | Stewardship workflow |
| MONITOR-EDA-2022 | Antimicrobial Monitoring: https://edaegypt.gov.eg/media/2sbj3bqj/6-national-guidance-of-antimicrobial-monitoring_3.pdf | 2022 | consumption monitoring and audit fields | Governance |
| SURG-PROPH-EDA-2022 | Surgical antimicrobial prophylaxis: https://edaegypt.gov.eg/media/42tfsvm4/2-national-guidance-for-antimicrobial-prophylaxis-in-surgery_3.pdf | 2022 | surgical prophylaxis timing/choice/duration | Later protocol |
| NONSURG-PROPH-EDA-2023 | Non-surgical antimicrobial prophylaxis: https://edaegypt.gov.eg/media/2exgmxed/8-national-guidance-for-non-surgical-antimicrobial-prophylaxis_33.pdf | 2023 | non-surgical prophylaxis rules | Later protocol |
| DUPLICATE-EDA-2024 | Rational use of duplicate antimicrobial therapy: https://edaegypt.gov.eg/media/agqclvru/14-national-guidance-for-the-rational-use-of-duplicate-antimicrobial-therapy_33.pdf | 2024 | duplicate therapy warnings and stop rules | Safety / stewardship |
| ANTIFUNGAL-EDA-2024 | Rational antifungal use: https://edaegypt.gov.eg/media/211dfdhp/10-national-guidance-for-rational-antifungal-use-2024_3.pdf | 2024 | antifungal empiric/culture-directed logic | Later antimicrobial expansion |

### Skin, Soft Tissue, Diabetic Foot

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| SSTI-EDA-2025 | EDA SSTI guidance PDF: https://edaegypt.gov.eg/media/wvqldwxa/guidance-for-the-use-of-antibiotics-in-skin.pdf | Version 1, issue date 2025-11 | outpatient/inpatient SSTI protocols, doses, durations, AWaRe integration | National primary |
| SSTI-EDA-ANNOUNCE-2025 | EDA SSTI announcement: https://edaegypt.gov.eg/en/media-center/announcements/the-egyptian-drug-authority-issues-the-guidelines-for-enhancing-antimicrobial-use-in-the-treatment-of-dermatological-infections/ | 2025-11-27 | official context and scope | Registry evidence |
| DFI-IWGDF-IDSA-2023 | IWGDF/IDSA diabetic foot infection guideline: https://www.idsociety.org/practice-guideline/diabetic-foot-infections/ | Published 2023-10-02 | DFI classification, empiric/culture-directed therapy, osteomyelitis flags | Primary specialty |
| CELLULITIS-NICE-NG141-2019 | NICE cellulitis/erysipelas: https://www.nice.org.uk/guidance/NG141 | Published 2019 | comparator for cellulitis/erysipelas therapy and reassessment | Comparator |

### Sepsis / Early Infection Management

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| SEPSIS-NICE-NG253-2025 | NICE suspected sepsis age 16+: https://www.nice.org.uk/guidance/NG253 | Published 2025-11-19, reviewed 2025-12-05 | recognition, escalation, source control, initial antimicrobial timing logic | Comparator / workflow |
| SEPSIS-SSC-2021 | Surviving Sepsis Campaign adult guideline: https://www.sccm.org/Clinical-Resources/Guidelines/Guidelines/Surviving-Sepsis-Guidelines-2021 | Published 2021-10 | time-to-antimicrobials, de-escalation, MRSA/MDR risk, source control, shock workflow | Primary critical care |
| SEPSIS-WHO-TOPIC | WHO sepsis topic: https://www.who.int/health-topics/sepsis | Active topic page | global framing, early treatment principles | Background |

### TB

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| TB-WHO-M4-2025 | WHO consolidated TB guidelines, module 4 treatment and care: https://www.who.int/publications/i/item/9789240107243 | 2025-04-15 | drug-susceptible and drug-resistant TB regimens, monitoring, patient care | Primary global |
| TB-WHO-HANDBOOK-M4-2025 | WHO TB operational handbook module 4: https://www.who.int/publications/i/item/9789240108141 | 2025-04-23 | practical implementation of TB regimens | Implementation |
| TB-CDC-DS-2025 | CDC drug-susceptible TB treatment: https://www.cdc.gov/tb/hcp/treatment/tuberculosis-disease.html | Updated 2025-04-17 | US comparator, regimen selection, DOT notes | Comparator |
| TB-CDC-DR-2025 | CDC drug-resistant TB treatment: https://www.cdc.gov/tb/hcp/treatment/drug-resistant-tuberculosis-disease.html | Updated 2025-04-17 | expert-consult flags and drug-resistant TB safety | Comparator |

### CNS / Meningitis

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| MENINGITIS-WHO-2025 | WHO meningitis diagnosis, treatment and care: https://www.who.int/publications/i/item/9789240108042 | 2025-04-10 | empiric parenteral therapy, Listeria risk add-on, vancomycin resistance trigger, corticosteroid rules | Primary global |
| MENINGITIS-WHO-EXEC-2025 | WHO meningitis executive summary: https://www.who.int/publications/i/item/B09452 | 2025-08-28 | quick source for section mapping | Summary |

### UTI / Future Expansion

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| UTI-EAU-2025 | EAU Urological Infections: https://uroweb.org/guidelines/urological-infections/summary-of-changes/2025 | 2025 | UTI classification, cystitis, systemic UTI, catheter/prostate-related sections | Specialty source |
| UTI-NICE-NG112-2024 | NICE recurrent UTI: https://www.nice.org.uk/guidance/ng112 | Updated 2024-12-12, minor table update 2025-05 | recurrent UTI prevention and prophylaxis | Comparator |
| UTI-NICE-NG109-2018 | NICE lower UTI: https://www.nice.org.uk/guidance/NG109 | Published 2018, current page | lower UTI antimicrobial prescribing | Comparator |
| UTI-NICE-NG113-2018 | NICE catheter-associated UTI: https://www.nice.org.uk/guidance/ng113 | Published 2018, current page | CAUTI culture and treatment workflow | Comparator |

Do not use AUA UTI guideline for AI extraction unless licensing is explicitly cleared; the public page includes restrictions on third-party AI use.

### Intra-abdominal / Future Expansion

| Code | Latest verified source | Date/version | What to extract | Rank |
| --- | --- | --- | --- | --- |
| CIAI-IDSA-2024-P1 | IDSA complicated intra-abdominal infections update: https://www.idsociety.org/practice-guideline/intra-abdominal-infections/ | Published 2024-06-13 | risk assessment, imaging, microbiology evaluation | Diagnostic/microbiology only |

Note: this 2024 IDSA update is Part 1 and does not fully replace treatment-regimen sources. Do not build full antimicrobial treatment rules for intra-abdominal infections from it alone.

## 8. مصادر محلية يجب جمعها من المستشفى

هذه لا يمكن تعويضها بمصادر عالمية:

1. آخر antibiogram عام للمستشفى.
2. Antibiogram حسب الوحدة إن وجد: ICU, ward, outpatient, surgical, neonatal/pediatric.
3. Formulary antibiotics المتاحة فعليا.
4. Restricted antimicrobials list.
5. Preauthorization criteria.
6. Automatic stop/review policy.
7. Surgical and non-surgical prophylaxis policy.
8. Microbiology reporting policy، خصوصا cascade/selective reporting.
9. Renal dosing table المعتمد من الصيدلية.
10. Hepatic dosing table المعتمد.
11. Pregnancy/lactation local safety reference.
12. Allergy assessment pathway، خصوصا beta-lactam allergy.
13. DDI policy أو reference المعتمد.
14. Culture collection policy قبل المضاد.
15. De-escalation and IV-to-PO switch criteria.
16. Local TB referral/NTP policy if available.
17. Local ICU sepsis bundle/order set if available.

كل مصدر محلي يجب أن يحصل على owner و effective date و review date.

## 9. قالب تسجيل كل مصدر

لكل مصدر نجمعه، ننشئ سجل metadata بهذه الحقول:

```text
sourceId:
title:
organization:
country_or_scope:
source_year:
published_or_updated_at:
url:
official_current_status:
local_file_path:
file_type:
checksum:
clinical_scope:
patient_population:
diagnosis_codes:
sections_to_extract:
source_priority:
conflict_rank:
license_checked:
license_summary:
ai_extraction_allowed:
snapshot_allowed:
last_verified_at:
verified_by:
review_owner:
next_review_due:
replaces_source_id:
status: Candidate | Collected | LicenseCleared | Extracted | DraftRules | UnderReview | Approved | Active | Archived
```

## 10. معايير قبول المصدر

لا يدخل المصدر في التحويل إلى قواعد إلا إذا تحقق الآتي:

- صادر من جهة رسمية أو جمعية علمية أو جهة محلية معتمدة.
- هو أحدث إصدار رسمي أو موضح أنه ما زال current.
- له سنة نشر أو آخر تحديث واضحة.
- له URL أو ملف محفوظ قابل للمراجعة.
- تم فحص الترخيص وحقوق الاستخدام.
- يوضح population/scope بوضوح.
- يمكن تحديد الأقسام التي تحتوي توصيات عملية.
- لا يتعارض مع local formulary أو local antibiogram بدون قرار مراجعة.
- تم تسجيل owner للمراجعة البشرية.

إذا كان المصدر حديثا لكنه غير مباشر للعلاج، مثل WHO BPPL أو CDC Core Elements، يسجل كـ Governance/Metadata وليس TreatmentRule source.

## 11. طريقة الجمع

### Phase A: حصر المجال

1. استخراج diagnosis catalog الحالي من النظام.
2. تقسيم التشخيصات إلى respiratory, AMR/MDRO, SSTI, UTI, intra-abdominal, CNS, TB, prophylaxis, safety.
3. لكل diagnosis نحدد هل يحتاج:
   - treatment guideline
   - dosing reference
   - safety reference
   - local restriction
   - microbiology policy
   - governance/stewardship metadata

### Phase B: بناء Source Registry

1. إنشاء جدول مصادر في ملف مستقل أو قاعدة البيانات لاحقا.
2. إضافة المصادر العالمية والمصرية أعلاه كـ Candidate.
3. إضافة المصادر المحلية عند توفرها كـ Candidate.
4. تعيين conflict_rank لكل مصدر حسب هرم الاعتماد.
5. تعيين source_type: TreatmentRule, DoseTable, SafetyRule, StewardshipMetadata, Governance, DiagnosticWorkflow.

### Phase C: جمع النسخ وحفظها

1. فحص الترخيص أولا.
2. حفظ نسخة PDF/HTML/Text لكل مصدر مسموح بتخزينه داخل guideline attachments.
3. تسجيل source URL و last_verified_at و checksum.
4. عدم الاعتماد على رابط فقط؛ يجب وجود snapshot محفوظ إذا كان الترخيص يسمح.
5. للمصادر المحلية، حفظ نسخة read-only باسم يحتوي التاريخ والإصدار.

### Phase D: استخراج الأقسام

لكل guideline نستخرج فقط الأقسام القابلة للتحويل:

- inclusion/exclusion criteria.
- severity/risk factors.
- empiric therapy.
- culture-directed therapy.
- allergy alternatives.
- renal/hepatic dose adjustments.
- pregnancy/lactation warnings.
- duration and review/de-escalation.
- restricted antibiotic criteria.
- diagnostic/microbiology workflow when it changes treatment.

### Phase E: تحويل إلى Draft Rules

كل rule يجب أن يحتوي:

- diagnosisCode.
- conditions.
- recommendation: drug, dose, frequency, route, duration.
- therapyLine and rationale.
- source section title.
- evidence text snippet قصير.
- source page/table if available.
- confidence.
- status Draft.

### Phase F: مراجعة بشرية واختبار

قبل التفعيل:

1. reviewer يراجع كل rule مقابل المصدر.
2. reviewer يراجع التعارض مع local antibiogram/formulary.
3. reviewer يراجع حقوق الاستخدام في EvidenceText.
4. إنشاء test cases للسيناريوهات الشائعة والحرجة.
5. فشل أي test case حرج يمنع التفعيل.
6. القاعدة لا تصبح Active إلا بعد approval.

## 12. أولويات التنفيذ المقترحة

### Sprint 0: Source Registry and Licensing

- إنشاء source registry.
- إدخال Master Specialty Guideline Registry كـ Candidate: ACC/AHA/ESC, ADA/IDF, KDIGO/KDOQI, AASLD/EASL, IDSA/CDC/WHO/EDA, ACG/BSG.
- فصل sources إلى Registry-only و Ready-for-extraction.
- فحص الترخيص والاستخدام الآلي.
- جمع local antibiogram/formulary/restriction list.

مخرجات sprint:

- registry مملوء.
- license status واضح.
- مصادر ممنوعة من AI extraction موسومة بوضوح.
- implementation queue واضحة حسب التخصص والـ diagnosis.

### Sprint 1: Pneumonia / Respiratory

- CAP-IDSA-ATS-2019
- PNEUMONIA-NICE-NG250-2025
- HAP-VAP-IDSA-ATS-2016
- AECOPD-GOLD-2026
- PLEURAL-BTS-2023
- local antibiogram
- local formulary/restriction list

مخرجات sprint:

- Draft rules for CAP/HAP/VAP.
- AECOPD antibiotic-indication rules.
- Empyema/pleural infection workflow flags.
- Test cases: outpatient CAP, inpatient CAP, ICU CAP, HAP MRSA risk, VAP dual antipseudomonal risk, COPD purulent exacerbation.

### Sprint 2: AMR/MDRO and Stewardship

- AMR-IDSA-2024
- MDRO-EDA-2024
- WHO-AWARE-CLASS-2025
- WHO-BPPL-2024
- CDC-HOSP-CORE-2025
- PREAUTH-EDA-2022
- DUPLICATE-EDA-2024
- local restriction policy

مخرجات sprint:

- Rules for ESBL, AmpC, CRE, DTR Pseudomonas, CRAB, Stenotrophomonas.
- AWaRe labels.
- Reserve antibiotic warnings.
- Preauthorization flags.
- Duplicate therapy warnings.

### Sprint 3: SSTI / DFI

- SSTI-EDA-2025
- DFI-IWGDF-IDSA-2023
- CELLULITIS-NICE-NG141-2019
- local formulary

مخرجات sprint:

- Rules for cellulitis, abscess, diabetic foot infection severity, osteomyelitis referral flags.

### Sprint 4: Safety Base Layer

- local renal dosing table.
- local hepatic dosing table.
- pregnancy/lactation reference.
- allergy cross-reactivity policy.
- DDI reference.
- EDA duplicate therapy guidance.
- official labels for high-risk drugs.

مخرجات sprint:

- SafetyRule and DoseAdjustmentRule tables.
- Hard stops and review-required results.

### Sprint 5: TB / CNS / UTI / Intra-abdominal

- TB-WHO-M4-2025
- TB-WHO-HANDBOOK-M4-2025
- MENINGITIS-WHO-2025
- UTI-EAU-2025 and NICE UTI sources.
- CIAI-IDSA-2024-P1 for diagnostic/microbiology flow only.

مخرجات sprint:

- TB protocol shell and referral/expert-consult flags.
- meningitis emergency empiric pathway.
- UTI future catalog.
- intra-abdominal diagnostic workflow without premature treatment-rule activation.

### Sprint 6: Cardio Foundation

- CARDIO-ACC-HUB
- CARDIO-AHA-HUB
- CARDIO-ESC-HUB
- local cardiology committee preference.
- local formulary for anticoagulants, antiplatelets, HF drugs, lipid drugs.

مخرجات sprint:

- Heart failure protocol shell.
- ACS/chest pain protocol shell.
- AF anticoagulation risk module.
- Hypertension and dyslipidemia registry entries.
- Required calculators list: CHA2DS2-VASc, HAS-BLED, ASCVD risk, NYHA, BP staging, lipid targets.

### Sprint 7: Diabetes and Renal Foundation

- DM-ADA-SOC-2026
- DM-IDF-T2D-2025
- RENAL-KDIGO-HUB
- RENAL-KDOQI-HUB
- local diabetes/endocrine and nephrology committee preference.

مخرجات sprint:

- Type 2 diabetes protocol shell.
- inpatient hyperglycemia/DKA-HHS referral shell.
- CKD staging and albuminuria module.
- diabetes-in-CKD medication safety rules.
- Required data fields: HbA1c, eGFR, UACR, ASCVD/HF/CKD status, hypoglycemia risk, pregnancy, weight/BMI.

### Sprint 8: Liver and Gastro Foundation

- LIVER-AASLD-HUB
- LIVER-EASL-HUB
- GI-ACG-HUB
- GI-BSG-HUB
- local hepatology/gastroenterology committee preference.

مخرجات sprint:

- cirrhosis complications protocol shell.
- HBV/HCV source registry.
- GERD/H. pylori/IBD source registry.
- liver dose-safety layer.
- Required calculators list: Child-Pugh, MELD/MELD-Na, FIB-4, APRI, Glasgow-Blatchford when GI bleeding is added.

## 13. سياسة التحديث

- المصادر المحلية: مراجعة كل 6 أشهر أو عند صدور antibiogram جديد.
- IDSA/NICE/WHO/CDC/EDA/GOLD/BTS/EAU: مراجعة شهرية للرابط وربع سنوية للمحتوى.
- أي مصدر marked current من الجهة الرسمية يسجل كذلك، لكن لا يمنع مراجعة تاريخية.
- المصادر المتوقع تحديثها دوريا، مثل IDSA AMR وWHO AWaRe وGOLD، توضع عليها reminder ربع سنوي.
- عند صدور تحديث guideline:
  - يتم إنشاء LocalVersion جديد.
  - تبقى القواعد القديمة Archived وليس حذف.
  - يتم تشغيل regression test قبل تفعيل النسخة الجديدة.
  - يربط كل rule جديد بـ replaces_rule_id إن كان يستبدل قاعدة قديمة.

## 14. قواعد عدم الاعتماد

- لا نستخدم منشورات blog أو slides غير رسمية كمصدر علاجي.
- لا نفعل قاعدة مبنية على AI confidence فقط.
- لا نستخدم مصدرا له قيود تمنع AI extraction إلا بعد تصريح أو مراجعة بشرية بدون إدخال النص في AI.
- لا ننسخ نصوصا طويلة من مصادر محمية داخل النظام؛ نستخدم snippets قصيرة وروابط/attachments.
- لا نوصي بمضاد غير متاح في formulary إلا كـ review-required أو external referral.
- لا نعتمد culture susceptibility وحدها بدون site, severity, renal/hepatic, allergy, pregnancy, DDI, and stewardship checks.
- لا نحول source من نوع Governance إلى TreatmentRule إلا إذا كان يحتوي توصية علاجية صريحة.

## 15. مخرجات نهائية مطلوبة

عند اكتمال جمع المصادر، يجب أن يكون لدينا:

- Source registry كامل.
- License status لكل مصدر.
- Attachments محفوظة لكل guideline مسموح بتخزينه.
- Section map لكل guideline.
- Rule import JSON لكل protocol.
- AI review report لكل batch.
- Human review checklist.
- Test case suite لكل protocol.
- Active protocols فقط بعد approval.
