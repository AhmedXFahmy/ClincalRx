# API Examples

## Search Diseases

```http
GET /api/v1/diseases/search?q=CAP
```

## Create Guideline

```http
POST /api/v1/guidelines
Content-Type: application/json
```

```json
{
  "code": "CAP-LOCAL-2026",
  "title": "CAP Local Protocol",
  "organization": "Local Clinical Pharmacy",
  "localVersion": "1.0",
  "sourceYear": 2026,
  "sourceUrl": null,
  "diseaseCode": "CAP",
  "sections": [
    {
      "title": "Outpatient Treatment",
      "content": "Protocol text goes here.",
      "sortOrder": 1
    }
  ]
}
```

## Import Rule Engine JSON

```http
POST /api/v1/guidelines/{guidelineId}/rules/import
Content-Type: application/json
```

```json
{
  "sourceName": "ChatGPT/Codex reviewed draft",
  "ruleEngineJson": "{...json from samples/cap-rule-engine.json...}"
}
```

## Open Stored Guideline Section

```http
GET /api/v1/guidelines/{guidelineId}/sections/{sectionId}
```

## Add Guideline Attachment

```http
POST /api/v1/guidelines/{guidelineId}/attachments
Content-Type: application/json
```

```json
{
  "fileName": "cap-protocol.html",
  "contentType": "text/html",
  "contentBase64": "PGgxPkNBUCBQcm90b2NvbDwvaDE+"
}
```

## AI Review Report

```http
GET /api/v1/guidelines/{guidelineId}/ai-review-report
```

## Evaluate Patient

```http
POST /api/v1/evaluations
Content-Type: application/json
```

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

## Offline Snapshot

```http
GET /api/v1/offline/snapshot
```

Returns a read-only snapshot of active diseases, active guidelines, active rules, dose adjustment tables, safety rules, and stored guideline sections.
