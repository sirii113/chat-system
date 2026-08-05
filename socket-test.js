const { io } = require("socket.io-client");

const socket = io("http://localhost:3000");

socket.on("connect", () => {
  console.log("Connected:", socket.id);

  socket.emit("join-chat", 1);

  socket.emit("send-message", {
    chatId: 1,
    content: "Hello John"
  });
});

socket.on("new-message", (message) => {
  console.log("Received:", message);
});