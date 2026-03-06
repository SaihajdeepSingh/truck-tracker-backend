const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const auth = require('../middleware/auth');

// Get latest ping per truck (for map display)
router.get('/latest', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('gps_pings')
    .select('*, trucks(plate_number, model, status)')
    .order('recorded_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });

  // Return only the most recent ping per truck
  const seen = new Set();
  const latest = data.filter(p => {
    if (seen.has(p.truck_id)) return false;
    seen.add(p.truck_id);
    return true;
  });

  res.json(latest);
});

// Get full GPS history for a trip
router.get('/trip/:tripId', auth, async (req, res) => {
  const { data, error } = await supabase
    .from('gps_pings')
    .select('*')
    .eq('trip_id', req.params.tripId)
    .order('recorded_at', { ascending: true });
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

module.exports = router;