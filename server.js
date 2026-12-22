const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 10000 });
const PASS = process.env.MATKHAU || ""; // để trống = ai có link cũng vào được
const history = [];                      // 200 tin gần nhất, mất khi server khởi động lại

app.use(express.static(path.join(__dirname, "public")));
const online = () => io.emit("online", [...io.sockets.sockets.values()].map(s => s.data.name).filter(Boolean));

io.on("connection", socket => {
  socket.on("join", (data, reply) => {
    if (typeof reply !== "function") return;
    const name = String(data?.name || "").trim().slice(0, 30);
    if (!name) return reply({ error: "Bạn chưa nhập tên." });
    if (PASS && data.pass !== PASS) return reply({ error: "Sai mật khẩu phòng." });
    socket.data.name = name;
    socket.join("chat");
    reply({ history });
    online();
  });
  socket.on("msg", text => {
    text = String(text || "").trim().slice(0, 1000);
    if (!socket.data.name || !text) return;
    if (Date.now() - (socket.data.last || 0) < 300) return; // chống spam
    socket.data.last = Date.now();
    const m = { name: socket.data.name, text, time: Date.now() };
    history.push(m);
    if (history.length > 200) history.shift();
    io.to("chat").emit("msg", m);
  });
  socket.on("disconnect", online);
});

server.listen(process.env.PORT || 3000, () => console.log("Mở http://localhost:" + (process.env.PORT || 3000)));
