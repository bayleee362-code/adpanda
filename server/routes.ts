import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { insertUserSchema, insertAdSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { runMigrations } from "stripe-replit-sync";
import { getStripeSync } from "./stripeClient";
import { WebhookHandlers } from "./webhookHandlers";

const JWT_SECRET = process.env.SESSION_SECRET || "adpanda-secret-key";

function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

function authMiddleware(req: any, res: Response, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

async function initStripe(app: Express) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.warn("DATABASE_URL not set - skipping Stripe init");
    return;
  }

  try {
    console.log("Initializing Stripe schema...");
    await runMigrations({ databaseUrl });
    console.log("Stripe schema ready");

    const stripeSync = await getStripeSync();

    const replitDomains = process.env.REPLIT_DOMAINS?.split(",")[0];
    if (replitDomains) {
      const webhookBaseUrl = `https://${replitDomains}`;
      await stripeSync.findOrCreateManagedWebhook(`${webhookBaseUrl}/api/stripe/webhook`);
      console.log("Webhook configured");
    }

    stripeSync.syncBackfill().catch((err: any) => {
      console.error("Error syncing Stripe data:", err);
    });
  } catch (error) {
    console.error("Failed to initialize Stripe:", error);
  }
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  app.post(
    "/api/stripe/webhook",
    (req: any, res, next) => {
      if (Buffer.isBuffer(req.rawBody)) {
        req.body = req.rawBody;
      }
      next();
    },
    async (req: any, res) => {
      const signature = req.headers["stripe-signature"];
      if (!signature) return res.status(400).json({ error: "Missing signature" });
      try {
        const sig = Array.isArray(signature) ? signature[0] : signature;
        await WebhookHandlers.processWebhook(req.rawBody as Buffer, sig);
        res.status(200).json({ received: true });
      } catch (error: any) {
        console.error("Webhook error:", error.message);
        res.status(400).json({ error: "Webhook processing error" });
      }
    }
  );

  await initStripe(app);

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByEmail(data.email);
      if (existing) {
        return res.status(400).json({ message: "Email already in use" });
      }
      const user = await storage.createUser(data);
      const token = generateToken(user.id);
      const { password: _, ...userWithoutPassword } = user;
      res.json({ token, user: userWithoutPassword });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password required" });
      }
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const valid = await storage.validatePassword(user, password);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const token = generateToken(user.id);
      const { password: _, ...userWithoutPassword } = user;
      res.json({ token, user: userWithoutPassword });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get("/api/auth/me", authMiddleware, async (req: any, res) => {
    const user = await storage.getUserById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  app.get("/api/ads", async (req, res) => {
    try {
      const { category, county, keyword, minPrice, maxPrice, condition } = req.query;
      const ads = await storage.listAds({
        category: category as string,
        county: county as string,
        keyword: keyword as string,
        minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
        condition: condition as string,
      });
      res.json(ads);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/ads/:id", async (req, res) => {
    try {
      const ad = await storage.getAdById(req.params.id);
      if (!ad) return res.status(404).json({ message: "Ad not found" });
      res.json(ad);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/ads", authMiddleware, async (req: any, res) => {
    try {
      const data = insertAdSchema.parse(req.body);
      const ad = await storage.createAd(req.userId, data);
      res.json(ad);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.put("/api/ads/:id", authMiddleware, async (req: any, res) => {
    try {
      const data = insertAdSchema.partial().parse(req.body);
      const ad = await storage.updateAd(req.params.id, req.userId, data);
      if (!ad) return res.status(404).json({ message: "Ad not found" });
      res.json(ad);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.delete("/api/ads/:id", authMiddleware, async (req: any, res) => {
    try {
      const success = await storage.deleteAd(req.params.id, req.userId);
      if (!success) return res.status(404).json({ message: "Ad not found" });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/ads/:id/sold", authMiddleware, async (req: any, res) => {
    try {
      const ad = await storage.markAdSold(req.params.id, req.userId);
      if (!ad) return res.status(404).json({ message: "Ad not found" });
      res.json(ad);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/ads/:id/promote", authMiddleware, async (req: any, res) => {
    try {
      const { promotionType } = req.body;
      if (promotionType === "standard") {
        const ad = await storage.promoteAd(req.params.id, req.userId, "standard");
        return res.json({ ad, message: "Standard listing applied" });
      }

      return res.json({
        message: "Promoted ads coming soon",
        comingSoon: true,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/dashboard/ads", authMiddleware, async (req: any, res) => {
    try {
      const myAds = await storage.listAdsByUser(req.userId);
      res.json(myAds);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/messages", authMiddleware, async (req: any, res) => {
    try {
      const data = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(req.userId, data);
      res.json(message);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get("/api/messages", authMiddleware, async (req: any, res) => {
    try {
      const conversations = await storage.getConversations(req.userId);
      res.json(conversations);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/messages/:adId/:otherUserId", authMiddleware, async (req: any, res) => {
    try {
      const messages = await storage.getConversation(req.userId, req.params.adId, req.params.otherUserId);
      res.json(messages);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/favourites/:adId", authMiddleware, async (req: any, res) => {
    try {
      const result = await storage.toggleFavourite(req.userId, req.params.adId);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/favourites", authMiddleware, async (req: any, res) => {
    try {
      const favs = await storage.getFavourites(req.userId);
      res.json(favs);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/favourites/:adId/check", authMiddleware, async (req: any, res) => {
    try {
      const isFav = await storage.isFavourited(req.userId, req.params.adId);
      res.json({ isFavourited: isFav });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/stripe/publishable-key", async (req, res) => {
    try {
      const key = await getStripePublishableKey();
      res.json({ publishableKey: key });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/stripe/checkout", authMiddleware, async (req: any, res) => {
    try {
      const { promotionType, adId } = req.body;

      const promotionPrices: Record<string, number> = {
        featured: 300,
        homepage_boost: 700,
        premium: 1200,
      };

      const amount = promotionPrices[promotionType];
      if (!amount) {
        return res.status(400).json({ message: "Invalid promotion type" });
      }

      const stripe = await getUncachableStripeClient();
      const user = await storage.getUserById(req.userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(",")[0] || "localhost:5000"}`;

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "gbp",
              unit_amount: amount,
              product_data: {
                name: `AdPanda ${promotionType.replace("_", " ")} Promotion`,
                description: `Promote your ad with ${promotionType.replace("_", " ")}`,
              },
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: `${baseUrl}/dashboard?promoted=${adId}&type=${promotionType}`,
        cancel_url: `${baseUrl}/ads/${adId}`,
        metadata: { adId, userId: req.userId, promotionType },
        customer_email: user.email,
      });

      res.json({ url: session.url });
    } catch (err: any) {
      console.error("Checkout error:", err);
      res.status(500).json({ message: err.message });
    }
  });

  return httpServer;
}
