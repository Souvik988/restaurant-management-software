//! Bill maths. Integer paise in, integer paise out. Mirrors the TypeScript reference rule for rule.
use serde::{Deserialize, Serialize};

/// JavaScript's Math.round (half rounds up), so results match the TS reference exactly.
#[inline]
pub fn js_round(x: f64) -> f64 { (x + 0.5).floor() }

#[derive(Deserialize)]
pub struct Line { pub price_paise: i64, pub qty: i64, pub tax_rate: f64, #[serde(default)] pub modifiers_paise: i64, #[serde(default)] pub voided: bool }

#[derive(Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OrderType { DineIn, Takeaway, Delivery }

#[derive(Deserialize)]
pub struct Rules {
    #[serde(rename = "type")] pub kind: OrderType,
    #[serde(default)] pub discount_paise: f64,
    pub service_rate: Option<f64>,
    #[serde(default)] pub waive_service: bool,
    pub packing_per_item_paise: Option<f64>,
    #[serde(default)] pub delivery_fee_paise: f64,
    pub service_tax_rate: Option<f64>,
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Totals { pub subtotal: i64, pub discount: i64, pub service: i64, pub packing: i64, pub delivery_fee: i64, pub tax: i64, pub round_off: i64, pub total: i64 }

pub fn compute_totals(lines: &[Line], r: &Rules) -> Totals {
    let live: Vec<&Line> = lines.iter().filter(|l| !l.voided).collect();
    let gross: Vec<i64> = live.iter().map(|l| (l.price_paise + l.modifiers_paise) * l.qty).collect();
    let subtotal: i64 = gross.iter().sum();
    let discount = (js_round(r.discount_paise).max(0.0) as i64).min(subtotal);
    let food = subtotal - discount;
    let dine = matches!(r.kind, OrderType::DineIn);
    let service = if dine && !r.waive_service { js_round(food as f64 * r.service_rate.unwrap_or(5.0) / 100.0) as i64 } else { 0 };
    let items: i64 = live.iter().map(|l| l.qty).sum();
    let packing = if dine { 0 } else { (items as f64 * r.packing_per_item_paise.unwrap_or(1000.0)) as i64 };
    let delivery_fee = if matches!(r.kind, OrderType::Delivery) { js_round(r.delivery_fee_paise) as i64 } else { 0 };
    let mut tax = 0.0_f64;
    for (i, l) in live.iter().enumerate() {
        let share = if subtotal != 0 { gross[i] as f64 / subtotal as f64 } else { 0.0 };
        tax += (gross[i] as f64 - discount as f64 * share) * l.tax_rate / 100.0;
    }
    tax += (service + packing + delivery_fee) as f64 * r.service_tax_rate.unwrap_or(5.0) / 100.0;
    let tax = js_round(tax) as i64;
    let exact = food + service + packing + delivery_fee + tax;
    let total = js_round(exact as f64 / 100.0) as i64 * 100;
    Totals { subtotal, discount, service, packing, delivery_fee, tax, round_off: total - exact, total }
}

#[derive(Deserialize)]
pub struct Coupon { #[serde(rename = "type")] pub kind: String, pub value: f64, pub max_discount_paise: Option<f64> }
#[derive(Serialize)]
pub struct CouponResult { pub discount: i64, #[serde(rename = "freeDelivery")] pub free_delivery: bool }

pub fn coupon_discount(c: &Coupon, subtotal: i64) -> CouponResult {
    if c.kind == "free_delivery" { return CouponResult { discount: 0, free_delivery: true }; }
    let mut d = if c.kind == "percent" { js_round(subtotal as f64 * c.value / 100.0) } else { c.value };
    if let Some(m) = c.max_discount_paise { d = d.min(m); }
    CouponResult { discount: (d as i64).min(subtotal), free_delivery: false }
}
