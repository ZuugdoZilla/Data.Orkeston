import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), '.env');
    const envFile = readFileSync(envPath, 'utf8');
    
    envFile.split('\n').forEach(line => {
      // Ignorar comentarios y lineas vacías
      if (line.trim().startsWith('#') || !line.trim()) return;
      
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || '';
        // Limpiar comillas si existen
        value = value.replace(/(^['"]|['"]$)/g, '').trim();
        
        // No sobrescribir si ya fue inyectado por la terminal
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });
    console.log('[Env] .env loaded successfully');
  } catch (error: any) {
    if (error.code !== 'ENOENT') {
      console.warn('[Env] Error reading .env file:', error.message);
    }
  }
}
