"use client";
import { FiSend, FiPaperclip, FiChevronDown } from "react-icons/fi";
import { getAuth } from "firebase/auth";
import { getDatabase, ref, push, onValue } from "firebase/database";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, StorageError } from "firebase/storage";
import { FirebaseError } from "firebase/app";
import "@/lib/firebase";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";

interface Message {
  id: string;
  message?: string;
  username: string;
  photoURL?: string;
  timestamp: number;
  displayName?: string;
  imageUrl?: string;
}

export default function ChatBox() {
  const [data, setData] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const auth = getAuth();
  const db = getDatabase();
  const storage = getStorage();
  const user = auth.currentUser;
  const username = user?.email?.replace("@gmail.com", "");

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Handle scroll events to show/hide scroll button
  const handleScroll = () => {
    if (!chatContainerRef.current) return;

    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollButton(!isNearBottom);
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    const shouldAutoScroll = !showScrollButton;
    if (shouldAutoScroll) {
      scrollToBottom();
    }
  }, [data, showScrollButton]);

  // Add scroll event listener
  useEffect(() => {
    const chatContainer = chatContainerRef.current;
    if (chatContainer) {
      chatContainer.addEventListener('scroll', handleScroll);
      return () => chatContainer.removeEventListener('scroll', handleScroll);
    }
  }, []);

  // Fetch messages
  useEffect(() => {
    const dbRef = ref(db, "users/messages");

    const unsubscribe = onValue(dbRef, (snapshot) => {
      if (snapshot.exists()) {
        const messages: Message[] = Object.entries(snapshot.val()).map(([key, value]) => ({
          id: key,
          message: (value as Message).message,
          username: (value as Message).username,
          photoURL: (value as Message).photoURL,
          timestamp: (value as Message).timestamp,
          displayName: (value as Message).displayName,
          imageUrl: (value as Message).imageUrl
        }));
        setData(messages);
      } else {
        setData([]);
      }
    });

    return () => unsubscribe();
  }, [db]);

  // Handle sending messages
  const handleSendMessage = async () => {
    if (!user) {
      console.log("User not signed in.");
      return;
    }

    const messageData: Partial<Message> = {
      username,
      photoURL: user.photoURL || "",
      timestamp: Date.now(),
      displayName: user.displayName || "",
    };

    try {
      if (file) {
        // Upload file to Firebase Storage
        const fileRef = storageRef(storage, `images/${Date.now()}_${file.name}`);
        await uploadBytes(fileRef, file);
        const url = await getDownloadURL(fileRef);
        messageData.imageUrl = url;
        setFile(null);
      }

      if (message.trim()) {
        messageData.message = message;
        setMessage("");
      }

      if (messageData.message || messageData.imageUrl) {
        await push(ref(db, "users/messages"), messageData);
        console.log("Message sent successfully!");
      } else {
        console.log("No content to send.");
      }
    } catch (error) {
      if (error instanceof FirebaseError) {
        console.error("Firebase error:", error.message);
      } else if (error instanceof StorageError) {
        console.error("Storage error:", error.message);
      } else {
        console.error("Error sending message:", error);
      }
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Messages */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 relative"
      >
        {data.map((item) => (
          <div key={item.id} className={item.username === username ? "flex justify-end" : "flex justify-start"}>
            <div className="relative">
              <p className={`text-xs text-gray-500 font-semibold mt-2 mb-1 ${item.username === username ? "text-right mr-14" : "text-left ml-14"}`}>
                {item.displayName}
              </p>
              <div  className={`flex gap-2 ${item.username === username ? "justify-end" : "justify-start"}`}>
                {item.photoURL ? (
                  <Image
                    src={item.photoURL}
                    alt={`${item.username}'s profile`}
                    width={40}
                    height={40}
                    className={`rounded-full w-10 h-10 ${item.username === username ? "order-1" : ""}`}
                  />
                ) : (
                  <div className={`mt-2 rounded-full bg-gray-200 w-10 h-10 ${item.username === username ? "order-1" : ""}`}></div>
                )}
                <div>
                  {item.message && (
                    <div className={`rounded-lg p-3 shadow-sm max-w-xs sm:max-w-md md:max-w-lg lg:max-w-xl ${item.username === username ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-800"}`}>
                      <p className="break-words">{item.message}</p>
                    </div>
                  )}
                  {item.imageUrl && (
                    <Image src={item.imageUrl} alt="Uploaded image" width={100} height={100} className="mt-2 rounded-lg" />
                  )}
                </div>
              </div>
              <p className={`text-xs text-gray-500 mt-2 ${item.username === username ? "text-right mr-14" : "text-left ml-14"}`}>
                {new Date(item.timestamp).toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />

        {/* Scroll to bottom button */}
        {showScrollButton && (
          <button
            onClick={scrollToBottom}
            className="fixed bottom-20 right-4 p-2 bg-blue-500 text-white rounded-full shadow-lg hover:bg-blue-600 transition-all duration-200 flex items-center justify-center"
            aria-label="Scroll to bottom"
          >
            <FiChevronDown className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Input Box */}
      <div className="border-t border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
        <div className="flex items-center gap-2 max-w-4xl mx-auto">
          {/* File Upload */}
          <label className="cursor-pointer">
            <FiPaperclip className="w-5 h-5 text-gray-500" />
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>

          {file && (
            <div className="flex items-center gap-2">
              <p className="text-sm text-gray-500">{file.name}</p>
              <button className="text-sm text-red-500" onClick={() => setFile(null)}>Remove</button>
            </div>
          )}

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Type a message..."
            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 p-2 focus:outline-none focus:ring-2 focus:ring-blue-400 max-h-32"
            rows={1}
          />

          {/* Send Button */}
          <button onClick={handleSendMessage} className="p-2 bg-blue-500 dark:bg-blue-600 hover:bg-blue-600 dark:hover:bg-blue-700 rounded-full transition-colors">
            <FiSend className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}