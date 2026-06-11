import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { apiClient } from '@/shared/api/client';
import type { ProtocolAnalysisResult, ProtocolExtractedSection } from '@/shared/api/types';
import { AppShell } from '@/shared/components/AppShell';
import { Theme } from '@/shared/theme';
import { DesignPreviewTheme } from '@/shared/designPreviewTheme';

type UploadedPdf = {
  fileName: string;
  contentType: string;
  contentBase64: string;
  size: number;
};

const outputModes = ['all', 'hierarchy', 'summary', 'answer-sheet', 'rule-draft'] as const;

type ProtocolIntelligenceWorkspaceProps = {
  embedded?: boolean;
  compact?: boolean;
  onDraftJsonGenerated?: (draftJson: string) => void;
};

export function ProtocolIntelligenceWorkspace({
  embedded = false,
  compact = false,
  onDraftJsonGenerated,
}: ProtocolIntelligenceWorkspaceProps) {
  const [uploadedPdf, setUploadedPdf] = useState<UploadedPdf | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [requestedOutput, setRequestedOutput] = useState<(typeof outputModes)[number]>('all');
  const [maxSections, setMaxSections] = useState('80');
  const [result, setResult] = useState<ProtocolAnalysisResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const flattenedSections = useMemo(
    () => result ? flattenSections(result.sections) : [],
    [result],
  );

  async function pickPdf() {
    if (typeof document === 'undefined') {
      setMessage('PDF upload is available in the web build.');
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      try {
        const contentBase64 = await readFileAsBase64(file);
        setUploadedPdf({
          fileName: file.name,
          contentType: file.type || 'application/pdf',
          contentBase64,
          size: file.size,
        });
        setResult(null);
        setMessage(`Ready: ${file.name}`);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Could not read the selected PDF.');
      }
    };
    input.click();
  }

  async function analyzePdf() {
    if (!uploadedPdf) {
      setMessage('Choose a PDF first.');
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const analysis = await apiClient.analyzeProtocol({
        fileName: uploadedPdf.fileName,
        contentType: uploadedPdf.contentType,
        contentBase64: uploadedPdf.contentBase64,
        requestedOutput,
        sourceUrl: sourceUrl.trim() || null,
        maxSections: Number.parseInt(maxSections, 10) || 80,
      });
      setResult(analysis);
      onDraftJsonGenerated?.(analysis.draftRuleEngineJson);
      setMessage(
        onDraftJsonGenerated
          ? `Analyzed ${analysis.pageCount} page(s). Draft JSON copied to the import box for review.`
          : `Analyzed ${analysis.pageCount} page(s) and ${analysis.wordCount} word(s).`
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Protocol analysis failed.');
    } finally {
      setLoading(false);
    }
  }

  const content = (
    <View style={embedded ? styles.embeddedRoot : styles.mainColumn}>
        <LinearGradient
          colors={DesignPreviewTheme.gradients.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroIcon}>
            <Feather name="cpu" size={22} color={Theme.colors.surface} />
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroEyebrow}>Protocol Intelligence</Text>
            <Text style={styles.heroTitle}>Turn guideline PDFs into review-ready protocol structure.</Text>
            <Text style={styles.heroSubtitle}>
              Upload a PDF to extract hierarchy, clinical key points, answer-sheet fields, and a draft Rule Engine scaffold.
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.grid}>
          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <Feather name="upload-cloud" size={18} color={DesignPreviewTheme.colors.green} />
              <Text style={styles.panelTitle}>Upload Source</Text>
            </View>

            <Pressable style={styles.uploadBox} onPress={pickPdf}>
              <View style={styles.uploadIcon}>
                <Feather name="file-plus" size={24} color={DesignPreviewTheme.colors.green} />
              </View>
              <Text style={styles.uploadTitle}>{uploadedPdf?.fileName ?? 'Choose PDF protocol'}</Text>
              <Text style={styles.uploadMeta}>
                {uploadedPdf ? `${formatBytes(uploadedPdf.size)} ready for analysis` : 'PDF files only'}
              </Text>
            </Pressable>

            <Text style={styles.label}>Source URL</Text>
            <TextInput
              value={sourceUrl}
              onChangeText={setSourceUrl}
              placeholder="Optional official source URL"
              placeholderTextColor={Theme.colors.text.muted}
              style={styles.input}
            />

            <Text style={styles.label}>Output mode</Text>
            <View style={styles.modeWrap}>
              {outputModes.map((mode) => (
                <Pressable
                  key={mode}
                  onPress={() => setRequestedOutput(mode)}
                  style={[styles.modeChip, requestedOutput === mode && styles.modeChipActive]}
                >
                  <Text style={[styles.modeText, requestedOutput === mode && styles.modeTextActive]}>{mode}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Max sections</Text>
            <TextInput
              value={maxSections}
              onChangeText={setMaxSections}
              keyboardType="numeric"
              style={styles.input}
            />

            <Pressable
              onPress={analyzePdf}
              disabled={!uploadedPdf || loading}
              style={[styles.primaryButton, (!uploadedPdf || loading) && styles.primaryButtonDisabled]}
            >
              <Feather name={loading ? 'loader' : 'zap'} size={17} color={Theme.colors.text.onPrimary} />
              <Text style={styles.primaryButtonText}>{loading ? 'Analyzing...' : 'Analyze PDF'}</Text>
            </Pressable>

            {message ? <Text style={styles.message}>{message}</Text> : null}
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <Feather name="activity" size={18} color={DesignPreviewTheme.colors.green} />
              <Text style={styles.panelTitle}>Extraction Snapshot</Text>
            </View>

            {result ? (
              <View style={styles.statsGrid}>
                <Stat label="Title" value={result.title} wide />
                <Stat label="Code" value={result.protocolCode ?? 'Not detected'} />
                <Stat label="Year" value={result.sourceYear?.toString() ?? 'Not detected'} />
                <Stat label="Pages" value={result.pageCount.toString()} />
                <Stat label="Words" value={result.wordCount.toString()} />
                <Stat label="Sections" value={flattenedSections.length.toString()} />
                <Stat label="Candidate rules" value={result.answerSheet.candidateRules.length.toString()} />
              </View>
            ) : (
              <View style={styles.emptyPanel}>
                <Feather name="file-text" size={28} color={Theme.colors.text.light} />
                <Text style={styles.emptyTitle}>No analysis yet</Text>
                <Text style={styles.emptyText}>Upload a protocol PDF, then run analysis to see extracted structure.</Text>
              </View>
            )}
          </View>
        </View>

        {result && !compact ? (
          <>
            {result.warnings.length > 0 ? (
              <View style={styles.warningPanel}>
                <Feather name="alert-triangle" size={18} color={Theme.colors.warningDark} />
                <View style={styles.warningList}>
                  {result.warnings.map((warning) => (
                    <Text key={warning} style={styles.warningText}>{warning}</Text>
                  ))}
                </View>
              </View>
            ) : null}

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <Feather name="align-left" size={18} color={DesignPreviewTheme.colors.green} />
                <Text style={styles.panelTitle}>Protocol Summary</Text>
              </View>
              <Text style={styles.preText}>{result.protocolSummary}</Text>
            </View>

            <View style={styles.grid}>
              <View style={styles.panel}>
                <View style={styles.panelHeader}>
                  <Feather name="list" size={18} color={DesignPreviewTheme.colors.green} />
                  <Text style={styles.panelTitle}>Key Points</Text>
                </View>
                {result.keyPoints.map((point) => (
                  <Bullet key={point} text={point} />
                ))}
              </View>

              <View style={styles.panel}>
                <View style={styles.panelHeader}>
                  <Feather name="clipboard" size={18} color={DesignPreviewTheme.colors.green} />
                  <Text style={styles.panelTitle}>Answer Sheet</Text>
                </View>
                <Text style={styles.answerLabel}>Objective</Text>
                <Text style={styles.answerText}>{result.answerSheet.objective}</Text>
                <Text style={styles.answerLabel}>Scope</Text>
                <Text style={styles.answerText}>{result.answerSheet.scope}</Text>
                <Text style={styles.answerLabel}>Action items</Text>
                {result.answerSheet.actionItems.map((item) => (
                  <Bullet key={item} text={item} />
                ))}
              </View>
            </View>

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <Feather name="git-branch" size={18} color={DesignPreviewTheme.colors.green} />
                <Text style={styles.panelTitle}>Extracted Hierarchy</Text>
              </View>
              <View style={styles.sectionList}>
                {result.sections.map((section) => (
                  <SectionItem key={`${section.title}-${section.pageStart}`} section={section} />
                ))}
              </View>
            </View>

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <Feather name="code" size={18} color={DesignPreviewTheme.colors.green} />
                <Text style={styles.panelTitle}>Draft Rule Engine Scaffold</Text>
              </View>
              <Text style={styles.preText}>{result.draftRuleEngineJson}</Text>
            </View>
          </>
        ) : null}

        {result && compact ? (
          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <Feather name="check-circle" size={18} color={DesignPreviewTheme.colors.green} />
              <Text style={styles.panelTitle}>Review Snapshot</Text>
            </View>
            <Text style={styles.answerText}>
              {result.answerSheet.candidateRules.length} candidate rule(s), {flattenedSections.length} section(s), and {result.keyPoints.length} key point(s) extracted.
            </Text>
            {result.warnings.slice(0, 3).map((warning) => (
              <Bullet key={warning} text={warning} />
            ))}
          </View>
        ) : null}
    </View>
  );

  if (embedded) {
    return content;
  }

  return (
    <AppShell>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        {content}
      </ScrollView>
    </AppShell>
  );
}

export default function ProtocolIntelligenceScreen() {
  return <ProtocolIntelligenceWorkspace />;
}

function Stat({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <View style={[styles.statCard, wide && styles.statCardWide]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} numberOfLines={wide ? 3 : 2}>{value}</Text>
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bulletDot} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

function SectionItem({ section, depth = 0 }: { section: ProtocolExtractedSection; depth?: number }) {
  return (
    <View style={[styles.sectionItem, { marginLeft: Math.min(depth * 16, 48) }]}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{section.title}</Text>
        <Text style={styles.sectionPage}>p. {section.pageStart}-{section.pageEnd}</Text>
      </View>
      {section.contentPreview ? <Text style={styles.sectionPreview}>{section.contentPreview}</Text> : null}
      {section.keyPoints.slice(0, 3).map((point) => (
        <Bullet key={point} text={point} />
      ))}
      {section.children.map((child) => (
        <SectionItem key={`${child.title}-${child.pageStart}`} section={child} depth={depth + 1} />
      ))}
    </View>
  );
}

function flattenSections(sections: ProtocolExtractedSection[]): ProtocolExtractedSection[] {
  return sections.flatMap((section) => [section, ...flattenSections(section.children)]);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const value = String(reader.result ?? '');
      resolve(value.includes(',') ? value.split(',')[1] : value);
    };
    reader.readAsDataURL(file);
  });
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  mainColumn: {
    gap: 16,
    maxWidth: 580,
    width: '100%',
  },
  embeddedRoot: {
    gap: 18,
  },
  hero: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderColor: 'rgba(255,255,255,0.16)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 16,
    marginBottom: -24,
    padding: 24,
    paddingBottom: 40,
  },
  heroIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: Theme.radius.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  heroCopy: {
    flex: 1,
    gap: 6,
  },
  heroEyebrow: {
    color: 'rgba(245,247,250,0.86)',
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: Theme.colors.text.onPrimary,
    fontFamily: Theme.fonts.heading,
    fontSize: 20,
    fontWeight: '700',
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.82)',
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  panel: {
    backgroundColor: Theme.colors.surface,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    gap: 14,
    minWidth: 260,
    padding: 18,
    ...DesignPreviewTheme.shadows.quiet,
  },
  panelHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  panelTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 17,
    fontWeight: '800',
  },
  uploadBox: {
    alignItems: 'center',
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: Theme.radius.md,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: 8,
    padding: 24,
  },
  uploadIcon: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderRadius: Theme.radius.full,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  uploadTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  uploadMeta: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
  },
  label: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeChip: {
    backgroundColor: Theme.colors.surfaceWarm,
    borderColor: DesignPreviewTheme.colors.border,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  modeChipActive: {
    backgroundColor: DesignPreviewTheme.colors.greenSoft,
    borderColor: DesignPreviewTheme.colors.green,
  },
  modeText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  modeTextActive: {
    color: DesignPreviewTheme.colors.greenDark,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: DesignPreviewTheme.colors.green,
    borderRadius: Theme.radius.md,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    padding: 13,
  },
  primaryButtonDisabled: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: Theme.colors.text.onPrimary,
    fontFamily: Theme.fonts.main,
    fontSize: 14,
    fontWeight: '800',
  },
  message: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    backgroundColor: Theme.colors.surfaceWarm,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 120,
    padding: 12,
  },
  statCardWide: {
    minWidth: '100%' as any,
  },
  statLabel: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statValue: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  emptyPanel: {
    alignItems: 'center',
    gap: 8,
    padding: 36,
  },
  emptyTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.heading,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    textAlign: 'center',
  },
  warningPanel: {
    alignItems: 'flex-start',
    backgroundColor: Theme.colors.warningLight,
    borderColor: '#FCD34D',
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
  },
  warningList: {
    flex: 1,
    gap: 4,
  },
  warningText: {
    color: Theme.colors.warningDark,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '700',
  },
  preText: {
    backgroundColor: Theme.colors.surfaceWarm,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
  },
  answerLabel: {
    color: DesignPreviewTheme.colors.charcoal,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    fontWeight: '800',
  },
  answerText: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    lineHeight: 19,
  },
  bulletRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 3,
  },
  bulletDot: {
    backgroundColor: DesignPreviewTheme.colors.green,
    borderRadius: Theme.radius.full,
    height: 6,
    marginTop: 7,
    width: 6,
  },
  bulletText: {
    color: DesignPreviewTheme.colors.graphite,
    flex: 1,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionList: {
    gap: 10,
  },
  sectionItem: {
    backgroundColor: Theme.colors.surfaceWarm,
    borderColor: DesignPreviewTheme.colors.borderSoft,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: DesignPreviewTheme.colors.charcoal,
    flex: 1,
    fontFamily: Theme.fonts.heading,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionPage: {
    color: Theme.colors.text.muted,
    fontFamily: Theme.fonts.main,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionPreview: {
    color: DesignPreviewTheme.colors.graphite,
    fontFamily: Theme.fonts.main,
    fontSize: 13,
    lineHeight: 19,
  },
});
