require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/trucks',    require('./routes/trucks'));
app.use('/api/trips',     require('./routes/trips'));
app.use('/api/loads',     require('./routes/loads'));
app.use('/api/gps',       require('./routes/gps'));

// Health check
app.get('/', (req, res) => res.json({ status: 'Truck Tracker API running ✅' }));

// Socket.io GPS handler
require('./sockets/gpsSocket')(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));