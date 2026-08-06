const { io } = require("socket.io-client");


const socket = io(
  "http://localhost:3000",
  {
    auth: {
      token:
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MywiZW1haWwiOiJ1c2VyMUBnbWFpbC5jb20iLCJpYXQiOjE3ODYwMTcwNDcsImV4cCI6MTc4NjEwMzQ0N30.tVhTe3GLEBJwht8UGvUrrfIzUUsN3Oi5f8edUbrYqEU"
    },

    transports: [
      "websocket"
    ]

  }
);



socket.on(
  "connect",
  () => {

    console.log(
      "User Connected:",
      socket.id
    );


    socket.emit(
      "join-chat",
      1,
      (response) => {

        console.log(
          "Join Response:",
          response
        );


        setTimeout(
          () => {

            console.log(
              "Sending message..."
            );


            socket.emit(
              "send-message",
              {
                chatId: 1,
                content:
                  "Hello from Socket Test"
              },

              (response) => {

                console.log(
                  "Message Response:",
                  response
                );

              }

            );


          },
          1000
        );


      }
    );


  }
);





socket.on(
  "new-message",
  (message) => {

    console.log(
      "New Message Received:"
    );


    console.log(
      JSON.stringify(
        message,
        null,
        2
      )
    );

  }
);





socket.on(
  "connect_error",
  (error) => {

    console.log(
      "Connection Error:",
      error.message
    );

  }
);





socket.on(
  "disconnect",
  (reason) => {

    console.log(
      "Disconnected:",
      reason
    );

  }
);