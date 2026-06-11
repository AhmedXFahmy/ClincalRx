# Protocol Sources and Import Plan

This project should treat external guidelines as source material for local clinical review, not as automatically active rules. The import path is:

```text
trusted source guideline
-> source file or extracted text
-> AI-assisted Rule Engine JSON draft
-> AI review report
-> pharmacist / ID review
-> protocol test cases
-> approved active guideline
```

## Primary Sources

Use official, citable sources first:

1. IDSA / ATS guidelines
   - CAP adults: https://www.idsociety.org/practice-guideline/community-acquired-pneumonia-cap-in-adults/
   - HAP / VAP adults: https://www.idsociety.org/practice-guideline/hap_vap/
   - AMR gram-negative guidance: https://www.idsociety.org/practice-guideline/amr-guidance
   - Diabetic foot infections: https://www.idsociety.org/practice-guideline/diabetic-foot-infections/

2. CDC stewardship frameworks
   - Hospital Core Elements: https://www.cdc.gov/antibiotic-use/hcp/core-elements/hospital.html
   - Core Elements index: https://www.cdc.gov/antibiotic-use/hcp/core-elements/index.html
   - These are not disease treatment rules by themselves. Use them for governance, audit, tracking, de-escalation policy, and stewardship workflow.

3. WHO AWaRe
   - AWaRe antibiotic book: https://www.who.int/publications/i/item/9789240062382
   - AWaRe classification: https://www.who.int/publications/i/item/WHO-MHP-HPS-EML-2023.04
   - Use AWaRe for stewardship labels: Access, Watch, Reserve, and for broad empiric guidance when local/IDSA guidance is not available.

4. Local hospital sources
   - Local antibiogram, ideally ICU/ward/site-specific when available.
   - Hospital formulary and restriction policy.
   - Local dosing references approved by pharmacy.
   - Microbiology lab reporting policy, including selective/cascade reporting.

## How to Add a Protocol

1. Create the protocol shell in ClinicalRx:
   - `POST /api/v1/guidelines`
   - Include code, title, organization, source year, source URL, diagnosis code, and initial sections.

2. Attach source documents:
   - Use `POST /api/v1/guidelines/{id}/attachments`.
   - Store the official PDF/HTML/text snapshot and keep the source URL.

3. Extract sections:
   - CAP example sections: diagnosis, site-of-care, outpatient therapy, inpatient non-severe, ICU/severe, MRSA/Pseudomonas risk, culture-directed therapy, duration, renal adjustment.
   - HAP/VAP example sections: empiric therapy, MRSA risk, dual antipseudomonal criteria, local antibiogram, de-escalation, duration.

4. Convert to Rule Engine JSON:
   - The AI agent should produce draft JSON with:
     - `diagnosisCode`
     - rule conditions
     - nested logic groups when needed
     - recommendations
     - dose adjustments
     - safety rules
     - source section title
     - evidence text snippet
     - AI confidence

5. Import as draft:
   - `POST /api/v1/guidelines/{id}/rules/import`
   - Imported rules must remain `Draft` until reviewed.

6. Add protocol test cases:
   - Each protocol needs saved scenarios before activation.
   - Examples: CAP outpatient, CAP inpatient with renal impairment, HAP with MRSA risk, MDRO culture-directed therapy.

7. Approve and activate:
   - Pharmacist / ID reviewer approves.
   - Test cases pass.
   - Then set status to `Active`.

## How It Connects to the Project

- `Disease` links the protocol to a diagnosis like `CAP`.
- `Guideline` stores source metadata and sections.
- `ClinicalRule` stores the AI-converted decision logic.
- `DoseAdjustmentRule` handles renal/hepatic/dose table rules.
- `SafetyRule` handles warnings and contraindications.
- `PatientCase` stores clinical follow-up, antibiotics, cultures, and timeline.
- `CultureResult` will later feed culture-directed evaluation and de-escalation.
- `DrugReferenceStore` provides monographs/classes that should be linked to safety and dosing checks.

## First Protocols to Build

1. CAP adults from ATS/IDSA 2019.
2. HAP/VAP adults from ATS/IDSA 2016.
3. IDSA 2024 AMR gram-negative guidance for ESBL, CRE, DTR Pseudomonas, CRAB, and Stenotrophomonas.
4. Local hospital antibiogram and formulary restrictions.
5. WHO AWaRe labels for stewardship priority and Reserve antibiotic warnings.

## Guardrails

- Never activate AI-generated rules automatically.
- Store source URLs and source section titles for every rule.
- Prefer local antibiogram and formulary constraints for empiric hospital therapy.
- Culture susceptibility is not enough. Culture-directed recommendations must also check infection site, patient renal/hepatic function, allergy, pregnancy/lactation, drug interactions, and stewardship restrictions.
- If all susceptible options are clinically unsafe or inappropriate, the system should return a review-required result instead of forcing a recommendation.
