import { IncomingMessage, ServerResponse } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

export const serveStatic = async (
  req: IncomingMessage,
  res: ServerResponse,
  publicDir: string
): Promise<void> => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    let pathname = url.pathname;
    
    // Default to index.html
    if (pathname === '/' || pathname === '') {
      pathname = '/index.html';
    }
    
    // Security: prevent directory traversal
    const safePath = pathname.replace(/\.\./g, '');
    const filePath = join(publicDir, safePath);
    
    // Check if file exists
    try {
      const stats = await stat(filePath);
      if (stats.isDirectory()) {
        // Try index.html in directory
        const indexPath = join(filePath, 'index.html');
        const indexStats = await stat(indexPath);
        if (indexStats.isFile()) {
          return serveFile(res, indexPath);
        }
      } else if (stats.isFile()) {
        return serveFile(res, filePath);
      }
    } catch (e: any) {
      if (e.code === 'ENOENT') {
        // File not found - serve index.html for SPA routing
        const indexPath = join(publicDir, 'index.html');
        try {
          await stat(indexPath);
          return serveFile(res, indexPath);
        } catch {
          return send404(res);
        }
      }
      throw e;
    }
    
    return send404(res);
    
  } catch (error: any) {
    console.error('[Static] Error:', error.message);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
};

const serveFile = async (res: ServerResponse, filePath: string): Promise<void> => {
  const ext = extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  
  const content = await readFile(filePath);
  
  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': content.length,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  });
  res.end(content);
};

const send404 = (res: ServerResponse): void => {
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`
    <!DOCTYPE html>
    <html>
    <head><title>404 Not Found</title></head>
    <body style="font-family: system-ui; padding: 40px; text-align: center;">
      <h1>404</h1>
      <p>Page not found</p>
      <a href="/">Go to API Documentation</a>
    </body>
    </html>
  `);
};
