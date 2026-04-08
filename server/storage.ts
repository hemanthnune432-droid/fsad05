import { users, monuments, type User, type InsertUser, type Monument, type InsertMonument } from "@shared/schema";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getMonuments(): Promise<Monument[]>;
  getMonument(id: string): Promise<Monument | undefined>;
  createMonument(monument: InsertMonument): Promise<Monument>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getMonuments(): Promise<Monument[]> {
    const allMonuments = await db.select().from(monuments);
    
    // Enrich with timeline and fun facts
    return Promise.all(allMonuments.map(async (m) => {
      const timelineData = await db.select().from(sql`monument_timeline` as any).where(sql`monument_id = ${m.id}`);
      const funFactsData = await db.select().from(sql`monument_fun_facts` as any).where(sql`monument_id = ${m.id}`);
      
      return {
        ...m,
        timeline: timelineData.map((t: any) => ({ year: t.year, event: t.event })),
        funFacts: funFactsData.map((f: any) => f.fact)
      } as Monument;
    }));
  }

  async getMonument(id: string): Promise<Monument | undefined> {
    const [monument] = await db.select().from(monuments).where(eq(monuments.id, id));
    if (!monument) return undefined;

    const timelineData = await db.select().from(sql`monument_timeline` as any).where(sql`monument_id = ${id}`);
    const funFactsData = await db.select().from(sql`monument_fun_facts` as any).where(sql`monument_id = ${id}`);

    return {
      ...monument,
      timeline: timelineData.map((t: any) => ({ year: t.year, event: t.event })),
      funFacts: funFactsData.map((f: any) => f.fact)
    } as Monument;
  }

  async createMonument(insertMonument: InsertMonument): Promise<Monument> {
    const [monument] = await db.insert(monuments).values({
      name: insertMonument.name,
      location: insertMonument.location,
      builtYear: insertMonument.builtYear,
      dynasty: insertMonument.dynasty,
      style: insertMonument.style,
      unesco: insertMonument.unesco,
      image: insertMonument.image,
      description: insertMonument.description,
    }).returning();

    if (insertMonument.timeline) {
      for (const t of insertMonument.timeline) {
        await db.execute(sql`INSERT INTO monument_timeline (monument_id, year, event) VALUES (${monument.id}, ${t.year}, ${t.event})`);
      }
    }

    if (insertMonument.funFacts) {
      for (const fact of insertMonument.funFacts) {
        await db.execute(sql`INSERT INTO monument_fun_facts (monument_id, fact) VALUES (${monument.id}, ${fact})`);
      }
    }

    return { ...monument, timeline: insertMonument.timeline || [], funFacts: insertMonument.funFacts || [] } as Monument;
  }
}

export const storage = new DatabaseStorage();
