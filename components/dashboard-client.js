"use client";

import { useEffect, useState } from "react";
import Chart from "./chart";
import { buildModel, dataSet, formatNumber, palette } from "../lib/ballistics";

export default function DashboardClient() {
  const [riserHeight, setRiserHeight] = useState(2.26);
  const [mean, setMean] = useState(15);
  const [std, setStd] = useState(10);
  const [activeChart, setActiveChart] = useState(null);

  const model = buildModel(riserHeight, mean, std);

  useEffect(() => {
    if (!activeChart) {
      document.body.style.overflow = "";
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setActiveChart(null);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeChart]);

  const pdfData = model.grid
    .filter((distance) => distance <= 80)
    .map((distance, index) => [distance, model.weights[index]]);
  const maxPdf = Math.max(...pdfData.map((point) => point[1])) * 1.08;
  const varianceSeries = model.metrics.map((metric) => [metric.zero, metric.weightedVariance]);
  const absSeries = model.metrics.map((metric) => [metric.zero, metric.meanAbsOffset]);
  const maxVariance = Math.max(...varianceSeries.map((point) => point[1]));
  const maxAbs = Math.max(...absSeries.map((point) => point[1]));
  const maxWeight = Math.max(...model.weights);

  const densityArea = model.targetDistances
    .filter((distance) => distance <= 80)
    .map((distance) => {
      const gridIndex = distance * 2;
      const scaled = (model.weights[gridIndex] / maxWeight) * 16 - 2.5;
      return [distance, scaled];
    });

  const trajectorySeries = model.sampleZeroes.map((zero, index) => ({
    data: model.targetDistances
      .filter((distance) => distance <= 80)
      .map((distance) => [distance, model.riserData.zeroes[String(zero)][distance]]),
    color: [palette.cyan, palette.gold, palette.coral, palette.teal, palette.purple][index % 5],
    dash: index % 2 === 0 ? undefined : "5 4"
  }));

  const center = model.bestByAbs.zero;
  const zoomMetrics = model.metrics.filter(
    (metric) => metric.zero >= Math.max(center - 12, 1) && metric.zero <= Math.min(center + 20, 100)
  );
  const zoomVariance = zoomMetrics.map((metric) => [metric.zero, metric.weightedVariance]);
  const zoomAbs = zoomMetrics.map((metric) => [metric.zero, metric.meanAbsOffset]);
  const zoomMinX = zoomMetrics[0].zero;
  const zoomMaxX = zoomMetrics[zoomMetrics.length - 1].zero;
  const zoomVarMin = Math.min(...zoomVariance.map((point) => point[1]));
  const zoomVarMax = Math.max(...zoomVariance.map((point) => point[1]));
  const zoomAbsMin = Math.min(...zoomAbs.map((point) => point[1]));
  const zoomAbsMax = Math.max(...zoomAbs.map((point) => point[1]));

  return (
    <main className="dashboard-layout">
      <aside className="control-column">
        <section className="control-card hero-control">
          <div className="section-label">Inputs</div>
          <h1>Zero Console</h1>
          <p>
            Set riser height and engagement spread, then compare the objective
            curves to find the most forgiving zero.
          </p>
        </section>

        <section className="control-card">
          <div className="section-label">Riser Height</div>
          <div className="segmented">
            {dataSet.riserHeights.map((height) => (
              <button
                key={height}
                className={`segment-button${height === riserHeight ? " active" : ""}`}
                type="button"
                onClick={() => setRiserHeight(height)}
              >
                {height.toFixed(2)} in
              </button>
            ))}
          </div>
        </section>

        <section className="control-card">
          <div className="section-label">Gamma Mean</div>
          <label className="slider-header" htmlFor="mean-slider">
            <span>Expected engagement distance</span>
            <strong>{mean} yd</strong>
          </label>
          <input
            id="mean-slider"
            type="range"
            min="5"
            max="80"
            step="1"
            value={mean}
            onChange={(event) => setMean(Number(event.target.value))}
          />
          <p className="control-note">
            Higher mean shifts probability mass rightward and usually pushes the
            recommended zero farther out.
          </p>
        </section>

        <section className="control-card">
          <div className="section-label">Gamma Std</div>
          <label className="slider-header" htmlFor="std-slider">
            <span>Spread of engagement distances</span>
            <strong>{std} yd</strong>
          </label>
          <input
            id="std-slider"
            type="range"
            min="4"
            max="40"
            step="1"
            value={std}
            onChange={(event) => setStd(Number(event.target.value))}
          />
          <div className="derived-grid">
            <div>
              <span>Variance</span>
              <strong>{formatNumber(model.variance, 0)} yd²</strong>
            </div>
            <div>
              <span>σ</span>
              <strong>{formatNumber(model.sigma, 1)} yd</strong>
            </div>
            <div>
              <span>Gamma α / β</span>
              <strong>
                {formatNumber(model.alpha, 2)} / {formatNumber(model.beta, 2)}
              </strong>
            </div>
          </div>
        </section>

      </aside>

      <section className="chart-column">
        <div className="chart-header">
          <section className="control-card summary-card chart-summary-card">
            <div className="section-label">Recommended Zero</div>
            <div className="summary-kicker">{formatNumber(riserHeight, 2)} in riser</div>
            <div className="summary-main">
              <strong>{model.bestByAbs.zero} yd</strong>
              <span>Lowest expected miss under the current range model</span>
            </div>
            <div className="summary-stats">
              <div>
                <span>Mean |Offset|</span>
                <strong>{formatNumber(model.bestByAbs.meanAbsOffset, 2)} in</strong>
              </div>
              <div>
                <span>Mean Offset</span>
                <strong>{formatNumber(model.bestByAbs.meanOffset, 2)} in</strong>
              </div>
              <div>
                <span>Consistency Zero</span>
                <strong>{model.bestByVariance.zero} yd</strong>
              </div>
              <div>
                <span>Min Variance</span>
                <strong>{formatNumber(model.bestByVariance.weightedVariance, 2)} in²</strong>
              </div>
            </div>
          </section>
        </div>

        <div className="chart-grid">
          <ChartCard
            title="Engagement Density"
            chartTitle="Gamma Distance PDF"
            onExpand={() => setActiveChart("density")}
          >
            <Chart
              title="Gamma Distance PDF"
              xDomain={[0, 80]}
              yDomainLeft={[0, maxPdf]}
              xTicks={buildTicks(0, 80, 20, "yd")}
              yTicksLeft={buildNumericTicks(0, maxPdf, 5)}
              xLabel="Target Distance (yd)"
              yLabelLeft="Density"
              areas={[{ data: pdfData, fill: palette.cyan, opacity: 0.22 }]}
              series={[{ data: pdfData, color: palette.cyan }]}
              markers={[
                { x: mean, color: palette.rose, label: `μ=${mean} yd` },
                {
                  x: Math.max(mean - model.sigma, 0),
                  color: "rgba(255,255,255,0.4)",
                  dash: "3 5",
                  label: `μ-σ=${Math.max(mean - model.sigma, 0).toFixed(1)}`
                },
                {
                  x: Math.min(mean + model.sigma, 80),
                  color: "rgba(255,255,255,0.4)",
                  dash: "3 5",
                  label: `μ+σ=${Math.min(mean + model.sigma, 80).toFixed(1)}`
                }
              ]}
              legend={[
                { color: palette.cyan, label: "Gamma density" },
                { color: palette.rose, label: "Mean distance", dash: "4 5" }
              ]}
            />
          </ChartCard>

          <ChartCard
            title="Objective Curves vs Zero"
            chartTitle="Objectives vs Zero"
            onExpand={() => setActiveChart("objectives")}
          >
            <Chart
              title="Objectives vs Zero"
              xDomain={[1, 100]}
              yDomainLeft={[0, maxVariance * 1.05]}
              yDomainRight={[0, maxAbs * 1.08]}
              xTicks={buildTicks(0, 100, 20, "yd")}
              yTicksLeft={buildNumericTicks(0, maxVariance * 1.05, 5)}
              yTicksRight={buildNumericTicks(0, maxAbs * 1.08, 5)}
              xLabel="Zero Distance (yd)"
              yLabelLeft="Weighted Variance (in²)"
              yLabelRight="Mean |Offset| (in)"
              series={[
                { data: varianceSeries, color: palette.purple, axis: "left" },
                { data: absSeries, color: palette.teal, axis: "right", dash: "5 4" }
              ]}
              markers={[
                {
                  x: model.bestByVariance.zero,
                  color: palette.gold,
                  label: `Var min ${model.bestByVariance.zero} yd`
                },
                {
                  x: model.bestByAbs.zero,
                  color: palette.teal,
                  label: `Abs min ${model.bestByAbs.zero} yd`
                }
              ]}
              legend={[
                { color: palette.purple, label: "Weighted variance" },
                { color: palette.teal, label: "Mean |offset|", dash: "5 4" }
              ]}
            />
          </ChartCard>

          <ChartCard
            title="Trajectory Stack with Density Overlay"
            chartTitle="Offset Trajectories"
            onExpand={() => setActiveChart("trajectory")}
          >
            <Chart
              title="Offset Trajectories"
              xDomain={[0, 80]}
              yDomainLeft={[-3, 16]}
              xTicks={buildTicks(0, 80, 20, "yd")}
              yTicksLeft={buildNumericTicks(-2, 16, 6)}
              xLabel="Target Distance (yd)"
              yLabelLeft="Offset (in)"
              areas={[{ data: densityArea, fill: "rgba(255,255,255,0.14)", opacity: 0.55 }]}
              series={trajectorySeries}
              legend={trajectorySeries.map((entry, index) => ({
                color: entry.color,
                label: `${model.sampleZeroes[index]} yd zero`,
                dash: entry.dash
              }))}
            />
          </ChartCard>

          <ChartCard
            title="Minima Window"
            chartTitle="Zoomed Minima Region"
            onExpand={() => setActiveChart("minima")}
          >
            <Chart
              title="Zoomed Minima Region"
              xDomain={[zoomMinX, zoomMaxX]}
              yDomainLeft={[Math.max(zoomVarMin * 0.85, 0), zoomVarMax * 1.1]}
              yDomainRight={[Math.max(zoomAbsMin * 0.92, 0), zoomAbsMax * 1.05]}
              xTicks={buildTicks(zoomMinX, zoomMaxX, Math.max(Math.round((zoomMaxX - zoomMinX) / 4), 1), "yd")}
              yTicksLeft={buildNumericTicks(Math.max(zoomVarMin * 0.85, 0), zoomVarMax * 1.1, 5)}
              yTicksRight={buildNumericTicks(Math.max(zoomAbsMin * 0.92, 0), zoomAbsMax * 1.05, 5)}
              xLabel="Zero Distance (yd)"
              yLabelLeft="Weighted Variance (in²)"
              yLabelRight="Mean |Offset| (in)"
              series={[
                { data: zoomVariance, color: palette.purple, axis: "left" },
                { data: zoomAbs, color: palette.teal, axis: "right", dash: "5 4" }
              ]}
              markers={[
                {
                  x: model.bestByAbs.zero,
                  color: palette.teal,
                  label: `Best abs ${model.bestByAbs.zero} yd`
                },
                {
                  x: model.bestByVariance.zero,
                  color: palette.gold,
                  label: `Best var ${model.bestByVariance.zero} yd`
                }
              ]}
              annotations={[
                {
                  point: [model.bestByAbs.zero, model.bestByAbs.meanAbsOffset],
                  axis: "right",
                  color: palette.teal,
                  label: `${model.bestByAbs.zero} yd / ${formatNumber(model.bestByAbs.meanAbsOffset, 2)} in`
                },
                {
                  point: [model.bestByVariance.zero, model.bestByVariance.weightedVariance],
                  axis: "left",
                  color: palette.gold,
                  label: `${model.bestByVariance.zero} yd / ${formatNumber(model.bestByVariance.weightedVariance, 2)} in²`
                }
              ]}
              legend={[
                { color: palette.purple, label: "Weighted variance" },
                { color: palette.teal, label: "Mean |offset|", dash: "5 4" }
              ]}
            />
          </ChartCard>
        </div>
      </section>

      {activeChart ? (
        <div
          className="chart-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded chart"
          onClick={() => setActiveChart(null)}
        >
          <div className="chart-modal-shell" onClick={(event) => event.stopPropagation()}>
            <button
              className="chart-modal-close"
              type="button"
              aria-label="Close expanded chart"
              onClick={() => setActiveChart(null)}
            >
              Close
            </button>
            <div className="chart-grid chart-grid-expanded">
              <ChartCard
                title="Engagement Density"
                chartTitle="Gamma Distance PDF"
                isExpanded={activeChart === "density"}
                onExpand={() => setActiveChart("density")}
              >
                <Chart
                  title="Gamma Distance PDF"
                  xDomain={[0, 80]}
                  yDomainLeft={[0, maxPdf]}
                  xTicks={buildTicks(0, 80, 20, "yd")}
                  yTicksLeft={buildNumericTicks(0, maxPdf, 5)}
                  xLabel="Target Distance (yd)"
                  yLabelLeft="Density"
                  areas={[{ data: pdfData, fill: palette.cyan, opacity: 0.22 }]}
                  series={[{ data: pdfData, color: palette.cyan }]}
                  markers={[
                    { x: mean, color: palette.rose, label: `μ=${mean} yd` },
                    {
                      x: Math.max(mean - model.sigma, 0),
                      color: "rgba(255,255,255,0.4)",
                      dash: "3 5",
                      label: `μ-σ=${Math.max(mean - model.sigma, 0).toFixed(1)}`
                    },
                    {
                      x: Math.min(mean + model.sigma, 80),
                      color: "rgba(255,255,255,0.4)",
                      dash: "3 5",
                      label: `μ+σ=${Math.min(mean + model.sigma, 80).toFixed(1)}`
                    }
                  ]}
                  legend={[
                    { color: palette.cyan, label: "Gamma density" },
                    { color: palette.rose, label: "Mean distance", dash: "4 5" }
                  ]}
                />
              </ChartCard>

              <ChartCard
                title="Objective Curves vs Zero"
                chartTitle="Objectives vs Zero"
                isExpanded={activeChart === "objectives"}
                onExpand={() => setActiveChart("objectives")}
              >
                <Chart
                  title="Objectives vs Zero"
                  xDomain={[1, 100]}
                  yDomainLeft={[0, maxVariance * 1.05]}
                  yDomainRight={[0, maxAbs * 1.08]}
                  xTicks={buildTicks(0, 100, 20, "yd")}
                  yTicksLeft={buildNumericTicks(0, maxVariance * 1.05, 5)}
                  yTicksRight={buildNumericTicks(0, maxAbs * 1.08, 5)}
                  xLabel="Zero Distance (yd)"
                  yLabelLeft="Weighted Variance (in²)"
                  yLabelRight="Mean |Offset| (in)"
                  series={[
                    { data: varianceSeries, color: palette.purple, axis: "left" },
                    { data: absSeries, color: palette.teal, axis: "right", dash: "5 4" }
                  ]}
                  markers={[
                    {
                      x: model.bestByVariance.zero,
                      color: palette.gold,
                      label: `Var min ${model.bestByVariance.zero} yd`
                    },
                    {
                      x: model.bestByAbs.zero,
                      color: palette.teal,
                      label: `Abs min ${model.bestByAbs.zero} yd`
                    }
                  ]}
                  legend={[
                    { color: palette.purple, label: "Weighted variance" },
                    { color: palette.teal, label: "Mean |offset|", dash: "5 4" }
                  ]}
                />
              </ChartCard>

              <ChartCard
                title="Trajectory Stack with Density Overlay"
                chartTitle="Offset Trajectories"
                isExpanded={activeChart === "trajectory"}
                onExpand={() => setActiveChart("trajectory")}
              >
                <Chart
                  title="Offset Trajectories"
                  xDomain={[0, 80]}
                  yDomainLeft={[-3, 16]}
                  xTicks={buildTicks(0, 80, 20, "yd")}
                  yTicksLeft={buildNumericTicks(-2, 16, 6)}
                  xLabel="Target Distance (yd)"
                  yLabelLeft="Offset (in)"
                  areas={[{ data: densityArea, fill: "rgba(255,255,255,0.14)", opacity: 0.55 }]}
                  series={trajectorySeries}
                  legend={trajectorySeries.map((entry, index) => ({
                    color: entry.color,
                    label: `${model.sampleZeroes[index]} yd zero`,
                    dash: entry.dash
                  }))}
                />
              </ChartCard>

              <ChartCard
                title="Minima Window"
                chartTitle="Zoomed Minima Region"
                isExpanded={activeChart === "minima"}
                onExpand={() => setActiveChart("minima")}
              >
                <Chart
                  title="Zoomed Minima Region"
                  xDomain={[zoomMinX, zoomMaxX]}
                  yDomainLeft={[Math.max(zoomVarMin * 0.85, 0), zoomVarMax * 1.1]}
                  yDomainRight={[Math.max(zoomAbsMin * 0.92, 0), zoomAbsMax * 1.05]}
                  xTicks={buildTicks(zoomMinX, zoomMaxX, Math.max(Math.round((zoomMaxX - zoomMinX) / 4), 1), "yd")}
                  yTicksLeft={buildNumericTicks(Math.max(zoomVarMin * 0.85, 0), zoomVarMax * 1.1, 5)}
                  yTicksRight={buildNumericTicks(Math.max(zoomAbsMin * 0.92, 0), zoomAbsMax * 1.05, 5)}
                  xLabel="Zero Distance (yd)"
                  yLabelLeft="Weighted Variance (in²)"
                  yLabelRight="Mean |Offset| (in)"
                  series={[
                    { data: zoomVariance, color: palette.purple, axis: "left" },
                    { data: zoomAbs, color: palette.teal, axis: "right", dash: "5 4" }
                  ]}
                  markers={[
                    {
                      x: model.bestByAbs.zero,
                      color: palette.teal,
                      label: `Best abs ${model.bestByAbs.zero} yd`
                    },
                    {
                      x: model.bestByVariance.zero,
                      color: palette.gold,
                      label: `Best var ${model.bestByVariance.zero} yd`
                    }
                  ]}
                  annotations={[
                    {
                      point: [model.bestByAbs.zero, model.bestByAbs.meanAbsOffset],
                      axis: "right",
                      color: palette.teal,
                      label: `${model.bestByAbs.zero} yd / ${formatNumber(model.bestByAbs.meanAbsOffset, 2)} in`
                    },
                    {
                      point: [model.bestByVariance.zero, model.bestByVariance.weightedVariance],
                      axis: "left",
                      color: palette.gold,
                      label: `${model.bestByVariance.zero} yd / ${formatNumber(model.bestByVariance.weightedVariance, 2)} in²`
                    }
                  ]}
                  legend={[
                    { color: palette.purple, label: "Weighted variance" },
                    { color: palette.teal, label: "Mean |offset|", dash: "5 4" }
                  ]}
                />
              </ChartCard>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function ChartCard({ title, chartTitle, children, isExpanded = false, onExpand }) {
  return (
    <article className={`chart-card${isExpanded ? " chart-card-expanded" : ""}`}>
      <div className="chart-card-header">
        <div className="chart-card-title">{title}</div>
        <button className="chart-expand-button" type="button" onClick={onExpand}>
          {isExpanded ? "Viewing" : "Expand"}
        </button>
      </div>
      <button
        className={`chart-frame chart-frame-button${isExpanded ? " expanded" : ""}`}
        type="button"
        aria-label={`Expand ${chartTitle}`}
        onClick={onExpand}
      >
        {children}
      </button>
    </article>
  );
}

function buildTicks(start, end, step, suffix = "") {
  const ticks = [];
  for (let value = start; value <= end + 1e-9; value += step) {
    ticks.push({
      value,
      label: suffix ? `${Math.round(value)}${suffix}` : String(Math.round(value))
    });
  }
  return ticks;
}

function buildNumericTicks(start, end, count) {
  const ticks = [];
  const step = (end - start) / count;
  for (let index = 0; index <= count; index += 1) {
    const value = start + step * index;
    ticks.push({
      value,
      label: value >= 10 ? formatNumber(value, 1) : formatNumber(value, 2)
    });
  }
  return ticks;
}
