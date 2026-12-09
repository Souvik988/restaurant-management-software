//! Menu engineering (Kasavana-Smith) with price-elasticity what-if. Rule based and explainable: every
//! recommendation carries the reason and the rupee impact, with no model or guesswork behind it.
use crate::money::js_round;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Clone)]
pub struct Input { pub id: String, pub name: String, pub category: Option<String>, pub price: i64, pub cost: i64, pub sold: i64 }

#[derive(Serialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Quad { Star, Plowhorse, Puzzle, Dog }
impl Quad {
    fn elasticity(self) -> f64 { match self { Quad::Star => -0.6, Quad::Plowhorse => -1.1, Quad::Puzzle => -1.4, Quad::Dog => -1.8 } }
}

#[derive(Serialize)]
pub struct Row {
    pub id: String, pub name: String, pub category: Option<String>, pub price: i64, pub cost: i64, pub sold: i64,
    pub cm: i64, pub cm_total: i64, pub mix_pct: f64, pub food_cost_pct: f64, pub quad: Quad,
    pub action: &'static str, pub why: String, pub new_price: Option<i64>, pub impact_paise: i64,
}
#[derive(Serialize, Default)]
pub struct Quads { #[serde(rename = "Star")] pub star: u32, #[serde(rename = "Plowhorse")] pub plowhorse: u32, #[serde(rename = "Puzzle")] pub puzzle: u32, #[serde(rename = "Dog")] pub dog: u32 }
#[derive(Serialize)]
pub struct Report { pub rows: Vec<Row>, pub total_sold: i64, pub pop_threshold_pct: f64, pub avg_cm_paise: i64, pub quads: Quads, pub menu_score: i64, pub money_on_table_paise: i64 }

fn charm(paise: f64) -> i64 { let r = js_round(paise / 100.0) as i64; (r - if r % 10 == 0 || r % 10 == 5 { 1 } else { 0 }) * 100 }
fn r1(x: f64) -> f64 { js_round(x * 1000.0) / 10.0 }

pub fn what_if(price: i64, cost: i64, sold: i64, new_price: i64, q: Quad) -> (i64, i64) {
    let q1 = (sold as f64 * (1.0 + q.elasticity() * ((new_price - price) as f64 / price as f64))).max(0.0);
    (js_round(q1) as i64, js_round(q1 * (new_price - cost) as f64 - (sold * (price - cost)) as f64) as i64)
}

pub fn engineer(items: &[Input]) -> Report {
    let total: i64 = items.iter().map(|i| i.sold).sum();
    let n = items.len().max(1) as f64;
    let pop_threshold = 0.7 / n;
    let cm_total: i64 = items.iter().map(|i| (i.price - i.cost) * i.sold).sum();
    let cm_avg = if total > 0 { cm_total as f64 / total as f64 } else { 0.0 };
    let mut quads = Quads::default();
    let rows: Vec<Row> = items.iter().map(|i| {
        let cm = i.price - i.cost;
        let mix = if total > 0 { i.sold as f64 / total as f64 } else { 0.0 };
        let (popular, profitable) = (mix >= pop_threshold, cm as f64 >= cm_avg);
        let quad = match (popular, profitable) { (true, true) => Quad::Star, (true, false) => Quad::Plowhorse, (false, true) => Quad::Puzzle, _ => Quad::Dog };
        let (mut new_price, mut impact) = (None, 0i64);
        let (action, why) = match quad {
            Quad::Star => ("Protect and feature", "Loved and profitable. Keep the recipe and price steady, put it first on the menu.".to_string()),
            Quad::Plowhorse => {
                let np = (i.price + 500).max(charm(js_round(i.price as f64 * 1.06 / 100.0) * 100.0));
                impact = what_if(i.price, i.cost, i.sold, np, quad).1; new_price = Some(np);
                ("Nudge the price", format!("Sells well but earns only ₹{} a plate. A ₹{} rise rarely changes demand for a favourite.", js_round(cm as f64 / 100.0) as i64, js_round((np - i.price) as f64 / 100.0) as i64))
            }
            Quad::Puzzle => { impact = js_round(i.sold as f64 * 0.25 * cm as f64) as i64; ("Promote it", format!("High margin (₹{}) but few orders. Move it up the menu, give it a photo, have staff suggest it.", js_round(cm as f64 / 100.0) as i64)) }
            Quad::Dog => { impact = js_round((i.cost as f64 * i.sold as f64 * 0.1).max(0.0)) as i64; ("Rework or remove", "Low sales and low margin. Replace it, or cut the cost and rename it once.".to_string()) }
        };
        match quad { Quad::Star => quads.star += 1, Quad::Plowhorse => quads.plowhorse += 1, Quad::Puzzle => quads.puzzle += 1, Quad::Dog => quads.dog += 1 }
        Row { id: i.id.clone(), name: i.name.clone(), category: i.category.clone(), price: i.price, cost: i.cost, sold: i.sold, cm, cm_total: cm * i.sold, mix_pct: r1(mix),
              food_cost_pct: if i.price != 0 { r1(i.cost as f64 / i.price as f64) } else { 0.0 }, quad, action, why, new_price, impact_paise: impact }
    }).collect();
    let score = if rows.is_empty() { 0.0 } else { (quads.star as f64 + quads.plowhorse as f64 * 0.55 + quads.puzzle as f64 * 0.55) / rows.len() as f64 * 100.0 };
    let money = rows.iter().map(|r| r.impact_paise.max(0)).sum();
    Report { rows, total_sold: total, pop_threshold_pct: r1(pop_threshold), avg_cm_paise: js_round(cm_avg) as i64, quads, menu_score: (js_round(score) as i64).min(100), money_on_table_paise: money }
}
