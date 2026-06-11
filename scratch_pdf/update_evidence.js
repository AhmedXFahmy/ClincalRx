const fs = require('fs');

const data = {
  'NSAP_ENDOCARDITIS': 'Antibiotic prophylaxis is recommended for vulnerable cardiac patients undergoing dental procedures involving gingival tissue, periapical regions, or oral mucosa perforation. Vulnerable people: prosthetic cardiac valve or prosthetic material used for cardiac valve repair; previous infective endocarditis; congenital heart disease.',
  'NSAP_RHEUMATIC_FEVER': 'Secondary prophylaxis is indicated for previous documented rheumatic fever or those with rheumatic heart disease, specifically mitral stenosis.',
  'NSAP_CHEMO_NEUTROPENIA': 'Antibacterial, antifungal and antiviral (HSV, VZV) indications. In patients deemed at: Intermediate risk: Consider during active therapy and possibly longer depending on degree of immunosuppression. If autologous HCT: Consider for at least 6-12 months. High risk: During active therapy including periods of Neutropenia. High risk (on Alemtuzumab therapy): Minimum of 2 months after alemtuzumab and until CD4 >=200 cells/mcl. Allogeneic HCT: Prophylaxis should be considered for at least 1 year after allogeneic HCT.',
  'NSAP_CMV_HCT': 'Needing surveillance period (weekly monitoring by PCR). If high risk for CMV (Allogeneic HCT recipients or receiving Alemtuzumab). Risk factors for CMV disease in HCT recipients: 1. CMV seropositive recipient (R+) of a CMV seronegative donor (D-). 2. T-cell depleted or cord blood transplants; 3. Graft versus host diseases (GVHD).',
  'NSAP_PJP_CANCER': 'PJP prophylaxis for allogeneic HCT, ALL, alemtuzumab, and related risks. Indications: Allogeneic HCT, ALL, Receiving Alemtuzumab, Receiving selected PI3K inhibitors +/- rituximab, Recipients of prolonged corticosteroids (>= 20 mg/day for >= 1 month), Receiving temozolomide + radiation therapy, Recipients of purine analog therapy and other T-cell-depleting agents, Autologous HCT.',
  'NSAP_HSV_VZV_SOT': 'HSV-seropositive patient undergoing solid-organ transplant. Consider restarting prophylaxis during periods of intensified immunosuppression.',
  'NSAP_ASPERGILLUS_SOT': 'During periods of increased risk (intensified immune suppression). Lung transplant recipient.',
  'NSAP_CANDIDIASIS_SOT': 'Solid organ transplant recipients. Liver transplant recipients with >=2 of the following risk factors: Prolonged or repeat operation; retransplantation; renal failure; high transfusion requirement; choledocojejunostomy; or perioperative Candida colonization. Pancreas transplant recipients with enteric drainage, vascular thrombosis, or post perfusion pancreatitis. Small-bowel recipients with graft rejection or dysfunction, enhanced immunosuppression, anastomotic disruption, abdominal reoperation or multi-visceral transplantation.',
  'NSAP_PCP_IMMUNOCOMPROMISED': 'Indications for primary prophylaxis: HIV/AIDS patients with CD4 count < 200 cells/μL. Any patient taking equivalent of >= 20 mg Prednisone/day for more than 1 month. Solid organ transplant recipients during immunosuppression.',
  'NSAP_COCCIDIOIDES': 'Recipient with positive serology, no active infection at time of transplant. Patients with a CD4 count <250 cells/mm3 who have a new positive serology.',
  'NSAP_CMV_SOT': 'Prevention of cytomegalovirus (CMV) in high-risk adult patients (donor CMV seropositive/recipient CMV seronegative) undergoing kidney, or kidney/pancreas transplantation. Receiving lymphocyte-depleting antibodies for the treatment of rejection.',
  'NSAP_TOXOPLASMOSIS': 'Primary prophylaxis in immunocompromised (AIDS, Post-Transplantation) if CD4 < 100/µL & IgG antibody to toxoplasmosis. Secondary prophylaxis: after treatment of cerebral toxoplasmosis.',
  'NSAP_TB_BIOLOGICS': 'Patients who will start treatment with the following types of biologics: Tumor necrosis factor (TNF) blockers e.g., etanercept, infliximab, adalimumab, cetrolizumab, golimumab, abatacept, Alemtuzumab, Anakinra, Canakinumab, Tocilizumab, Tofacitinib.',
  'NSAP_PRE_EXPOSURE_INFLUENZA': 'Only during widespread outbreaks for persons at very high risk for influenza complications (eg, severely immunocompromised patients) not protected by vaccination.',
  'NSAP_MALARIA': 'Before travel to malarious areas.',
  'NSAP_POST_EXPOSURE_INFLUENZA': 'People at high risk of severe disease with clear exposure to influenza (who have had close contact within the past 48 hours with a person with confirmed or suspected influenza during that person\'s infectious period). N.B., examples of people at high risk of severe disease: Immunosuppressed patients as a consequence of AIDS, cancer chemotherapy, or transplant immunosuppressive. Non-immunized nursing home patients in midst of a documented influenza outbreak. Adults >=65 years of age. Women who are pregnant or postpartum (within 2 weeks after delivery). Persons with BMI >=40 kg/m2. Individuals with certain chronic medical conditions (eg, pulmonary, cardiovascular, renal, hepatic, hematologic, metabolic, neurologic).',
  'NSAP_MENINGITIS': 'If Haemophilus influenza type B (Hib): Close contact group: persons who reside with the patient or a non-resident who has spent 4 hours or more with the index patient for at least 5 of the 7 days preceding the day of hospitalization of the patient. Daycare contact: when two or more cases of invasive Hib disease have occurred within 60 days. If Neisseria meningitides: Close contact (e.g., housemates, daycare contacts, cellmates); unprotected exposure to droplets, nasopharyngeal secretions of documented case (e.g., intubation, mouth-to-mouth resuscitation, kissing, nasotracheal suctioning).',
  'NSAP_PERTUSSIS': 'Household contacts or others exposed within 21 days who are at high risk of severe disease (pregnant, immunosuppressed) or will be in contact with those at high risk of severe disease regardless of vaccination status.',
  'NSAP_RECURRENT_CELLULITIS': 'Prophylaxis is only indicated for patients suffering frequent episodes of erysipelas/cellulitis: defined as 2 episodes of documented cellulitis over the last 3 years.',
  'NSAP_NON_INFECTED_BURN': 'In severely burned patients requiring mechanical ventilation.',
  'NSAP_SCLEROSING_CHOLANGITIS': 'Occasionally patients with recurrent bacterial cholangitis (recurrent liver/biliary sepsis) due to complex intrahepatic cholangiopathy may require prophylactic long-term antibiotics. Patients with extensive involvement of the biliary tree may present with recurrent episodes of cholangitis.',
  'NSAP_VARICEAL_BLEEDING': 'Cirrhotic patients with gastrointestinal hemorrhage, with or without ascites. Child-Pugh class B and C at greater risk of infection and death than class A.',
  'NSAP_HEPATIC_ENCEPHALOPATHY': 'Rifaximin as an adjunct to lactulose is recommended as secondary prophylaxis following >=1 additional episode of overt HE.',
  'NSAP_RECURRENT_CYSTITIS': 'For women with recurrent UTI (with more than three infections yearly) who are not pregnant, only if behavioral and personal hygiene measures and vaginal estrogen are not effective. For pregnant women: After 2 or more separate episodes of acute cystitis or asymptomatic bacteriuria with risk factors for pyelonephritis (e.g. immune compromise, urinary tract anomalies, diabetes).',
  'NSAP_PERITONEAL_DIALYSIS': 'All patients on peritoneal dialysis. Systemic prophylactic antibiotics be administered 1 hour prior to catheter placement. Topical antibiotics for exit site infection prophylaxis after catheter insertion and at the end of each dialysis session. Administer antifungal prophylaxis among patients on peritoneal dialysis who are treated with antibiotics for a prolonged duration.',
  'NSAP_COPD_BRONCHIECTASIS': 'COPD: Consider for patients with frequent exacerbations (eg, >=2 per year) despite optimal medical management or >3 exacerbations per year (at least 1 of which required hospital admission). Patients with bronchiectasis who have three or more exacerbations per year.',
  'NSAP_CYSTIC_FIBROSIS': 'If the patient has chronic P. aeruginosa infection. For individuals with CF, the CF Foundation recommends against the prophylactic use of oral antistaphylococcal antibiotics to improve lung function and quality of life or reduce exacerbations.'
};

let content = fs.readFileSync('../src/ClinicalRx.Infrastructure/Persistence/NonSurgicalAntimicrobialProphylaxisSeedData.cs', 'utf8');

for (const [code, text] of Object.entries(data)) {
  const safeText = text.replace(/"/g, '""');
  // Match `Rule(..., "NSAP_CODE", "...")` or `@""`
  // Regex needs to capture everything up to the first quote of the 4th argument.
  // Rule(id, "RuleName", "NSAP_CODE", "oldText") -> we replace oldText.
  
  const regex = new RegExp(`(Rule\\s*\\([^,]+,\\s*[^,]+,\\s*"${code}",\\s*@?")[\\s\\S]*?(")`);
  content = content.replace(regex, `$1${safeText}$2`);
}

fs.writeFileSync('../src/ClinicalRx.Infrastructure/Persistence/NonSurgicalAntimicrobialProphylaxisSeedData.cs', content);
console.log('Successfully updated 27 rules in NonSurgicalAntimicrobialProphylaxisSeedData.cs');
