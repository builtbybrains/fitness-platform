/* Frame for screens opened from Profile: a White field under the status bar
   with the back control and the screen's name very large, the content on
   Stone, and an optional White action bar pinned at the bottom. Plus the
   shared loading, empty and error states and the list rows used across
   these screens. */

import React from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { C, FONT, R, screen, T } from '../../design';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Column, FieldTitle, TopField } from '../TopField';

export function goBack(fallback = '/(tabs)/profile') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

export function SubScreen({
  title,
  subtitle,
  children,
  footer,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const inset = useSafeAreaInsets();
  return (
    <View style={screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: footer ? 32 : 40 + inset.bottom }}>
          <TopField tone="white" onBack={onBack ?? (() => goBack())} right={right} style={{ gap: 20 }}>
            <FieldTitle tone="white" detail={subtitle} size={title.length > 16 ? 40 : 52}>
              {title}
            </FieldTitle>
          </TopField>
          <Column style={{ paddingTop: 28, gap: 32 }}>{children}</Column>
        </ScrollView>
        {footer ? <ActionBar>{footer}</ActionBar> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** The White bar in the thumb zone that holds a screen's main action. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.card, paddingBottom: Math.max(inset.bottom, 12), paddingTop: 12 }}>
      <Column style={{ gap: 8 }}>{children}</Column>
    </View>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <View style={{ paddingVertical: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLabel={label} accessibilityLiveRegion="polite">
      <ActivityIndicator color={C.text} />
      <Text style={T.body}>{label}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying?: boolean }) {
  return (
    <View style={{ gap: 20 }} accessibilityLiveRegion="polite">
      <Text style={T.h3}>{message}</Text>
      <Button label={retrying ? 'Trying again' : 'Try again'} icon="refresh" onPress={onRetry} busy={retrying} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={{ gap: 20, alignItems: 'flex-start' }}>
      <View style={{ gap: 10 }}>
        <Text style={T.h1}>{title}</Text>
        <Text style={T.body}>{body}</Text>
      </View>
      {action}
    </View>
  );
}

/** A list row: a title, a line under it, and a value, a tag or a chevron. */
export function Row({
  title,
  detail,
  value,
  onPress,
  badge,
  accessibilityLabel,
  flat,
}: {
  title: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  badge?: string;
  accessibilityLabel?: string;
  /** The row lies on the ground itself: no side padding. */
  flat?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, value, detail, badge].filter(Boolean).join('. ')}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 64,
        paddingVertical: 14,
        paddingHorizontal: flat ? 0 : 18,
        backgroundColor: pressed ? C.pressed : 'transparent',
      })}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={T.h3}>{title}</Text>
        {detail ? <Text style={T.meta}>{detail}</Text> : null}
      </View>
      {badge ? <Tag>{badge}</Tag> : null}
      {value ? <Text style={[T.body, { maxWidth: '50%', textAlign: 'right' }]}>{value}</Text> : null}
      {onPress ? <Icon name="chevronRight" size={20} color={C.text} /> : null}
    </Pressable>
  );
}

/** A small Green block with one word: something waits here now. */
export function Tag({ children }: { children: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, backgroundColor: C.green }}>
      <Text style={[T.small, { fontFamily: FONT.bodyBold, color: C.onGreen }]}>{children}</Text>
    </View>
  );
}

/** Rows in one list: on a White panel, or `flat` on the ground itself. */
export function RowGroup({ title, children, flat }: { title?: string; children: React.ReactNode; flat?: boolean }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={{ gap: flat ? 6 : 14 }}>
      {title ? (
        <Text accessibilityRole="header" style={T.h2}>
          {title}
        </Text>
      ) : null}
      <View style={flat ? null : { borderRadius: R.card, overflow: 'hidden', backgroundColor: C.card }}>
        {items.map((child, i) => (
          <View key={i} style={i ? { borderTopWidth: 1, borderTopColor: flat ? C.lineStrong : C.line } : undefined}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}
