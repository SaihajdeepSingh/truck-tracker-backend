const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase.from('trucks').select('*').order('plate_number');
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.post('/', auth, roles('admin'), async (req, res) => {
  const { plate_number, model, max_weight_kg, max_volume_m3 } = req.body;
  const { data, error } = await supabase
    .from('trucks')
    .insert([{ plate_number, model, max_weight_kg, max_volume_m3 }])
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.put('/:id', auth, roles('admin'), async (req, res) => {
  const { plate_number, model, max_weight_kg, max_volume_m3, status } = req.body;
  const { data, error } = await supabase
    .from('trucks')
    .update({ plate_number, model, max_weight_kg, max_volume_m3, status })
    .eq('id', req.params.id)
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.delete('/:id', auth, roles('admin'), async (req, res) => {
  const { error } = await supabase.from('trucks').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ success: true });
});

module.exports = router;