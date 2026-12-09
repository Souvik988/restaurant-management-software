//! Sales forecast: level x weekday-seasonality with a damped trend, plus an honest range.
//! Needs only the last few weeks of daily totals. Fully deterministic and explainable.
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct Day { pub dow: u8, pub value: f64 }          // dow 0=Sunday, oldest first
#[derive(Deserialize)]
pub struct Request { pub history: Vec<Day>, pub next_dow: u8, #[serde(default = "seven")] pub horizon: usize }
fn seven() -> usize { 7 }
#[derive(Serialize)]
pub struct Point { pub dow: u8, pub expected: i64, pub low: i64, pub high: i64, pub confidence: u8 }
#[derive(Serialize)]
pub struct Forecast { pub points: Vec<Point>, pub weekday_index: [f64; 7], pub trend_pct_per_week: f64 }

pub fn forecast(req: &Request) -> Forecast {
    let h = &req.history;
    let mean = if h.is_empty() { 0.0 } else { h.iter().map(|d| d.value).sum::<f64>() / h.len() as f64 };
    let mut sum = [0.0; 7]; let mut cnt = [0u32; 7];
    for d in h { sum[d.dow as usize % 7] += d.value; cnt[d.dow as usize % 7] += 1; }
    let mut idx = [1.0; 7];
    for k in 0..7 { if cnt[k] > 0 && mean > 0.0 { idx[k] = (sum[k] / cnt[k] as f64) / mean; } }
    // trend: compare the last 14 days with the 14 before, de-seasonalised
    let des: Vec<f64> = h.iter().map(|d| if idx[d.dow as usize % 7] > 0.0 { d.value / idx[d.dow as usize % 7] } else { d.value }).collect();
    let n = des.len();
    let (recent, prior) = if n >= 28 { (des[n - 14..].iter().sum::<f64>() / 14.0, des[n - 28..n - 14].iter().sum::<f64>() / 14.0) } else { (mean, mean) };
    let weekly = if prior > 0.0 { (recent - prior) / prior } else { 0.0 };
    let weekly = weekly.clamp(-0.15, 0.15) * 0.5;       // damped so one odd fortnight cannot run away
    let level = if n >= 14 { des[n - 14..].iter().sum::<f64>() / 14.0 } else { mean };
    let resid: Vec<f64> = h.iter().zip(&des).map(|(d, x)| (d.value - x * idx[d.dow as usize % 7]).abs()).collect();
    let sd = if resid.is_empty() { 0.0 } else { resid.iter().sum::<f64>() / resid.len() as f64 * 1.25 };
    let points = (0..req.horizon.min(28)).map(|i| {
        let dow = ((req.next_dow as usize + i) % 7) as u8;
        let e = (level * (1.0 + weekly * (i as f64 + 1.0) / 7.0) * idx[dow as usize]).max(0.0);
        let samples = cnt[dow as usize] as f64;
        let conf = if samples == 0.0 { 0.0 } else { (50.0 + samples * 8.0 - (sd / e.max(1.0)) * 40.0).clamp(20.0, 95.0) };
        Point { dow, expected: e.round() as i64, low: (e - sd).max(0.0).round() as i64, high: (e + sd).round() as i64, confidence: conf as u8 }
    }).collect();
    Forecast { points, weekday_index: idx, trend_pct_per_week: (weekly * 1000.0).round() / 10.0 }
}
