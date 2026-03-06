const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/db');

// REGISTER
router.post('/register', async (req, res) => {
  const { phone, name, password, role } = req.body;

  if (!phone || !password || !role)
    return res.status(400).json({ error: 'phone, password, role required' });

  if (!['admin', 'driver', 'viewer'].includes(role))
    return res.status(400).json({ error: 'Invalid role' });

  const hashed = await bcrypt.hash(password, 10);

  const { data, error } = await supabase
    .from('users')
    .insert([{ phone, name, password: hashed, role }])
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  const token = jwt.sign(
    { id: data.id, phone: data.phone, role: data.role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  res.json({ token, user: { id: data.id, phone, name, role } });
});

// LOGIN
router.post('/login', async (req, res) => {
  const { phone, password } = req.body;

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error || !user)
    return res.status(401).json({ error: 'Invalid phone or password' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid)
    return res.status(401).json({ error: 'Invalid phone or password' });

  const token = jwt.sign(
    { id: user.id, phone: user.phone, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  res.json({ token, user: { id: user.id, phone: user.phone, name: user.name, role: user.role } });
});

module.exports = router;