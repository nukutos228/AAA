const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;
const players = new Map();

app.get("/", (req, res) => {
  res.send("NEON BEACH multiplayer server is running!");
});

io.on("connection", (socket) => {
  const player = {
    id: socket.id,
    x: 0,
    y: 0,
    z: 0,
    rotation: 0
  };

  players.set(socket.id, player);

  socket.emit(
    "players:init",
    [...players.values()].filter(p => p.id !== socket.id)
  );

  socket.broadcast.emit("player:joined", player);

  socket.on("player:move", (data) => {
    if (!data || typeof data !== "object") return;

    const values = [
      Number(data.x),
      Number(data.y),
      Number(data.z),
      Number(data.rotation)
    ];

    if (!values.every(Number.isFinite)) return;

    const [x, y, z, rotation] = values;

    if (Math.abs(x) > 100000 ||
        Math.abs(y) > 10000 ||
        Math.abs(z) > 100000) return;

    const current = players.get(socket.id);
    if (!current) return;

    Object.assign(current, { x, y, z, rotation });

    socket.broadcast.emit("player:moved", current);
  });

  socket.on("disconnect", () => {
    players.delete(socket.id);
    io.emit("player:left", socket.id);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("NEON BEACH server started on port " + PORT);
});
