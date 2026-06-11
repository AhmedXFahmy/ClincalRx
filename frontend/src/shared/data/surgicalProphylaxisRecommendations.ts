import type { EvaluationResult, RecommendationResult } from '@/shared/api/types';

type SurgicalBlock = { therapyLine: string; regimen: string; duration: string; rationale?: string };
type SurgicalProcedureRecommendation = { section: string; table: string; page: number; code: string; displayName: string; blocks: SurgicalBlock[] };

export const surgicalProcedureRecommendations: SurgicalProcedureRecommendation[] = [
  {
    "section": "4.1. Breast Surgery",
    "table": "Table 2",
    "page": 12,
    "code": "SURG_BREAST_CANCER_NO_RECON",
    "displayName": "Breast cancer surgery without oncoplastic/reconstruction surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended\nFor patients with risk factors: IV cefazolin 2g",
        "duration": "Single dose",
        "rationale": "Risk factors: post neo-adjuvant chemotherapy; immunocompromised individuals."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended\nFor patients with risk factors: IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg",
        "duration": "Single dose",
        "rationale": "Risk factors: post neo-adjuvant chemotherapy; immunocompromised individuals."
      }
    ]
  },
  {
    "section": "4.1. Breast Surgery",
    "table": "Table 2",
    "page": 12,
    "code": "SURG_BREAST_CANCER_RECON",
    "displayName": "Breast cancer surgery with oncoplastic/reconstruction surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g; followed by IV cefazolin 1-2g q8h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg followed by 600mg q8h OR IV vancomycin 15-20mg/kg followed by 15mg/kg q12h",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.1. Breast Surgery",
    "table": "Table 2",
    "page": 12,
    "code": "SURG_BREAST_LUMP_BIOPSY",
    "displayName": "Breast lump excision biopsy / wire localisation excision biopsy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "If prophylactic antibiotic is used, it should not exceed a single dose."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.2. Cardiothoracic and Vascular Surgery",
    "table": "Table 3",
    "page": 14,
    "code": "SURG_CARDIAC_PROCEDURES",
    "displayName": "Cardiac procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g; followed by IV cefazolin 1-2g q8h",
        "duration": "24-48 hours",
        "rationale": "MRSA colonised: add IV vancomycin 15-20mg/kg, followed by 15mg/kg q12h. At onset of bypass, consider additional IV cefazolin 1-2g via bypass circuit."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg; followed by 15mg/kg q12h",
        "duration": "24-48 hours",
        "rationale": "A 20mg/kg pre-operative vancomycin dose may be preferred to achieve tissue concentrations."
      }
    ]
  },
  {
    "section": "4.2. Cardiothoracic and Vascular Surgery",
    "table": "Table 3",
    "page": 14,
    "code": "SURG_THORACIC_PROCEDURES",
    "displayName": "Thoracic procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.2. Cardiothoracic and Vascular Surgery",
    "table": "Table 3",
    "page": 14,
    "code": "SURG_VASCULAR_PROCEDURES",
    "displayName": "Vascular procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV vancomycin 15-20mg/kg followed by 15mg/kg q12h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg followed by 600mg q8h OR IV vancomycin 15-20mg/kg followed by 15mg/kg q12h",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.2. Cardiothoracic and Vascular Surgery",
    "table": "Table 3",
    "page": 14,
    "code": "SURG_CARDIAC_VASCULAR_STENT",
    "displayName": "Cardiac or vascular angioplasty / stent insertion",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 15,
    "code": "SURG_APPENDICITIS",
    "displayName": "Appendectomy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 15,
    "code": "SURG_GASTRODUODENAL_OESOPHAGEAL",
    "displayName": "Gastroduodenal and oesophageal surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g OR IV ceftriaxone 2g OR IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 5mg/kg +/- IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 15,
    "code": "SURG_SMALL_BOWEL",
    "displayName": "Small bowel surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 15,
    "code": "SURG_COLORECTAL",
    "displayName": "Colorectal surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV metronidazole 500mg OR IV ceftriaxone 2g + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 5mg/kg + IV metronidazole 500mg OR IV gentamicin 5mg/kg + IV clindamycin 600-900mg",
        "duration": "Single dose",
        "rationale": "Metronidazole may be preferred if the procedure traverses the lower GI tract."
      },
      {
        "therapyLine": "Oral prophylaxis with MBP",
        "regimen": "PO neomycin sulfate 1g + PO erythromycin base 1g OR PO neomycin sulfate 1g + PO metronidazole 1g",
        "duration": "Three doses with MBP over approximately 10 hours the day before operation",
        "rationale": "Need for MBP + PO prophylaxis to be decided by individual institution."
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 16,
    "code": "SURG_HERNIOPLASTY_MESH",
    "displayName": "Hernioplasty with mesh placement",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g",
        "duration": "Single dose",
        "rationale": "Recommendations mainly derived from inguinal/femoral hernia repairs."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.3. Gastrointestinal Surgery",
    "table": "Table 4",
    "page": 16,
    "code": "SURG_HERNIORRHAPHY_NO_MESH",
    "displayName": "Herniorrhaphy without mesh placement",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.4. Hepatobiliary Surgery",
    "table": "Table 5",
    "page": 17,
    "code": "SURG_BILIARY_TRACT",
    "displayName": "Biliary tract surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g OR IV ceftriaxone 2g OR IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose",
        "rationale": "Reasonable to give a single dose for laparoscopic cholecystectomy although low-risk patients may not require prophylaxis."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.4. Hepatobiliary Surgery",
    "table": "Table 5",
    "page": 17,
    "code": "SURG_HEPATECTOMY",
    "displayName": "Hepatectomy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g followed by 1-2g q8h OR IV ceftriaxone 2g once",
        "duration": "Up to 24 hours",
        "rationale": "If lower GI tract is involved, consider adding anaerobic coverage."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.4. Hepatobiliary Surgery",
    "table": "Table 5",
    "page": 17,
    "code": "SURG_SPLENECTOMY_LEFT_PANCREAS",
    "displayName": "Splenectomy or left-sided pancreatic surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g",
        "duration": "Single dose",
        "rationale": "No need to extend antibiotic duration for patients who are not immunised; administer appropriate immunisations."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.4. Hepatobiliary Surgery",
    "table": "Table 5",
    "page": 17,
    "code": "SURG_WHIPPLE",
    "displayName": "Whipple's operation without recent biliary intervention/stenting",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g followed by 1-2g q8h OR IV ceftriaxone 2g once OR IV amoxicillin-clavulanic acid 1.2g followed by 1.2g q8h",
        "duration": "Up to 24 hours",
        "rationale": "With recent biliary intervention/stenting, tailor antibiotic to in-house antibiogram or recent bile/blood cultures."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "(IV clindamycin 600-900mg OR IV vancomycin 15-20mg/kg) + (IV gentamicin 5mg/kg OR IV aztreonam 2g)",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.4. Hepatobiliary Surgery",
    "table": "Table 5",
    "page": 18,
    "code": "SURG_ERCP",
    "displayName": "Endoscopic retrograde cholangio-pancreatography (ERCP)",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended except incomplete biliary drainage or obstructive biliary tract disease; if indicated: IV cefazolin 2g OR IV ceftriaxone 2g",
        "duration": "Single dose",
        "rationale": "Antibiotic prophylaxis for ERCP was shown to increase proportion of resistant bacteria."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended except incomplete biliary drainage or obstructive biliary tract disease; if indicated: IV gentamicin 5mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_CAESAREAN_SECTION",
    "displayName": "Caesarean section",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g",
        "duration": "Single dose",
        "rationale": "Continuation up to 2 days may be considered for major SSI risk factors, e.g. BMI >=30."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_VAGINAL_DELIVERY_NON_OPERATIVE",
    "displayName": "Normal vaginal delivery, non-operative/instrumental",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "May be considered for third- or fourth-degree perineal laceration. GBS and PPROM prophylaxis are excluded."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_VAGINAL_DELIVERY_OPERATIVE",
    "displayName": "Normal vaginal delivery, operative/instrumental",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV amoxicillin-clavulanic acid 1.2g",
        "duration": "Single dose after delivery"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 900mg",
        "duration": "Single dose after delivery"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_HYSTERECTOMY",
    "displayName": "Hysterectomy - abdominal, vaginal, or laparoscopic",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV metronidazole 500mg",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 900mg + IV gentamicin 5mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_HYSTEROSCOPY",
    "displayName": "Hysteroscopy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "Risk of infection is very low unless high risk or infection found at procedure."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 19,
    "code": "SURG_HSG",
    "displayName": "Hysterosalpingography (HSG)",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 20,
    "code": "SURG_ENDOMETRIAL_CERVICAL_PROCEDURES",
    "displayName": "Endometrial biopsy / cervical tissue excision / cervical cone procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.5. Obstetrics and Gynaecology",
    "table": "Table 6",
    "page": 20,
    "code": "SURG_IUD_INSERTION",
    "displayName": "Intra-uterine device (IUD) insertion",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "Consider STI screen in high-risk populations and complete treatment before procedure."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.6. Orthopaedic/Spine Surgery",
    "table": "Table 7",
    "page": 21,
    "code": "SURG_ORTHO_CLEAN_NO_IMPLANT",
    "displayName": "Clean orthopaedic non-spinal procedure without implantation",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended; for patients with risk factors: IV cefazolin 2g. MRSA colonised: IV cefazolin 2g +/- IV vancomycin 15-20mg/kg",
        "duration": "Single dose",
        "rationale": "Risk factors include dermatological conditions, prolonged operative time, malnutrition, immunosuppressant use, poorly controlled diabetes."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended; for patients with risk factors: IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.6. Orthopaedic/Spine Surgery",
    "table": "Table 7",
    "page": 21,
    "code": "SURG_ORTHO_IMPLANTS",
    "displayName": "Clean orthopaedic surgery with implants",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV cefazolin 2g + IV vancomycin 15-20mg/kg followed by cefazolin 1-2g q8h + vancomycin 15mg/kg q12h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg followed by 15mg/kg q12h OR IV clindamycin 600-900mg followed by 600mg q8h",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.6. Orthopaedic/Spine Surgery",
    "table": "Table 7",
    "page": 21,
    "code": "SURG_SPINE",
    "displayName": "Spine surgery with or without implants",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g followed by 1-2g q8h; MRSA colonised: IV cefazolin 2g + IV vancomycin 15-20mg/kg followed by cefazolin 1-2g q8h + vancomycin 15mg/kg q12h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg followed by 15mg/kg q12h OR IV clindamycin 600-900mg followed by 600mg q8h",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_ENT_CLEAN_HEAD_NECK",
    "displayName": "Clean head and neck surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK",
    "displayName": "Clean-contaminated head and neck / neck dissection procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h",
        "duration": "Up to 24 hours",
        "rationale": "Prolonged oral antibiotics have not reduced infections and may increase complications."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_ENT_CLEAN_OTOLOGIC",
    "displayName": "Clean otologic procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_ENT_CLEAN_CONTAMINATED_OTOLOGIC",
    "displayName": "Clean-contaminated otologic procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_TONSILLECTOMY",
    "displayName": "Tonsillectomy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 22,
    "code": "SURG_SIMPLE_SEPTORHINOPLASTY",
    "displayName": "Simple septorhinoplasty",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "Infection rates are very low, especially with nasal packing/splint use <=48 hours."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 23,
    "code": "SURG_COMPLEX_SEPTORHINOPLASTY",
    "displayName": "Complex septorhinoplasty",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV amoxicillin-clavulanic acid 1.2g q8h OR IV cefazolin 2g q8h + IV metronidazole 500mg q8h",
        "duration": "Up to 24 hours"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg q8h +/- IV gentamicin 5mg/kg once",
        "duration": "Up to 24 hours"
      }
    ]
  },
  {
    "section": "4.7. Otorhinolaryngology",
    "table": "Table 8",
    "page": 23,
    "code": "SURG_ENDOSCOPIC_SINUS",
    "displayName": "Endoscopic sinus surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV amoxicillin-clavulanic acid 1.2g OR IV cefazolin 2g + IV metronidazole 500mg",
        "duration": "Single dose",
        "rationale": "Post-operative antibiotics should not be given if no mucous is seen intra-operatively."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV clindamycin 600-900mg +/- IV gentamicin 5mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.8. Neurosurgery",
    "table": "Table 9",
    "page": 24,
    "code": "SURG_NEURO_CLEAN_WOUNDS",
    "displayName": "Clean neurosurgical wounds",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg",
        "duration": "Single dose",
        "rationale": "While single-dose prophylaxis is usually sufficient, duration should be less than 24 hours."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.8. Neurosurgery",
    "table": "Table 9",
    "page": 24,
    "code": "SURG_NEURO_FOREIGN_BODY",
    "displayName": "Clean neurosurgical wounds with foreign body or instrumentation",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g; MRSA colonised: IV vancomycin 15-20mg/kg",
        "duration": "Single dose",
        "rationale": "While single-dose prophylaxis is usually sufficient, duration should be less than 24 hours."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg OR IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 25,
    "code": "SURG_CYSTOURETHROSCOPY",
    "displayName": "Cystourethroscopy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended except risk factors; with significant mucosal break/manipulation manage as transurethral cases",
        "duration": "NA",
        "rationale": "If pre-operative urine culture shows no growth, prophylaxis is not necessary. Risk factors include frailty, urinary tract anomalies, chronic steroid use, immunocompromised state, recent chemotherapy, poorly controlled diabetes, prior severe urosepsis."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended except risk factors; with significant mucosal break/manipulation manage as transurethral cases",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 25,
    "code": "SURG_TRANSURETHRAL_MIST_PROSTATE",
    "displayName": "Transurethral cases and minimally invasive surgical therapy (MIST) to the prostate",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV/IM gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV/IM gentamicin 3-5mg/kg OR PO ciprofloxacin 500mg / IV ciprofloxacin 400mg",
        "duration": "Single dose",
        "rationale": "Ciprofloxacin only if organism is sensitive in pre-operative urine culture."
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 26,
    "code": "SURG_TRANSRECTAL_PROSTATE_BIOPSY",
    "displayName": "Transrectal prostate biopsy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "PO ciprofloxacin 500mg + IV/IM gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g / PO 625mg + IV/IM gentamicin 3-5mg/kg OR IV ceftriaxone 2g",
        "duration": "Up to 48 hours",
        "rationale": "PO ciprofloxacin dose 1-2 hours before procedure; PO amoxicillin-clavulanic acid dose 24 hours before procedure."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "PO ciprofloxacin 500mg + IV/IM gentamicin 3-5mg/kg",
        "duration": "Up to 48 hours"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 26,
    "code": "SURG_TRANSPERINEAL_PROSTATE",
    "displayName": "Transperineal prostate procedures",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended",
        "duration": "NA",
        "rationale": "May be recommended with risk factors, prior severe urosepsis, or post-biopsy infection. If used: PO cephalosporins or amoxicillin-clavulanic acid 2 hours before procedure."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "Not recommended",
        "duration": "NA"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 26,
    "code": "SURG_PCNL",
    "displayName": "Percutaneous renal surgery / percutaneous nephrolithotomy (PCNL)",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg OR IV gentamicin 3-5mg/kg + IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 27,
    "code": "SURG_URETEROSCOPY",
    "displayName": "Ureteroscopy including laser lithotripsy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 3-5mg/kg OR PO ciprofloxacin 500mg / IV ciprofloxacin 400mg",
        "duration": "Single dose",
        "rationale": "Ciprofloxacin only if organism is sensitive in pre-operative urine culture."
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 27,
    "code": "SURG_URETHROPLASTY_RECONSTRUCTION",
    "displayName": "Urethroplasty / controlled urinary tract entry surgery",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g",
        "duration": "Single dose",
        "rationale": "Consider pre-operative urine cultures and treat accordingly. For buccal mucosal graft, consider anaerobic coverage."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg OR IV gentamicin 3-5mg/kg + IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 27,
    "code": "SURG_URINARY_DIVERSION_BOWEL",
    "displayName": "Urinary diversion involving small or large bowel",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV gentamicin 3-5mg/kg + IV metronidazole 500mg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g + IV metronidazole 500mg",
        "duration": "Single dose",
        "rationale": "Metronidazole may be optional for small bowel surgery."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV gentamicin 3-5mg/kg + IV metronidazole 500mg OR IV gentamicin 3-5mg/kg + IV clindamycin 600-900mg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 28,
    "code": "SURG_URO_PROSTHETIC_DEVICES",
    "displayName": "Implanted urological prosthetic devices",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "IV cefazolin 2g + IV gentamicin 3-5mg/kg OR IV amoxicillin-clavulanic acid 1.2g OR IV ceftriaxone 2g; MRSA colonised: IV vancomycin 15-20mg/kg",
        "duration": "Single dose"
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "IV vancomycin 15-20mg/kg + IV aztreonam 2g OR IV clindamycin 600-900mg + IV gentamicin 3-5mg/kg",
        "duration": "Single dose"
      }
    ]
  },
  {
    "section": "4.9. Urological Procedures",
    "table": "Table 10",
    "page": 28,
    "code": "SURG_URO_OTHERS",
    "displayName": "Urodynamic study / penile surgery / shock-wave lithotripsy",
    "blocks": [
      {
        "therapyLine": "First line",
        "regimen": "Not recommended except risk factors",
        "duration": "NA",
        "rationale": "For shock-wave lithotripsy, consider single-dose IV gentamicin or IV ceftriaxone only if high infection risk: infected stones, recent instrumentation, nephrostomy tubes, positive urine culture, recent UTI/sepsis."
      },
      {
        "therapyLine": "Alternative for Severe Penicillin Allergy",
        "regimen": "NA",
        "duration": "NA"
      }
    ]
  }
];

