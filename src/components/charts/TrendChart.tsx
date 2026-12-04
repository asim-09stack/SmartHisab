import { View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';
import { colors } from '@/theme';

export interface TrendSeries {
  color: string;
  values: number[];
}

interface Props {
  series: TrendSeries[];
  height?: number;
  width?: number;
}

/** Minimal multi-series line chart (no axis labels — kept intentionally clean). */
export function TrendChart({ series, height = 140, width = 300 }: Props) {
  const padding = 8;
  const allValues = series.flatMap((s) => s.values);
  const max = Math.max(1, ...allValues);
  const count = Math.max(1, ...series.map((s) => s.values.length));

  const toPoints = (values: number[]): string => {
    if (values.length === 0) return '';
    const stepX = count > 1 ? (width - padding * 2) / (count - 1) : 0;
    return values
      .map((v, i) => {
        const x = padding + i * stepX;
        const y = height - padding - (v / max) * (height - padding * 2);
        return `${x},${y}`;
      })
      .join(' ');
  };

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Line
          x1={padding}
          y1={height - padding}
          x2={width - padding}
          y2={height - padding}
          stroke={colors.border}
          strokeWidth={1}
        />
        {series.map((s, index) => (
          <Polyline
            key={index}
            points={toPoints(s.values)}
            fill="none"
            stroke={s.color}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
      </Svg>
    </View>
  );
}
