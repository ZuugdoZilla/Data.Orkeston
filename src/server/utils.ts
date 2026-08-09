import { IncomingMessage, ServerResponse } from 'node:http';

export const parseBody = (req: IncomingMessage): Promise<any> => {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      if (!body) return resolve({});
      try { resolve(JSON.parse(body)); }
      catch (e) { reject(new Error('Invalid JSON')); }
    });
  });
};

export const sendJson = (res: ServerResponse, status: number, data: any) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

export const parseQuery = (searchParams: URLSearchParams, data: any[]) => {
  let result = [...data];

  // Filtros dinámicos (ej. ?age=30)
  for (const [key, value] of searchParams.entries()) {
    if (!key.startsWith('_')) {
      result = result.filter(item => String(item[key]) === value);
    }
  }

  // Ordenamiento (?_sort=name&_order=desc)
  const sort = searchParams.get('_sort');
  const order = searchParams.get('_order') || 'asc';
  if (sort) {
    result.sort((a, b) => {
      if (a[sort] < b[sort]) return order === 'desc' ? 1 : -1;
      if (a[sort] > b[sort]) return order === 'desc' ? -1 : 1;
      return 0;
    });
  }

  // Paginación (?_page=1&_limit=10)
  const page = parseInt(searchParams.get('_page') || '0');
  const limit = parseInt(searchParams.get('_limit') || '10');
  if (page > 0) {
    const start = (page - 1) * limit;
    result = result.slice(start, start + limit);
  }

  return result;
};
