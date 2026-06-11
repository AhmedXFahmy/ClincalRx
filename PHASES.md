# مراحل تنفيذ ClinicalRx Logic

## المرحلة 1: الأساس المعماري

تم تنفيذها:

- Solution متعددة الطبقات.
- Domain models للتشخيصات والبروتوكولات والقواعد.
- API محلي.
- InMemory repository قابل للاستبدال لاحقا بقاعدة بيانات.

## المرحلة 2: Disease Catalog

تم تنفيذ الأساس:

- بحث عن التشخيص.
- دعم aliases مثل CAP وpneumonia.
- Seed data لأول تشخيصات Respiratory وCardiology.

الخطوة التالية:

- تحسين fuzzy search.
- إضافة شاشة إدارة التشخيصات.

## المرحلة 3: Protocol Builder

تم تنفيذ الأساس:

- Create guideline endpoint.
- Guideline sections.
- فتح البروتوكول من قاعدة البيانات.
- فتح قسم محدد من البروتوكول عبر API.
- حفظ مرفقات البروتوكول محليا مع metadata داخل قاعدة البيانات.
- قائمة البروتوكولات.
- تغيير حالة البروتوكول حتى Active.

الخطوة التالية:

- رفع PDF/HTML.
- محرر Sections وجداول داخل الواجهة.

## المرحلة 4: AI Rule Import

تم تنفيذ الأساس:

- Import Rule Engine JSON endpoint.
- حفظ القواعد كـ Draft.
- Validation warnings.
- AI review report أولي يعرض حالة الدفعات والقواعد الناقصة للمصدر أو التوصية.
- شاشة واجهة لاستيراد JSON.
- تفعيل القواعد عند تفعيل البروتوكول.

الخطوة التالية:

- شاشة Import داخل الواجهة.
- AI review report مفصل.

## المرحلة 5: Evaluation Engine

تم تنفيذ الأساس:

- تقييم مريض.
- تشغيل rules.
- تطبيق renal dose adjustment.
- عرض source guideline.
- fallback warnings.

الخطوة التالية:

- Severity scoring مثل CURB-65.
- Conflict resolution أكثر تقدما.
- Alternatives layer.

## المرحلة 6: Safety Pipeline

تم تنفيذ seed أولي:

- Pregnancy warning.

الخطوة التالية:

- Allergy cross-reactivity.
- DDI.
- Age checks.
- Hepatic checks.

## المرحلة 7: Storage

تم تنفيذ:

- تخزين محلي دائم في ملف JSON.
- Seed data عند أول تشغيل.

الخطوة التالية:

- PostgreSQL أو SQL Server.
- AuditLog.
- Approval workflow.

## المرحلة 8: Offline-first

تم تنفيذ الأساس:

- Offline snapshot endpoint يعيد نسخة read-only من التشخيصات والبروتوكولات الفعالة والقواعد وجداول الجرعات وقواعد السلامة.

الخطوة التالية:

- SQLite في الموبايل.
- Lightweight Rule Runner في الواجهة.
- Sync queue.
