const supabase = require('../config/db');
const jwt = require('jsonwebtoken');

module.exports = (io) => {
  io.on('connection', (socket) => {
    // Authenticate socket on connect
    const token = socket.handshake.auth.token;
    try {
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = user;
    } catch {
      socket.disconnect();
      return;
    }

    console.log(`Socket connected: ${socket.user.phone} (${socket.user.role})`);

    // Driver sends GPS ping
    socket.on('gps:update', async (payload) => {
      if (socket.user.role !== 'driver') return;

      const { trip_id, truck_id, latitude, longitude, speed_kmh } = payload;

      // Save to database
      await supabase.from('gps_pings').insert([{
        trip_id, truck_id, latitude, longitude, speed_kmh
      }]);

      // Broadcast to ALL connected clients (admins/viewers watching map)
      io.emit('gps:broadcast', {
        truck_id,
        trip_id,
        latitude,
        longitude,
        speed_kmh,
        recorded_at: new Date().toISOString()
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.user?.phone}`);
    });
  });
};