import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Request logging middleware
app.use((req, res, next) => {
  const requestId = uuidv4();
  res.setHeader('X-Request-ID', requestId);
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} (${requestId})`);
  next();
});

// Error handler helper
const handleError = (res, error, statusCode = 500) => {
  console.error('Error:', error);
  res.status(statusCode).json({
    error: error.message || 'Internal Server Error',
    request_id: res.getHeader('X-Request-ID')
  });
};

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * POST /api/cards
 * Create new card
 */
app.post('/api/cards', async (req, res) => {
  try {
    const { title, description, type, context, details_by_type, assigned_to } = req.body;

    if (!title || !type) {
      return res.status(400).json({
        error: 'Missing required fields: title, type',
        request_id: res.getHeader('X-Request-ID')
      });
    }

    const { data, error } = await supabase
      .from('dashboard_cards')
      .insert([
        {
          title,
          description,
          type,
          status: 'draft',
          created_by: 'jose@nexai.com',
          assigned_to: assigned_to || 'ORBIT',
          context,
          details_by_type,
          tags: []
        }
      ])
      .select();

    if (error) return handleError(res, error, 400);
    res.status(201).json(data[0]);
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/cards
 * List all cards (paginated, filterable)
 */
app.get('/api/cards', async (req, res) => {
  try {
    const { status, type, created_by, page = 1, limit = 50 } = req.query;
    let query = supabase.from('dashboard_cards').select('*', { count: 'exact' });

    if (status) query = query.eq('status', status);
    if (type) query = query.eq('type', type);
    if (created_by) query = query.eq('created_by', created_by);

    const offset = (parseInt(page) - 1) * parseInt(limit);
    query = query.range(offset, offset + parseInt(limit) - 1);
    query = query.order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) return handleError(res, error, 400);
    res.json({
      cards: data,
      total: count,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/cards?status=ready
 * Polling endpoint for ORBIT (ready cards only)
 */
app.get('/api/cards/ready', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('dashboard_cards')
      .select('*')
      .eq('status', 'ready')
      .order('created_at', { ascending: true });

    if (error) return handleError(res, error, 400);
    res.json({ cards: data, count: data.length });
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * GET /api/cards/:id
 * Get single card with full details
 */
app.get('/api/cards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('dashboard_cards')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return handleError(res, error, error.code === 'PGRST116' ? 404 : 400);
    res.json(data);
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * PATCH /api/cards/:id
 * Update card (move status, add result, error_log)
 */
app.patch('/api/cards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, result, error_log, actual_cost, notes } = req.body;

    const updateData = {};
    if (status) updateData.status = status;
    if (result) updateData.result = result;
    if (error_log) updateData.error_log = error_log;
    if (actual_cost !== undefined) updateData.actual_cost = actual_cost;
    if (notes) updateData.notes = notes;

    const { data, error } = await supabase
      .from('dashboard_cards')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) return handleError(res, error, error.code === 'PGRST116' ? 404 : 400);
    res.json(data);
  } catch (error) {
    handleError(res, error);
  }
});

/**
 * DELETE /api/cards/:id
 * Soft delete (archive) card
 */
app.delete('/api/cards/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('dashboard_cards')
      .update({ status: 'on_hold' })
      .eq('id', id);

    if (error) return handleError(res, error, error.code === 'PGRST116' ? 404 : 400);
    res.json({ status: 'deleted', id });
  } catch (error) {
    handleError(res, error);
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================================================
// SERVER
// ============================================================================

app.listen(port, () => {
  console.log(`🚀 API running on http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
});

export default app;
