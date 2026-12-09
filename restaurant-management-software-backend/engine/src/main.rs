mod engineering; mod forecast; mod money;
use axum::{extract::DefaultBodyLimit, routing::{get, post}, Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};
use tower_http::{compression::CompressionLayer, trace::TraceLayer};

#[derive(Deserialize)] struct PriceReq { lines: Vec<money::Line>, rules: money::Rules }
#[derive(Deserialize)] struct CouponReq { coupon: money::Coupon, subtotal_paise: i64 }
#[derive(Deserialize)] struct EngReq { items: Vec<engineering::Input> }
#[derive(Deserialize)] struct WhatIfReq { price: i64, cost: i64, sold: i64, new_price: i64, quad: String }

async fn health() -> Json<Value> { Json(json!({ "ok": true, "engine": "serveos-engine", "version": env!("CARGO_PKG_VERSION") })) }
async fn price(Json(r): Json<PriceReq>) -> Json<money::Totals> { Json(money::compute_totals(&r.lines, &r.rules)) }
async fn price_batch(Json(rs): Json<Vec<PriceReq>>) -> Json<Vec<money::Totals>> { Json(rs.iter().map(|r| money::compute_totals(&r.lines, &r.rules)).collect()) }
async fn coupon(Json(r): Json<CouponReq>) -> Json<money::CouponResult> { Json(money::coupon_discount(&r.coupon, r.subtotal_paise)) }
async fn menu_eng(Json(r): Json<EngReq>) -> Json<engineering::Report> { Json(engineering::engineer(&r.items)) }
async fn what_if(Json(r): Json<WhatIfReq>) -> Json<Value> {
    let q = match r.quad.as_str() { "Star" => engineering::Quad::Star, "Puzzle" => engineering::Quad::Puzzle, "Dog" => engineering::Quad::Dog, _ => engineering::Quad::Plowhorse };
    let (qty, impact) = engineering::what_if(r.price, r.cost, r.sold, r.new_price, q);
    Json(json!({ "qty": qty, "impact": impact }))
}
async fn fc(Json(r): Json<forecast::Request>) -> Json<forecast::Forecast> { Json(forecast::forecast(&r)) }

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt().with_env_filter(tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into())).init();
    let app = Router::new()
        .route("/health", get(health))
        .route("/v1/price", post(price)).route("/v1/price/batch", post(price_batch))
        .route("/v1/coupon", post(coupon))
        .route("/v1/menu-engineering", post(menu_eng)).route("/v1/what-if", post(what_if))
        .route("/v1/forecast", post(fc))
        .layer(DefaultBodyLimit::max(4 * 1024 * 1024))
        .layer(CompressionLayer::new()).layer(TraceLayer::new_for_http());
    let addr = std::env::var("ENGINE_ADDR").unwrap_or_else(|_| "127.0.0.1:4100".into());
    let l = tokio::net::TcpListener::bind(&addr).await.expect("bind");
    tracing::info!("engine listening on {addr}");
    axum::serve(l, app).with_graceful_shutdown(async { let _ = tokio::signal::ctrl_c().await; }).await.unwrap();
}
