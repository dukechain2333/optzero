const palette = {
  text: "#ebf5e0",
  muted: "rgba(235, 245, 224, 0.56)",
  grid: "rgba(235, 245, 224, 0.1)"
};

export default function Chart({
  title,
  xDomain,
  yDomainLeft,
  yDomainRight,
  xTicks,
  yTicksLeft,
  yTicksRight,
  xLabel,
  yLabelLeft,
  yLabelRight,
  series,
  areas,
  markers,
  annotations,
  legend
}) {
  const width = 640;
  const height = 320;
  const margin = { top: 20, right: 64, bottom: 40, left: 56 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const xToPx = scale(xDomain[0], xDomain[1], 0, plotWidth);
  const yLeftToPx = scale(yDomainLeft[0], yDomainLeft[1], plotHeight, 0);
  const rightDomain = yDomainRight || yDomainLeft;
  const yRightToPx = scale(rightDomain[0], rightDomain[1], plotHeight, 0);

  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {Array.from({ length: 6 }).map((_, index) => {
          const x = (plotWidth / 5) * index;
          return (
            <line
              key={`vx-${index}`}
              x1={x}
              x2={x}
              y1={0}
              y2={plotHeight}
              stroke={palette.grid}
            />
          );
        })}
        {Array.from({ length: 6 }).map((_, index) => {
          const y = (plotHeight / 5) * index;
          return (
            <line
              key={`hy-${index}`}
              x1={0}
              x2={plotWidth}
              y1={y}
              y2={y}
              stroke={palette.grid}
            />
          );
        })}

        <line x1={0} y1={0} x2={0} y2={plotHeight} stroke="rgba(235,245,224,0.32)" />
        <line
          x1={0}
          y1={plotHeight}
          x2={plotWidth}
          y2={plotHeight}
          stroke="rgba(235,245,224,0.32)"
        />

        {areas?.map((area, index) => (
          <path
            key={`area-${index}`}
            d={buildAreaPath(
              area.data,
              xToPx,
              area.axis === "right" ? yRightToPx : yLeftToPx,
              plotHeight
            )}
            fill={area.fill}
            opacity={area.opacity ?? 0.24}
          />
        ))}

        {series.map((entry, index) => (
          <path
            key={`series-${index}`}
            d={buildLinePath(
              entry.data,
              xToPx,
              entry.axis === "right" ? yRightToPx : yLeftToPx
            )}
            fill="none"
            stroke={entry.color}
            strokeWidth={entry.strokeWidth ?? 2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={entry.dash}
          />
        ))}

        {markers?.map((marker, index) => (
          <g key={`marker-${index}`}>
            <line
              x1={xToPx(marker.x)}
              x2={xToPx(marker.x)}
              y1={0}
              y2={plotHeight}
              stroke={marker.color}
              strokeWidth={2}
              strokeDasharray={marker.dash ?? "4 5"}
            />
            <text
              x={Math.min(xToPx(marker.x) + 6, plotWidth - 4)}
              y={16 + (marker.offsetY ?? 0)}
              fill={marker.color}
              fontSize="11"
            >
              {marker.label}
            </text>
          </g>
        ))}

        {annotations?.map((annotation, index) => {
          const x = xToPx(annotation.point[0]);
          const y = (annotation.axis === "right" ? yRightToPx : yLeftToPx)(
            annotation.point[1]
          );

          return (
            <g key={`annotation-${index}`}>
              <circle cx={x} cy={y} r="3.5" fill={annotation.color} />
              <text
                x={Math.min(x + 8, plotWidth - 4)}
                y={Math.max(y - 10, 12)}
                fill={annotation.color}
                fontSize="11"
              >
                {annotation.label}
              </text>
            </g>
          );
        })}

        {xTicks.map((tick) => (
          <text
            key={`xt-${tick.value}`}
            x={xToPx(tick.value)}
            y={plotHeight + 18}
            textAnchor="middle"
            fill={palette.muted}
            fontSize="11"
          >
            {tick.label}
          </text>
        ))}
        <text
          x={plotWidth / 2}
          y={plotHeight + 34}
          textAnchor="middle"
          fill={palette.muted}
          fontSize="11"
        >
          {xLabel}
        </text>

        {yTicksLeft.map((tick) => (
          <text
            key={`yl-${tick.value}`}
            x={-8}
            y={yLeftToPx(tick.value) + 4}
            textAnchor="end"
            fill={palette.muted}
            fontSize="11"
          >
            {tick.label}
          </text>
        ))}
        <text
          x={-42}
          y={120}
          fill={palette.muted}
          fontSize="11"
          transform="rotate(-90 -42 120)"
        >
          {yLabelLeft}
        </text>

        {yTicksRight?.map((tick) => (
          <text
            key={`yr-${tick.value}`}
            x={plotWidth + 8}
            y={yRightToPx(tick.value) + 4}
            textAnchor="start"
            fill={palette.muted}
            fontSize="11"
          >
            {tick.label}
          </text>
        ))}
        {yLabelRight ? (
          <text
            x={plotWidth + 42}
            y={120}
            fill={palette.muted}
            fontSize="11"
            transform={`rotate(-90 ${plotWidth + 42} 120)`}
          >
            {yLabelRight}
          </text>
        ) : null}
      </g>

      {legend ? (
        <g transform={`translate(${width - 178}, 20)`}>
          {legend.map((item, index) => (
            <g key={`legend-${index}`} transform={`translate(0, ${index * 18})`}>
              <line
                x1={0}
                x2={18}
                y1={0}
                y2={0}
                stroke={item.color}
                strokeWidth={2.5}
                strokeDasharray={item.dash}
              />
              <text x={24} y={4} fill={palette.text} fontSize="11">
                {item.label}
              </text>
            </g>
          ))}
        </g>
      ) : null}
    </svg>
  );
}

function buildLinePath(data, xMap, yMap) {
  return data
    .map((point, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command} ${xMap(point[0]).toFixed(2)} ${yMap(point[1]).toFixed(2)}`;
    })
    .join(" ");
}

function buildAreaPath(data, xMap, yMap, baseline) {
  if (!data.length) {
    return "";
  }
  const start = `${xMap(data[0][0]).toFixed(2)} ${baseline.toFixed(2)}`;
  const line = data
    .map((point) => `L ${xMap(point[0]).toFixed(2)} ${yMap(point[1]).toFixed(2)}`)
    .join(" ");
  const end = `${xMap(data[data.length - 1][0]).toFixed(2)} ${baseline.toFixed(2)}`;
  return `M ${start} ${line} L ${end} Z`;
}

function scale(domainStart, domainEnd, rangeStart, rangeEnd) {
  const domainSpan = domainEnd - domainStart || 1;
  const rangeSpan = rangeEnd - rangeStart;
  return (value) => rangeStart + ((value - domainStart) / domainSpan) * rangeSpan;
}
