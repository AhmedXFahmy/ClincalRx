# ClinicalRx Interface Design System

## Direction

**Personality:** Precision & Density with clinical trust

**Foundation:** Cool / neutral clinical surfaces

**Depth:** Borders-only with subtle surface shifts

ClinicalRx is a decision-support and protocol-management tool. Screens should feel reliable, reviewable, and efficient for pharmacists, clinicians, and protocol reviewers. Prefer density and scanability over decorative presentation.

## Tokens

### Spacing

Base: 4px

Scale: 4, 8, 12, 16, 24, 32

Use this grid for gaps, padding, toolbar spacing, form groups, cards, and section separation.

### Surface And Depth

- Base canvas: app background from the existing `Theme`.
- Content surfaces: existing surface token.
- Raised/active surfaces: subtle background shift or quiet border.
- Borders: low-emphasis border tokens from the existing `Theme`.
- Shadows: avoid new decorative shadows unless already used by the local pattern.

### Radius

Scale: 6px, 8px, 12px

Use restrained radius for clinical tools. Avoid large pill/card rounding except for small chips and status badges.

### Typography

Use the existing `Theme.fonts`.

Hierarchy should be built with:

- Primary title: stronger weight and clear size.
- Labels: medium weight, compact size.
- Metadata: muted color and smaller size.
- Data/code/JSON: mono-like or preformatted treatment when possible.

## Patterns

### Tool Card

- Background: `Theme.colors.surface`
- Border: `Theme.colors.border` or `Theme.colors.borderLight`
- Radius: existing medium/large theme radius, usually 8-12px
- Padding: 16-20px depending on density
- Usage: repeated protocol tools, import panels, review panels

### Primary Action

- Height: compact but tappable
- Padding: 12px 16px
- Radius: 8px or existing action radius
- Background: clinical accent / forest / primary token
- State: disabled opacity, pressed state, loading label

### Secondary Action

- Background: soft accent surface
- Text/icon: accent color
- Border: optional quiet border only when needed
- Usage: upload file, choose source, supportive actions

### Import Workflow

For protocol import screens, keep one conceptual source pipeline:

1. Create or select target protocol.
2. Import from PDF or JSON.
3. Review generated/loaded Rule Engine JSON.
4. Import JSON to selected protocol as Draft.
5. Activate only after review.

## Decisions

| Decision | Rationale | Date |
|----------|-----------|------|
| Precision & Density | Clinical reviewers need fast scanning and reliable structure. | 2026-05-17 |
| Borders-only depth | Protocol tools are operational; heavy shadows add visual noise. | 2026-05-17 |
| 4px spacing base | Keeps dense dashboards consistent and easy to audit. | 2026-05-17 |
| Single import workflow | PDF and JSON are both protocol sources; separating them confuses users. | 2026-05-17 |
