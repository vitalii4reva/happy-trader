import { Router } from 'express';
import { SYMBOLS, isKnownSymbol } from '../market/symbols';
import { fetchHistory } from '../market/history';

export const marketRouter = Router();

marketRouter.get('/symbols', (_req, res) => {
  res.json(SYMBOLS);
});

marketRouter.get('/history/:symbol', async (req, res) => {
  const { symbol } = req.params;
  if (!isKnownSymbol(symbol)) {
    res.status(404).json({ error: 'unknown symbol' });
    return;
  }
  res.json(await fetchHistory(symbol));
});
