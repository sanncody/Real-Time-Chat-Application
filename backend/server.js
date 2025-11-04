import { createServer } from 'node:http';
import { Server } from 'socket.io';
import express from 'express';

const app = express();
const server = createServer(app);

// Initialize a new instance of socket.io by passing the server (the HTTP server) object
const io = new Server(server, {
    cors: {
        origin: "*"
    }
}); // this socket.io server uses internally the nodeJS server

// Then listen on the connection event for incoming sockets and log it to the console
// This means when any client connects to the server then the callback is executed

const ROOM = 'group';
io.on('connection', (socket) => {
    console.log('A user is connected', socket.id);

    socket.on('joinRoom', async (userName) => {
        console.log(`${userName} has joined the room`);
        
        // Joins the room
        await socket.join(ROOM);

        // Emitting of event can be done in two ways: Send to all (It can be sent to client)
        // io.to(ROOM).emit('joinRoomNotification', userName);

        // If I want that I don't want message back of joining the group, then use 'socket' variable for 'broadcasting'.
        socket.to(ROOM).emit('joinRoomNotification', userName);
    });

    socket.on('chatMessage', (messageData) => {
        // Broadcast the message
        socket.to(ROOM).emit('chatMessage', messageData);
    });

    socket.on('userTyping', (userName) => {
        socket.to(ROOM).emit('userTyping', userName);
    });

    socket.on('stopTyping', (userName) => {
        socket.to(ROOM).emit('stopTyping', userName);
    });
});


app.get('/', (req, res) => {
    res.send('<h1>Hello world</h1>');
});

server.listen(4600, () => {
    console.log(`Server is running at http://localhost:4600`);
});