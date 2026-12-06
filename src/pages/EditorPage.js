
import React, { useState, useRef, useEffect } from 'react';
import toast from 'react-hot-toast';
import ACTIONS from '../Actions';
import Client from '../components/Client';
import Editor from '../components/Editor';
import { initSocket } from '../socket';
import {
    useLocation,
    useNavigate,
    Navigate,
    useParams,
} from 'react-router-dom';

const EditorPage = () => {
    const socketRef = useRef(null);
    const codeRef = useRef(null);
    const location = useLocation();
    const { roomId } = useParams();
    const reactNavigator = useNavigate();

    const [clients, setClients] = useState([]);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        let mounted = true;

        const init = async () => {
            try {
                const socket = await initSocket();

                if (!mounted) {
                    socket.disconnect();
                    return;
                }

                socketRef.current = socket;
                setSocket(socket);

                socket.on('connect_error', handleErrors);
                socket.on('connect_failed', handleErrors);

                function handleErrors(err) {
                    console.error('Socket error:', err);
                    toast.error('Socket connection failed. Try again.');
                    reactNavigator('/');
                }

                // Listen for users joining the room
                socket.on(
                    ACTIONS.JOINED,
                    ({ clients, username, socketId }) => {
                        if (username !== location.state?.username) {
                            toast.success(`${username} joined the room.`);
                        }

                        setClients(clients);

                        socket.emit(ACTIONS.SYNC_CODE, {
                            code: codeRef.current,
                            socketId,
                        });
                    }
                );

                // Listen for users disconnecting
                socket.on(
                    ACTIONS.DISCONNECTED,
                    ({ socketId, username }) => {
                        toast.success(`${username} left the room.`);

                        setClients((prev) =>
                            prev.filter(
                                (client) => client.socketId !== socketId
                            )
                        );
                    }
                );

                // Join only after registering event listeners
                socket.emit(ACTIONS.JOIN, {
                    roomId,
                    username: location.state?.username,
                });

            } catch (err) {
                console.error('Socket initialization error:', err);
                toast.error('Unable to connect to server.');
                reactNavigator('/');
            }
        };

        init();

        return () => {
            mounted = false;

            if (socketRef.current) {
                socketRef.current.off(ACTIONS.JOINED);
                socketRef.current.off(ACTIONS.DISCONNECTED);
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, []);

    async function copyRoomId() {
        try {
            await navigator.clipboard.writeText(roomId);
            toast.success('Room ID copied!');
        } catch (err) {
            toast.error('Could not copy Room ID');
            console.error(err);
        }
    }

    function leaveRoom() {
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        reactNavigator('/');
    }

    if (!location.state) {
        return <Navigate to="/" />;
    }

    return (
        <div className="mainWrap">
            <div className="aside">
                <div className="asideInner">
                    <div className="logo">
                        <img
                            className="logoImage"
                            src="/code-sync.png"
                            alt="logo"
                        />
                    </div>

                    <h3>Connected</h3>

                    <div className="clientsList">
                        {clients.map((client) => (
                            <Client
                                key={client.socketId}
                                username={client.username}
                            />
                        ))}
                    </div>
                </div>

                <button className="btn copyBtn" onClick={copyRoomId}>
                    Copy ROOM ID
                </button>

                <button className="btn leaveBtn" onClick={leaveRoom}>
                    Leave
                </button>
            </div>

            <div className="editorWrap">
                {socket && (
                    <Editor
                        socketRef={socketRef}
                        roomId={roomId}
                        onCodeChange={(code) => {
                            codeRef.current = code;
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default EditorPage;
