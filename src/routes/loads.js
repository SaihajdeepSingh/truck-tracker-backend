const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// Get loads for a trip
router.get('/trip/:tripId', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('loads')
    .select('*, suppliers(name, avg_weight_per_case, avg_volume_per_case)')
    .eq('trip_id', req.params.tripId);
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// Add load entry — admin only
router.post('/', auth, roles('admin'), async (req, res) => {
  const { trip_id, supplier_id, cases_loaded } = req.body;

  // Fetch supplier averages
  const { data: supplier } = await supabase
    .from('suppliers').select('*').eq('id', supplier_id).single();
  if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

  const total_weight_kg = supplier.avg_weight_per_case * cases_loaded;
  const total_volume_m3 = supplier.avg_volume_per_case * cases_loaded;

  const { data, error } = await supabase
    .from('loads')
    .insert([{ trip_id, supplier_id, cases_loaded, total_weight_kg, total_volume_m3 }])
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// Get trip load summary (total weight, volume, % capacity)
router.get('/trip/:tripId/summary', auth, async (req, res) => {
  const { data: loads, error } = await supabase
    .from('loads')
    .select('total_weight_kg, total_volume_m3, trips(truck_id)')
    .eq('trip_id', req.params.tripId);
  if (error) return res.status(400).json({ error: error.message });

  const totalWeight = loads.reduce((sum, l) => sum + parseFloat(l.total_weight_kg), 0);
  const totalVolume = loads.reduce((sum, l) => sum + parseFloat(l.total_volume_m3), 0);

  // Get truck capacity
  const { data: trip } = await supabase.from('trips').select('truck_id').eq('id', req.params.tripId).single();
  const { data: truck } = await supabase.from('trucks').select('max_weight_kg, max_volume_m3').eq('id', trip.truck_id).single();

  const weightPct = ((totalWeight / truck.max_weight_kg) * 100).toFixed(1);
  const volumePct = ((totalVolume / truck.max_volume_m3) * 100).toFixed(1);
  const capacityUsed = Math.min(Math.max(weightPct, volumePct), 100).toFixed(1);

  res.json({
    total_weight_kg: totalWeight.toFixed(2),
    total_volume_m3: totalVolume.toFixed(2),
    weight_percent: weightPct,
    volume_percent: volumePct,
    capacity_used_percent: capacityUsed
  });
});

module.exports = router;