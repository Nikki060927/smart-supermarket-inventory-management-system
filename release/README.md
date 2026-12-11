# Smart Supermarket Inventory Management System
## Standalone Executable Distribution Package (Production Release)

This standalone distribution package contains the complete, production-ready **Smart Supermarket Inventory Management System** (Core Java 21 LTS + JDBC + MySQL 8.0 + React 18 SPA).

---

## ðŸ“¦ Package Contents

```text
release/
â”œâ”€â”€ smart-stationery-system.jar       # Self-contained runnable Java application
â”œâ”€â”€ start.bat                         # 1-Click Windows launcher (auto-detects Java & opens browser)
â”œâ”€â”€ start.sh                          # 1-Click Linux / macOS launcher
â”œâ”€â”€ stop.bat                          # Graceful stop script (port 8080)
â”œâ”€â”€ db.properties                     # Database connection settings (URL, user, password)
â”œâ”€â”€ lib/
â”‚   â””â”€â”€ mysql-connector-j.jar         # Official MySQL 8.0 Type 4 JDBC Driver
â”œâ”€â”€ frontend/dist/                    # Pre-compiled high-performance React UI
â”œâ”€â”€ database/
â”‚   â”œâ”€â”€ schema.sql                    # Full MySQL database DDL, constraints & seed data
â”‚   â””â”€â”€ setup_database.bat            # Optional 1-click database initialization script
â””â”€â”€ README.md                         # This documentation guide
```

---

## âš™ï¸ System Requirements

1. **Java Runtime (JRE / JDK):**
   - **Java 21 LTS** or higher (Java 21, 22, 23, 24, 25, 26+)
   - Download free from [Eclipse Adoptium (Temurin)](https://adoptium.net/) or Oracle.
2. **Database:**
   - **MySQL Server 8.0+** running locally or remotely (default port: `3306`).
   - Default database name: `inventory_db`.
3. **Web Browser:**
   - Any modern browser: Chrome, Edge, Firefox, Safari, Brave.

---

## ðŸš€ Quick Start (Windows)

### Step 1: Configure Database (Optional)
If your MySQL password is not `root`, edit `db.properties` in the root folder:
```properties
db.url=jdbc:mysql://localhost:3306/inventory_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
db.username=root
db.password=YOUR_MYSQL_PASSWORD
```
*(Note: If the `inventory_db` database does not exist yet, the application will automatically create all tables and initial sample data on first launch!)*

### Step 2: One-Click Launch
Double-click **`start.bat`**.

That's it!
- The system checks your Java runtime.
- Initializes the MySQL schema and sample stationery catalog.
- Starts the embedded Java HTTP Server on port `8080`.
- Automatically opens your default web browser at **`http://localhost:8080/`**.

---

## ðŸ§ Quick Start (Linux / macOS)

1. Open your terminal in this directory.
2. Grant execution permission:
   ```bash
   chmod +x start.sh
   ```
3. Run the script:
   ```bash
   ./start.sh
   ```
4. Access the web app at **`http://localhost:8080/`**.

---

## ðŸ”‘ Default Login Credentials

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` | `admin123` | Full Access: POS Billing, Products, Categories, Suppliers, Stock Audit, Financial Reports |
| **Staff Member 1** | `staff1` | `staff123` | Operational Access: POS Billing, Stock Inward / Outward / Damaged Logging |
| **Staff Member 2** | `staff2` | `staff123` | Operational Access: POS Billing, Stock Inward / Outward / Damaged Logging |

---

## ðŸ› ï¸ Advanced Options

### Running on a Custom Port
You can specify a custom port by passing it to the script or command line:
```bash
# Windows
start.bat 9090

# Command Line (Any OS)
java -jar smart-stationery-system.jar 9090
```

### Environment Variable Overrides
The application supports standard environment variables for containerized / 12-factor cloud deployment:
- `PORT` (e.g. `8080`)
- `DB_URL` (e.g. `jdbc:mysql://mysql-host:3306/inventory_db`)
- `DB_USERNAME` (e.g. `stationery_user`)
- `DB_PASSWORD` (e.g. `secure_password`)

---

## ðŸŒŸ Key Application Features

1. **Edge-to-Edge Responsive UI:** Full-screen dashboard and POS interface with clear, enlarged typography and comfortable button heights.
2. **Multiple Item POS Billing:** Select products, dynamic cart register, real-time stock ceiling guard, and live subtotal calculations.
3. **Printable Tax Invoices:** Dedicated thermal (80mm) and A4 printable receipts with store branding, GST details, itemized breakdown, and historical reprint support.
4. **Non-Repudiable Stock Movement Audit:** Complete transaction ledger tracking every inward delivery, outward sale, and damaged write-off with timestamps.
5. **Inventory Financial Analytics:** Automatic calculation of stock valuation, low-stock reorder recommendations, and 1-click CSV report exports.
