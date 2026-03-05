import { db } from "./db";
import { users, ads } from "@shared/schema";
import { eq, count } from "drizzle-orm";
import bcrypt from "bcrypt";

export async function seedDatabase() {
  try {
    const [{ value: userCount }] = await db.select({ value: count() }).from(users);
    if (Number(userCount) > 0) return;

    console.log("Seeding database...");

    const hashedPassword = await bcrypt.hash("password123", 10);

    const [user1] = await db.insert(users).values({
      name: "Sarah Johnson",
      email: "sarah@example.com",
      password: hashedPassword,
    }).returning();

    const [user2] = await db.insert(users).values({
      name: "James Wilson",
      email: "james@example.com",
      password: hashedPassword,
    }).returning();

    const [user3] = await db.insert(users).values({
      name: "Emma Clarke",
      email: "emma@example.com",
      password: hashedPassword,
    }).returning();

    const expires = new Date();
    expires.setDate(expires.getDate() + 30);

    await db.insert(ads).values([
      {
        userId: user1.id,
        title: "iPhone 15 Pro Max 256GB Natural Titanium",
        description: "Selling my iPhone 15 Pro Max in Natural Titanium. Only 3 months old, in perfect condition. Comes with original box, charger, and unused EarPods. Screen protector and case included. No scratches or marks. Reason for selling: upgrading to new model.",
        price: "950.00",
        category: "Electronics",
        condition: "Like New",
        country: "United Kingdom",
        county: "Greater London",
        city: "London",
        images: [],
        isFeatured: true,
        promotionType: "featured",
        expiresAt: expires,
      },
      {
        userId: user2.id,
        title: "Volkswagen Golf GTI 2020 - Low Mileage",
        description: "Stunning 2020 Golf GTI in Tornado Red. Full service history, 28,000 miles. Comes with manufacturer warranty until July 2025. Sat-nav, heated seats, parking sensors. One careful owner from new.",
        price: "22500.00",
        category: "Motors",
        condition: "Good",
        country: "United Kingdom",
        county: "Greater Manchester",
        city: "Manchester",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
      {
        userId: user3.id,
        title: "2-Bedroom Flat to Rent - City Centre",
        description: "Beautiful modern 2-bed flat available from 1st March. Open plan kitchen/living room, master bedroom with en-suite, second bedroom, main bathroom. Fully furnished. Close to tram stop and shops. No pets.",
        price: "1200.00",
        category: "Property",
        condition: "New",
        country: "United Kingdom",
        county: "West Yorkshire",
        city: "Leeds",
        images: [],
        isFeatured: true,
        promotionType: "homepage_boost",
        expiresAt: expires,
      },
      {
        userId: user1.id,
        title: "Apple MacBook Pro 14\" M3 Pro - Space Black",
        description: "MacBook Pro 14-inch with M3 Pro chip, 18GB RAM, 512GB SSD. Purchased 2 months ago. AppleCare+ until 2026. Perfect condition, barely used. Original box and accessories included.",
        price: "1750.00",
        category: "Electronics",
        condition: "Like New",
        country: "United Kingdom",
        county: "Edinburgh",
        city: "Edinburgh",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
      {
        userId: user2.id,
        title: "Nike Air Jordan 1 Retro High OG - Size 10",
        description: "Brand new, unworn Nike Air Jordan 1 Retro High OG in Chicago colourway. Size UK 10. Purchased from Nike official store. Selling due to wrong size ordered. Original box included.",
        price: "180.00",
        category: "Fashion",
        condition: "New",
        country: "United Kingdom",
        county: "West Midlands",
        city: "Birmingham",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
      {
        userId: user3.id,
        title: "Dyson V15 Detect Absolute Cordless Vacuum",
        description: "Dyson V15 Detect with full accessories. 12 months old, excellent condition. Includes HEPA filter, all attachments and wall dock. Barely used, only kept as spare. Original packaging.",
        price: "280.00",
        category: "Home & Garden",
        condition: "Good",
        country: "Ireland",
        county: "Dublin",
        city: "Dublin",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
      {
        userId: user1.id,
        title: "Mountain Bike - Trek Marlin 7 - Large Frame",
        description: "Trek Marlin 7 hardtail mountain bike. Large frame, 29\" wheels. RockShox fork, hydraulic disc brakes. 2 years old but well maintained. New tyres fitted last month. Great for trails.",
        price: "450.00",
        category: "Sports & Leisure",
        condition: "Good",
        country: "United Kingdom",
        county: "Bristol",
        city: "Bristol",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
      {
        userId: user2.id,
        title: "Free Sofa - Must Collect This Weekend",
        description: "3-seater sofa in light grey. Some wear on the cushions but still very comfortable. Dimensions 220cm x 85cm. Collection only from our home. Must be taken this weekend as we're moving.",
        price: "0.00",
        category: "Home & Garden",
        condition: "Fair",
        country: "United Kingdom",
        county: "Nottinghamshire",
        city: "Nottingham",
        images: [],
        isFeatured: false,
        promotionType: "standard",
        expiresAt: expires,
      },
    ]);

    console.log("Database seeded successfully");
  } catch (err) {
    console.error("Seeding failed:", err);
  }
}
