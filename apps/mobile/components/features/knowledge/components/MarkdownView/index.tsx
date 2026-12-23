import { useMemo } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/shared/ui';
import { TextVariant } from '@/components/shared/ui/Text/Base/types';
import { parseInline, parseMarkdown } from './parseMarkdown';
import { MarkdownViewProps } from './types';
import styles from './styles';

const HEADING_VARIANTS: Record<1 | 2 | 3, TextVariant> = { 1: 'H3', 2: 'H4', 3: 'lg' };

function InlineText({ text }: { text: string }) {
  return (
    <Text variant="md" color="body" autoTranslate={false} lineHeight={24}>
      {parseInline(text).map((segment, index) =>
        segment.isBold ? (
          <Text key={index} variant="md" fontFamily="font700" autoTranslate={false}>
            {segment.text}
          </Text>
        ) : (
          segment.text
        )
      )}
    </Text>
  );
}

/** Renders Markdown as readable headings, paragraphs and lists. */
export default function MarkdownView({ content }: MarkdownViewProps) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);

  return (
    <View style={styles.container}>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return (
              <Text
                key={index}
                variant={HEADING_VARIANTS[block.level]}
                autoTranslate={false}
                style={index > 0 ? styles.heading : undefined}
                accessibilityRole="header"
              >
                {block.text}
              </Text>
            );
          case 'bullet':
            return (
              <View key={index} style={styles.listItem}>
                <View style={styles.bullet} />
                <View style={styles.listText}>
                  <InlineText text={block.text} />
                </View>
              </View>
            );
          case 'ordered':
            return (
              <View key={index} style={styles.listItem}>
                <Text variant="md" fontFamily="font700" color="primary" autoTranslate={false}>
                  {`${block.index}.`}
                </Text>
                <View style={styles.listText}>
                  <InlineText text={block.text} />
                </View>
              </View>
            );
          case 'quote':
            return (
              <View key={index} style={styles.quote}>
                <InlineText text={block.text} />
              </View>
            );
          case 'divider':
            return <View key={index} style={styles.divider} />;
          default:
            return <InlineText key={index} text={block.text} />;
        }
      })}
    </View>
  );
}
