/**
 * Research & Evaluation Layer
 * Computes forecast error metrics on actual historical vs forecasted demand:
 * - MAE (Mean Absolute Error)
 * - RMSE (Root Mean Square Error)
 * - MAPE (Mean Absolute Percentage Error)
 * - WMAPE (Weighted Mean Absolute Percentage Error) - avoids division by zero on low/zero demand days
 */

export interface EvaluationMetrics {
  sampleSize: number;
  mae: number;
  rmse: number;
  mape: number; // percentage
  wmape: number; // percentage
  bias: number; // sum(actual - forecast) / n
}

export function computeForecastMetrics(
  actuals: number[],
  forecasts: number[]
): EvaluationMetrics {
  const n = Math.min(actuals.length, forecasts.length);
  if (n === 0) {
    return { sampleSize: 0, mae: 0, rmse: 0, mape: 0, wmape: 0, bias: 0 };
  }

  let absErrorSum = 0;
  let sqErrorSum = 0;
  let mapeSum = 0;
  let validMapeCount = 0;
  let actualSum = 0;
  let errorSum = 0;

  for (let i = 0; i < n; i++) {
    const y = actuals[i];
    const yHat = forecasts[i];
    const err = y - yHat;
    const absErr = Math.abs(err);

    absErrorSum += absErr;
    sqErrorSum += err * err;
    actualSum += y;
    errorSum += err;

    if (y > 0) {
      mapeSum += (absErr / y) * 100;
      validMapeCount++;
    }
  }

  const mae = Math.round((absErrorSum / n) * 100) / 100;
  const rmse = Math.round(Math.sqrt(sqErrorSum / n) * 100) / 100;
  const mape = validMapeCount > 0 ? Math.round((mapeSum / validMapeCount) * 100) / 100 : 0;
  const wmape = actualSum > 0 ? Math.round((absErrorSum / actualSum) * 10000) / 100 : 0;
  const bias = Math.round((errorSum / n) * 100) / 100;

  return {
    sampleSize: n,
    mae,
    rmse,
    mape,
    wmape,
    bias,
  };
}
