import fs from 'fs';
import os from 'os';
import path from 'path';
import { createSeedData } from '../../data/seed';
import { StoreData } from '../domain/types';

export interface IDataRepository {
  read(): StoreData;
  write(data: StoreData): void;
  update<T>(mutator: (data: StoreData) => T): T;
  reset(): StoreData;
}

class JsonFileRepository implements IDataRepository {
  private readonly filePath: string;

  constructor() {
    // Use writable tmp directory on serverless platforms (e.g. Vercel)
    this.filePath = process.env.VERCEL
      ? path.join(os.tmpdir(), 'pitchdeck-store.json')
      : path.join(process.cwd(), 'data', 'store.json');
  }

  private ensureStore(): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      const seed = createSeedData();
      fs.writeFileSync(this.filePath, JSON.stringify(seed, null, 2), 'utf-8');
    }
  }

  read(): StoreData {
    this.ensureStore();
    const raw = fs.readFileSync(this.filePath, 'utf-8');
    return JSON.parse(raw) as StoreData;
  }

  write(data: StoreData): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, this.filePath);
  }

  update<T>(mutator: (data: StoreData) => T): T {
    const data = this.read();
    const result = mutator(data);
    this.write(data);
    return result;
  }

  reset(): StoreData {
    const seed = createSeedData();
    this.write(seed);
    return seed;
  }
}

export const storeRepository: IDataRepository = new JsonFileRepository();
