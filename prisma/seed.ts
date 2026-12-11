import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding for FreshMart Supermarket & General Store...");

  // 1. Clean existing records in reverse dependency order
  await prisma.auditLog.deleteMany({});
  await prisma.forecast.deleteMany({});
  await prisma.reorderRecommendation.deleteMany({});
  await prisma.damagedStock.deleteMany({});
  await prisma.inventoryTransaction.deleteMany({});
  await prisma.saleItem.deleteMany({});
  await prisma.sale.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.supplier.deleteMany({});
  await prisma.category.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.storeSetting.deleteMany({});

  console.log("🧹 Cleaned old records.");

  // 2. Seed Store Settings
  await prisma.storeSetting.createMany({
    data: [
      { key: "STORE_NAME", value: "FreshMart Supermarket & General Store", description: "Store Trade Name" },
      { key: "STORE_ADDRESS", value: "Plot 24, Main Market Road, City Centre", description: "Store Physical Address" },
      { key: "STORE_PHONE", value: "+91 98765 43210", description: "Customer Support Contact" },
      { key: "STORE_EMAIL", value: "support@freshmartstore.com", description: "Official Email Address" },
      { key: "STORE_GSTIN", value: "27AABCF1234F1Z8", description: "Goods & Services Tax ID" },
      { key: "CURRENCY_SYMBOL", value: "₹", description: "Local Currency Symbol" },
      { key: "DEFAULT_TAX_RATE", value: "5.0", description: "Default Sales Tax / GST %" },
      { key: "SERVICE_LEVEL_Z", value: "1.65", description: "Safety stock Z-score for 95% service level" },
      { key: "LOW_STOCK_THRESHOLD_MULTIPLIER", value: "1.0", description: "Multiplier for reorder level warnings" },
    ],
  });

  // 3. Seed Users
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const staffPasswordHash = await bcrypt.hash("staff123", 10);
  const user1PasswordHash = await bcrypt.hash("user123", 10);
  const cashierPasswordHash = await bcrypt.hash("cashier123", 10);

  const adminUser = await prisma.user.create({
    data: {
      username: "admin",
      password: adminPasswordHash,
      fullName: "admin",
      role: "ADMIN",
      email: "admin@freshmartstore.com",
      active: true,
    },
  });

  const staffUser = await prisma.user.create({
    data: {
      username: "staff",
      password: staffPasswordHash,
      fullName: "staff",
      role: "STAFF",
      email: "staff@freshmartstore.com",
      active: true,
    },
  });

  await prisma.user.create({
    data: {
      username: "user1",
      password: user1PasswordHash,
      fullName: "user1",
      role: "STAFF",
      email: "user1@freshmartstore.com",
      active: true,
    },
  });

  await prisma.user.create({
    data: {
      username: "cashier",
      password: cashierPasswordHash,
      fullName: "staff",
      role: "STAFF",
      email: "cashier@freshmartstore.com",
      active: true,
    },
  });

  console.log("👤 Seeded users: admin, staff, user1, cashier");

  // 4. Seed Supermarket Departments / Categories
  const categoriesData = [
    { name: "Dairy, Bakery & Fresh", code: "DAIRY", description: "Milk, bread, eggs, butter, paneer, and daily perishables" },
    { name: "Staples, Grains & Oil", code: "STAPLES", description: "Rice, wheat flour, lentils, cooking oil, sugar, and spices" },
    { name: "Snacks & Beverages", code: "SNACKS", description: "Biscuits, chips, noodles, soft drinks, tea, and coffee" },
    { name: "Personal Care & Hygiene", code: "CARE", description: "Soaps, shampoos, toothpaste, handwash, and skincare" },
    { name: "Household & Cleaning", code: "HOME", description: "Detergents, floor cleaners, dishwash, bulbs, and batteries" },
    { name: "Stationery & School", code: "STAT", description: "Notebooks, pens, A4 paper, glue sticks, and school supplies" },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const created = await prisma.category.create({ data: cat });
    categoryMap.set(cat.code, created.id);
  }
  console.log(`📁 Seeded ${categoryMap.size} supermarket departments.`);

  // 5. Seed Suppliers
  const suppliersData = [
    { name: "Amul & Metro Dairy Distributors", contactPerson: "Rajiv Mehra", phone: "+91 98220 11223", email: "orders@amuldairy-dist.com", address: "Cold Chain Hub, Sector 12", leadTimeDays: 1 },
    { name: "ITC Wholesale Foods", contactPerson: "Anita Roy", phone: "+91 98450 33445", email: "supply@itcfoods.com", address: "APMC Wholesale Yard, Phase 2", leadTimeDays: 3 },
    { name: "Hindustan Unilever Agency", contactPerson: "Sanjay Patel", phone: "+91 97110 55667", email: "sales@hulagency.in", address: "Industrial Area, East Zone", leadTimeDays: 3 },
    { name: "Britannia & PepsiCo Beverages", contactPerson: "Vikram Singh", phone: "+91 99300 77889", email: "dispatch@snacksbev.com", address: "Ring Road Logistics Park", leadTimeDays: 2 },
    { name: "Reckitt Household Supply", contactPerson: "Suresh Gupta", phone: "+91 98140 99001", email: "orders@reckitthome.com", address: "Warehouse Block C, Bypass", leadTimeDays: 4 },
    { name: "Classmate & Reynolds Stationery", contactPerson: "Amit Saxena", phone: "+91 98200 44556", email: "b2b@stationeryhub.com", address: "Trade Arcade, Market Square", leadTimeDays: 3 },
  ];

  const supplierMap = new Map<string, string>();
  for (const sup of suppliersData) {
    const created = await prisma.supplier.create({ data: sup });
    supplierMap.set(sup.name, created.id);
  }
  console.log(`🏭 Seeded ${supplierMap.size} suppliers.`);

  // 6. Seed Supermarket Products (Dairy, Staples, Snacks, Personal Care, Household, Stationery)
  const productsData = [
    // DAIRY & BAKERY
    {
      sku: "8901010001",
      name: "Full Cream Fresh Milk (1 Litre)",
      brand: "Amul Gold",
      description: "Pasteurized full cream milk pouch, daily breakfast essential",
      costPrice: 58.0,
      sellingPrice: 66.0,
      currentStock: 18, // LOW STOCK - Fast daily mover
      minStock: 20,
      maxStock: 140,
      reorderLevel: 35,
      leadTimeDays: 1,
      shelfLocation: "Chiller-A1",
      expiryOffsetDays: 2,
      categoryCode: "DAIRY",
      supplierName: "Amul & Metro Dairy Distributors",
    },
    {
      sku: "8901010002",
      name: "Whole Wheat Brown Bread (400g)",
      brand: "Harvest Gold",
      description: "Freshly baked 100% whole wheat sandwich loaf",
      costPrice: 38.0,
      sellingPrice: 48.0,
      currentStock: 34,
      minStock: 15,
      maxStock: 90,
      reorderLevel: 25,
      leadTimeDays: 1,
      shelfLocation: "Bakery-B1",
      expiryOffsetDays: 2,
      categoryCode: "DAIRY",
      supplierName: "Amul & Metro Dairy Distributors",
    },
    {
      sku: "8901010003",
      name: "Farm Fresh White Eggs (Pack of 12)",
      brand: "Keggs Farm",
      description: "Hygienically packed protein-rich dozen egg tray",
      costPrice: 74.0,
      sellingPrice: 92.0,
      currentStock: 42,
      minStock: 15,
      maxStock: 100,
      reorderLevel: 24,
      leadTimeDays: 1,
      shelfLocation: "Chiller-A2",
      expiryOffsetDays: 6,
      categoryCode: "DAIRY",
      supplierName: "Amul & Metro Dairy Distributors",
    },
    {
      sku: "8901010004",
      name: "Salted Table Butter (500g)",
      brand: "Amul Butter",
      description: "Classic creamy salted pasteurized butter brick",
      costPrice: 245.0,
      sellingPrice: 285.0,
      currentStock: 9, // CRITICAL STOCK
      minStock: 12,
      maxStock: 60,
      reorderLevel: 18,
      leadTimeDays: 2,
      shelfLocation: "Chiller-A3",
      expiryOffsetDays: 20,
      categoryCode: "DAIRY",
      supplierName: "Amul & Metro Dairy Distributors",
    },
    {
      sku: "8901010005",
      name: "Fresh Malai Paneer (200g Pack)",
      brand: "Mother Dairy",
      description: "Soft vacuum-sealed cottage cheese block",
      costPrice: 78.0,
      sellingPrice: 95.0,
      currentStock: 26,
      minStock: 10,
      maxStock: 60,
      reorderLevel: 16,
      leadTimeDays: 1,
      shelfLocation: "Chiller-A4",
      expiryOffsetDays: 3,
      categoryCode: "DAIRY",
      supplierName: "Amul & Metro Dairy Distributors",
    },

    // STAPLES, GRAINS & OIL
    {
      sku: "8902010001",
      name: "Aged Basmati Rice (5 kg Bag)",
      brand: "India Gate Classic",
      description: "Long-grain aromatic aged basmati rice family pack",
      costPrice: 480.0,
      sellingPrice: 575.0,
      currentStock: 44,
      minStock: 15,
      maxStock: 100,
      reorderLevel: 25,
      leadTimeDays: 3,
      shelfLocation: "Aisle-1A",
      expiryOffsetDays: 120,
      categoryCode: "STAPLES",
      supplierName: "ITC Wholesale Foods",
    },
    {
      sku: "8902010002",
      name: "Whole Wheat Chakki Atta (5 kg)",
      brand: "Aashirvaad",
      description: "Stone-ground 100% MP Sharbati wheat flour",
      costPrice: 215.0,
      sellingPrice: 265.0,
      currentStock: 56,
      minStock: 20,
      maxStock: 120,
      reorderLevel: 30,
      leadTimeDays: 3,
      shelfLocation: "Aisle-1B",
      expiryOffsetDays: 5,
      categoryCode: "STAPLES",
      supplierName: "ITC Wholesale Foods",
    },
    {
      sku: "8902010003",
      name: "Refined Sunflower Cooking Oil (1 L)",
      brand: "Fortune Sunlite",
      description: "Light heart-healthy refined sunflower oil pouch",
      costPrice: 122.0,
      sellingPrice: 148.0,
      currentStock: 14, // LOW STOCK
      minStock: 25,
      maxStock: 160,
      reorderLevel: 40,
      leadTimeDays: 3,
      shelfLocation: "Aisle-2A",
      expiryOffsetDays: 90,
      categoryCode: "STAPLES",
      supplierName: "ITC Wholesale Foods",
    },
    {
      sku: "8902010004",
      name: "Unpolished Toor Dal (1 kg)",
      brand: "Tata Sampann",
      description: "High-protein unpolished yellow pigeon peas",
      costPrice: 148.0,
      sellingPrice: 178.0,
      currentStock: 38,
      minStock: 15,
      maxStock: 90,
      reorderLevel: 22,
      leadTimeDays: 3,
      shelfLocation: "Aisle-2B",
      expiryOffsetDays: 10,
      categoryCode: "STAPLES",
      supplierName: "ITC Wholesale Foods",
    },
    {
      sku: "8902010005",
      name: "Iodized Crystal Salt (1 kg)",
      brand: "Tata Salt",
      description: "Vacuum-evaporated pure iodized cooking salt",
      costPrice: 22.0,
      sellingPrice: 28.0,
      currentStock: 120,
      minStock: 30,
      maxStock: 250,
      reorderLevel: 50,
      leadTimeDays: 3,
      shelfLocation: "Aisle-2C",
      categoryCode: "STAPLES",
      supplierName: "ITC Wholesale Foods",
    },

    // SNACKS & BEVERAGES
    {
      sku: "8903010001",
      name: "Instant Masala Noodles (Pack of 4)",
      brand: "Maggi 2-Minute",
      description: "Family 4-pack instant masala noodles",
      costPrice: 48.0,
      sellingPrice: 60.0,
      currentStock: 88,
      minStock: 25,
      maxStock: 200,
      reorderLevel: 45,
      leadTimeDays: 2,
      shelfLocation: "Aisle-3A",
      categoryCode: "SNACKS",
      supplierName: "Britannia & PepsiCo Beverages",
    },
    {
      sku: "8903010002",
      name: "Classic Salted Potato Chips (90g)",
      brand: "Lay's Classic",
      description: "Crispy party-pack salted potato chips",
      costPrice: 38.0,
      sellingPrice: 50.0,
      currentStock: 65,
      minStock: 20,
      maxStock: 160,
      reorderLevel: 35,
      leadTimeDays: 2,
      shelfLocation: "Aisle-3B",
      categoryCode: "SNACKS",
      supplierName: "Britannia & PepsiCo Beverages",
    },
    {
      sku: "8903010003",
      name: "Marie Gold Tea Biscuits (250g)",
      brand: "Britannia",
      description: "Light crispy wheat biscuits for tea time",
      costPrice: 28.0,
      sellingPrice: 35.0,
      currentStock: 92,
      minStock: 25,
      maxStock: 180,
      reorderLevel: 40,
      leadTimeDays: 2,
      shelfLocation: "Aisle-3C",
      categoryCode: "SNACKS",
      supplierName: "Britannia & PepsiCo Beverages",
    },
    {
      sku: "8903010004",
      name: "Sparkling Cola Drink (750 ml Bottle)",
      brand: "Pepsi",
      description: "Chilled 750ml PET bottle carbonated beverage",
      costPrice: 32.0,
      sellingPrice: 42.0,
      currentStock: 12, // LOW STOCK
      minStock: 24,
      maxStock: 180,
      reorderLevel: 40,
      leadTimeDays: 2,
      shelfLocation: "Cooler-B1",
      categoryCode: "SNACKS",
      supplierName: "Britannia & PepsiCo Beverages",
    },
    {
      sku: "8903010005",
      name: "Strong CTC Assam Tea (250g Pack)",
      brand: "Red Label",
      description: "Rich aroma Assam leaf blend tea pack",
      costPrice: 112.0,
      sellingPrice: 140.0,
      currentStock: 46,
      minStock: 15,
      maxStock: 100,
      reorderLevel: 25,
      leadTimeDays: 3,
      shelfLocation: "Aisle-4A",
      categoryCode: "SNACKS",
      supplierName: "Hindustan Unilever Agency",
    },

    // PERSONAL CARE & HYGIENE
    {
      sku: "8904010001",
      name: "Creamy Moisturizing Bath Soap (Pack of 3)",
      brand: "Dove",
      description: "Gentle cleansing beauty bar multipack (3 x 100g)",
      costPrice: 145.0,
      sellingPrice: 180.0,
      currentStock: 39,
      minStock: 12,
      maxStock: 90,
      reorderLevel: 22,
      leadTimeDays: 3,
      shelfLocation: "Aisle-5A",
      categoryCode: "CARE",
      supplierName: "Hindustan Unilever Agency",
    },
    {
      sku: "8904010002",
      name: "Herbal Mint Toothpaste (200g)",
      brand: "Colgate MaxFresh",
      description: "Cooling crystal mint cavity protection toothpaste",
      costPrice: 88.0,
      sellingPrice: 115.0,
      currentStock: 52,
      minStock: 15,
      maxStock: 110,
      reorderLevel: 28,
      leadTimeDays: 3,
      shelfLocation: "Aisle-5B",
      categoryCode: "CARE",
      supplierName: "Hindustan Unilever Agency",
    },
    {
      sku: "8904010003",
      name: "Anti-Dandruff Shampoo (340 ml)",
      brand: "Head & Shoulders",
      description: "Cool menthol daily scalp care shampoo",
      costPrice: 245.0,
      sellingPrice: 310.0,
      currentStock: 8, // CRITICAL RISK
      minStock: 12,
      maxStock: 70,
      reorderLevel: 18,
      leadTimeDays: 3,
      shelfLocation: "Aisle-5C",
      categoryCode: "CARE",
      supplierName: "Hindustan Unilever Agency",
    },
    {
      sku: "8904010004",
      name: "Liquid Handwash Refill Pouch (750 ml)",
      brand: "Dettol Original",
      description: "Germ protection pine liquid handwash value refill",
      costPrice: 95.0,
      sellingPrice: 125.0,
      currentStock: 31,
      minStock: 12,
      maxStock: 80,
      reorderLevel: 20,
      leadTimeDays: 4,
      shelfLocation: "Aisle-5D",
      categoryCode: "CARE",
      supplierName: "Reckitt Household Supply",
    },

    // HOUSEHOLD & CLEANING
    {
      sku: "8905010001",
      name: "Matic Front-Load Detergent Powder (2 kg)",
      brand: "Surf Excel",
      description: "Stain-removal washing machine detergent pack",
      costPrice: 340.0,
      sellingPrice: 415.0,
      currentStock: 28,
      minStock: 10,
      maxStock: 70,
      reorderLevel: 18,
      leadTimeDays: 3,
      shelfLocation: "Aisle-6A",
      categoryCode: "HOME",
      supplierName: "Hindustan Unilever Agency",
    },
    {
      sku: "8905010002",
      name: "Lemon Dishwash Gel Bottle (500 ml)",
      brand: "Vim Gel",
      description: "Concentrated grease-cutting lemon dishwash liquid",
      costPrice: 92.0,
      sellingPrice: 118.0,
      currentStock: 47,
      minStock: 15,
      maxStock: 100,
      reorderLevel: 25,
      leadTimeDays: 4,
      shelfLocation: "Aisle-6B",
      categoryCode: "HOME",
      supplierName: "Hindustan Unilever Agency",
    },
    {
      sku: "8905010003",
      name: "Citrus Disinfectant Floor Cleaner (1 L)",
      brand: "Lizol",
      description: "99.9% germ-kill citrus surface & floor cleaner",
      costPrice: 165.0,
      sellingPrice: 205.0,
      currentStock: 6, // CRITICAL STOCK
      minStock: 12,
      maxStock: 75,
      reorderLevel: 20,
      leadTimeDays: 4,
      shelfLocation: "Aisle-6C",
      categoryCode: "HOME",
      supplierName: "Reckitt Household Supply",
    },
    {
      sku: "8905010004",
      name: "9W Cool Daylight LED Bulb",
      brand: "Philips Ace",
      description: "Energy-saving B22 base 9W LED home bulb",
      costPrice: 75.0,
      sellingPrice: 110.0,
      currentStock: 55,
      minStock: 15,
      maxStock: 120,
      reorderLevel: 25,
      leadTimeDays: 4,
      shelfLocation: "Aisle-7A",
      categoryCode: "HOME",
      supplierName: "Reckitt Household Supply",
    },
    {
      sku: "8905010005",
      name: "Alkaline AA Batteries (Pack of 4)",
      brand: "Duracell",
      description: "Long-lasting AA cells for remotes, clocks, and toys",
      costPrice: 110.0,
      sellingPrice: 150.0,
      currentStock: 36,
      minStock: 12,
      maxStock: 90,
      reorderLevel: 20,
      leadTimeDays: 4,
      shelfLocation: "Counter-C1",
      categoryCode: "HOME",
      supplierName: "Reckitt Household Supply",
    },

    // STATIONERY & SCHOOL SUPPLIES (kept as part of supermarket)
    {
      sku: "8906010001",
      name: "Blue Ballpoint Pen (0.7mm)",
      brand: "Reynolds 045",
      description: "Smooth-flowing everyday ballpoint pen",
      costPrice: 6.5,
      sellingPrice: 10.0,
      currentStock: 115,
      minStock: 30,
      maxStock: 300,
      reorderLevel: 50,
      leadTimeDays: 3,
      shelfLocation: "Aisle-8A",
      categoryCode: "STAT",
      supplierName: "Classmate & Reynolds Stationery",
    },
    {
      sku: "8906010002",
      name: "Long Ruled Notebook (172 Pages)",
      brand: "Classmate",
      description: "Single-ruled bright white paper student notebook",
      costPrice: 42.0,
      sellingPrice: 65.0,
      currentStock: 78,
      minStock: 25,
      maxStock: 200,
      reorderLevel: 40,
      leadTimeDays: 3,
      shelfLocation: "Aisle-8B",
      categoryCode: "STAT",
      supplierName: "Classmate & Reynolds Stationery",
    },
    {
      sku: "8906010003",
      name: "A4 Copy Paper Ream (500 Sheets)",
      brand: "JK Copier 75GSM",
      description: "Bright white multi-purpose printer & office paper",
      costPrice: 230.0,
      sellingPrice: 295.0,
      currentStock: 11, // LOW STOCK
      minStock: 15,
      maxStock: 80,
      reorderLevel: 22,
      leadTimeDays: 3,
      shelfLocation: "Aisle-8C",
      categoryCode: "STAT",
      supplierName: "Classmate & Reynolds Stationery",
    },
    {
      sku: "8906010004",
      name: "PVA Solid Glue Stick (15g)",
      brand: "Faber-Castell",
      description: "Washable craft & school glue stick",
      costPrice: 18.0,
      sellingPrice: 30.0,
      currentStock: 45,
      minStock: 15,
      maxStock: 120,
      reorderLevel: 25,
      leadTimeDays: 3,
      shelfLocation: "Aisle-8D",
      categoryCode: "STAT",
      supplierName: "Classmate & Reynolds Stationery",
    },
    {
      sku: "8906010005",
      name: "Mathematical Geometry Instrument Box",
      brand: "Camlin Nova",
      description: "Complete compass, divider, scale, and protractor set",
      costPrice: 85.0,
      sellingPrice: 140.0,
      currentStock: 24,
      minStock: 10,
      maxStock: 80,
      reorderLevel: 18,
      leadTimeDays: 3,
      shelfLocation: "Aisle-8E",
      categoryCode: "STAT",
      supplierName: "Classmate & Reynolds Stationery",
    },
  ];

  const today = new Date();
  const addDays = (d: Date, n: number) => {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + n);
    return copy;
  };

  const productMap = new Map<string, any>();
  for (const p of productsData as any[]) {
    const categoryId = categoryMap.get(p.categoryCode)!;
    const supplierId = supplierMap.get(p.supplierName) || null;

    const created = await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        description: p.description,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        currentStock: p.currentStock,
        minStock: p.minStock,
        maxStock: p.maxStock,
        reorderLevel: p.reorderLevel,
        leadTimeDays: p.leadTimeDays,
        shelfLocation: p.shelfLocation,
        expiryDate: typeof p.expiryOffsetDays === "number" ? addDays(today, p.expiryOffsetDays) : null,
        status: "ACTIVE",
        categoryId,
        supplierId,
      },
    });
    productMap.set(p.sku, created);
  }
  console.log(`📦 Seeded ${productMap.size} supermarket products across 6 departments.`);

  // 7. Seed Supermarket Rush & Seasonal Calendar Events

  const eventsData = [
    {
      name: "Month-End Payday & Grocery Stockup Rush",
      eventType: "FESTIVAL",
      startDate: addDays(today, 3),
      endDate: addDays(today, 10),
      demandImpact: 1.4,
      affectedCategories: "STAPLES,DAIRY,CARE,HOME",
      notes: "High family basket volume for rice, flour, cooking oil, detergents, and dairy.",
    },
    {
      name: "Festive Season & Family Celebration Week",
      eventType: "FESTIVAL",
      startDate: addDays(today, 25),
      endDate: addDays(today, 35),
      demandImpact: 1.6,
      affectedCategories: "SNACKS,DAIRY,STAPLES,HOME",
      notes: "Peak demand for snacks, cold drinks, butter, paneer, and home cleaning supplies.",
    },
    {
      name: "School Reopening & Stationery Rush",
      eventType: "SCHOOL_REOPENING",
      startDate: addDays(today, 45),
      endDate: addDays(today, 58),
      demandImpact: 1.5,
      affectedCategories: "STAT,SNACKS",
      notes: "Surge in notebooks, pens, geometry sets, plus lunchbox snacks and biscuits.",
    },
    {
      name: "Past Super Saver Weekend Sale",
      eventType: "NORMAL_PERIOD",
      startDate: addDays(today, -35),
      endDate: addDays(today, -30),
      demandImpact: 1.45,
      affectedCategories: "ALL",
      notes: "Store-wide promotional weekend driving 45% higher footfall.",
    },
  ];

  for (const ev of eventsData) {
    await prisma.event.create({ data: ev });
  }
  console.log(`📅 Seeded ${eventsData.length} supermarket rush & seasonal events.`);

  // 8. Seed Historical Sales Dataset (90 days)
  console.log("📊 Generating 90-day supermarket sales dataset...");
  const productList = Array.from(productMap.values());
  let invoiceSeq = 1001;

  for (let daysAgo = 90; daysAgo >= 0; daysAgo--) {
    const saleDate = addDays(today, -daysAgo);
    const dayOfWeek = saleDate.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isPromoWindow = daysAgo >= 30 && daysAgo <= 35;

    let txCount = isWeekend ? 7 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * 4);
    if (isPromoWindow) txCount = Math.floor(txCount * 1.4);

    for (let t = 0; t < txCount; t++) {
      const invoiceNo = `INV-${saleDate.getFullYear()}${(saleDate.getMonth() + 1).toString().padStart(2, "0")}-${invoiceSeq++}`;

      const itemCount = 2 + Math.floor(Math.random() * 3);
      const chosenProducts: any[] = [];
      while (chosenProducts.length < itemCount) {
        const randProduct = productList[Math.floor(Math.random() * productList.length)];
        if (!chosenProducts.some((p) => p.id === randProduct.id)) {
          chosenProducts.push(randProduct);
        }
      }

      let subtotal = 0;
      const currentSaleItems: any[] = [];

      for (const prod of chosenProducts) {
        let qty = 1;
        if (prod.sellingPrice <= 50) {
          qty = 1 + Math.floor(Math.random() * 4);
        } else if (prod.sellingPrice <= 150) {
          qty = 1 + Math.floor(Math.random() * 2);
        } else {
          qty = 1 + (Math.random() > 0.85 ? 1 : 0);
        }

        const itemSubtotal = prod.sellingPrice * qty;
        subtotal += itemSubtotal;

        currentSaleItems.push({
          productId: prod.id,
          quantity: qty,
          unitPrice: prod.sellingPrice,
          costPrice: prod.costPrice,
          subtotal: itemSubtotal,
          createdAt: saleDate,
        });
      }

      const discount = Math.random() > 0.78 ? Math.round(subtotal * 0.05) : 0;
      const tax = Math.round((subtotal - discount) * 0.05 * 100) / 100;
      const grandTotal = Math.round((subtotal - discount + tax) * 100) / 100;

      const pModes = ["CASH", "UPI", "UPI", "CARD"];
      const pMethod = pModes[Math.floor(Math.random() * pModes.length)];

      await prisma.sale.create({
        data: {
          invoiceNo,
          subtotal,
          discount,
          tax,
          grandTotal,
          paymentMethod: pMethod,
          cashierId: Math.random() > 0.3 ? staffUser.id : adminUser.id,
          customerName: Math.random() > 0.55 ? `Customer ${Math.floor(100 + Math.random() * 900)}` : "Walk-in Shopper",
          customerPhone: Math.random() > 0.7 ? `98${Math.floor(10000000 + Math.random() * 90000000)}` : null,
          createdAt: saleDate,
          items: {
            create: currentSaleItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              costPrice: item.costPrice,
              subtotal: item.subtotal,
              createdAt: item.createdAt,
            })),
          },
        },
      });

      for (const item of currentSaleItems) {
        await prisma.inventoryTransaction.create({
          data: {
            productId: item.productId,
            transactionType: "SALE",
            quantity: -item.quantity,
            unitPrice: item.unitPrice,
            balanceStock: 40,
            referenceNo: invoiceNo,
            reason: "POS Supermarket Checkout",
            userId: staffUser.id,
            createdAt: saleDate,
          },
        });
      }
    }
  }
  console.log(`✅ Created ${invoiceSeq - 1001} historical supermarket bills.`);

  // 9. Seed Inward Restock Deliveries
  const inwardItems = [
    { sku: "8901010001", qty: 120, ref: "PO-2026-101", daysAgo: 10, remarks: "Daily cold-chain milk delivery" },
    { sku: "8902010001", qty: 60, ref: "PO-2026-102", daysAgo: 14, remarks: "Monthly basmati rice pallet" },
    { sku: "8903010001", qty: 100, ref: "PO-2026-103", daysAgo: 9, remarks: "Snacks & noodles wholesale crate" },
    { sku: "8905010001", qty: 40, ref: "PO-2026-104", daysAgo: 12, remarks: "Household detergent restock" },
    { sku: "8906010001", qty: 150, ref: "PO-2026-105", daysAgo: 16, remarks: "Stationery aisle restock" },
  ];

  for (const inw of inwardItems) {
    const prod = productMap.get(inw.sku);
    if (!prod) continue;
    await prisma.inventoryTransaction.create({
      data: {
        productId: prod.id,
        transactionType: "INWARD",
        quantity: inw.qty,
        unitPrice: prod.costPrice,
        balanceStock: prod.currentStock,
        referenceNo: inw.ref,
        reason: "Supplier Restock Delivery",
        remarks: inw.remarks,
        userId: adminUser.id,
        createdAt: addDays(today, -inw.daysAgo),
      },
    });
  }

  // 10. Seed Damaged Stock Records
  const damagedEntries = [
    { sku: "8901010001", qty: 3, reason: "Leaking milk pouches during crate unloading", reportedBy: "staff", daysAgo: 4 },
    { sku: "8901010003", qty: 2, reason: "Cracked egg trays in transit", reportedBy: "admin", daysAgo: 7 },
    { sku: "8903010004", qty: 2, reason: "Damaged bottle caps on shelf", reportedBy: "staff", daysAgo: 5 },
    { sku: "8905010003", qty: 1, reason: "Floor cleaner seal broken", reportedBy: "user1", daysAgo: 3 },
  ];

  for (const dmg of damagedEntries) {
    const prod = productMap.get(dmg.sku);
    if (!prod) continue;
    await prisma.damagedStock.create({
      data: {
        productId: prod.id,
        quantity: dmg.qty,
        damageReason: dmg.reason,
        remarks: "Written off under store shrinkage policy",
        reportedBy: dmg.reportedBy,
        reportedDate: addDays(today, -dmg.daysAgo),
        createdAt: addDays(today, -dmg.daysAgo),
      },
    });

    await prisma.inventoryTransaction.create({
      data: {
        productId: prod.id,
        transactionType: "DAMAGE",
        quantity: -dmg.qty,
        unitPrice: prod.costPrice,
        balanceStock: prod.currentStock,
        referenceNo: `DMG-${prod.sku}`,
        reason: dmg.reason,
        remarks: "Damaged inventory deduction",
        userId: adminUser.id,
        createdAt: addDays(today, -dmg.daysAgo),
      },
    });
  }

  // 11. Seed Initial Reorder Recommendations
  const reorderSample = [
    {
      sku: "8901010004",
      currentStock: 9,
      predictedDemand: 28,
      safetyStock: 10,
      leadTimeDays: 2,
      recommendedQty: 30,
      riskLevel: "HIGH_RISK",
      reason: "Salted Table Butter stock (9) is below safety stock (10) ahead of Payday Rush (+40%).",
      explanation: [
        { factor: "Event Impact", detail: "Month-End Payday & Grocery Stockup Rush starts in 3 days (+40% dairy demand)." },
        { factor: "Stock vs Lead Time", detail: "Current 9 packs will sell out in ~1.5 days before 2-day delivery." },
        { factor: "Recommended Action", detail: "Order 30 packs from Amul & Metro Dairy Distributors." },
      ],
    },
    {
      sku: "8905010003",
      currentStock: 6,
      predictedDemand: 24,
      safetyStock: 10,
      leadTimeDays: 4,
      recommendedQty: 30,
      riskLevel: "HIGH_RISK",
      reason: "Floor Cleaner stock (6) cannot cover 4-day supplier lead time.",
      explanation: [
        { factor: "Near Zero Stock", detail: "Only 6 bottles left on Aisle-6C against 12-unit minimum." },
        { factor: "Lead Time Exposure", detail: "Supplier takes 4 days to deliver; expected demand is 11 bottles." },
        { factor: "Recommended Action", detail: "Place urgent order for 30 bottles from Reckitt Household Supply." },
      ],
    },
    {
      sku: "8904010003",
      currentStock: 8,
      predictedDemand: 22,
      safetyStock: 9,
      leadTimeDays: 3,
      recommendedQty: 24,
      riskLevel: "HIGH_RISK",
      reason: "Anti-Dandruff Shampoo (8) is below minimum floor (12).",
      explanation: [
        { factor: "High Velocity", detail: "Steady daily personal care sales with 3-day supplier lead time." },
        { factor: "Recommended Action", detail: "Reorder 24 bottles from Hindustan Unilever Agency." },
      ],
    },
    {
      sku: "8902010003",
      currentStock: 14,
      predictedDemand: 48,
      safetyStock: 16,
      leadTimeDays: 3,
      recommendedQty: 45,
      riskLevel: "HIGH_RISK",
      reason: "Sunflower Cooking Oil (14) is critically low before Month-End Grocery Rush.",
      explanation: [
        { factor: "Staple Surge", detail: "Cooking oil demand jumps +40% during payday grocery shopping." },
        { factor: "Recommended Action", detail: "Order 45 pouches from ITC Wholesale Foods." },
      ],
    },
    {
      sku: "8901010001",
      currentStock: 18,
      predictedDemand: 55,
      safetyStock: 18,
      leadTimeDays: 1,
      recommendedQty: 50,
      riskLevel: "MODERATE_RISK",
      reason: "Fresh Milk (18) is below reorder level (35). Daily restock needed.",
      explanation: [
        { factor: "Daily Essential", detail: "Milk sells 20+ pouches per day; 1-day cold-chain replenishment." },
        { factor: "Recommended Action", detail: "Schedule 50 pouches for tomorrow's morning delivery." },
      ],
    },
  ];

  for (const r of reorderSample) {
    const prod = productMap.get(r.sku);
    if (!prod) continue;
    await prisma.reorderRecommendation.create({
      data: {
        productId: prod.id,
        currentStock: r.currentStock,
        predictedDemand: r.predictedDemand,
        safetyStock: r.safetyStock,
        leadTimeDays: r.leadTimeDays,
        recommendedQty: r.recommendedQty,
        riskLevel: r.riskLevel,
        reason: r.reason,
        explanationJson: JSON.stringify(r.explanation),
        status: "PENDING",
      },
    });
  }
  console.log(`💡 Seeded ${reorderSample.length} smart reorder recommendations.`);

  // 12. Seed System Audit Logs
  const auditEntries = [
    { action: "SYSTEM_INIT", entity: "SYSTEM", entityId: "ROOT", details: "FreshMart Supermarket inventory database initialized.", user: adminUser.id },
    { action: "CREATE", entity: "PRODUCT", entityId: "8901010001", details: "Added product 'Full Cream Fresh Milk (1 Litre)'", user: adminUser.id },
    { action: "INWARD", entity: "STOCK", entityId: "PO-2026-101", details: "Received restock delivery of 120 units for Fresh Milk", user: adminUser.id },
    { action: "EVENT_CREATED", entity: "EVENT", entityId: "PAYDAY_RUSH", details: "Scheduled 'Month-End Payday & Grocery Stockup Rush' (+40% impact)", user: adminUser.id },
    { action: "REORDER_RECOMMENDED", entity: "REORDER", entityId: "8901010004", details: "Generated high-risk reorder for Salted Table Butter (Qty 30)", user: adminUser.id },
  ];

  for (const log of auditEntries) {
    await prisma.auditLog.create({
      data: {
        userId: log.user,
        action: log.action,
        entity: log.entity,
        entityId: log.entityId,
        details: log.details,
        ipAddress: "127.0.0.1",
      },
    });
  }

  console.log("🌟 Supermarket seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
