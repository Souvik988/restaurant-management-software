import type { ComponentType } from 'react'
import Dashboard from '@/pages/Dashboard'
import Floor from '@/pages/Floor'
import POS from '@/pages/POS'
import Pass from '@/pages/Pass'
import Kitchen from '@/pages/Kitchen'
import NotFound from '@/pages/NotFound'
import { Reservations, Orders } from '@/pages/Service'
import { Delivery, Storefront, Carts } from '@/pages/Online'
import { MenuCatalog, Recipes } from '@/pages/Menu'
import { MenuIntelligence, PriceLab, Basket, Daypart, Nutrition } from '@/pages/MenuIntel'
import { Founder, BrainPage } from '@/pages/Command'
import { ThemeStudio } from '@/pages/ThemeStudio'
import { OnlineHub, Refunds, Riders, Coverage, ShopFinancials, AppAnalytics, Tiffin } from '@/pages/OnlinePlus'
import { FirstTime, CartMilestones, SpinWin, ScratchCards, WalletPage, Segments, Pipeline, CustomerActivity } from '@/pages/GrowthPlus'
import { HostStand, TableQR, KitchenRequests, Speed, Procurement, StockCount, AutoReorder, VendorScore } from '@/pages/OpsPlus'
import { UnitEconomics, CashFlow, BudgetActual, PayablesCredit, Attendance, Payroll, Performance, Checklists, BusinessAnalytics, Cohorts, Anomalies, Explorer, Franchise, AlertRules, Developer, Help } from '@/pages/BizPlus'
import { Inventory, Purchase, CentralKitchen, Wastage } from '@/pages/Supply'
import { Offers, Loyalty, Campaigns, Customers, Reviews } from '@/pages/Growth'
import { FinanceOverview, DayClose, Reconciliation, Tax, Expenses } from '@/pages/Finance'
import { Staff, Roles, Analytics, Reports, Forecast } from '@/pages/Insights'
import { Outlets, Devices, Integrations, Audit, Settings } from '@/pages/Org'

export const routes: { path: string; el: ComponentType }[] = [
  { path: '/', el: Dashboard },
  { path: '/pos', el: POS },
  { path: '/floor', el: Floor },
  { path: '/pass', el: Pass },
  { path: '/kitchen', el: Kitchen },
  { path: '/reservations', el: Reservations },
  { path: '/orders', el: Orders },
  { path: '/online', el: OnlineHub },
  { path: '/delivery', el: Delivery },
  { path: '/storefront', el: Storefront },
  { path: '/carts', el: Carts },
  { path: '/menu', el: MenuCatalog },
  { path: '/menu/engineering', el: MenuIntelligence },
  { path: '/menu/recipes', el: Recipes },
  { path: '/inventory', el: Inventory },
  { path: '/inventory/purchase', el: Purchase },
  { path: '/inventory/central', el: CentralKitchen },
  { path: '/inventory/wastage', el: Wastage },
  { path: '/offers', el: Offers },
  { path: '/loyalty', el: Loyalty },
  { path: '/campaigns', el: Campaigns },
  { path: '/crm', el: Customers },
  { path: '/crm/reviews', el: Reviews },
  { path: '/finance', el: FinanceOverview },
  { path: '/finance/cash', el: DayClose },
  { path: '/finance/reconciliation', el: Reconciliation },
  { path: '/finance/tax', el: Tax },
  { path: '/finance/expenses', el: Expenses },
  { path: '/staff', el: Staff },
  { path: '/staff/roles', el: Roles },
  { path: '/analytics', el: Analytics },
  { path: '/reports', el: Reports },
  { path: '/forecast', el: Forecast },
  { path: '/outlets', el: Outlets },
  { path: '/devices', el: Devices },
  { path: '/integrations', el: Integrations },
  { path: '/audit', el: Audit },
  { path: '/settings', el: Settings },
  { path: '/founder', el: Founder },
  { path: '/brain', el: BrainPage },
  { path: '/host', el: HostStand },
  { path: '/table-qr', el: TableQR },
  { path: '/requests', el: KitchenRequests },
  { path: '/speed', el: Speed },
  { path: '/refunds', el: Refunds },
  { path: '/riders', el: Riders },
  { path: '/coverage', el: Coverage },
  { path: '/shop-financials', el: ShopFinancials },
  { path: '/online-analytics', el: AppAnalytics },
  { path: '/theme-studio', el: ThemeStudio },
  { path: '/tiffin', el: Tiffin },
  { path: '/menu/pricing', el: PriceLab },
  { path: '/menu/basket', el: Basket },
  { path: '/menu/daypart', el: Daypart },
  { path: '/menu/nutrition', el: Nutrition },
  { path: '/procurement', el: Procurement },
  { path: '/inventory/count', el: StockCount },
  { path: '/inventory/reorder', el: AutoReorder },
  { path: '/inventory/vendors', el: VendorScore },
  { path: '/first-time', el: FirstTime },
  { path: '/cart-milestones', el: CartMilestones },
  { path: '/spin', el: SpinWin },
  { path: '/scratch', el: ScratchCards },
  { path: '/wallet', el: WalletPage },
  { path: '/crm/segments', el: Segments },
  { path: '/crm/pipeline', el: Pipeline },
  { path: '/crm/activity', el: CustomerActivity },
  { path: '/finance/unit', el: UnitEconomics },
  { path: '/finance/cashflow', el: CashFlow },
  { path: '/finance/budget', el: BudgetActual },
  { path: '/finance/receivables', el: PayablesCredit },
  { path: '/staff/attendance', el: Attendance },
  { path: '/staff/payroll', el: Payroll },
  { path: '/staff/performance', el: Performance },
  { path: '/staff/checklists', el: Checklists },
  { path: '/business', el: BusinessAnalytics },
  { path: '/cohorts', el: Cohorts },
  { path: '/anomalies', el: Anomalies },
  { path: '/explorer', el: Explorer },
  { path: '/franchise', el: Franchise },
  { path: '/alert-rules', el: AlertRules },
  { path: '/developer', el: Developer },
  { path: '/help', el: Help },
  { path: '*', el: NotFound },
]

