import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const MAX_IMAGES_PER_AD = 7;

export const CATEGORIES = [
  "Motors",
  "Property",
  "Electronics",
  "Fashion",
  "Home & Garden",
  "Sports & Leisure",
  "Services",
  "Jobs",
  "Pets",
  "Baby & Kids",
  "Books & Music",
  "Other",
] as const;

export const CONDITIONS = ["New", "Like New", "Good", "Fair", "Poor"] as const;

export const UK_COUNTIES = [
  "Antrim", "Armagh", "Bedfordshire", "Berkshire", "Bristol", "Buckinghamshire",
  "Cambridgeshire", "Cheshire", "City of London", "Cleveland", "Co Durham",
  "Cornwall", "Cumbria", "Derbyshire", "Devon", "Dorset", "Down", "East Sussex",
  "East Yorkshire", "Essex", "Fermanagh", "Gloucestershire", "Greater London",
  "Greater Manchester", "Hampshire", "Herefordshire", "Hertfordshire",
  "Isle of Wight", "Kent", "Lancashire", "Leicestershire", "Lincolnshire",
  "Londonderry", "Merseyside", "Middlesex", "Norfolk", "North Yorkshire",
  "Northamptonshire", "Northumberland", "Nottinghamshire", "Oxfordshire",
  "Rutland", "Shropshire", "Somerset", "South Yorkshire", "Staffordshire",
  "Suffolk", "Surrey", "Tyne and Wear", "Tyrone", "Warwickshire",
  "West Midlands", "West Sussex", "West Yorkshire", "Wiltshire", "Worcestershire",
  // Ireland
  "Carlow", "Cavan", "Clare", "Cork", "Donegal", "Dublin", "Galway",
  "Kerry", "Kildare", "Kilkenny", "Laois", "Leitrim", "Limerick",
  "Longford", "Louth", "Mayo", "Meath", "Monaghan", "Offaly",
  "Roscommon", "Sligo", "Tipperary", "Waterford", "Westmeath", "Wexford", "Wicklow",
  // Scotland
  "Aberdeen", "Aberdeenshire", "Angus", "Argyll and Bute", "Clackmannanshire",
  "Dumfries and Galloway", "Dundee", "East Ayrshire", "East Dunbartonshire",
  "East Lothian", "East Renfrewshire", "Edinburgh", "Falkirk", "Fife",
  "Glasgow", "Highland", "Inverclyde", "Midlothian", "Moray",
  "North Ayrshire", "North Lanarkshire", "Orkney", "Perth and Kinross",
  "Renfrewshire", "Scottish Borders", "Shetland", "South Ayrshire",
  "South Lanarkshire", "Stirling", "West Dunbartonshire", "West Lothian",
  // Wales
  "Blaenau Gwent", "Bridgend", "Caerphilly", "Cardiff", "Carmarthenshire",
  "Ceredigion", "Conwy", "Denbighshire", "Flintshire", "Gwynedd",
  "Isle of Anglesey", "Merthyr Tydfil", "Monmouthshire", "Neath Port Talbot",
  "Newport", "Pembrokeshire", "Powys", "Rhondda Cynon Taf", "Swansea",
  "Torfaen", "Vale of Glamorgan", "Wrexham",
].sort();

export const PROMOTION_TYPES = ["standard", "featured", "homepage_boost", "premium"] as const;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ads = pgTable("ads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  category: text("category").notNull(),
  condition: text("condition").notNull(),
  country: text("country").notNull().default("United Kingdom"),
  county: text("county").notNull(),
  city: text("city").notNull(),
  images: text("images").array().notNull().default(sql`'{}'::text[]`),
  isFeatured: boolean("is_featured").notNull().default(false),
  isSold: boolean("is_sold").notNull().default(false),
  promotionType: text("promotion_type").notNull().default("standard"),
  featuredUntil: timestamp("featured_until"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  adId: varchar("ad_id").notNull().references(() => ads.id),
  senderId: varchar("sender_id").notNull().references(() => users.id),
  receiverId: varchar("receiver_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const favourites = pgTable("favourites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  adId: varchar("ad_id").notNull().references(() => ads.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  name: true,
  email: true,
  password: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const insertAdSchema = createInsertSchema(ads).omit({
  id: true,
  userId: true,
  createdAt: true,
  isFeatured: true,
  isSold: true,
  featuredUntil: true,
  expiresAt: true,
});
export type InsertAd = z.infer<typeof insertAdSchema>;
export type Ad = typeof ads.$inferSelect;

export const insertMessageSchema = createInsertSchema(messages).pick({
  adId: true,
  receiverId: true,
  content: true,
});
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export const insertFavouriteSchema = createInsertSchema(favourites).pick({
  adId: true,
});
export type InsertFavourite = z.infer<typeof insertFavouriteSchema>;
export type Favourite = typeof favourites.$inferSelect;

export type AdWithUser = Ad & {
  user: Pick<User, "id" | "name" | "email" | "createdAt">;
};

export type MessageWithDetails = Message & {
  sender: Pick<User, "id" | "name">;
  receiver: Pick<User, "id" | "name">;
  ad: Pick<Ad, "id" | "title">;
};
