/* One question, one screen. The question is very large at the top of a
   White field that runs under the status bar, with the way through above it
   as solid segments: Black for the ones behind you, Green for this one,
   grey for the ones ahead. The field takes the room the answers leave, so
   the answers sit on Stone right above the action bar, in reach of a
   thumb. `tone="green"` is for good news at the end, `tone="black"` for a
   finished thing and, with `noActions`, for the wait while BUILT works.
   Also used for check-ins. */

import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';

import { C, D, screen } from '../../design';
import type { Tone } from '../Block';
import { Notice } from '../Bits';
import { Button, IconButton, LinkButton } from '../Button';
import { ActionBar } from '../profile/SubScreen';
import { Column, FieldTitle, TopField } from '../TopField';

export type ShellProps = {
  title: string;
  helper?: string;
  /** Which question this is, from 1, and how many there are. Omit to hide the segments. */
  step?: number;
  steps?: number;
  onBack?: () => void;
  backLabel?: string;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  busy?: boolean;
  error?: string | null;
  secondaryLabel?: string;
  onSecondary?: () => void;
  tone?: Tone;
  /** Shown in the sticky action bar above the primary button (e.g. the
      waiver's consent box, so it's on screen with the button). */
  footerLead?: React.ReactNode;
  children?: React.ReactNode;
  /** Hide the action bar (a screen with its own actions). */
  noActions?: boolean;
};

/** The way through: one segment a question. */
function Segments({ step, steps }: { step: number; steps: number }) {
  return (
    <View
      style={{ flex: 1, flexDirection: 'row', gap: steps > 14 ? 3 : 4 }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Questionnaire progress"
      accessibilityValue={{ min: 0, max: steps, now: step, text: `${step} of ${steps}` }}
    >
      {Array.from({ length: steps }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 14, backgroundColor: i < step - 1 ? C.text : i === step - 1 ? C.green : C.surface }} />
      ))}
    </View>
  );
}

export function QuestionShell({
  title,
  helper,
  step,
  steps,
  onBack,
  backLabel = 'Back',
  primaryLabel,
  onPrimary,
  primaryDisabled,
  busy,
  error,
  secondaryLabel,
  onSecondary,
  tone = 'white',
  footerLead,
  children,
  noActions,
}: ShellProps) {
  const longest = Math.max(...title.split(/\s+/).map((w) => w.length));
  const size = title.length > 34 || longest > 12 ? 38 : 48;
  const waiting = tone === 'black' && noActions;
  return (
    <View style={[screen, waiting ? { backgroundColor: D.bg } : null]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ flexGrow: 1, backgroundColor: tone === 'black' ? D.bg : tone === 'green' ? C.green : C.card }}>
            <TopField fill tone={tone} style={{ gap: 24, paddingBottom: 32, justifyContent: tone === 'white' || waiting || !children ? 'flex-start' : 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
                {onBack ? (
                  <View style={{ marginLeft: -12 }}>
                    <IconButton icon="chevronLeft" variant="bare" onBlack={tone === 'black'} onPress={onBack} accessibilityLabel={backLabel} />
                  </View>
                ) : null}
                {step != null && steps ? <Segments step={step} steps={steps} /> : null}
              </View>
              <FieldTitle tone={tone} size={size} detail={helper}>
                {title}
              </FieldTitle>
            </TopField>
          </View>
          {children ? <Column style={{ paddingTop: waiting ? 0 : 20, paddingBottom: 20, gap: 20 }}>{children}</Column> : null}
        </ScrollView>

        {noActions ? null : (
          <ActionBar>
            {footerLead}
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button label={primaryLabel} onPress={onPrimary} disabled={primaryDisabled} busy={busy} />
            {secondaryLabel && onSecondary ? (
              <LinkButton onPress={onSecondary} accessibilityLabel={secondaryLabel}>
                {secondaryLabel}
              </LinkButton>
            ) : null}
          </ActionBar>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
