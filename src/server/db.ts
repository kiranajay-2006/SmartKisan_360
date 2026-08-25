import fs from 'fs';
import path from 'path';
import os from 'os';
import { User, MarketItem } from '../types';

let DB_FILE = path.join(process.cwd(), 'src', 'db.json');
const TMP_DB_FILE = path.join(os.tmpdir(), 'smartkisan_db.json');

interface DatabaseSchema {
  users: Record<string, User & { passwordHash: string }>;
  otps: Record<string, { otp: string; expiresAt: number; lastSentAt: number }>;
  marketItems: MarketItem[];
}

const initialDb: DatabaseSchema = {
  users: {},
  otps: {},
  marketItems: [],
};

let inMemoryDb: DatabaseSchema | null = null;

// Ensure database file exists
function ensureDb() {
  if (fs.existsSync(TMP_DB_FILE)) {
    DB_FILE = TMP_DB_FILE;
    return;
  }
  const dir = path.dirname(DB_FILE);
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
    }
  } catch {
    DB_FILE = TMP_DB_FILE;
    if (!fs.existsSync(TMP_DB_FILE)) {
      try {
        fs.writeFileSync(TMP_DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
      } catch {
        // use inMemoryDb
      }
    }
  }
}

export function readDb(): DatabaseSchema {
  if (inMemoryDb) return inMemoryDb;
  ensureDb();
  try {
    const filePath = fs.existsSync(TMP_DB_FILE) ? TMP_DB_FILE : DB_FILE;
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(data);
      inMemoryDb = parsed;
      return parsed;
    }
  } catch (err) {
    console.error('Error reading database file:', err);
  }
  inMemoryDb = inMemoryDb || initialDb;
  return inMemoryDb;
}

export function writeDb(data: DatabaseSchema) {
  inMemoryDb = data;
  try {
    if (fs.existsSync(TMP_DB_FILE)) {
      fs.writeFileSync(TMP_DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return;
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    try {
      fs.writeFileSync(TMP_DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (e) {
      console.error('In-memory DB active, filesystem write fallback:', e);
    }
  }
}

// Haversine formula to calculate distance in km
export function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}
