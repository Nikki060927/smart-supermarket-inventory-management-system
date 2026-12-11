export interface NavSubItem {
  id: string;
  label: string;
  description: string;
  adminOnly?: boolean;
  highlight?: boolean;
}

export interface NavCategory {
  id: string;
  title: string;
  shortDesc: string;
  items: NavSubItem[];
}

export const NAV_CATEGORIES: NavCategory[] = [
  {
    id: "billing-overview",
    title: "Billing & Overview",
    shortDesc: "Daily counter sales and store summary",
    items: [
      {
        id: "pos",
        label: "POS Billing",
        description: "Create customer bills, apply discounts, and print receipts.",
        highlight: true,
        adminOnly: false,
      },
      {
        id: "dashboard",
        label: "Store Overview",
        description: "Today's sales, stock health, and quick store shortcuts.",
        adminOnly: false,
      },
    ],
  },
  {
    id: "inventory-stock",
    title: "Inventory & Stock",
    shortDesc: "Products, shelf stock, categories, and suppliers",
    items: [
      {
        id: "products",
        label: "Products & Prices",
        description: "View or edit items, selling prices, barcodes, and shelf spots.",
        adminOnly: false,
      },
      {
        id: "inventory",
        label: "Stock In / Out",
        description: "Record new stock deliveries, damages, or manual adjustments.",
        adminOnly: false,
      },
      {
        id: "categories",
        label: "Categories",
        description: "Organize supermarket products into neat store departments.",
        adminOnly: true,
      },
      {
        id: "suppliers",
        label: "Suppliers",
        description: "Manage wholesale vendors, contacts, and delivery lead times.",
        adminOnly: true,
      },
    ],
  },
  {
    id: "alerts-planning",
    title: "Alerts & Planning",
    shortDesc: "Low stock warnings, smart reorder, and exam seasons",
    items: [
      {
        id: "alerts",
        label: "Low Stock Alerts",
        description: "Items running low or close to running out on shelves.",
        adminOnly: false,
      },
      {
        id: "reorder",
        label: "Smart Reorder",
        description: "Recommended purchase quantities based on upcoming demand.",
        adminOnly: true,
      },
      {
        id: "forecasting",
        label: "Demand Forecast",
        description: "Expected daily sales trends for each product.",
        adminOnly: true,
      },
      {
        id: "events",
        label: "Seasonal & Rush Events",
        description: "Payday rushes, festival weeks, and school reopening dates.",
        adminOnly: true,
      },
      {
        id: "simulation",
        label: "What-If Planner",
        description: "Test how exam surges or supplier delays affect your stock.",
        adminOnly: true,
      },
    ],
  },
  {
    id: "reports-settings",
    title: "Reports & Settings",
    shortDesc: "Sales reports, CSV exports, activity log, and store setup",
    items: [
      {
        id: "analytics",
        label: "Sales Analytics",
        description: "Top-selling items, category revenue, and profit insights.",
        adminOnly: true,
      },
      {
        id: "reports",
        label: "Reports & CSV",
        description: "Download sales, stock, and reorder reports for Excel.",
        adminOnly: true,
      },
      {
        id: "audit",
        label: "Activity Log",
        description: "Full history of stock changes, bills, and approvals.",
        adminOnly: true,
      },
      {
        id: "settings",
        label: "Store Settings",
        description: "Configure store name, tax/GST defaults, and demo data.",
        adminOnly: true,
      },
    ],
  },
];

export function getVisibleCategories(activeRole: "ADMIN" | "CASHIER"): NavCategory[] {
  const isCashier = activeRole === "CASHIER";
  return NAV_CATEGORIES.map((cat) => ({
    ...cat,
    items: isCashier ? cat.items.filter((item) => !item.adminOnly) : cat.items,
  })).filter((cat) => cat.items.length > 0);
}

export function findNavLocation(tabId: string, activeRole: "ADMIN" | "CASHIER") {
  const categories = getVisibleCategories(activeRole);
  for (const category of categories) {
    const item = category.items.find((i) => i.id === tabId);
    if (item) {
      return { category, item };
    }
  }
  const fallbackCategory = categories[0];
  return {
    category: fallbackCategory,
    item: fallbackCategory?.items[0],
  };
}

