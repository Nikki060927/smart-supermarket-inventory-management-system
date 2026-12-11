import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
import os

def create_excel_runbook(output_filepaths):
    wb = openpyxl.Workbook()
    wb.remove(wb.active)  # Remove default sheet

    # ------------------ STYLING PALETTE ------------------
    FONT_TITLE = Font(name="Segoe UI", size=15, bold=True, color="FFFFFF")
    FONT_SUBTITLE = Font(name="Segoe UI", size=10, italic=True, color="E2E8F0")
    FONT_SHEET_TITLE = Font(name="Segoe UI", size=13, bold=True, color="1E3A8A")
    FONT_SECTION_HEADER = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    FONT_TABLE_HEADER = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
    FONT_REGULAR = Font(name="Segoe UI", size=10, color="0F172A")
    FONT_REGULAR_BOLD = Font(name="Segoe UI", size=10, bold=True, color="0F172A")
    FONT_MONO = Font(name="Consolas", size=9.5, color="1E293B")
    FONT_MONO_BOLD = Font(name="Consolas", size=9.5, bold=True, color="1E3A8A")
    FONT_TOTAL = Font(name="Segoe UI", size=10, bold=True, color="1E3A8A")

    FILL_NAVY_TITLE = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    FILL_STEEL_SECTION = PatternFill(start_color="334155", end_color="334155", fill_type="solid")
    FILL_HEADER = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")
    FILL_HEADER_ALT = PatternFill(start_color="0D9488", end_color="0D9488", fill_type="solid")
    FILL_HEADER_PURPLE = PatternFill(start_color="7C3AED", end_color="7C3AED", fill_type="solid")
    FILL_LIGHT_ROW = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    FILL_HIGHLIGHT = PatternFill(start_color="EFF6FF", end_color="EFF6FF", fill_type="solid")
    FILL_BADGE_GREEN = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    FILL_BADGE_AMBER = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    FILL_BADGE_ROSE = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")

    THIN_BORDER = Border(
        left=Side(style='thin', color="CBD5E1"),
        right=Side(style='thin', color="CBD5E1"),
        top=Side(style='thin', color="CBD5E1"),
        bottom=Side(style='thin', color="CBD5E1")
    )
    THICK_BOTTOM = Border(
        left=Side(style='thin', color="CBD5E1"),
        right=Side(style='thin', color="CBD5E1"),
        top=Side(style='thin', color="CBD5E1"),
        bottom=Side(style='medium', color="1E3A8A")
    )

    def add_sheet_header(ws, title, subtitle):
        ws.merge_cells("A1:G1")
        cell_t = ws["A1"]
        cell_t.value = title
        cell_t.font = FONT_TITLE
        cell_t.fill = FILL_NAVY_TITLE
        cell_t.alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[1].height = 36

        ws.merge_cells("A2:G2")
        cell_sub = ws["A2"]
        cell_sub.value = subtitle
        cell_sub.font = FONT_SUBTITLE
        cell_sub.fill = FILL_STEEL_SECTION
        cell_sub.alignment = Alignment(horizontal="center", vertical="center")
        ws.row_dimensions[2].height = 22
        ws.row_dimensions[3].height = 10

    def style_table_header(ws, row_idx, headers, fill=FILL_HEADER):
        ws.row_dimensions[row_idx].height = 26
        for col_idx, header in enumerate(headers, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=header)
            cell.font = FONT_TABLE_HEADER
            cell.fill = fill
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            cell.border = THIN_BORDER

    def auto_fit_columns(ws, max_cols=10):
        ws.views.sheetView[0].showGridLines = True
        for col in range(1, max_cols + 1):
            col_letter = get_column_letter(col)
            max_len = 0
            for row in range(1, ws.max_row + 1):
                val = ws.cell(row=row, column=col).value
                if val:
                    val_str = str(val)
                    if "\n" in val_str:
                        lines = val_str.split("\n")
                        max_len = max(max_len, max(len(l) for l in lines))
                    else:
                        max_len = max(max_len, len(val_str))
            ws.column_dimensions[col_letter].width = min(60, max(12, max_len + 3))

    # =========================================================================
    # SHEET 1: ROLES & RBAC MATRIX
    # =========================================================================
    ws1 = wb.create_sheet(title="Roles & RBAC Matrix")
    add_sheet_header(ws1, "SMART STATIONERY INVENTORY SYSTEM - RUNBOOK", 
                     "Section 1: Standardized Actor & Role-Based Access Control (RBAC) Matrix")
    
    headers1 = ["Actor Keyword", "Functional Role", "Access Scope", "Seed Username", "Seed Password", "Assigned Responsibilities & Capabilities", "Permitted Modules"]
    style_table_header(ws1, 4, headers1, FILL_HEADER)

    roles_data = [
        ("admin", "Store Administrator / Manager", "Full System Access (All 20 Modules)", "admin", "admin123",
         "Complete system administration, category and supplier management, AI forecasting threshold configuration, replenishment policy approvals, store settings, and full immutable audit log inspection.",
         "Dashboard, POS, Products, Categories, Suppliers, Inventory, Damaged, Forecasting, Reorder, Simulation, Events, Analytics, Reports, Audit, Settings"),
        ("staff", "Billing Cashier / Front-Desk", "Selective POS & Stock Lookup", "staff\n(alias: cashier)", "staff123\n(alias: cashier123)",
         "Fast Point of Sale (POS) checkout, barcode scanning, printing thermal receipts, stock availability lookup, customer billing, and logging damaged goods discovered on floor.",
         "Dashboard, POS Billing, Inventory Lookup, Damaged Stock Entry, Receipt Printing"),
        ("user1", "Inventory Operations Lead / Analyst", "Operational & Analytical Access", "user1", "user123",
         "Inward goods intake, outward bulk dispatches, running What-If demand shock simulations, stock reconciliation, supplier lead-time tracking, and reorder export.",
         "Dashboard, Inventory Ops, Inward Stock, Outward Stock, What-If Simulation, Forecasting Inspection, Reorder Workbench, Analytics View")
    ]

    for r_idx, row in enumerate(roles_data, 5):
        ws1.row_dimensions[r_idx].height = 55
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws1.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO_BOLD if c_idx in [1, 4, 5] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            align = Alignment(horizontal="center" if c_idx in [1, 4, 5] else "left", 
                              vertical="center", wrap_text=True)
            cell.alignment = align

    # Additional RBAC Guidelines notes
    ws1.cell(row=9, column=1, value="Security Policy:").font = FONT_REGULAR_BOLD
    ws1.cell(row=9, column=2, value="Role sessions are cryptographically signed using JWT (HS256) and validated on each API route.").font = FONT_REGULAR
    ws1.cell(row=10, column=1, value="Audit Attribution:").font = FONT_REGULAR_BOLD
    ws1.cell(row=10, column=2, value="All mutations (sales, inward stock, price updates, damage logging) are tagged with actor keyword (admin, staff, user1).").font = FONT_REGULAR
    auto_fit_columns(ws1, 7)

    # =========================================================================
    # SHEET 2: FRONTEND ARCHITECTURE
    # =========================================================================
    ws2 = wb.create_sheet(title="Frontend Architecture")
    add_sheet_header(ws2, "FRONTEND ARCHITECTURE & COMPONENT DIRECTORY", 
                     "Section 2: Component Hierarchy, User Experience, and Responsive UI Surface")
    
    headers2 = ["Component Name", "Source File Path", "Role Scope", "Primary UI Responsibilities", "Interactive Features & State", "Technical Library"]
    style_table_header(ws2, 4, headers2, FILL_HEADER)

    components_data = [
        ("LoginPage", "src/components/LoginPage.tsx", "Public / Unauth", "Authentication portal with single-click demo role shortcuts", "Form submission, JWT session storage in localStorage, 1-click login for admin, staff, user1", "React 18 / Tailwind CSS"),
        ("Header", "src/components/Header.tsx", "All Roles", "Live store status banner, real-time clock, role badge, session logout", "Role pill indicator (admin/staff/user1), fast role switcher dropdown, sign-out handler", "Lucide React"),
        ("Sidebar", "src/components/Sidebar.tsx", "Dynamic by Role", "Responsive collapsible navigation tree with permission gating", "Hides admin-only tabs when logged in as staff; active tab highlights", "Tailwind CSS"),
        ("DashboardView", "src/components/DashboardView.tsx", "All Roles", "Executive KPI summary, 30-day revenue trends, stock health breakdown", "Live valuation cards, sales area chart, stock health pie chart, low stock alerts table", "Recharts 2.13"),
        ("PosView", "src/components/PosView.tsx", "staff, admin, user1", "High-speed Point-of-Sale billing checkout counter", "Instant SKU/barcode search, reactive cart calculations, GST tax computation, atomic checkout", "Next.js / Lucide"),
        ("ReceiptModal", "src/components/ReceiptModal.tsx", "staff, admin", "Printable thermal invoice receipt dialog", "Itemized line items, subtotal, GST breakdown, customer invoice number, browser print dialog", "CSS Print Media"),
        ("ProductsView", "src/components/ProductsView.tsx", "admin, user1", "Master inventory catalog management with CRUD operations", "Search by SKU/name, category & supplier filters, stock status badges (Safe/Low/Critical)", "Tailwind / REST API"),
        ("CategoriesView", "src/components/CategoriesView.tsx", "admin", "Stationery classification taxonomy management", "Add/edit category codes, description, product count aggregation", "REST API"),
        ("SuppliersView", "src/components/SuppliersView.tsx", "admin, user1", "Vendor contact directory and lead time tracker", "Add/edit suppliers, lead time in days, contact info, status toggle (Active/Inactive)", "REST API"),
        ("InventoryOpsView", "src/components/InventoryOpsView.tsx", "admin, user1, staff", "Stock adjustment center: Inward, Outward, Damaged Goods", "Inward batch receiving, outward dispatch, damaged item logging with root-cause reasons", "Prisma / REST"),
        ("ForecastingView", "src/components/ForecastingView.tsx", "admin, user1", "Demand forecasting workbench with multi-horizon curves", "Multi-day forecast horizons (7, 14, 30, 60 days), 95% confidence intervals, event overlays", "Recharts Line/Area"),
        ("ReorderView", "src/components/ReorderView.tsx", "admin, user1", "Intelligent replenishment workbench with explainability", "Dynamic recommended quantities, supplier pack rounding, cost calculation, XAI factor cards", "Recharts / XAI Engine"),
        ("SimulationView", "src/components/SimulationView.tsx", "admin, user1", "What-If demand shock and academic event sandbox", "Adjustable shock multiplier slider (0.5x to 3.0x), trajectory comparison: Static vs Intelligent", "Recharts Multi-Line"),
        ("AnalyticsView", "src/components/AnalyticsView.tsx", "admin, user1", "Financial analysis: margins, category contribution, turnover", "Category revenue contribution chart, top-selling SKUs, inventory turnover ratios", "Recharts Bar/Pie"),
        ("EventsCalendarView", "src/components/EventsCalendarView.tsx", "admin", "Academic calendar schedule with surge coefficients", "Date range picker, event type (Exams, Reopening, Art Fest), demand impact multiplier", "Tailwind Grid"),
        ("AuditLogsView", "src/components/AuditLogsView.tsx", "admin", "Immutable audit trail viewer for non-repudiation", "Chronological audit records, filter by action/actor (admin, staff, user1), timestamp", "Tailwind Table"),
        ("SettingsView", "src/components/SettingsView.tsx", "admin", "Global store configuration and safety stock parameters", "Store name, GSTIN, default tax rate, service level Z-score (1.65 default)", "REST API")
    ]

    for r_idx, row in enumerate(components_data, 5):
        ws2.row_dimensions[r_idx].height = 36
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws2.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 2] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="center" if c_idx in [3, 6] else "left", vertical="center", wrap_text=True)

    auto_fit_columns(ws2, 6)

    # =========================================================================
    # SHEET 3: BACKEND ARCHITECTURE & APIS
    # =========================================================================
    ws3 = wb.create_sheet(title="Backend Architecture & APIs")
    add_sheet_header(ws3, "BACKEND ARCHITECTURE & REST API SPECIFICATIONS", 
                     "Section 3: Micro-APIs, Java 21 Concurrency Engine, and Request Lifecycle")

    headers3 = ["API Endpoint Route", "HTTP Method", "Authorized Roles", "Request Payload / Query Params", "Key Response Fields / Output", "Architectural Layer & Logic"]
    style_table_header(ws3, 4, headers3, FILL_HEADER_ALT)

    api_data = [
        ("/api/auth/login", "POST", "Public", "{ username, password }", "{ success: true, user: { id, username, fullName, role } }", "Bcrypt password comparison, sets secure HTTP cookie and localStorage session"),
        ("/api/auth/logout", "POST", "All", "None", "{ success: true, message: 'Logged out' }", "Clears authentication cookies and invalidates session token"),
        ("/api/dashboard", "GET", "All", "None", "{ metrics, salesTrend, categoryValuation, stockHealth, lowStockProducts, highRiskProducts }", "Aggregates real-time financial KPI figures, stock status counts, and historical velocity"),
        ("/api/products", "GET", "All", "?category=&search=&status=", "[ { id, sku, name, currentStock, costPrice, sellingPrice, reorderLevel } ]", "Catalog search with category filtering, SKU barcode lookup, and status checks"),
        ("/api/products", "POST", "admin", "{ sku, name, categoryId, supplierId, costPrice, sellingPrice, currentStock, minStock, maxStock, reorderLevel }", "{ success: true, product }", "Registers new inventory item; enforces SKU uniqueness and positive pricing"),
        ("/api/pos/checkout", "POST", "staff, admin, user1", "{ items: [ { productId, quantity, unitPrice } ], paymentMethod, customerName }", "{ success: true, sale: { invoiceNumber, totalAmount, saleItems } }", "Atomic ACID transaction: verifies stock, decrements quantity, logs Sale & Transaction records"),
        ("/api/inventory/transactions", "GET", "All", "?productId=&limit=50", "[ { id, product: { sku, name }, transactionType, quantity, balanceStock, remarks } ]", "Retrieves chronological audit ledger of stock movements (INWARD, OUTWARD, SALE, DAMAGE)"),
        ("/api/inventory/inward", "POST", "admin, user1", "{ productId, quantity, unitPrice, supplierId, batchNumber }", "{ success: true, newStock, transactionId }", "Receives purchase delivery; increments stock and records INWARD ledger record"),
        ("/api/inventory/outward", "POST", "admin, user1", "{ productId, quantity, destination, remarks }", "{ success: true, newStock, transactionId }", "Processes bulk dispatch; decrements stock and records OUTWARD ledger record"),
        ("/api/inventory/damaged", "POST", "All", "{ productId, quantity, reason, reportedBy }", "{ success: true, recordId, updatedStock }", "Logs damaged/defective stock with required causal reason; deducts from sellable stock"),
        ("/api/events", "GET", "All", "None", "[ { id, name, eventType, startDate, endDate, demandMultiplier, affectedCategories } ]", "Lists all scheduled academic and seasonal calendar events"),
        ("/api/events", "POST", "admin", "{ name, eventType, startDate, endDate, demandImpact, affectedCategories }", "{ success: true, event }", "Inserts academic calendar event with demand surge coefficient"),
        ("/api/engine/forecast", "POST", "admin, user1", "{ productId, horizonDays: 14 }", "{ productId, horizonDays, totalForecastedDemand, modelType, points: [ ... ] }", "Runs Weighted Moving Average (WMA) + Day-of-Week seasonality + academic surge multipliers"),
        ("/api/engine/replenish", "GET", "admin, user1", "None", "[ { productId, sku, name, currentStock, recommendedQty, safetyStock, riskLevel, reason } ]", "Computes dynamic (R, s, S) replenishment with commercial pack rounding and capacity limits"),
        ("/api/engine/simulate", "POST", "admin, user1", "{ productId, demandMultiplier: 1.5, leadTimeDays: 4, initialStock: 20 }", "{ trajectory: [ ... ], staticPolicySummary, intelligentPolicySummary }", "Executes day-by-day What-If simulation comparing static vs intelligent replenishment"),
        ("/api/engine/evaluate", "POST", "admin, user1", "{ productId, testPeriodDays: 30 }", "{ sampleSize, mae, rmse, mape, wmape, bias }", "Computes forecast accuracy benchmarks comparing predictions against actual realized sales"),
        ("Java HttpServer (:8080)", "GET", "All", "http://localhost:8080/api/reports/dashboard", "{ totalProducts, totalStock, inventoryValue, outOfStockCount, lowStockCount }", "Java 21 Project Loom Virtual Threads + Raw JDBC PreparedStatement executing on MySQL 8.0")
    ]

    for r_idx, row in enumerate(api_data, 5):
        ws3.row_dimensions[r_idx].height = 40
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws3.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 2, 4] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="center" if c_idx == 2 else "left", vertical="center", wrap_text=True)

    auto_fit_columns(ws3, 6)

    # =========================================================================
    # SHEET 4: DATABASE & DATA PERSISTENCE
    # =========================================================================
    ws4 = wb.create_sheet(title="Database & Schemas")
    add_sheet_header(ws4, "DATABASE ARCHITECTURE & RELATIONAL 3NF SCHEMAS", 
                     "Section 4: Dual-Persistence Strategy (SQLite dev.db & MySQL 8.0 inventory_db)")

    headers4 = ["Entity Table Name", "Primary Key", "Foreign Keys & Relationships", "Column Definitions & Types", "Integrity Constraints", "Business Entity Purpose"]
    style_table_header(ws4, 4, headers4, FILL_HEADER)

    db_data = [
        ("users", "id (CUID / INT)", "None", "username (VARCHAR 100), password (VARCHAR 255), fullName (VARCHAR 150), role (ENUM: ADMIN, STAFF), email (VARCHAR 100), active (BOOLEAN)", "UNIQUE(username), NOT NULL password, role in ('ADMIN', 'STAFF')", "Stores user authentication profiles, passwords (bcrypt hashes), and role-based permissions."),
        ("categories", "id (CUID / INT)", "None", "name (VARCHAR 100), code (VARCHAR 50), description (TEXT)", "UNIQUE(name), UNIQUE(code)", "Stores stationery categories (Pens, Paper, Art, Office, Exam, Filing)."),
        ("suppliers", "id (CUID / INT)", "None", "name (VARCHAR 150), contactPerson (VARCHAR 100), phone (VARCHAR 20), email (VARCHAR 100), address (TEXT), leadTimeDays (INT)", "UNIQUE(name), CHECK(leadTimeDays >= 1)", "Stores wholesale vendors, contact details, and replenishment lead times in days."),
        ("products", "id (CUID / INT)", "categoryId -> categories(id)\nsupplierId -> suppliers(id)", "sku (VARCHAR 50), name (VARCHAR 200), costPrice (DECIMAL), sellingPrice (DECIMAL), currentStock (INT), minStock (INT), maxStock (INT), reorderLevel (INT), leadTimeDays (INT), shelfLocation (VARCHAR 50)", "UNIQUE(sku), CHECK(currentStock >= 0), CHECK(sellingPrice > 0), CHECK(reorderLevel >= 0)", "Stores master stationery catalog with pricing, stock thresholds, and warehouse shelf bin locations."),
        ("inventory_transactions", "id (CUID / INT)", "productId -> products(id)", "transactionType (ENUM: INWARD, OUTWARD, DAMAGE, ADJUSTMENT, SALE), quantity (INT), balanceStock (INT), remarks (VARCHAR 255), createdAt (TIMESTAMP)", "CHECK(quantity > 0), CHECK(balanceStock >= 0), ON DELETE CASCADE", "Immutable audit ledger tracking every single stock movement to ensure total non-repudiation."),
        ("sales", "id (CUID / INT)", "userId -> users(id)", "invoiceNumber (VARCHAR 50), subtotal (DECIMAL), taxAmount (DECIMAL), totalAmount (DECIMAL), paymentMethod (VARCHAR 50), createdAt (TIMESTAMP)", "UNIQUE(invoiceNumber), CHECK(totalAmount >= 0)", "Records Point of Sale customer billing transactions, invoice identifiers, and payment tenders."),
        ("sale_items", "id (CUID / INT)", "saleId -> sales(id)\nproductId -> products(id)", "quantity (INT), unitPrice (DECIMAL), totalPrice (DECIMAL)", "CHECK(quantity > 0), CHECK(unitPrice > 0)", "Itemized line items within each customer sales transaction."),
        ("damaged_stock", "id (CUID / INT)", "productId -> products(id)", "quantity (INT), reason (VARCHAR 255), reportedBy (VARCHAR 100), createdAt (TIMESTAMP)", "CHECK(quantity > 0), NOT NULL reason", "Tracks unsellable, cracked, dried, or defected inventory with mandatory root-cause reason codes."),
        ("academic_events", "id (CUID / INT)", "None", "name (VARCHAR 200), eventType (VARCHAR 50), startDate (DATE), endDate (DATE), demandMultiplier (DECIMAL 4,2), affectedCategories (VARCHAR 200)", "CHECK(demandMultiplier > 0), CHECK(endDate >= startDate)", "Knowledge base storing academic calendar events and demand surge multipliers."),
        ("audit_logs", "id (CUID / INT)", "userId -> users(id)", "action (VARCHAR 100), entity (VARCHAR 100), entityId (VARCHAR 100), details (TEXT), ipAddress (VARCHAR 50), createdAt (TIMESTAMP)", "NOT NULL action, NOT NULL entity", "Enterprise audit ledger capturing system access and configuration modifications."),
        ("store_settings", "id (CUID / INT)", "None", "key (VARCHAR 100), value (TEXT), description (VARCHAR 255)", "UNIQUE(key)", "Key-value store for global configurations: store name, tax rate %, service level Z-score.")
    ]

    for r_idx, row in enumerate(db_data, 5):
        ws4.row_dimensions[r_idx].height = 42
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws4.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 2, 4] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="center" if c_idx in [1, 2] else "left", vertical="center", wrap_text=True)

    auto_fit_columns(ws4, 6)

    # =========================================================================
    # SHEET 5: PREDICTION & REPLENISHMENT MODELS
    # =========================================================================
    ws5 = wb.create_sheet(title="Prediction & Replenishment")
    add_sheet_header(ws5, "PREDICTION MODELS & REPLENISHMENT MATHEMATICS", 
                     "Section 5: Mathematical Formulations for Demand Forecasting, Safety Stock, and Reordering")

    headers5 = ["Algorithm / Model Name", "Mathematical Formula / Implementation", "Operational Purpose", "Input Variables", "Output Parameters", "Stationery Specific Calibration"]
    style_table_header(ws5, 4, headers5, FILL_HEADER_PURPLE)

    models_data = [
        ("Baseline Event-Aware WMA", 
         "BaseVelocity = 0.65 * Velocity_7d + 0.35 * Velocity_30d\nDailyForecast(t) = BaseVelocity * DoW_Factor(t) * EventMultiplier(t)", 
         "Forecasts daily product demand over planning horizon", 
         "Historical daily sales, 7-day velocity, 30-day velocity, event calendar", 
         "Point demand forecasts for 7, 14, 30, 60 days", 
         "65% weight on recent 7 days adapts to sudden exam surges while 35% 30-day baseline filters noise."),
        
        ("Day-of-Week Seasonality", 
         "DoW_Index(d) = max(0.5, min(2.0, AvgSales(d) / OverallMeanVelocity))", 
         "Normalizes weekly cyclical patterns (Mon-Sun)", 
         "Sales aggregated by day-of-week index (0=Sun, 1=Mon, ..., 6=Sat)", 
         "7-element vector S_d normalizing weekday variations", 
         "Captures Monday register notebook surges and Friday project chart-paper spikes."),
        
        ("Academic Event Surge Multiplier", 
         "DailyForecast(t) = BaseDemand(t) * EventImpactMultiplier\nSemester Reopening: 1.60x (+60%)\nMid-Term Exams: 1.45x (+45%)\nArt Exhibition: 1.70x (+70%)\nBoard Exams: 1.50x (+50%)\nSummer Break: 0.40x (-60%)", 
         "Injects calendar-driven demand surge coefficients based on school dates", 
         "Academic event start/end dates, affected category tags", 
         "Surge-adjusted daily demand trajectory", 
         "Targeted category scoping (e.g. Art exhibition only affects Art supplies; Exams affect Pens & Exam Pads)."),
        
        ("Confidence Interval Bounds", 
         "Margin(h) = 1.65 * sigma_d * sqrt(h) * 0.4\nLowerBound = max(0, DailyForecast - Margin)\nUpperBound = DailyForecast + Margin", 
         "Quantifies demand uncertainty over extended forecast horizons", 
         "Standard deviation of daily sales (sigma_d), forecast day index (h)", 
         "95% statistical confidence upper and lower bands", 
         "Z=1.65 ensures 95% service level protection against peak variations."),
        
        ("Statistical Safety Stock (SS)", 
         "SS = ceil(Z * sigma_d * sqrt(LeadTimeDays))\nwhere Z = 1.65 (95% Cycle Service Level)", 
         "Computes dynamic buffer stock absorbing supplier delivery lead-time volatility", 
         "Vendor delivery lead time (L in days), daily sales std dev (sigma_d)", 
         "Safety Stock floor units (SS)", 
         "Protects against supplier stockouts without tying up excessive working capital."),
        
        ("Dynamic Reorder Point (s)", 
         "Dynamic_ROP = ceil(LeadTimeDemand + SafetyStock)\nTrigger: CurrentStock <= Dynamic_ROP or CurrentStock <= Static_ROP", 
         "Identifies exact threshold when purchase order must be initiated", 
         "Lead Time Demand (LTD), Safety Stock (SS), Current shelf stock", 
         "Boolean reorder trigger flag", 
         "Proactive warning triggered before physical stock depletes during delivery turnaround."),
        
        ("Target Base-Stock Level (S)", 
         "TargetStock (S) = ceil(LeadTimeDemand + ReviewPeriodDemand + SafetyStock)\nReview Period = 7 days", 
         "Order-up-to ceiling level covering delivery latency plus ordering cycle", 
         "LTD, RPD (7 days), Safety Stock", 
         "Target inventory units", 
         "Ensures store holds adequate buffer until the subsequent weekly replenishment cycle."),
        
        ("Commercial Pack Rounding", 
         "If SellingPrice <= 15: Q = ceil(RawQty / 10) * 10\nIf SellingPrice <= 70: Q = ceil(RawQty / 5) * 5\nCapacity limit: Q = min(Q, MaxStock - CurrentStock)", 
         "Adjusts mathematical order quantity to match wholesale manufacturer packaging", 
         "Raw deficit (TargetStock - CurrentStock), Unit selling price, Max shelf capacity", 
         "Quantized purchase order quantity (units)", 
         "Wholesale stationery distributors ship pens and erasers in packs of 10 or 20; prevents odd-unit orders.")
    ]

    for r_idx, row in enumerate(models_data, 5):
        ws5.row_dimensions[r_idx].height = 50
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws5.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 2] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    auto_fit_columns(ws5, 6)

    # =========================================================================
    # SHEET 6: ANALYTICS, SIMULATION & XAI
    # =========================================================================
    ws6 = wb.create_sheet(title="Analytics & Simulation")
    add_sheet_header(ws6, "ANALYTICAL TECHNIQUES, SIMULATION & EXPLAINABLE AI", 
                     "Section 6: Stockout Risk Scoring, What-If Simulation Sandbox, and Forecast Error Metrics")

    headers6 = ["Analytical Technique", "Mathematical Formulation", "Score / Range", "Evaluated Triggers & Conditions", "Business Decision Output"]
    style_table_header(ws6, 4, headers6, FILL_STEEL_SECTION)

    analytics_data = [
        ("Multi-Factor Risk Scoring", 
         "RiskScore = min(100, FactorA + FactorB + FactorC + FactorD + FactorE)\nFactor A (Zero/Near Zero): +45 to +100 pts\nFactor B (Lead Time Deficit): +25 to +40 pts\nFactor C (Reorder Level Breach): +20 pts\nFactor D (Sales Acceleration >20%): +15 pts\nFactor E (Upcoming Event Surge): +15 pts", 
         "0 to 100 Score\nSAFE (<30)\nMODERATE (30-59)\nHIGH RISK (>=60)", 
         "Current stock vs LTD runway, reorder threshold breach, recent velocity acceleration, academic event proximity", 
         "Classifies SKUs into Safe, Moderate Risk, or High Risk with automated dashboard alert badges."),
        
        ("Days of Inventory Remaining (DIR)", 
         "DIR = CurrentStock / EffectiveDailyVelocity\nEstimatedStockoutDate = Today + ceil(DIR) days", 
         "Days (e.g. 1.8 days)", 
         "Current shelf stock divided by 7-day or 30-day daily velocity", 
         "Predicts the exact calendar date when shelves will become bare if not replenished."),
        
        ("What-If Simulation Sandbox", 
         "Day-by-day trajectory simulation over horizon (7 to 60 days):\nContrasts Static Fixed-Threshold Policy vs Intelligent Dynamic Policy\nTracks: Stockout Days, Lost Sales Units, Inventory Turnover, Order Triggers", 
         "Multi-metric trajectory trace", 
         "User inputs: Demand multiplier (0.5x to 3.0x), supplier lead time, initial stock, static threshold", 
         "Demonstrates how dynamic event-aware reordering reduces stockout days and lost revenue compared to legacy static reorder rules."),
        
        ("Explainable AI (XAI) Synthesis", 
         "Translates mathematical feature vectors into causal explanations:\n1. Stockout / Lead-Time Deficit Rationale\n2. Academic Event Surge Contribution (% impact)\n3. Sales Trend Acceleration (% vs baseline)\n4. Safety Stock Sizing Rationale", 
         "Structured human-readable text bullets", 
         "LTD, current stock, safety stock, event multiplier, velocity differential", 
         "Provides managers with transparent causal reasons behind every purchase order recommendation rather than an opaque number."),
        
        ("Mean Absolute Error (MAE)", 
         "MAE = (1 / n) * sum(|Actual_i - Forecast_i|)", 
         "Units of items (e.g. 1.25)", 
         "Measures average magnitude of forecast errors regardless of direction", 
         "Quantifies baseline forecasting precision on actual sales data."),
        
        ("Root Mean Square Error (RMSE)", 
         "RMSE = sqrt((1 / n) * sum((Actual_i - Forecast_i)^2))", 
         "Units of items (e.g. 2.10)", 
         "Penalizes large forecast outliers heavily", 
         "Highlights volatility on peak exam surge days where forecast missed by large margins."),
        
        ("Weighted MAPE (WMAPE)", 
         "WMAPE = (sum(|Actual_i - Forecast_i|) / sum(Actual_i)) * 100%", 
         "Percentage (e.g. 12.4%)", 
         "Weighted error percentage avoiding division-by-zero on slow-moving stationery days", 
         "Industry-standard accuracy metric for retail catalog items with intermittent demand."),
        
        ("Forecast Bias", 
         "Bias = (1 / n) * sum(Actual_i - Forecast_i)", 
         "Signed Units (+/-)", 
         "Indicates systematic over-forecasting (negative bias) or under-forecasting (positive bias)", 
         "Allows inventory managers to recalibrate base multipliers if model consistently under-predicts.")
    ]

    for r_idx, row in enumerate(analytics_data, 5):
        ws6.row_dimensions[r_idx].height = 48
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws6.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 2] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    auto_fit_columns(ws6, 5)

    # =========================================================================
    # SHEET 7: LOCALHOST DEPLOYMENT & SOPS
    # =========================================================================
    ws7 = wb.create_sheet(title="Localhost Deployment & SOPs")
    add_sheet_header(ws7, "LOCALHOST DEPLOYMENT & STANDARD OPERATING PROCEDURES", 
                     "Section 7: Step-by-Step Deployment Guide, Port Allocations, Verification Probes, and Role SOPs")

    headers7 = ["Step / Workflow", "Executing Actor", "Command Line / Navigation Path", "Expected Output / Result", "Verification & Health Check Protocol"]
    style_table_header(ws7, 4, headers7, FILL_HEADER)

    deploy_data = [
        ("1. Install Dependencies", "admin / dev", "npm install", "node_modules populated with React 18, Next 14, Prisma, Recharts", "Verify node_modules exists; no missing peer dependencies"),
        ("2. Generate Prisma Client", "admin / dev", "npx prisma generate", "Generated Prisma Client to ./node_modules/@prisma/client", "Imports @prisma/client successfully in TypeScript"),
        ("3. Push Database Schema", "admin / dev", "npx prisma db push", "SQLite dev.db schema synchronized with schema.prisma", "dev.db file created on disk with all 11 tables and indices"),
        ("4. Seed 90-Day Enterprise Data", "admin / dev", "npx tsx prisma/seed.ts", "Seeded 4 users (admin, staff, user1, cashier), 6 categories, 6 suppliers, 24 SKUs, 574 sales records", "Terminal displays: Seeding completed successfully!"),
        ("5. Launch Next.js Server (:3000)", "admin / dev", "npm run dev", "Next.js dev server ready on http://localhost:3000 in ~7 seconds", "curl http://localhost:3000 -> HTTP 200 OK"),
        ("6. (Optional) Run Java Server (:8080)", "admin / dev", "cd backend\njavac -cp \"lib/mysql-connector-j.jar;src\" -d \"bin\" src/model/*.java ...\njava -cp \"bin;lib/mysql-connector-j.jar\" Main", "Java HttpServer started on port 8080 with Virtual Threads", "Invoke-RestMethod http://localhost:8080/api/reports/dashboard -> HTTP 200"),
        ("Health Check 1: Dashboard API", "admin", "Invoke-RestMethod http://localhost:3000/api/dashboard", "Returns JSON: totalProducts: 24, lowStockItems: 9, inventoryValue: 29792.5", "Validates database connectivity and KPI calculation"),
        ("Health Check 2: Admin Login", "admin", "Invoke-RestMethod http://localhost:3000/api/auth/login -Body '{\"username\":\"admin\",\"password\":\"admin123\"}'", "Returns: { success: true, user: { username: 'admin', role: 'ADMIN' } }", "Validates bcrypt hashing and admin authentication"),
        ("Health Check 3: Staff Login", "staff", "Invoke-RestMethod http://localhost:3000/api/auth/login -Body '{\"username\":\"staff\",\"password\":\"staff123\"}'", "Returns: { success: true, user: { username: 'staff', role: 'STAFF' } }", "Validates cashier/staff credential verification"),
        ("Health Check 4: User1 Login", "user1", "Invoke-RestMethod http://localhost:3000/api/auth/login -Body '{\"username\":\"user1\",\"password\":\"user123\"}'", "Returns: { success: true, user: { username: 'user1', role: 'STAFF' } }", "Validates inventory lead credential verification"),
        ("SOP A: Morning Store Inspection", "admin", "Open http://localhost:3000 -> Login admin -> Open Reorder View", "Inspects High-Risk stock items, approves replenishment PO, reviews academic calendar", "Ensures supplier orders placed before 11:00 AM cutoff"),
        ("SOP B: POS Counter Billing", "staff", "Open http://localhost:3000 -> Login staff -> Scan Barcode / SKU -> Click Checkout", "Decrements physical stock count atomically; prints thermal receipt for walk-in student", "Zero discrepancy between physical shelf count and ledger"),
        ("SOP C: Stock Intake & Damage Log", "user1", "Open http://localhost:3000 -> Login user1 -> Inventory Ops -> Inward / Damaged", "Receives wholesale cartons, logs damaged spiral pads with reason codes, runs What-If shock simulation", "Non-repudiable audit log entry recorded under actor user1")
    ]

    for r_idx, row in enumerate(deploy_data, 5):
        ws7.row_dimensions[r_idx].height = 42
        fill_to_use = FILL_LIGHT_ROW if r_idx % 2 == 0 else PatternFill(fill_type=None)
        for c_idx, val in enumerate(row, 1):
            cell = ws7.cell(row=r_idx, column=c_idx, value=val)
            cell.font = FONT_MONO if c_idx in [1, 3] else FONT_REGULAR
            cell.fill = fill_to_use
            cell.border = THIN_BORDER
            cell.alignment = Alignment(horizontal="center" if c_idx == 2 else "left", vertical="center", wrap_text=True)

    auto_fit_columns(ws7, 5)

    # ------------------ SAVE WORKBOOK TO TARGET PATHS ------------------
    for path in output_filepaths:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        wb.save(path)
        print(f"Generated Excel Runbook at: {path}")

if __name__ == "__main__":
    output_files = [
        "d:/inventory management/RUNBOOK.xlsx",
        "d:/inventory management/docs/RUNBOOK.xlsx"
    ]
    create_excel_runbook(output_files)
