/* Labelled text input: White fill, a visible border, 52px tall. The label
   sits above; the placeholder is only ever a hint. */

import React, { useState } from 'react';
import { Platform, Text, TextInput, TextInputProps, View } from 'react-native';

import { C, FONT, R } from '../design';

type Props = TextInputProps & { label?: string; hint?: string; error?: boolean };

export function Field({ label, hint, error, style, onFocus, onBlur, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text style={{ fontFamily: FONT.bodyMedium, fontSize: 15, color: C.text }}>{label}</Text> : null}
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
            minHeight: 52,
            color: C.text,
            backgroundColor: C.card,
            borderWidth: focused || error ? 2 : 1,
            borderColor: error ? C.danger : focused ? C.text : C.inputBorder,
            borderRadius: R.input,
            paddingHorizontal: focused || error ? 13 : 14,
            paddingVertical: 12,
            fontSize: 16,
            fontFamily: FONT.body,
          },
          // Focus shows as a 2px black border; drop the browser's second outline.
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
          style,
        ]}
        {...rest}
      />
      {hint ? <Text style={{ fontFamily: FONT.body, fontSize: 14, lineHeight: 20, color: C.muted }}>{hint}</Text> : null}
    </View>
  );
}
