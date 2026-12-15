export interface Env {
  PORT: number;
  MONGO_URI: string;
  JWT_SECRET: string;
}

export function loadEnv(_source: NodeJS.ProcessEnv = process.env): Env {
  return { PORT: 0, MONGO_URI: '', JWT_SECRET: '' };
}
