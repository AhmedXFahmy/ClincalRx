# ClinicalRx Logic

منصة محلية للصيدلي الإكلينيكي لاختيار العلاج أو المضاد الحيوي المناسب بناء على التشخيص وبيانات المريض والبروتوكولات التي تم إدخالها وتحويلها إلى Rule Engine.

## الهيكل

```text
src/
  ClinicalRx.Domain          نماذج الدومين: Disease, Guideline, Rule, Dose, Safety
  ClinicalRx.Application     الخدمات والعقود: Evaluation, Rule Import, Disease Search
  ClinicalRx.Infrastructure  التخزين الحالي: InMemory مع Seed Data
  ClinicalRx.Api             Web API محلي On-Premise

frontend/
  React Native + Expo + TypeScript

docs/
  خطة التنفيذ وملفات مرجعية

samples/
  Rule Engine JSON examples
```

## ما تم تنفيذه في المرحلة الحالية

- تخزين محلي دائم في ملف JSON بدلا من الذاكرة المؤقتة.
- API لإدارة البروتوكولات: إنشاء، عرض، تغيير الحالة.
- API لفتح قسم محدد من البروتوكول وحفظ مرفقات PDF/HTML/Text كملفات محلية.
- API لاستيراد Rule Engine JSON الناتج من ChatGPT/Codex.
- API لتقرير مراجعة AI يوضح قواعد المسودة ومشاكل المصدر أو التوصية.
- API لعرض القواعد المرتبطة بكل بروتوكول.
- Offline Snapshot للقراءة فقط يشمل التشخيصات، البروتوكولات الفعالة، القواعد، جداول الجرعات، وتحذيرات السلامة.
- API لتشغيل smoke test suite.
- واجهة Expo بها:
  - شاشة تقييم المريض.
  - شاشة إدارة البروتوكولات واستيراد القواعد.
  - شاشة تشغيل الاختبارات.

## التشغيل المحلي للـ Backend

```powershell
cd "I:\program file\programing\Clincal by codex\المشروع"
dotnet restore .\ClinicalRx.slnx
dotnet run --project .\src\ClinicalRx.Api\ClinicalRx.Api.csproj
```

بعد التشغيل:

```text
GET  http://localhost:5262/health
GET  http://localhost:5262/api/v1/diseases/search?q=CAP
GET  http://localhost:5262/api/v1/guidelines
GET  http://localhost:5262/api/v1/guidelines/{id}/sections/{sectionId}
POST http://localhost:5262/api/v1/guidelines/{id}/attachments
GET  http://localhost:5262/api/v1/guidelines/{id}/ai-review-report
POST http://localhost:5262/api/v1/evaluations
POST http://localhost:5262/api/v1/testing/run-suite
GET  http://localhost:5262/api/v1/offline/snapshot
```

## تجربة تقييم مريض

```json
{
  "diagnosisCode": "CAP",
  "age": 70,
  "weightKg": 82,
  "gender": "female",
  "serumCreatinine": 1.4,
  "crCl": 25,
  "childPughClass": "none",
  "pregnancyStatus": "notPregnant",
  "allergyStatus": "hasAllergies",
  "allergies": ["penicillin"],
  "comorbidities": ["copd"],
  "currentMedications": ["warfarin"],
  "careSetting": "outpatient",
  "severityFactors": {}
}
```

## تشغيل الواجهة لاحقا

الواجهة جاهزة كهيكل Expo، لكن لم يتم تثبيت الحزم حتى لا نحتاج إنترنت أثناء هذه المرحلة.

```powershell
cd .\frontend
npm.cmd install
npm.cmd run web
```

تم تثبيت حزم الواجهة في المسار النهائي بالفعل. إذا حذفت `node_modules` لاحقا، شغل `npm.cmd install` مرة أخرى.

## ملاحظات مهمة

- الـ Rule Engine يعمل داخل Backend محلي، وليس على سيرفر خارجي.
- استيراد القواعد من AI يتم بصيغة JSON ويدخل كـ Draft Rules.
- لا يتم تفعيل قواعد AI مباشرة؛ يجب مراجعتها واختبارها أولا.
- دعم الأوفلاين لاحقا سيكون عبر Offline Snapshot read-only من البروتوكولات والقواعد المفعلة.
- تقرير التوافق التفصيلي مع خطة العمل موجود في `docs/PLAN_ALIGNMENT.md`.
