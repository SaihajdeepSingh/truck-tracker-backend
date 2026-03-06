const express = require('express');
const router = express.Router();
const supabase = require('../config/db');
const auth = require('../middleware/auth');
const roles = require('../middleware/roles');

// GET all suppliers — any logged in user
router.get('/', auth, async (req, res) => {
  const { data, error } = await supabase.from('suppliers').select('*').order('name');
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// CREATE supplier — admin only
router.post('/', auth, roles('admin'), async (req, res) => {
  const { name, avg_weight_per_case, avg_volume_per_case, notes } = req.body;
  const { data, error } = await supabase
    .from('suppliers')
    .insert([{ name, avg_weight_per_case, avg_volume_per_case, notes }])
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// UPDATE supplier — admin only
router.put('/:id', auth, roles('admin'), async (req, res) => {
  const { name, avg_weight_per_case, avg_volume_per_case, notes } = req.body;
  const { data, error } = await supabase
    .from('suppliers')
    .update({ name, avg_weight_per_case, avg_volume_per_case, notes })
    .eq('id', req.params.id)
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// DELETE supplier — admin only
router.delete('/:id', auth, roles('admin'), async (req, res) => {
  const { error } = await supabase.from('suppliers').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ success: true });
});

module.exports = router;