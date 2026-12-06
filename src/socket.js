import { io } from 'socket.io-client';

export const initSocket = async () => {
    const socket = io('http://localhost:5000', {
        forceNew: true,
        reconnection: true,
        reconnectionAttempts: 5,
        timeout: 10000,
        transports: ['websocket', 'polling'],
    });

    return socket;
};