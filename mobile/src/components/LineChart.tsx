/* Line chart on react-native-svg: one heavy Black line, square points, the
   latest one a larger Green block (green is now). Width is measured via onLayout so the
   points stay round. No axes: the caller renders labels with Text. On
   first view (once a third of it is on screen) the line draws itself left to right (700ms, ease-out quart)
   and each point appears as the line reaches it. */

import React, { useRef, useState } from 'react';
import Svg, { Line, Polyline, Rect } from 'react-native-svg';
import { View } from 'react-native';

import { C } from '../design';
import { useElapsed, useInView } from './motion';
import { dashOffset, easeOutQuart, pointReach, polylineLength } from '../lib/motionMath';

const DRAW_MS = 700;

type Props = {
  values: number[];
  height?: number;
  color?: string;
  accessibilityLabel?: string;
  /** Mark the last point in Green. Off for an illustrative sample. */
  latest?: boolean;
};

export function LineChart({ values, height = 120, color = C.text, accessibilityLabel, latest = true }: Props) {
  const [width, setWidth] = useState(300);
  // Starts once the real width is known, so the line draws at its true length.
  const [measured, setMeasured] = useState(false);
  const box = useRef<View>(null);
  const seen = useInView(box);
  const elapsed = useElapsed(DRAW_MS, measured && seen);

  if (values.length < 2) {
    return <View style={{ height }} />;
  }

  const padX = 11;
  const padY = 14;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const pts = values.map((v, i) => ({
    x: padX + (i / (values.length - 1)) * innerW,
    y: padY + innerH - ((v - min) / span) * innerH,
  }));

  const line = pts.map((p) => `${p.x},${p.y}`).join(' ');
  const drawn = easeOutQuart(Math.min(1, elapsed / DRAW_MS));
  const length = polylineLength(pts);
  const reach = pointReach(pts);

  return (
    <View
      ref={box}
      onLayout={(e) => {
        setWidth(Math.max(120, e.nativeEvent.layout.width));
        setMeasured(true);
      }}
      style={{ width: '100%', height }}
      accessible={!!accessibilityLabel}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Svg width={width} height={height}>
        <Line x1={0} y1={height - 1} x2={width} y2={height - 1} stroke={C.lineStrong} strokeWidth={2} />
        <Polyline
          points={line}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeLinecap="butt"
          strokeLinejoin="miter"
          {...(drawn < 1 ? { strokeDasharray: `${length} ${length}`, strokeDashoffset: dashOffset(length, drawn) } : null)}
        />
        {pts.map((p, i) => {
          const last = latest && i === pts.length - 1;
          const side = last ? 18 : 8;
          return (
            <Rect
              key={i}
              opacity={drawn >= reach[i] ? 1 : 0}
              x={p.x - side / 2}
              y={p.y - side / 2}
              width={side}
              height={side}
              fill={last ? C.green : color}
              stroke={last ? C.text : undefined}
              strokeWidth={last ? 3 : 0}
            />
          );
        })}
      </Svg>
    </View>
  );
}
