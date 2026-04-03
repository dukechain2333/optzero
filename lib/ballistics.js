import dataSet from "./ballistics-data";

export const palette = {
  teal: "#7db090",
  cyan: "#ebf5e0",
  gold: "#bd945c",
  coral: "#c5524c",
  purple: "#9aa583",
  rose: "#d7e4c8"
};

export function buildModel(riserHeight, mean, std) {
  const riserKey = String(riserHeight);
  const riserData = dataSet.byRiser[riserKey];
  const targetDistances = riserData.targetDistances;
  const sigma = std;
  const variance = sigma * sigma;
  const alpha = Math.max((mean * mean) / variance, 0.05);
  const beta = Math.max(variance / mean, 0.05);
  const grid = buildGrid(0, 150, 0.5);
  const weightsRaw = grid.map((distance) => gammaPdf(distance, alpha, beta));
  const weightSum = sum(weightsRaw);
  const weights = weightsRaw.map((value) => value / weightSum);

  const metrics = [];
  for (let zero = 1; zero <= 100; zero += 1) {
    const curve = riserData.zeroes[String(zero)];
    const offsets = grid.map((distance) => interpolateOffset(curve, distance));
    const meanOffset = weightedMean(offsets, weights);
    const meanAbsOffset = weightedMean(offsets.map((value) => Math.abs(value)), weights);
    const weightedVariance = weightedMean(
      offsets.map((value) => (value - meanOffset) ** 2),
      weights
    );
    metrics.push({
      zero,
      meanOffset,
      meanAbsOffset,
      weightedVariance,
      standardDeviation: Math.sqrt(weightedVariance)
    });
  }

  const bestByAbs = metrics.reduce((best, current) =>
    current.meanAbsOffset < best.meanAbsOffset ? current : best
  );
  const bestByVariance = metrics.reduce((best, current) =>
    current.weightedVariance < best.weightedVariance ? current : best
  );

  return {
    riserHeight: Number(riserHeight),
    mean,
    std,
    variance,
    sigma,
    alpha,
    beta,
    grid,
    weights,
    metrics,
    bestByAbs,
    bestByVariance,
    targetDistances,
    riserData,
    sampleZeroes: pickSampleZeroes(bestByAbs.zero, bestByVariance.zero)
  };
}

function buildGrid(start, end, step) {
  const grid = [];
  for (let value = start; value <= end + 1e-9; value += step) {
    grid.push(Number(value.toFixed(4)));
  }
  return grid;
}

function weightedMean(values, weights) {
  let total = 0;
  for (let index = 0; index < values.length; index += 1) {
    total += values[index] * weights[index];
  }
  return total;
}

function interpolateOffset(curve, distance) {
  const lower = Math.floor(distance);
  const upper = Math.min(Math.ceil(distance), curve.length - 1);
  if (lower === upper) {
    return curve[lower];
  }
  const t = distance - lower;
  return curve[lower] * (1 - t) + curve[upper] * t;
}

function gammaPdf(x, alpha, beta) {
  if (x <= 0) {
    return 0;
  }
  return Math.exp(
    (alpha - 1) * Math.log(x) - x / beta - logGamma(alpha) - alpha * Math.log(beta)
  );
}

function logGamma(z) {
  const coeffs = [
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9.984369578019572e-6,
    1.5056327351493116e-7
  ];
  if (z < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let x = 0.9999999999998099;
  for (let index = 0; index < coeffs.length; index += 1) {
    x += coeffs[index] / (z + index + 1);
  }
  const t = z + coeffs.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function pickSampleZeroes(bestAbs, bestVar) {
  const set = new Set([10, 15, bestAbs, bestVar, 50]);
  return Array.from(set).sort((a, b) => a - b).slice(0, 5);
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

export function formatNumber(value, digits = 2) {
  return Number(value).toFixed(digits);
}

export { dataSet };
