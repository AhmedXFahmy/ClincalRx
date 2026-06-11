/**
 * index.tsx — Dashboard Screen
 * Simple single-page evaluation — no wizard, no extra steps.
 */
import { AppShell } from '@/shared/components/AppShell';
import { EvaluationPanel } from '@/shared/components/evaluation/EvaluationPanel';

export default function DashboardScreen() {
  return (
    <AppShell>
      <EvaluationPanel />
    </AppShell>
  );
}
