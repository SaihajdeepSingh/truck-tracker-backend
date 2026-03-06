const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Get all trips with truck + driver info
router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('trips')
    .select('*, trucks(plate_number, model), users(name, phone)')
    .order('started_at', { ascending: false });
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// Create trip — admin only
router.post('/', auth, roles('admin'), async (req, res) => {
  const { truck_id, driver_id } = req.body;

  // Set truck to on_trip
  await supabase.from('trucks').update({ status: 'on_trip' }).eq('id', truck_id);

  const { data, error } = await supabase
    .from('trips')
    .insert([{ truck_id, driver_id, status: 'loading' }])
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// Update trip status
router.put('/:id/status', auth, roles('admin', 'driver'), async (req, res) => {
  const { status } = req.body;

  const { data: trip } = await supabase.from('trips').select('truck_id').eq('id', req.params.id).single();

  const updates = { status };
  if (status === 'delivered') {
    updates.ended_at = new Date().toISOString();
    // Free up the truck
    if (trip) await supabase.from('trucks').update({ status: 'idle' }).eq('id', trip.truck_id);
  }

  const { data, error } = await supabase
    .from('trips')
    .update(updates)
    .eq('id', req.params.id)
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

module.exports = router;