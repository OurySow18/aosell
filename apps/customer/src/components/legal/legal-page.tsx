import { StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/ui/app-screen';
import { SectionTitle } from '@/components/ui/section-title';
import { useLocale } from '@/hooks/use-locale';
import { useAppTheme } from '@/hooks/use-theme';
import { getIntlLocale, type Locale } from '@/lib/i18n';
import type { LegalDocument } from '@/lib/legal/types';

/** A legal page (privacy, terms) in the app's language. */
export function LegalPage({ documents, lastUpdated }: { documents: Record<Locale, LegalDocument>; lastUpdated: string }) {
  const theme = useAppTheme();
  const { locale } = useLocale();
  const doc = documents[locale] ?? documents.en;
  const date = new Intl.DateTimeFormat(getIntlLocale(locale), { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${lastUpdated}T12:00:00Z`)
  );

  return (
    <AppScreen>
      <SectionTitle eyebrow={doc.eyebrow} title={doc.title} description={doc.updatedLabel.replace('{date}', date)} />

      {doc.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.colors.text, fontFamily: theme.typography.heading.fontFamily }]}>
            {section.heading}
          </Text>
          {section.body.map((paragraph, index) => (
            <Text key={index} style={[styles.paragraph, { color: theme.colors.textMuted }]}>
              {paragraph}
            </Text>
          ))}
        </View>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { fontSize: 17, lineHeight: 23 },
  paragraph: { fontSize: 14, lineHeight: 21 },
});
