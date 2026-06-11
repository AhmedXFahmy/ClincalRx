import type { Disease } from '@/shared/api/types';
import { fuzzyMatch } from '@/shared/utils/fuzzySearch';

type SurgicalProcedure = {
  section: string;
  code: string;
  displayName: string;
  description?: string;
  aliases?: string[];
  population?: SurgicalPopulation;
};

export type SurgicalPopulation = 'adultPediatric' | 'neonate';

type SurgicalProtocolRef = {
  id?: string | null;
  code?: string | null;
  title?: string | null;
};

const procedures: SurgicalProcedure[] = [
  { section: '4.1. Breast Surgery', code: 'SURG_BREAST_CANCER_NO_RECON', displayName: 'Breast cancer surgery without oncoplastic/reconstruction surgery', aliases: ['breast cancer surgery without reconstruction', 'breast surgery no reconstruction'] },
  { section: '4.1. Breast Surgery', code: 'SURG_BREAST_CANCER_RECON', displayName: 'Breast cancer surgery with oncoplastic/reconstruction surgery', aliases: ['breast cancer surgery with reconstruction', 'oncoplastic breast surgery'] },
  { section: '4.1. Breast Surgery', code: 'SURG_BREAST_LUMP_BIOPSY', displayName: 'Breast lump excision biopsy / wire localisation excision biopsy', aliases: ['breast lump excision biopsy', 'wire localisation excision biopsy'] },
  { section: '4.2. Cardiothoracic and Vascular Surgery', code: 'SURG_CARDIAC_PROCEDURES', displayName: 'Cardiac procedures', aliases: ['CABG', 'valve replacement', 'pacemaker insertion', 'LVAD', 'aortic dissection', 'TEVAR'] },
  { section: '4.2. Cardiothoracic and Vascular Surgery', code: 'SURG_THORACIC_PROCEDURES', displayName: 'Thoracic procedures', aliases: ['decortication', 'lobectomy', 'thymectomy', 'VATS'] },
  { section: '4.2. Cardiothoracic and Vascular Surgery', code: 'SURG_VASCULAR_PROCEDURES', displayName: 'Vascular procedures', aliases: ['artery repair', 'vein repair', 'AVF', 'AVG', 'aortic stent graft'] },
  { section: '4.2. Cardiothoracic and Vascular Surgery', code: 'SURG_CARDIAC_VASCULAR_STENT', displayName: 'Cardiac or vascular angioplasty / stent insertion', aliases: ['angioplasty', 'stent insertion'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_APPENDICITIS', displayName: 'Appendectomy', aliases: ['appendix surgery', 'appendicectomy'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_GASTRODUODENAL_OESOPHAGEAL', displayName: 'Gastroduodenal and oesophageal surgery', aliases: ['gastroduodenal surgery', 'oesophageal surgery', 'esophageal surgery'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_SMALL_BOWEL', displayName: 'Small bowel surgery', aliases: ['small intestine surgery'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_COLORECTAL', displayName: 'Colorectal surgery', aliases: ['colon surgery', 'rectal surgery', 'colorectal'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_HERNIOPLASTY_MESH', displayName: 'Hernioplasty with mesh placement', aliases: ['hernia repair with mesh', 'hernioplasty'] },
  { section: '4.3. Gastrointestinal Surgery', code: 'SURG_HERNIORRHAPHY_NO_MESH', displayName: 'Herniorrhaphy without mesh placement', aliases: ['hernia repair no mesh', 'herniorrhaphy'] },
  { section: '4.4. Hepatobiliary Surgery', code: 'SURG_BILIARY_TRACT', displayName: 'Biliary tract surgery', aliases: ['cholecystectomy', 'biliary surgery'] },
  { section: '4.4. Hepatobiliary Surgery', code: 'SURG_HEPATECTOMY', displayName: 'Hepatectomy', aliases: ['liver resection'] },
  { section: '4.4. Hepatobiliary Surgery', code: 'SURG_SPLENECTOMY_LEFT_PANCREAS', displayName: 'Splenectomy or left-sided pancreatic surgery', aliases: ['splenectomy', 'left sided pancreatic surgery', 'distal pancreatectomy'] },
  { section: '4.4. Hepatobiliary Surgery', code: 'SURG_WHIPPLE', displayName: "Whipple's operation without recent biliary intervention/stenting", aliases: ['whipple operation', 'pancreaticoduodenectomy'] },
  { section: '4.4. Hepatobiliary Surgery', code: 'SURG_ERCP', displayName: 'Endoscopic retrograde cholangio-pancreatography (ERCP)', aliases: ['ERCP'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_CAESAREAN_SECTION', displayName: 'Caesarean section', aliases: ['c-section', 'cesarean section'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_VAGINAL_DELIVERY_NON_OPERATIVE', displayName: 'Normal vaginal delivery, non-operative/instrumental', aliases: ['normal vaginal delivery', 'instrumental delivery prophylaxis'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_VAGINAL_DELIVERY_OPERATIVE', displayName: 'Normal vaginal delivery, operative/instrumental', aliases: ['operative vaginal delivery', 'instrumental vaginal delivery'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_HYSTERECTOMY', displayName: 'Hysterectomy - abdominal, vaginal, or laparoscopic', aliases: ['hysterectomy'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_HYSTEROSCOPY', displayName: 'Hysteroscopy', aliases: ['hysteroscopy'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_HSG', displayName: 'Hysterosalpingography (HSG)', aliases: ['HSG', 'hysterosalpingography'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_ENDOMETRIAL_CERVICAL_PROCEDURES', displayName: 'Endometrial biopsy / cervical tissue excision / cervical cone procedures', aliases: ['endometrial biopsy', 'cervical cone', 'cervical tissue excision'] },
  { section: '4.5. Obstetrics and Gynaecology', code: 'SURG_IUD_INSERTION', displayName: 'Intra-uterine device (IUD) insertion', aliases: ['IUD insertion', 'intrauterine device insertion'] },
  { section: '4.6. Orthopaedic/Spine Surgery', code: 'SURG_ORTHO_CLEAN_NO_IMPLANT', displayName: 'Clean orthopaedic non-spinal procedure without implantation', aliases: ['arthroscopy', 'tendon repair surgery', 'clean orthopaedic no implant'] },
  { section: '4.6. Orthopaedic/Spine Surgery', code: 'SURG_ORTHO_IMPLANTS', displayName: 'Clean orthopaedic surgery with implants', aliases: ['orthopaedic implant', 'wrist arthroplasty'] },
  { section: '4.6. Orthopaedic/Spine Surgery', code: 'SURG_SPINE', displayName: 'Spine surgery with or without implants', aliases: ['spine surgery', 'spinal surgery'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_ENT_CLEAN_HEAD_NECK', displayName: 'Clean head and neck surgery', aliases: ['thyroidectomy', 'parotidectomy', 'salivary gland excision'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK', displayName: 'Clean-contaminated head and neck / neck dissection procedures', aliases: ['neck dissection', 'clean contaminated head and neck'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_ENT_CLEAN_OTOLOGIC', displayName: 'Clean otologic procedures', aliases: ['clean ear surgery', 'otologic procedure'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_ENT_CLEAN_CONTAMINATED_OTOLOGIC', displayName: 'Clean-contaminated otologic procedures', aliases: ['clean contaminated ear surgery'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_TONSILLECTOMY', displayName: 'Tonsillectomy', aliases: ['tonsillectomy'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_SIMPLE_SEPTORHINOPLASTY', displayName: 'Simple septorhinoplasty', aliases: ['simple septorhinoplasty'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_COMPLEX_SEPTORHINOPLASTY', displayName: 'Complex septorhinoplasty', aliases: ['complex septorhinoplasty'] },
  { section: '4.7. Otorhinolaryngology', code: 'SURG_ENDOSCOPIC_SINUS', displayName: 'Endoscopic sinus surgery', aliases: ['endoscopic sinus surgery', 'ESS'] },
  { section: '4.8. Neurosurgery', code: 'SURG_NEURO_CLEAN_WOUNDS', displayName: 'Clean neurosurgical wounds', aliases: ['elective craniotomy', 'EVD', 'ICP monitor'] },
  { section: '4.8. Neurosurgery', code: 'SURG_NEURO_FOREIGN_BODY', displayName: 'Clean neurosurgical wounds with foreign body or instrumentation', aliases: ['CSF shunt', 'cerebrospinal fluid shunt'] },
  { section: '4.9. Urological Procedures', code: 'SURG_CYSTOURETHROSCOPY', displayName: 'Cystourethroscopy', aliases: ['cystoscopy', 'cystourethroscopy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_TRANSURETHRAL_MIST_PROSTATE', displayName: 'Transurethral cases and minimally invasive surgical therapy (MIST) to the prostate', aliases: ['TURP', 'transurethral prostate', 'MIST prostate'] },
  { section: '4.9. Urological Procedures', code: 'SURG_TRANSRECTAL_PROSTATE_BIOPSY', displayName: 'Transrectal prostate biopsy', aliases: ['TRUS biopsy', 'transrectal prostate biopsy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_TRANSPERINEAL_PROSTATE', displayName: 'Transperineal prostate procedures', aliases: ['transperineal prostate biopsy', 'prostate brachytherapy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_PCNL', displayName: 'Percutaneous renal surgery / percutaneous nephrolithotomy (PCNL)', aliases: ['PCNL', 'percutaneous nephrolithotomy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_URETEROSCOPY', displayName: 'Ureteroscopy including laser lithotripsy', aliases: ['ureteroscopy', 'laser lithotripsy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_URETHROPLASTY_RECONSTRUCTION', displayName: 'Urethroplasty / controlled urinary tract entry surgery', aliases: ['urethroplasty', 'nephrectomy', 'pyeloplasty', 'radical prostatectomy', 'partial cystectomy'] },
  { section: '4.9. Urological Procedures', code: 'SURG_URINARY_DIVERSION_BOWEL', displayName: 'Urinary diversion involving small or large bowel', aliases: ['urinary diversion', 'ileal conduit'] },
  { section: '4.9. Urological Procedures', code: 'SURG_URO_PROSTHETIC_DEVICES', displayName: 'Implanted urological prosthetic devices', aliases: ['AUS', 'IPP', 'sacral neuromodulator', 'artificial urinary sphincter'] },
  { section: '4.9. Urological Procedures', code: 'SURG_URO_OTHERS', displayName: 'Urodynamic study / penile surgery / shock-wave lithotripsy', aliases: ['urodynamic study', 'penile surgery', 'shock-wave lithotripsy', 'SWL'] },
];

const egyptianProcedures: SurgicalProcedure[] = [
  { section: 'Cardiothoracic', code: 'SURG_CARDIAC_PROCEDURES', displayName: 'Cardiac Procedures', description: 'Coronary artery bypass, cardiac device insertion procedures (e.g., pacemaker implantation), ventricular assist devices.', aliases: ['coronary artery bypass', 'CABG', 'cardiac device insertion', 'pacemaker implantation', 'ventricular assist devices'] },
  { section: 'Cardiothoracic', code: 'SURG_EG_CARDIAC_CATHETERIZATION', displayName: 'Cardiac Catheterization', description: 'No prophylaxis needed for cardiac catheterization.', aliases: ['cardiac catheterization', 'catheterization', 'angiography', 'coronary angiography'] },
  { section: 'Cardiothoracic', code: 'SURG_THORACIC_PROCEDURES', displayName: 'Thoracic Surgeries', description: 'Non-cardiac procedures including lobectomy, pneumonectomy, lung resection, thoracotomy, and video-assisted thoracoscopic surgery.', aliases: ['lobectomy', 'pneumonectomy', 'lung resection', 'thoracotomy', 'video-assisted thoracoscopic surgery', 'VATS'] },
  { section: 'Cardiothoracic', code: 'SURG_EG_ESOPHAGEAL_SURGERIES', displayName: 'Esophageal Surgeries', description: 'Esophageal or oesophageal surgical procedures.', aliases: ['esophageal surgery', 'oesophageal surgery'] },
  { section: 'Gastrointestinal', code: 'SURG_BILIARY_TRACT', displayName: 'Biliary Open or Laparoscopic Procedures', description: 'Reserve antibiotics for high-risk patients: age > 70 years, acute cholecystitis, non-functioning gallbladder, obstructive jaundice, common duct stone, DM, pregnancy, or immunosuppression.', aliases: ['biliary surgery high risk', 'open cholecystectomy', 'laparoscopic cholecystectomy', 'acute cholecystitis', 'obstructive jaundice', 'common duct stone'] },
  { section: 'Gastrointestinal', code: 'SURG_ERCP', displayName: 'Cholangiopancreatography (ERCP)', description: 'Use in case of obstruction.', aliases: ['ERCP', 'ERCP obstruction', 'cholangiopancreatography obstruction'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_PEG_PEJ', displayName: 'Percutaneous endoscopic gastrostomy / jejunostomy (PEG/PEJ)', aliases: ['PEG', 'PEJ', 'gastrostomy', 'jejunostomy'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_EUS_FNA_CYST', displayName: 'Endoscopic ultrasound guided fine needle aspiration (EUS-FNA) of mediastinal, pancreatic, or peripancreatic cysts', aliases: ['EUS-FNA cyst', 'mediastinal cyst aspiration', 'pancreatic cyst aspiration', 'peripancreatic cyst aspiration'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_GI_LUMEN_ENTRY', displayName: 'Procedures involving entry into lumen of gastrointestinal tract', aliases: ['bariatric surgery', 'pancreaticoduodenectomy', 'GI lumen entry'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_GI_NO_LUMEN_ENTRY', displayName: 'Procedures without entry into gastrointestinal tract', description: 'Examples: anti-reflux procedures and highly selective vagotomy for high-risk patients.', aliases: ['anti-reflux surgery', 'highly selective vagotomy', 'morbid obesity', 'decreased motility', 'decreased gastric acid', 'bleeding', 'cancer'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_SMALL_INTESTINE_NON_OBSTRUCTED', displayName: 'Surgeries of the Small Intestine (Non-Obstructed)', aliases: ['small intestine surgery non-obstructed', 'small bowel surgery non-obstructed', 'small bowel non-obstructed'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_SPLENECTOMY', displayName: 'Splenectomy', description: 'Amoxicillin 250 mg orally once daily, or erythromycin 500 mg orally twice daily in penicillin allergy, is essential in the first 2 years after operation; vaccinations are recommended.', aliases: ['splenectomy', 'spleen removal', 'spleen surgery'] },
  { section: 'Gastrointestinal', code: 'SURG_APPENDICITIS', displayName: 'Appendectomy (Uncomplicated Appendicitis)', aliases: ['uncomplicated appendicitis', 'appendectomy'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_COMPLICATED_APPENDICITIS', displayName: 'Complicated appendicitis', description: 'Treat as complicated intra-abdominal infection: 3 to 5 days of IV antibiotics is recommended.', aliases: ['complicated appendicitis', 'perforated appendicitis', 'complicated intra-abdominal infection', 'perforated bowel'] },
  { section: 'Gastrointestinal', code: 'SURG_EG_SMALL_INTESTINE_OBSTRUCTED', displayName: 'Surgeries of the Small Intestine (Obstructed)', aliases: ['small intestine surgery obstructed', 'small bowel surgery obstructed', 'small bowel obstruction surgery'] },
  { section: 'Gastrointestinal', code: 'SURG_COLORECTAL', displayName: 'Colorectal Surgeries', aliases: ['colorectal surgery', 'colon surgery', 'rectal surgery', 'mechanical bowel preparation'] },
  { section: 'Gastrointestinal', code: 'SURG_HERNIOPLASTY_MESH', displayName: 'Hernia Repair (Hernioplasty and Herniorrhaphy)', aliases: ['hernia repair', 'hernioplasty', 'herniorrhaphy'] },
  { section: 'Transplantation', code: 'SURG_EG_LIVER_TRANSPLANT', displayName: 'Liver Transplantation', description: 'Modify prophylaxis to cover potential pathogens isolated from the recipient before transplantation, including VRE when relevant.', aliases: ['liver transplant'] },
  { section: 'Transplantation', code: 'SURG_EG_PANCREAS_TRANSPLANT', displayName: 'Pancreas and Pancreas-Kidney Transplantation', aliases: ['pancreas transplant', 'pancreas kidney transplant'] },
  { section: 'Endo-urologic Surgeries', code: 'SURG_PCNL', displayName: 'Percutaneous nephrolithotomy (PCNL)', description: 'Do not use antibiotic prophylaxis to reduce symptomatic urinary infection after urodynamics or cystoscopy.', aliases: ['PCNL', 'percutaneous nephrolithotomy', 'percutaneous renal surgery'] },
  { section: 'Endo-urologic Surgeries', code: 'SURG_URETEROSCOPY', displayName: 'Ureteroscopy', description: 'Do not use antibiotic prophylaxis to reduce symptomatic urinary infection after urodynamics or cystoscopy.', aliases: ['ureteroscopy', 'laser lithotripsy'] },
  { section: 'Endo-urologic Surgeries', code: 'SURG_EG_TUR_BLADDER', displayName: 'Transurethral resection of the bladder', description: 'For patients who have a high risk of suffering postoperative sepsis.', aliases: ['TURBT', 'transurethral resection of bladder', 'bladder tumor resection'] },
  { section: 'Endo-urologic Surgeries', code: 'SURG_EG_TUR_PROSTATE', displayName: 'Transurethral resection of the prostate', aliases: ['TURP', 'transurethral resection of prostate'] },
  { section: 'Endo-urologic Surgeries', code: 'SURG_EG_ESWL_HIGH_RISK', displayName: 'Extracorporeal shockwave lithotripsy (ESWL)', description: 'Use prophylaxis only for high infectious risk; pre-procedural antibiotics do not significantly reduce UTI and fever without high-risk features.', aliases: ['ESWL', 'shockwave lithotripsy', 'large stone burden', 'pyuria', 'history of pyelonephritis', 'nephrostomy'] },
  { section: 'Urologic Surgeries', code: 'SURG_TRANSRECTAL_PROSTATE_BIOPSY', displayName: 'Lower tract instrumentation with risk factors for infection', description: 'Includes transrectal prostate biopsy or clean-contaminated procedure.', aliases: ['transrectal prostate biopsy', 'lower tract instrumentation', 'clean-contaminated urologic procedure'] },
  { section: 'Urologic Surgeries', code: 'SURG_EG_URO_CLEAN_NO_ENTRY', displayName: 'Clean surgeries without entry into urinary tract', aliases: ['clean urologic surgery', 'penile prosthesis'] },
  { section: 'Urologic Surgeries', code: 'SURG_URO_PROSTHETIC_DEVICES', displayName: 'Clean surgeries with entry into urinary tract', description: 'For procedures involving implanted prosthesis.', aliases: ['urologic prosthesis', 'implanted urologic prosthesis', 'urinary tract entry prosthesis'] },
  { section: 'Gynecological Surgeries', code: 'SURG_CAESAREAN_SECTION', displayName: 'Cesarean Delivery', description: 'Antimicrobial prophylaxis is not recommended in diagnostic laparoscopy, IUD insertion, or endometrial biopsy.', aliases: ['cesarean delivery', 'caesarean section', 'c-section'] },
  { section: 'Gynecological Surgeries', code: 'SURG_HYSTERECTOMY', displayName: 'Hysterectomy (Vaginal or Abdominal)', description: 'Antimicrobial prophylaxis is not recommended in diagnostic laparoscopy, IUD insertion, or endometrial biopsy.', aliases: ['hysterectomy', 'vaginal hysterectomy', 'abdominal hysterectomy'] },
  { section: 'Head and Neck and Neurosurgeries', code: 'SURG_ENT_CLEAN_CONTAMINATED_HEAD_NECK', displayName: 'Clean-contaminated cancer surgery, and other clean-contaminated procedure', aliases: ['clean-contaminated cancer surgery', 'clean contaminated head and neck', 'neck dissection'] },
  { section: 'Head and Neck and Neurosurgeries', code: 'SURG_EG_HEAD_NECK_PROSTHESIS', displayName: 'Clean with placement of prosthesis', description: 'Except for tympanostomy tubes. No need for antibiotic prophylaxis in clean procedures without prosthesis placement.', aliases: ['head and neck prosthesis', 'clean with placement of prosthesis', 'tympanostomy tubes'] },
  { section: 'Head and Neck and Neurosurgeries', code: 'SURG_NEURO_CLEAN_WOUNDS', displayName: 'Elective craniotomy and cerebrospinal fluid-shunting procedures', description: 'Neurosurgery may use either single-dose prophylaxis or 24-48 hours postoperatively.', aliases: ['elective craniotomy', 'CSF shunt', 'cerebrospinal fluid shunt'] },
  { section: 'Head and Neck and Neurosurgeries', code: 'SURG_EG_INTRATHECAL_PUMPS', displayName: 'Implantation of Intrathecal Pumps', description: 'Neurosurgery may use either single-dose prophylaxis or 24-48 hours postoperatively.', aliases: ['intrathecal pump', 'intrathecal pump implantation'] },
  { section: 'Orthopedic Surgeries', code: 'SURG_SPINE', displayName: 'Spinal procedures with and without instrumentation', description: 'No antibiotic prophylaxis is needed for clean hand, knee, or foot operations without implantation of foreign materials.', aliases: ['spinal procedures', 'spine surgery', 'spinal surgery', 'instrumentation'] },
  { section: 'Orthopedic Surgeries', code: 'SURG_EG_HIP_FRACTURE_REPAIR', displayName: 'Hip Fracture Repair', description: 'Implantation of internal fixation devices (e.g., nails, screws, plates, wires).', aliases: ['hip fracture repair', 'internal fixation', 'nails', 'screws', 'plates', 'wires'] },
  { section: 'Orthopedic Surgeries', code: 'SURG_ORTHO_IMPLANTS', displayName: 'Total Joint Replacement Orthopedic Surgeries - open fracture type I or II', description: 'Type I: clean wound <1 cm. Type II: laceration >1 cm without extensive soft tissue damage. Use antibiotics for 24 hours.', aliases: ['total joint replacement', 'open fracture type I', 'open fracture type II'] },
  { section: 'Orthopedic Surgeries', code: 'SURG_EG_OPEN_FRACTURE_TYPE_III', displayName: 'Orthopedic Surgeries - open fracture type III', description: 'Type III: open segmental fracture, extensive soft tissue damage, or traumatic amputation. Duration depends on gross contamination and wound closure.', aliases: ['open fracture type III', 'gross contamination', 'soil contamination', 'fecal contamination', 'standing water contamination'] },
  { section: 'Orthopedic Surgeries', code: 'SURG_EG_OPEN_SURGERY_CLOSED_FRACTURE', displayName: 'Open surgery for closed fracture', aliases: ['open surgery for closed fracture', 'closed fracture surgery'] },
  { section: 'Vascular Surgeries', code: 'SURG_VASCULAR_PROCEDURES', displayName: 'Vascular Surgeries', description: 'Prophylaxis is not routinely indicated for brachiocephalic procedures, but may benefit procedures involving vascular prostheses or patch implantation.', aliases: ['vascular surgery', 'carotid endarterectomy', 'vascular prosthesis', 'vascular patch'] },
  { section: 'Plastic Surgeries', code: 'SURG_EG_PLASTIC_SURGERIES', displayName: 'Plastic Surgeries', aliases: ['plastic surgery', 'clean plastic surgery risk factors', 'clean-contaminated plastic surgery'] },
  { section: 'Ophthalmic Surgeries', code: 'SURG_EG_OPHTHALMIC_SURGERIES', displayName: 'Ophthalmic Surgeries', aliases: ['ophthalmic surgery', 'eye surgery', 'intracameral cefazolin', 'intracameral cefuroxime'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_BILIARY_CHOLODOCHAL', displayName: 'Neonatal biliary tract / choledochal cyst', aliases: ['neonate biliary tract', 'choledochal cyst'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_NO_PROPHYLAXIS', displayName: 'Neonatal procedures where preoperative prophylaxis is not required', aliases: ['central venous catheter', 'CVC', 'Broviac', 'Port', 'bronchoscopy', 'circumcision', 'inguinal hernia', 'neonatal testicular torsion', 'ovarian cyst', 'gastroschisis', 'omphalocele'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_CONGENITAL_DIAPHRAGMATIC_HERNIA', displayName: 'Congenital Diaphragmatic Hernia', aliases: ['congenital diaphragmatic hernia'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_DUODENAL_ATRESIA', displayName: 'Duodenal Atresia', aliases: ['duodenal atresia'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_GASTROSTOMY_TUBE', displayName: 'Gastrostomy Tube', aliases: ['gastrostomy tube'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_NISSEN_FUNDOPLICATION', displayName: 'Nissen Fundoplication', aliases: ['nissen fundoplication'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_LIVER_BIOPSY', displayName: 'Liver Biopsy', aliases: ['liver biopsy'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_HEAD_NECK', displayName: 'Head and Neck Surgeries', aliases: ['head and neck surgeries'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_JEJUNAL_ILEAL_ATRESIA', displayName: 'Jejunal/Ileal Atresia', aliases: ['jejunal atresia', 'ileal atresia'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_EA_TEF', displayName: 'Esophageal Atresia with or without Tracheoesophageal Fistula (EA/TEF)', aliases: ['esophageal atresia', 'tracheoesophageal fistula', 'ea/tef'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_HIRSCHPRUNG', displayName: 'Hirschprung Disease Pull-through', aliases: ['hirschprung disease pull-through', 'hirschprung'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_OSTOMY_CLOSURE', displayName: 'Ostomy closure', aliases: ['ostomy closure'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_PSARP', displayName: 'Posterior sagittal Anorectoplasty (PSARP)', aliases: ['posterior sagittal anorectoplasty', 'psarp'] },
  { section: 'Neonatal Surgical Prophylaxis', code: 'SURG_EG_NEONATE_CARDIAC', displayName: 'Cardiac Surgeries through Lateral Thoracotomy or Median Sternotomy (Closed or Open Sternum)', aliases: ['neonate cardiac surgery', 'lateral thoracotomy', 'median sternotomy'] },
];

const proceduresByProtocolCode: Record<string, SurgicalProcedure[]> = {
  'SAP-SG-2022': procedures,
  'SAP-EG-2022': egyptianProcedures,
};

const surgicalProtocolCodes = Object.keys(proceduresByProtocolCode);

function procedureToDisease(procedure: SurgicalProcedure, index: number, protocolCode: string): Disease {
  return {
  id: `local-${protocolCode}-${procedure.code}-${index}`,
  code: procedure.code,
  displayName: procedure.displayName,
  specialty: 'Surgical Prophylaxis',
  isActive: true,
  aliases: ['surgical prophylaxis', protocolCode, procedure.section, ...(procedure.aliases ?? [])],
  };
}

function getProcedurePopulation(procedure: SurgicalProcedure): SurgicalPopulation {
  if (procedure.population) return procedure.population;
  return procedure.section.toLowerCase().includes('neonatal') ? 'neonate' : 'adultPediatric';
}

function formatProcedureDescription(procedure: SurgicalProcedure) {
  if (procedure.description) return procedure.description;
  const aliases = procedure.aliases?.filter(Boolean) ?? [];
  if (aliases.length === 0) return null;

  return `${aliases.join(', ')}.`;
}

export const surgicalProphylaxisDiseases: Disease[] = procedures.map((procedure, index) =>
  procedureToDisease(procedure, index, 'SAP-SG-2022'),
);

export function getKnownSurgicalProtocolCode(ref: SurgicalProtocolRef): string | null {
  const raw = `${ref.code ?? ''} ${ref.id ?? ''} ${ref.title ?? ''}`.toUpperCase();
  if (raw.includes('SAP-SG-2022') || raw.includes('SINGAPORE')) return 'SAP-SG-2022';
  if (raw.includes('SAP-EG-2022') || raw.includes('EGYPT')) return 'SAP-EG-2022';
  return null;
}

export function getKnownSurgicalProtocolCodes(refs: SurgicalProtocolRef[] | null | undefined) {
  if (!refs) return null;

  return Array.from(
    new Set(
      refs
        .map(getKnownSurgicalProtocolCode)
        .filter((code): code is string => Boolean(code)),
    ),
  );
}

export function getSurgicalProcedureCodeSet(protocolCodes: string[] | null | undefined) {
  if (!protocolCodes) return null;

  const allowed = new Set<string>();
  for (const protocolCode of protocolCodes) {
    for (const procedure of proceduresByProtocolCode[protocolCode] ?? []) {
      allowed.add(procedure.code.toUpperCase());
    }
  }

  return allowed;
}

export function getSurgicalProcedureSection(code: string, protocolCodes: string[] | null | undefined) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedure = proceduresByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (procedure) return procedure.section;
  }

  return null;
}

export function getSurgicalProcedurePopulation(code: string, protocolCodes: string[] | null | undefined) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedure = proceduresByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (procedure) return getProcedurePopulation(procedure);
  }

  return null;
}

export function getSurgicalProcedureDisplayName(code: string, protocolCodes: string[] | null | undefined) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedure = proceduresByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (procedure) return procedure.displayName;
  }

  return null;
}

export function getSurgicalProcedureOrder(code: string, protocolCodes: string[] | null | undefined) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedureIndex = proceduresByProtocolCode[protocolCode]?.findIndex((item) => item.code.toUpperCase() === normalizedCode) ?? -1;
    if (procedureIndex >= 0) return procedureIndex;
  }

  return Number.MAX_SAFE_INTEGER;
}

export function getSurgicalProcedureDescription(code: string, protocolCodes: string[] | null | undefined) {
  const normalizedCode = code.toUpperCase();
  const candidateProtocolCodes = protocolCodes?.length ? protocolCodes : surgicalProtocolCodes;

  for (const protocolCode of candidateProtocolCodes) {
    const procedure = proceduresByProtocolCode[protocolCode]?.find((item) => item.code.toUpperCase() === normalizedCode);
    if (procedure) return formatProcedureDescription(procedure);
  }

  return null;
}

export function searchSurgicalProphylaxisDiseases(
  query: string,
  protocolCodes?: string[] | null,
  population?: SurgicalPopulation | null,
) {
  const candidateProtocolCodes = protocolCodes === undefined || protocolCodes === null
    ? ['SAP-SG-2022']
    : protocolCodes;
  const diseases = candidateProtocolCodes.flatMap((protocolCode) =>
    (proceduresByProtocolCode[protocolCode] ?? [])
      .filter((procedure) => !population || getProcedurePopulation(procedure) === population)
      .map((procedure, index) =>
        procedureToDisease(procedure, index, protocolCode),
      ),
  );
  if (!query.trim()) return diseases;

  return diseases.filter((disease) =>
    [disease.code, disease.displayName, disease.specialty, ...disease.aliases]
      .some((value) => fuzzyMatch(value, query))
  );
}

