import { useEffect, useRef, useState } from 'react';
import { connectWebSocket } from './web-socket';

export default function App() {
  const timer = useRef(null);
  const socket = useRef(null);
  const [userName, setUserName] = useState('');
  const [showNamePopup, setShowNamePopup] = useState(true);
  const [inputName, setInputName] = useState('');
  const [typers, setTypers] = useState([]);

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');

  // When this page loads we have to call webSocket function
  useEffect(() => {
    socket.current = connectWebSocket();

    socket.current.on('connect', () => {
      // Listening the joinRoomNotify event on frontend when server sends it
      socket.current.on('joinRoomNotification', (userName) => {
        console.log(`${userName} has joined the group`);
      });

      // Listening the broadcasting chat-message event from server
      socket.current.on('chatMessage', (mssg) => {
        setMessages((prev) => [ ...prev, mssg ]);
      });

      // Listening the broadcasting user-typing event from server
      socket.current.on('userTyping', (userName) => {
        setTypers((prev) => {
          const isExists = prev.find((typer) => typer === userName);

          if (!isExists) {
            return [...prev, userName];
          }

          return prev;
        });
      });

      // Listening the broadcasting stop-typing event from the server
      socket.current.on('stopTyping', (userName) => {
        setTypers((prev) => prev.filter(typer => typer !== userName));
      }); 
    });

    // We have to unsubscribe these events too as .on() is used for subscribing the event
    // 4 events we need to unsubscribe via cleanup function to avoid memory leakage
    return () => {
      socket.current.off('joinRoomNotification');
      socket.current.off('chatMessage');
      socket.current.off('userTyping');
      socket.current.off('stopTyping');
    };

  }, []);

  useEffect(() => {
    if (text) {
      // Listening the broadcasting user-typing event from server
      socket.current.emit('userTyping', userName);

      // Clear previous timer
      clearTimeout(timer.current);
    }
    
    // It is emitting after 1 second and stays there, so we use debounce to solve this
    timer.current = setTimeout(() => {
      socket.current.emit('stopTyping', userName);
    }, 1000);
    
    // Cleaning function
    return () => {
      clearTimeout(timer.current);
    };

  }, [text, userName]);

  // FORMAT TIMESTAMP TO HH:MM FOR MESSAGES
  function formatTime(ts) {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  // SUBMIT NAME TO GET STARTED, OPEN CHAT WINDOW WITH INITIAL MESSAGE
  function handleNameSubmit(e) {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (!trimmed) return;

    
    setUserName(trimmed);
    // Join Room event emission sent to server
    socket.current.emit('joinRoom', trimmed);
    setShowNamePopup(false);
  }

  // SEND MESSAGE FUNCTION
  function sendMessage() {
    const t = text.trim();
    if (!t) return;

    // USER MESSAGE
    const msg = {
      id: Date.now(),
      sender: userName,
      text: t,
      ts: Date.now(),
    };
    setMessages((m) => [...m, msg]);

    // Emitting chatMessage event to further send to server
    socket.current.emit('chatMessage', msg);
    setText('');
  }

  // HANDLE ENTER KEY TO SEND MESSAGE
  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-900 p-4 font-inter text-[#dadada]">
      {/* ENTER YOUR NAME TO START CHATTING */}
      {showNamePopup && (
        <div className="fixed inset-0 flex items-center justify-center z-40">
          <div className="bg-zinc-800 rounded-xl shadow-lg max-w-md p-6  text-[#dadada]">
            <h1 className="text-xl font-semibold">Enter your name</h1>
            <p className="text-sm text-zinc-500 mt-1 opacity-100">
              Enter your name to start chatting. This will be used to identify
            </p>
            <form onSubmit={handleNameSubmit} className="mt-4">
              <input
                autoFocus
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                className="w-full border border-gray-200 rounded-md px-3 py-2 outline-green-500 placeholder-gray-400"
                placeholder="Your name (e.g. John Doe)"
              />
              <button
                type="submit"
                className="block ml-auto mt-3 px-4 py-1.5 rounded-full bg-green-500 text-white font-medium cursor-pointer">
                Continue
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CHAT WINDOW */}
      {!showNamePopup && (
        <div className="w-full max-w-2xl h-[90vh] bg-white rounded-xl shadow-md flex flex-col overflow-hidden">
          {/* CHAT HEADER */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
            <div className="h-10 w-10 rounded-full bg-[#075E54] flex items-center justify-center text-white font-semibold">
              S
            </div>
            <div className="flex-1">
              <div className="text-md font-bold text-[#b406ff] tracking-tight">
                Sannchat
              </div>
              {typers.length ? <div className="text-xs text-gray-500">
                {typers.join(', ')} is typing...
              </div> : "" }
            </div>
            <div className="text-sm text-gray-500">
              Signed in as{' '}
              <span className="font-bold text-[#0461d3] capitalize">
                {userName}
              </span>
            </div>
          </div>

          {/* CHAT MESSAGE LIST */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-100 flex flex-col">
            {messages.map((m) => {
              const mine = m.sender === userName;
              return (
                <div
                  key={m.id}
                  className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] p-3 my-2 rounded-[18px] text-sm leading-5 shadow-sm ${mine
                        ? 'bg-[#DCF8C6] text-[#303030] rounded-br-2xl'
                        : 'bg-white text-[#303030] rounded-bl-2xl'
                      }`}>
                    <div className="wrap-break-word whitespace-pre-wrap">
                      {m.text}
                    </div>
                    <div className="flex justify-between items-center mt-1 gap-16">
                      <div className="text-[11px] font-bold text-blue-500">{m.sender}</div>
                      <div className="text-[11px] text-gray-500 text-right">
                        {formatTime(m.ts)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CHAT TEXTAREA */}
          <div className="px-4 py-3 border-t border-gray-200 bg-white">
            <div className="flex items-center justify-between gap-4 border border-gray-200 rounded-full">
              <textarea
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="w-full resize-none px-4 py-4 text-sm outline-none text-[#2e2e2e]"
              />
              <button
                onClick={sendMessage}
                className="bg-green-500 text-white px-4 py-2 mr-2 rounded-full text-sm font-medium cursor-pointer">
                Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