const egyptianSurgicalProcedureRecommendations: SurgicalProcedureRecommendation[] = [
  {
    section: 'Cardiothoracic',
    table: 'Adult/Pediatric Summary',
    page: 10,
    code: 'SURG_CARDIAC_PROCEDURES',
    displayName: 'Cardiac Procedures',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR cefuroxime', duration: 'Single dose up to 24 hours postoperatively', rationale: 'Data support a duration ranging from a single dose up to 24 hours postoperatively.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose up to 24 hours postoperatively' },
    ],
  },
  {
    section: 'Cardiothoracic',
    table: 'Adult/Pediatric Summary',
    page: 10,
    code: 'SURG_THORACIC_PROCEDURES',
    displayName: 'Thoracic Surgeries',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR ampicillin/sulbactam', duration: 'Per EDA surgical prophylaxis dosing table' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Per EDA surgical prophylaxis dosing table' },
    ],
  },
  {
    section: 'Cardiothoracic',
    table: 'Adult/Pediatric Summary',
    page: 10,
    code: 'SURG_EG_ESOPHAGEAL_SURGERIES',
    displayName: 'Esophageal Surgeries',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR amoxicillin + gentamicin', duration: 'Per EDA surgical prophylaxis dosing table' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Per EDA surgical prophylaxis dosing table' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 11,
    code: 'SURG_BILIARY_TRACT',
    displayName: 'Biliary Open or Laparoscopic Procedures',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR cefoxitin', duration: 'Single dose', rationale: 'Reserve antibiotics for high-risk patients. No antibiotic prophylaxis is needed for elective low-risk laparoscopic procedures.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin OR metronidazole + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 11,
    code: 'SURG_ERCP',
    displayName: 'Cholangiopancreatography (ERCP)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Piperacillin/tazobactam', duration: 'Per obstruction protocol', rationale: 'Use in case of obstruction. No antibiotic prophylaxis is needed if there is no obstruction.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Ciprofloxacin', duration: 'Per obstruction protocol' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 11,
    code: 'SURG_EG_PEG_PEJ',
    displayName: 'Percutaneous endoscopic gastrostomy / jejunostomy (PEG/PEJ)',
    blocks: [{ therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' }],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 11,
    code: 'SURG_EG_EUS_FNA_CYST',
    displayName: 'Endoscopic ultrasound guided fine needle aspiration (EUS-FNA) of mediastinal, pancreatic, or peripancreatic cysts',
    blocks: [{ therapyLine: 'Recommended - no penicillin allergy', regimen: 'Ciprofloxacin', duration: 'Up to 3 days after cystic lesion drainage', rationale: 'Surgical antibiotic prophylaxis is not needed for EUS-FNA of solid GI tract lesions.' }],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 12,
    code: 'SURG_EG_GI_LUMEN_ENTRY',
    displayName: 'Procedures involving entry into lumen of gastrointestinal tract',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 12,
    code: 'SURG_EG_GI_NO_LUMEN_ENTRY',
    displayName: 'Procedures without entry into gastrointestinal tract',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose', rationale: 'For high-risk patients, including morbid obesity, decreased motility or gastric acid, bleeding, or cancer.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 12,
    code: 'SURG_EG_SMALL_INTESTINE_NON_OBSTRUCTED',
    displayName: 'Surgeries of the Small Intestine (Non-Obstructed)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 13,
    code: 'SURG_EG_SPLENECTOMY',
    displayName: 'Splenectomy',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose', rationale: 'Post-splenectomy: Amoxicillin 250 mg orally once daily (or erythromycin 500 mg twice daily if penicillin-allergic) is essential for the first 2 years. Vaccinations are strongly recommended.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
      { therapyLine: 'Post-operative prophylaxis (no penicillin allergy)', regimen: 'Amoxicillin 250 mg orally once daily', duration: 'First 2 years after operation' },
      { therapyLine: 'Post-operative prophylaxis (penicillin allergy)', regimen: 'Erythromycin 500 mg orally twice daily', duration: 'First 2 years after operation' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 13,
    code: 'SURG_APPENDICITIS',
    displayName: 'Appendectomy (Uncomplicated Appendicitis)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin + metronidazole OR cefoxitin', duration: 'Single dose', rationale: 'Complicated appendicitis is treated as a complicated intra-abdominal infection.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Metronidazole + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 13,
    code: 'SURG_EG_COMPLICATED_APPENDICITIS',
    displayName: 'Complicated appendicitis',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefoxitin', duration: '3-5 days IV', rationale: 'Treat as complicated intra-abdominal infection, not as simple prophylaxis.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Metronidazole + gentamicin', duration: '3-5 days IV' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 12,
    code: 'SURG_EG_SMALL_INTESTINE_OBSTRUCTED',
    displayName: 'Surgeries of the Small Intestine (Obstructed)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin + metronidazole OR cefoxitin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Metronidazole + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 13,
    code: 'SURG_COLORECTAL',
    displayName: 'Colorectal Surgeries',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin + metronidazole OR cefoxitin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Metronidazole + gentamicin', duration: 'Single dose' },
      { therapyLine: 'Oral prophylaxis (bowel prep day)', regimen: 'Neomycin sulfate 1 g + erythromycin base 1 g (or metronidazole 1 g)', duration: 'Three doses: 1:00 pm, 2:00 pm, and 11:00 pm - day before 8:00 am surgery', rationale: 'Given orally in addition to mechanical bowel preparation and IV prophylaxis. Must not be used as sole prophylaxis.' },
    ],
  },
  {
    section: 'Gastrointestinal',
    table: 'Adult/Pediatric Summary',
    page: 13,
    code: 'SURG_HERNIOPLASTY_MESH',
    displayName: 'Hernia Repair (Hernioplasty and Herniorrhaphy)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Transplantation',
    table: 'Adult/Pediatric Summary',
    page: 14,
    code: 'SURG_EG_LIVER_TRANSPLANT',
    displayName: 'Liver Transplantation',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Piperacillin/tazobactam', duration: 'Per transplant protocol', rationale: 'Modify prophylaxis to cover potential pathogens isolated from the recipient before transplantation, including VRE when relevant.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Per transplant protocol' },
    ],
  },
  {
    section: 'Transplantation',
    table: 'Adult/Pediatric Summary',
    page: 14,
    code: 'SURG_EG_PANCREAS_TRANSPLANT',
    displayName: 'Pancreas and Pancreas-Kidney Transplantation',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin +/- fluconazole', duration: 'Per transplant protocol', rationale: 'Add fluconazole for patients at high risk of fungal infection, such as enteric drainage of the pancreas.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Per transplant protocol' },
    ],
  },
  {
    section: 'Endo-urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 15,
    code: 'SURG_PCNL',
    displayName: 'Percutaneous nephrolithotomy (PCNL)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefoxitin OR cefotaxime OR ampicillin/sulbactam', duration: 'Single dose', rationale: 'Do not use antibiotic prophylaxis to reduce symptomatic urinary infections following urodynamics or cystoscopy.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin + clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Endo-urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 15,
    code: 'SURG_URETEROSCOPY',
    displayName: 'Ureteroscopy',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefoxitin OR cefotaxime OR ampicillin/sulbactam', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin + clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Endo-urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 15,
    code: 'SURG_EG_TUR_BLADDER',
    displayName: 'Transurethral resection of the bladder',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefoxitin OR cefotaxime OR ampicillin/sulbactam', duration: 'Single dose', rationale: 'For patients who have a high risk of suffering postoperative sepsis.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin + clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Endo-urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 15,
    code: 'SURG_EG_TUR_PROSTATE',
    displayName: 'Transurethral resection of the prostate',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefoxitin OR cefotaxime OR ampicillin/sulbactam', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin + clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Endo-urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 15,
    code: 'SURG_EG_ESWL_HIGH_RISK',
    displayName: 'Extracorporeal shockwave lithotripsy (ESWL)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR cefuroxime', duration: 'Single dose', rationale: 'Use prophylaxis only in high infectious risk patients; pre-procedural antibiotics do not significantly reduce UTI or fever without high-risk features.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin OR clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 16,
    code: 'SURG_TRANSRECTAL_PROSTATE_BIOPSY',
    displayName: 'Lower tract instrumentation with risk factors for infection',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin; add metronidazole if clean-contaminated', duration: 'Single dose', rationale: 'Treat preoperative bacteriuria or UTI before the procedure when possible. Do not continue prophylaxis until urinary catheters are removed.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Gentamicin +/- clindamycin; add clindamycin in clean-contaminated procedures', duration: 'Single dose' },
    ],
  },
  {
    section: 'Urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 17,
    code: 'SURG_EG_URO_CLEAN_NO_ENTRY',
    displayName: 'Clean surgeries without entry into urinary tract',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin +/- single-dose aminoglycoside if prosthetic material is placed', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Urologic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 18,
    code: 'SURG_URO_PROSTHETIC_DEVICES',
    displayName: 'Clean surgeries with entry into urinary tract',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin +/- gentamicin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin +/- gentamicin OR gentamicin +/- clindamycin', duration: 'Single dose', rationale: 'Use clindamycin +/- gentamicin if the procedure involves implanted prosthesis; use gentamicin +/- clindamycin if clean with entry into urinary tract.' },
    ],
  },
  {
    section: 'Gynecological Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 19,
    code: 'SURG_CAESAREAN_SECTION',
    displayName: 'Cesarean Delivery',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Gynecological Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 19,
    code: 'SURG_HYSTERECTOMY',
    displayName: 'Hysterectomy (Vaginal or Abdominal)',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Head and Neck and Neurosurgeries',
    table: 'Adult/Pediatric Summary',
    page: 19,
    code: 'SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK',
    displayName: 'Clean-contaminated cancer surgery, and other clean-contaminated procedure',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin + metronidazole OR cefuroxime', duration: 'Single dose or per procedure duration' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose or per procedure duration' },
    ],
  },
  {
    section: 'Head and Neck and Neurosurgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_EG_HEAD_NECK_PROSTHESIS',
    displayName: 'Clean with placement of prosthesis',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin OR cefuroxime', duration: 'Single dose', rationale: 'Except for tympanostomy tubes. No antibiotic prophylaxis is needed for clean procedures without the listed prosthesis indication.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Head and Neck and Neurosurgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_NEURO_CLEAN_WOUNDS',
    displayName: 'Elective craniotomy and cerebrospinal fluid-shunting procedures',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose or 24-48 hours postoperatively', rationale: 'Neurosurgery may use either single-dose prophylaxis or a regimen lasting 24-48 hours postoperatively.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose or 24-48 hours postoperatively' },
    ],
  },
  {
    section: 'Head and Neck and Neurosurgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_EG_INTRATHECAL_PUMPS',
    displayName: 'Implantation of Intrathecal Pumps',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose or 24-48 hours postoperatively', rationale: 'Neurosurgery may use either single-dose prophylaxis or a regimen lasting 24-48 hours postoperatively.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose or 24-48 hours postoperatively' },
    ],
  },
  {
    section: 'Orthopedic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_SPINE',
    displayName: 'Spinal procedures with and without instrumentation',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose', rationale: 'Antibiotic prophylaxis is not needed for clean hand, knee, or foot operations without implantation of foreign materials.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Orthopedic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_EG_HIP_FRACTURE_REPAIR',
    displayName: 'Hip Fracture Repair',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose', rationale: 'Implantation of internal fixation devices, e.g. nails, screws, plates, or wires.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Orthopedic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 20,
    code: 'SURG_ORTHO_IMPLANTS',
    displayName: 'Total Joint Replacement Orthopedic Surgeries - open fracture type I or II',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: '24 hours for open fracture type I or II' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: '24 hours for open fracture type I or II' },
    ],
  },
  {
    section: 'Orthopedic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 21,
    code: 'SURG_EG_OPEN_FRACTURE_TYPE_III',
    displayName: 'Orthopedic Surgeries - open fracture type III',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Ceftriaxone; add metronidazole if contaminated with soil or fecal material. Use piperacillin/tazobactam if contaminated with standing water.', duration: '48 hours or 24 hours after wound closure if no gross contamination, whichever is shorter; 48 hours after wound closure if contaminated.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + levofloxacin if not contaminated OR levofloxacin + metronidazole if contamination is present', duration: '48 hours or 24 hours after wound closure if no gross contamination, whichever is shorter; 48 hours after wound closure if contaminated.' },
    ],
  },
  {
    section: 'Orthopedic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 21,
    code: 'SURG_EG_OPEN_SURGERY_CLOSED_FRACTURE',
    displayName: 'Open surgery for closed fracture',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Vascular Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 22,
    code: 'SURG_VASCULAR_PROCEDURES',
    displayName: 'Vascular Surgeries',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose', rationale: 'Prophylaxis is not routinely indicated for brachiocephalic procedures, but procedures involving vascular prostheses or patch implantation may benefit.' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin', duration: 'Single dose' },
    ],
  },
  {
    section: 'Plastic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 22,
    code: 'SURG_EG_PLASTIC_SURGERIES',
    displayName: 'Plastic Surgeries',
    blocks: [
      { therapyLine: 'Recommended - no penicillin allergy', regimen: 'Cefazolin', duration: 'Single dose' },
      { therapyLine: 'Alternative - penicillin allergy', regimen: 'Clindamycin + gentamicin OR clindamycin alone if clean with risk factors or clean-contaminated', duration: 'Single dose' },
    ],
  },
  {
    section: 'Ophthalmic Surgeries',
    table: 'Adult/Pediatric Summary',
    page: 22,
    code: 'SURG_EG_OPHTHALMIC_SURGERIES',
    displayName: 'Ophthalmic Surgeries',
    blocks: [{ therapyLine: 'Recommended - no penicillin allergy', regimen: 'Topical neomycin + polymyxin B + gramicidin OR fourth-generation topical fluoroquinolone (gatifloxacin or moxifloxacin), 1 drop every 5-15 minutes for 5 doses', duration: 'Per ophthalmic prophylaxis protocol', rationale: 'Optional cefazolin 100 mg subconjunctival injection or intracameral cefazolin 1-2.5 mg or cefuroxime 1 mg at the end of the procedure.' }],
  },
];

