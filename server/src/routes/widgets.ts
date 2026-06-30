import { Router } from 'express';
import { z } from 'zod';
import { WIDGET_TYPES, type WidgetType } from 'shared';
import { getDb } from '../db/connection';
import * as widgets from '../db/widgets.repo';
import * as layout from '../db/layout.repo';
import { isKnownSymbol } from '../market/symbols';

// Symbols must come from the fixed server-side pool — keeps junk out of the DB.
const symbolsSchema = z
  .array(z.string())
  .refine((arr) => arr.every(isKnownSymbol), { message: 'unknown symbol' });

const widgetTypeSchema = z.enum(WIDGET_TYPES as unknown as [WidgetType, ...WidgetType[]]);

const createSchema = z.object({
  type: widgetTypeSchema,
  symbols: symbolsSchema.default([]),
  config: z.record(z.string(), z.unknown()).default({}),
});

const patchSchema = z.object({
  symbols: symbolsSchema.optional(),
  config: z.record(z.string(), z.unknown()).optional(),
});

export const widgetsRouter = Router();

widgetsRouter.get('/', (req, res) => {
  res.json(widgets.list(getDb(), req.user!.uid));
});

widgetsRouter.post('/', (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  const w = widgets.create(getDb(), req.user!.uid, {
    type: parsed.data.type,
    symbols: parsed.data.symbols,
    config: parsed.data.config,
  });
  res.status(201).json(w);
});

widgetsRouter.patch('/:id', (req, res) => {
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  const w = widgets.update(getDb(), req.params.id, req.user!.uid, parsed.data);
  if (!w) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.json(w);
});

widgetsRouter.delete('/:id', (req, res) => {
  if (!widgets.remove(getDb(), req.params.id, req.user!.uid)) {
    res.status(404).json({ error: 'not found' });
    return;
  }
  res.status(204).end();
});

export const layoutRouter = Router();

layoutRouter.get('/', (req, res) => {
  res.json(layout.get(getDb(), req.user!.uid));
});

layoutRouter.put('/', (req, res) => {
  const body = req.body as unknown;
  // `layout` may be a mosaic tree OR null (cleared dashboard) — the key must be present.
  if (body == null || typeof body !== 'object' || !('layout' in body)) {
    res.status(400).json({ error: 'invalid input' });
    return;
  }
  layout.put(getDb(), req.user!.uid, (body as { layout: unknown }).layout);
  res.status(204).end();
});
