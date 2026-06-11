# توافق المشروع مع خطة ClinicalRx Logic v2

هذا الملف يربط حالة التنفيذ الحالية بخطة العمل الموجودة في:

`D:\Ahmed project\Clincal by codex\الخطة\clinicalrx_full_implementation_plan_v2.html`

## متوافق حاليا

- Backend محلي ASP.NET Core يعمل كـ On-Premise API.
- Frontend مبني على React Native + Expo + TypeScript للويب أولا.
- Disease Catalog يدعم البحث بالاختصار والاسم والـ aliases مع fuzzy matching بسيط.
- Guideline Management يدعم إنشاء البروتوكولات، تخزين الأقسام داخل قاعدة بيانات JSON محلية، وفتح البروتوكول من التطبيق.
- Protocol Workflow يدعم الحالات Draft, UnderReview, Approved, Active, Archived.
- AI Rule Import يدعم استيراد Rule Engine JSON كـ Draft Rules مع validation warnings.
- Rule Engine MVP يدعم eq, neq, gt, gte, lt, lte, contains, not_contains, between.
- Patient Evaluation يدعم تشغيل القواعد، عرض التوصية، الجرعة، مصدر البروتوكول، والتحذيرات.
- Dose Adjustment يدعم renal adjustment من CrCl.
- Testing Dashboard لديه smoke suite أولي عبر API وشاشة Expo.
- Offline Snapshot يعيد نسخة read-only من التشخيصات والبروتوكولات الفعالة والقواعد والجداول والتحذيرات.

## تم سد فجوات مباشرة من الخطة

- إضافة `GET /api/v1/guidelines/{id}/sections/{sectionId}` لفتح قسم محدد من البروتوكول.
- إضافة `POST /api/v1/guidelines/{id}/attachments` لحفظ مرفقات البروتوكول محليا.
- إضافة `GET /api/v1/guidelines/{id}/ai-review-report` لتلخيص حالة قواعد AI قبل المراجعة البشرية.
- توسيع `GET /api/v1/offline/snapshot` ليشمل Active Guidelines و Active Rules و Dose/Safety tables بدلا من التشخيصات فقط.

## فجوات مقصودة للمراحل التالية

- قاعدة البيانات الحالية JSON محلية؛ الخطة النهائية تقترح PostgreSQL أو SQL Server.
- لا يوجد نظام مستخدمين وصلاحيات كامل بعد؛ الموجود workflow بسيط للتفعيل.
- لا يوجد Swagger UI مدمج بعد؛ أمثلة الـ API موثقة في `docs/API_EXAMPLES.md`.
- دعم PDF/HTML extraction غير منفذ؛ المرفقات تحفظ محليا الآن ويمكن إضافة الاستخراج لاحقا.
- Offline mobile SQLite و Sync Queue لم تنفذ بعد؛ الـ API أصبح جاهزا لتغذية نسخة read-only.
- Safety Pipeline ما زال أوليا ويحتاج DDI, age, hepatic, allergy cross-reactivity بشكل أوسع.

## أولوية التنفيذ التالية

1. إضافة AuditLog عند إنشاء أو تعديل أو تفعيل البروتوكولات والقواعد.
2. إضافة اختبارات بروتوكول قابلة للتخزين بدلا من smoke suite ثابتة فقط.
3. منع تفعيل البروتوكول إذا فشلت اختبارات حرجة.
4. إضافة PostgreSQL أو SQL Server provider مع migrations.
5. إضافة واجهة لإدارة التشخيصات والجداول والتحذيرات.
