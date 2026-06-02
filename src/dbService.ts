import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { generateSeedData } from './dataGenerator.js';
import { TouristPlace, Review, User } from './types.js';

const DATA_DIR = path.join(process.cwd(), 'data');
const SQLITE_DB_FILE = path.join(DATA_DIR, 'tourism.db');

export class DbService {
  private static instance: DbService | null = null;
  
  public places: TouristPlace[] = [];
  public users: User[] = [];
  public reviews: Review[] = [];
  private sqlite!: Database.Database;

  private constructor() {
    this.initDatabase();
  }

  public static getInstance(): DbService {
    if (!DbService.instance) {
      DbService.instance = new DbService();
    }
    return DbService.instance;
  }

  private initDatabase() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }

      console.log('Connecting to SQLite database at:', SQLITE_DB_FILE);
      this.sqlite = new Database(SQLITE_DB_FILE);

      // Create SQLite Tables
      this.sqlite.exec(`
        CREATE TABLE IF NOT EXISTS places (
          id TEXT PRIMARY KEY,
          name TEXT,
          city TEXT,
          state TEXT,
          country TEXT,
          category TEXT,
          latitude REAL,
          longitude REAL,
          image TEXT,
          description TEXT,
          accessibility TEXT,
          accessibility_index INTEGER
        )
      `);

      this.sqlite.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT,
          email TEXT UNIQUE,
          role TEXT,
          preferred_language TEXT,
          accessibility_needs TEXT,
          age_group TEXT,
          budget TEXT
        )
      `);

      this.sqlite.exec(`
        CREATE TABLE IF NOT EXISTS reviews (
          review_id TEXT PRIMARY KEY,
          user_id TEXT,
          user_name TEXT,
          place_id TEXT,
          rating INTEGER,
          review_text TEXT,
          language TEXT,
          date TEXT,
          sentiment TEXT,
          has_accessibility_feedback INTEGER
        )
      `);

      // Check if DB is empty to seed
      const placesCountResult = this.sqlite.prepare('SELECT COUNT(*) as count FROM places').get() as { count: number };
      const placesCount = placesCountResult ? placesCountResult.count : 0;

      if (placesCount === 0) {
        console.log('SQLite database is empty. Seeding new dataset...');
        
        let initialData: { places: TouristPlace[]; users: User[]; reviews: Review[] };
        const oldDbJson = path.join(DATA_DIR, 'db.json');
        
        if (fs.existsSync(oldDbJson)) {
          try {
            console.log('Found legacy json database. Migrating existing entries to SQLite...');
            const legacyContent = fs.readFileSync(oldDbJson, 'utf8');
            initialData = JSON.parse(legacyContent);
          } catch (e) {
            console.error('Failed to parse legacy db.json. Falling back to fresh seed generation:', e);
            initialData = generateSeedData();
          }
        } else {
          initialData = generateSeedData();
        }

        const insertPlace = this.sqlite.prepare(`
          INSERT INTO places (id, name, city, state, country, category, latitude, longitude, image, description, accessibility, accessibility_index)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        
        const insertUser = this.sqlite.prepare(`
          INSERT INTO users (id, name, email, role, preferred_language, accessibility_needs, age_group, budget)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const insertReview = this.sqlite.prepare(`
          INSERT INTO reviews (review_id, user_id, user_name, place_id, rating, review_text, language, date, sentiment, has_accessibility_feedback)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        // Transaction block for rapid execution
        const seedTransaction = this.sqlite.transaction((data) => {
          for (const p of data.places) {
            insertPlace.run(
              p.id,
              p.name,
              p.city,
              p.state,
              p.country,
              p.category,
              p.latitude,
              p.longitude,
              p.image,
              p.description,
              JSON.stringify(p.accessibility),
              p.accessibility_index
            );
          }

          for (const u of data.users) {
            insertUser.run(
              u.id,
              u.name,
              u.email,
              u.role,
              u.preferred_language,
              JSON.stringify(u.accessibility_needs),
              u.age_group,
              u.budget
            );
          }

          for (const r of data.reviews) {
            insertReview.run(
              r.review_id,
              r.user_id,
              r.user_name,
              r.place_id,
              r.rating,
              r.review_text,
              r.language,
              r.date,
              r.sentiment,
              r.has_accessibility_feedback ? 1 : 0
            );
          }
        });

        seedTransaction(initialData);
        console.log('Successfully completed seeding SQLite database tables.');
      }

      // Sync sqlite rows into memory arrays for backward compatibility and extreme performance
      this.loadFromSQLite();

    } catch (error) {
      console.error('Error initializing database:', error);
      // Fallback in memory
      const seeded = generateSeedData();
      this.places = seeded.places;
      this.users = seeded.users;
      this.reviews = seeded.reviews;
    }
  }

  private loadFromSQLite() {
    console.log('Synthesizing memory cache with SQLite records for maximum routing speed...');
    
    const dbPlaces = this.sqlite.prepare('SELECT * FROM places').all() as any[];
    this.places = dbPlaces.map(p => ({
      id: p.id,
      name: p.name,
      city: p.city,
      state: p.state,
      country: p.country,
      category: p.category,
      latitude: p.latitude,
      longitude: p.longitude,
      image: p.image,
      description: p.description,
      accessibility: JSON.parse(p.accessibility),
      accessibility_index: p.accessibility_index
    }));

    const dbUsers = this.sqlite.prepare('SELECT * FROM users').all() as any[];
    this.users = dbUsers.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      preferred_language: u.preferred_language,
      accessibility_needs: JSON.parse(u.accessibility_needs),
      age_group: u.age_group,
      budget: u.budget
    }));

    const dbReviews = this.sqlite.prepare('SELECT * FROM reviews').all() as any[];
    this.reviews = dbReviews.map(r => ({
      review_id: r.review_id,
      user_id: r.user_id,
      user_name: r.user_name,
      place_id: r.place_id,
      rating: r.rating,
      review_text: r.review_text,
      language: r.language,
      date: r.date,
      sentiment: r.sentiment as 'Positive' | 'Negative' | 'Neutral',
      has_accessibility_feedback: r.has_accessibility_feedback === 1
    }));

    console.log(`Synchronization finished. Managed memory sizes: [Places: ${this.places.length}] [Users: ${this.users.length}] [Reviews: ${this.reviews.length}]`);
  }

  // Crud helpers
  public getPlace(id: string): TouristPlace | undefined {
    return this.places.find(p => p.id === id);
  }

  public getUser(id: string): User | undefined {
    return this.users.find(u => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  public addUser(user: User): User {
    try {
      const stmt = this.sqlite.prepare(`
        INSERT INTO users (id, name, email, role, preferred_language, accessibility_needs, age_group, budget)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        user.id,
        user.name,
        user.email,
        user.role,
        user.preferred_language,
        JSON.stringify(user.accessibility_needs),
        user.age_group,
        user.budget
      );
      this.users.push(user);
    } catch (e) {
      console.error('Error inserting user to SQLite:', e);
    }
    return user;
  }

  public updateUser(id: string, updatedFields: Partial<User>): User | undefined {
    const idx = this.users.findIndex(u => u.id === id);
    if (idx !== -1) {
      const updatedUser = { ...this.users[idx], ...updatedFields };
      try {
        const stmt = this.sqlite.prepare(`
          UPDATE users
          SET name = ?, email = ?, role = ?, preferred_language = ?, accessibility_needs = ?, age_group = ?, budget = ?
          WHERE id = ?
        `);
        stmt.run(
          updatedUser.name,
          updatedUser.email,
          updatedUser.role,
          updatedUser.preferred_language,
          JSON.stringify(updatedUser.accessibility_needs),
          updatedUser.age_group,
          updatedUser.budget,
          id
        );
        this.users[idx] = updatedUser;
        return updatedUser;
      } catch (e) {
        console.error('Error updating user in SQLite:', e);
      }
    }
    return undefined;
  }

  public getReviewsForPlace(placeId: string): Review[] {
    return this.reviews.filter(r => r.place_id === placeId);
  }

  public addReview(review: Review) {
    try {
      const stmt = this.sqlite.prepare(`
        INSERT INTO reviews (review_id, user_id, user_name, place_id, rating, review_text, language, date, sentiment, has_accessibility_feedback)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        review.review_id,
        review.user_id,
        review.user_name,
        review.place_id,
        review.rating,
        review.review_text,
        review.language,
        review.date,
        review.sentiment,
        review.has_accessibility_feedback ? 1 : 0
      );
      this.reviews.unshift(review);
    } catch (e) {
      console.error('Error inserting review to SQLite:', e);
    }
  }
}
