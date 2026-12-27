/* Labelled text input: White fill, a visible 2px border, 56px tall. The
   label sits above; the placeholder is only ever a hint. `big` is for the
   one answer a questionnaire screen asks for: 76px tall, display type. */

import React, { useState } from 'react';
import { Platform, Text, TextInput, TextInputProps, View } from 'react-native';

import { C, FONT, R } from '../design';

type Props = TextInputProps & { ref?: React.Ref<TextInput>; label?: string; hint?: string; error?: boolean; big?: boolean };

export function Field({ label, hint, error, big, style, onFocus, onBlur, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: C.text }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={C.faint}
        accessibilityLabel={rest.accessibilityLabel ?? label}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          {
            minHeight: big ? 76 : 56,
            color: C.text,
            backgroundColor: C.card,
            borderWidth: 2,
            borderColor: error ? C.danger : focused ? C.text : C.inputBorder,
            borderRadius: R.input,
            paddingHorizontal: big ? 16 : 14,
            paddingVertical: 12,
            fontSize: big ? 28 : 16,
            // A hint stays light, so it never reads as an answer.
            fontFamily: big && rest.value ? FONT.display : FONT.body,
            ...(big ? { letterSpacing: -0.8 } : null),
          },
          // Focus shows as a 2px black border; drop the browser's second outline.
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
          style,
        ]}
        {...rest}
      />
      {hint ? <Text style={{ fontFamily: FONT.body, fontSize: 15, lineHeight: 21, color: C.muted }}>{hint}</Text> : null}
    </View>
  );
}