const surgicalProcedureRecommendationsByProtocol: Record<string, SurgicalProcedureRecommendation[]> = {
  'SAP-SG-2022': surgicalProcedureRecommendations,
  'SAP-EG-2022': egyptianSurgicalProcedureRecommendations,
};

const GUIDELINE_META: Record<string, { id: string; code: string; title: string; organization: string }> = {
  'SAP-SG-2022': {
    id: 'SAP-SG-2022-local',
    code: 'SAP-SG-2022',
    title: 'National Surgical Antibiotic Prophylaxis Guideline (Singapore)',
    organization: 'NCID Singapore / NASEP',
  },
  'SAP-EG-2022': {
    id: 'SAP-EG-2022-local',
    code: 'SAP-EG-2022',
    title: 'National Guidance for Antimicrobial Prophylaxis in Surgery (Egypt)',
    organization: 'Egyptian Drug Authority (EDA)',
  },
};

const DEFAULT_GUIDELINE = GUIDELINE_META['SAP-SG-2022'];

export function isSurgicalProcedureCode(code: string) {
  return code.toUpperCase().startsWith('SURG_');
}

export function buildLocalSurgicalEvaluation(code: string, protocolCode?: string | null): EvaluationResult | null {
  const normalizedProtocolCode = protocolCode && surgicalProcedureRecommendationsByProtocol[protocolCode]
    ? protocolCode
    : DEFAULT_GUIDELINE.code;
  const protocolRecommendations = surgicalProcedureRecommendationsByProtocol[normalizedProtocolCode];
  const procedure = protocolRecommendations.find((item) => item.code.toLowerCase() === code.toLowerCase());
  if (!procedure) return null;

  const meta = GUIDELINE_META[normalizedProtocolCode] || DEFAULT_GUIDELINE;

  const recommendations: RecommendationResult[] = procedure.blocks.map((block, blockIndex) => ({
    drugName: block.regimen,
    dose: 'See regimen',
    frequency: 'Per protocol timing',
    duration: block.duration,
    route: 'As listed',
    therapyLine: block.therapyLine,
    therapyLineOrder: blockIndex + 1,
    therapyLineRationale: block.rationale,
    sourceGuideline: { guidelineId: meta.id, title: meta.title, version: '1.0', sectionTitle: procedure.section },
  }));
  return {
    evaluationId: 'local-' + procedure.code,
    diagnosisCode: procedure.code,
    diseaseName: procedure.displayName,
    guidelineId: meta.id,
    guidelineName: meta.title,
    guidelineVersion: '1.0',
    availableGuidelines: [{ id: meta.id, code: meta.code, title: meta.title, organization: meta.organization, version: '1.0', isCurrentlySelected: true }],
    clinicalScores: [],
    recommendations,
    safetyAlerts: [],
    fallbackWarnings: ['Displayed from the local Surgical Prophylaxis catalog because the API has not loaded this procedure yet.'],
    explanation: { whySelected: [], rejectedRules: [], influencingFactors: ['diagnosisCode', 'treatmentIntent'] },
  };
}
