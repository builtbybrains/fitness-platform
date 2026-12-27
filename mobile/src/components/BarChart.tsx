/* Bar chart on react-native-svg: flat Black bars standing on the baseline,
   the current one Green, each with its number on top. On first view the
   bars grow from the baseline one after another (50ms apart, 420ms each,
   ease-out quart), once a third of the chart is on screen.
   `tone="sample"` draws every bar in one grey with no numbers, for an
   illustrative empty state. */

import React, { useRef, useState } from 'react';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { View } from 'react-native';

import { C, FONT } from '../design';
import { useElapsed, useInView } from './motion';
import { staggered, staggerTotal } from '../lib/motionMath';

type Props = {
  values: number[];
  labels: string[];
  height?: number;
  maxValue?: number;
  accessibilityLabel?: string;
  tone?: 'live' | 'sample';
};

const GAP = 4;

export function BarChart({ values, labels, height = 180, maxValue, accessibilityLabel, tone = 'live' }: Props) {
  const [width, setWidth] = useState(300);
  const box = useRef<View>(null);
  const elapsed = useElapsed(staggerTotal(values.length), useInView(box));
  if (values.length === 0) return <View style={{ height }} />;

  const live = tone === 'live';
  const max = Math.max(maxValue ?? 0, ...values, 1);
  const padB = 28;
  const padT = live ? 24 : 0;
  const innerH = height - padB - padT;
  const barW = (width - GAP * (values.length - 1)) / values.length;

  return (
    <View
      ref={box}
      onLayout={(e) => setWidth(Math.max(120, e.nativeEvent.layout.width))}
      style={{ width: '100%', height }}
      accessible={!!accessibilityLabel}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Svg width={width} height={height}>
        {values.map((v, i) => {
          const h = Math.max((v / max) * innerH * staggered(elapsed, i), 3);
          const x = (barW + GAP) * i;
          const y = padT + innerH - h;
          const isLast = i === values.length - 1;
          return (
            <React.Fragment key={i}>
              <Rect x={x} y={y} width={barW} height={h} fill={live ? (isLast ? C.green : C.text) : C.pressed} />
              {live ? (
                <SvgText x={x + barW / 2} y={y - 7} fontSize={15} fontFamily={FONT.bodyBold} fill={C.text} textAnchor="middle">
                  {v}
                </SvgText>
              ) : null}
              <SvgText x={x + barW / 2} y={height - 7} fontSize={14} fontFamily={live && isLast ? FONT.bodyBold : FONT.bodyMedium} fill={live && isLast ? C.text : C.muted} textAnchor="middle">
                {labels[i] ?? ''}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}
