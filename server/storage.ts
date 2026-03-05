import { db } from "./db";
import { users, ads, messages, favourites } from "@shared/schema";
import type { User, InsertUser, Ad, InsertAd, Message, InsertMessage, Favourite, AdWithUser, MessageWithDetails } from "@shared/schema";
import { eq, and, desc, ilike, or, gte, lte, isNull, gt, sql } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  createUser(user: InsertUser): Promise<User>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  validatePassword(user: User, password: string): Promise<boolean>;

  createAd(userId: string, ad: InsertAd): Promise<Ad>;
  getAdById(id: string): Promise<AdWithUser | undefined>;
  listAds(filters?: {
    category?: string;
    county?: string;
    keyword?: string;
    minPrice?: number;
    maxPrice?: number;
    condition?: string;
  }): Promise<AdWithUser[]>;
  listAdsByUser(userId: string): Promise<Ad[]>;
  updateAd(id: string, userId: string, ad: Partial<InsertAd>): Promise<Ad | undefined>;
  deleteAd(id: string, userId: string): Promise<boolean>;
  markAdSold(id: string, userId: string): Promise<Ad | undefined>;
  promoteAd(id: string, userId: string, promotionType: string): Promise<Ad | undefined>;

  createMessage(senderId: string, msg: InsertMessage): Promise<Message>;
  getConversations(userId: string): Promise<any[]>;
  getConversation(userId: string, adId: string, otherUserId: string): Promise<MessageWithDetails[]>;

  toggleFavourite(userId: string, adId: string): Promise<{ saved: boolean }>;
  getFavourites(userId: string): Promise<AdWithUser[]>;
  isFavourited(userId: string, adId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const [user] = await db.insert(users).values({
      ...insertUser,
      password: hashedPassword,
    }).returning();
    return user;
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  async createAd(userId: string, insertAd: InsertAd): Promise<Ad> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const [ad] = await db.insert(ads).values({
      ...insertAd,
      userId,
      expiresAt,
    }).returning();
    return ad;
  }

  async getAdById(id: string): Promise<AdWithUser | undefined> {
    const result = await db
      .select({
        ad: ads,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          createdAt: users.createdAt,
        },
      })
      .from(ads)
      .leftJoin(users, eq(ads.userId, users.id))
      .where(eq(ads.id, id))
      .limit(1);

    if (!result[0]) return undefined;
    return { ...result[0].ad, user: result[0].user as any };
  }

  async listAds(filters?: {
    category?: string;
    county?: string;
    keyword?: string;
    minPrice?: number;
    maxPrice?: number;
    condition?: string;
  }): Promise<AdWithUser[]> {
    const now = new Date();
    let query = db
      .select({
        ad: ads,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          createdAt: users.createdAt,
        },
      })
      .from(ads)
      .leftJoin(users, eq(ads.userId, users.id))
      .where(
        and(
          eq(ads.isSold, false),
          or(isNull(ads.expiresAt), gt(ads.expiresAt, now))
        )
      )
      .orderBy(desc(ads.isFeatured), desc(ads.createdAt))
      .limit(100);

    const result = await query;

    let items = result.map(r => ({ ...r.ad, user: r.user as any }));

    if (filters?.category) {
      items = items.filter(a => a.category === filters.category);
    }
    if (filters?.county) {
      items = items.filter(a => a.county.toLowerCase().includes(filters.county!.toLowerCase()));
    }
    if (filters?.keyword) {
      const kw = filters.keyword.toLowerCase();
      items = items.filter(a =>
        a.title.toLowerCase().includes(kw) ||
        a.description.toLowerCase().includes(kw)
      );
    }
    if (filters?.minPrice !== undefined) {
      items = items.filter(a => parseFloat(a.price) >= filters.minPrice!);
    }
    if (filters?.maxPrice !== undefined) {
      items = items.filter(a => parseFloat(a.price) <= filters.maxPrice!);
    }
    if (filters?.condition) {
      items = items.filter(a => a.condition === filters.condition);
    }

    return items;
  }

  async listAdsByUser(userId: string): Promise<Ad[]> {
    return db.select().from(ads).where(eq(ads.userId, userId)).orderBy(desc(ads.createdAt));
  }

  async updateAd(id: string, userId: string, updateData: Partial<InsertAd>): Promise<Ad | undefined> {
    const [ad] = await db
      .update(ads)
      .set(updateData)
      .where(and(eq(ads.id, id), eq(ads.userId, userId)))
      .returning();
    return ad;
  }

  async deleteAd(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(ads).where(and(eq(ads.id, id), eq(ads.userId, userId)));
    return (result.rowCount ?? 0) > 0;
  }

  async markAdSold(id: string, userId: string): Promise<Ad | undefined> {
    const [ad] = await db
      .update(ads)
      .set({ isSold: true })
      .where(and(eq(ads.id, id), eq(ads.userId, userId)))
      .returning();
    return ad;
  }

  async promoteAd(id: string, userId: string, promotionType: string): Promise<Ad | undefined> {
    const featuredUntil = new Date();
    featuredUntil.setDate(featuredUntil.getDate() + 30);

    const isFeatured = promotionType !== "standard";

    const [ad] = await db
      .update(ads)
      .set({ promotionType, isFeatured, featuredUntil })
      .where(and(eq(ads.id, id), eq(ads.userId, userId)))
      .returning();
    return ad;
  }

  async createMessage(senderId: string, msg: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values({
      ...msg,
      senderId,
    }).returning();
    return message;
  }

  async getConversations(userId: string): Promise<any[]> {
    const result = await db
      .select({
        message: messages,
        sender: { id: users.id, name: users.name },
        ad: { id: ads.id, title: ads.title },
      })
      .from(messages)
      .leftJoin(users, eq(messages.senderId, users.id))
      .leftJoin(ads, eq(messages.adId, ads.id))
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)))
      .orderBy(desc(messages.createdAt));

    const convMap = new Map<string, any>();
    for (const r of result) {
      const key = `${r.message.adId}-${[r.message.senderId, r.message.receiverId].sort().join("-")}`;
      if (!convMap.has(key)) {
        convMap.set(key, {
          adId: r.message.adId,
          adTitle: r.ad?.title,
          senderId: r.message.senderId,
          receiverId: r.message.receiverId,
          senderName: r.sender?.name,
          lastMessage: r.message.content,
          lastMessageAt: r.message.createdAt,
        });
      }
    }

    return Array.from(convMap.values());
  }

  async getConversation(userId: string, adId: string, otherUserId: string): Promise<MessageWithDetails[]> {
    const result = await db
      .select({
        message: messages,
        sender: { id: users.id, name: users.name },
        ad: { id: ads.id, title: ads.title },
      })
      .from(messages)
      .leftJoin(users, eq(messages.senderId, users.id))
      .leftJoin(ads, eq(messages.adId, ads.id))
      .where(
        and(
          eq(messages.adId, adId),
          or(
            and(eq(messages.senderId, userId), eq(messages.receiverId, otherUserId)),
            and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId))
          )
        )
      )
      .orderBy(messages.createdAt);

    return result.map(r => ({
      ...r.message,
      sender: r.sender as any,
      receiver: { id: "", name: "" },
      ad: r.ad as any,
    }));
  }

  async toggleFavourite(userId: string, adId: string): Promise<{ saved: boolean }> {
    const [existing] = await db
      .select()
      .from(favourites)
      .where(and(eq(favourites.userId, userId), eq(favourites.adId, adId)));

    if (existing) {
      await db.delete(favourites).where(and(eq(favourites.userId, userId), eq(favourites.adId, adId)));
      return { saved: false };
    } else {
      await db.insert(favourites).values({ userId, adId });
      return { saved: true };
    }
  }

  async getFavourites(userId: string): Promise<AdWithUser[]> {
    const result = await db
      .select({
        ad: ads,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          createdAt: users.createdAt,
        },
      })
      .from(favourites)
      .leftJoin(ads, eq(favourites.adId, ads.id))
      .leftJoin(users, eq(ads.userId, users.id))
      .where(eq(favourites.userId, userId))
      .orderBy(desc(favourites.createdAt));

    return result.map(r => ({ ...r.ad!, user: r.user as any }));
  }

  async isFavourited(userId: string, adId: string): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(favourites)
      .where(and(eq(favourites.userId, userId), eq(favourites.adId, adId)));
    return !!existing;
  }
}

export const storage = new DatabaseStorage();
