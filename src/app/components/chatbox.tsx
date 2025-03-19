"use client";
import { FiSend, FiPaperclip, FiChevronDown, FiMoreHorizontal } from "react-icons/fi";
import { Trash } from "lucide-react";
import { getAuth } from "firebase/auth";
import { getDatabase, ref, push, onValue, remove, child, get } from "firebase/database";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL, StorageError } from "firebase/storage";
import { FirebaseError } from "firebase/app";
import "@/lib/firebase";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface Message {
  id: string;
  message?: string;
  username: string;
  photoURL?: string;
  timestamp: number;
  displayName?: string;
  imageUrl?: string;
}

interface DataUser {
  id: string;
  username: string;
  profile_picture: string;
}


export default function ChatBox() {
  const [data, setData] = useState<Message[]>([]);
  const [userdata, setUserData] = useState<DataUser[]>([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState("")
  const dbRef = ref(getDatabase());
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

  //fetch profile pictures
  useEffect(() => {
    get(child(dbRef, `users/`)).then((snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val()
        const dataVal = Object.keys(data).map((key) => ({ id: key, username: data[key].username, profile_picture: data[key].profile_picture }))
        setUserData(dataVal)
        console.log(userdata)
      } else {
        console.log("No data available");
      }
    })
  }, [data])



  // Fetch messages
  useEffect(() => {
    const dbRef = ref(db, "messages");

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
        console.log(messages)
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
      photoURL: profile || "",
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
        await push(ref(db, "messages"), messageData);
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


  // Add this new function to handle message deletion
  const handleDeleteMessage = async (messageId: string) => {
    try {
      await remove(ref(db, `messages/${messageId}`));
      console.log("Message deleted successfully!");
    } catch (error) {
      console.error("Error deleting message:", error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Messages */}

      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 relative bg-gray-50 dark:bg-gray-900"
      >
        {data.map((item) => (
          <div key={item.id} className={item.username === username ? "flex justify-end mb-6" : "flex justify-start mb-6"}>
            <div className="relative group">
              <p className={`text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1 ${item.username === username ? "text-right mr-14" : "text-left ml-14"}`}>
                {item.displayName}
              </p>
              <div className={`flex gap-3 ${item.username === username ? "justify-end" : "justify-start"}`}>
                {item.photoURL ? (
                  <div>
                    {userdata.map((datas) => (
                      <div key={datas.id}>
                        {
                          datas.username === item.username ? (
                            <div>
                              <Image src={datas.profile_picture} alt="Profile picture" width={32} height={32} className={`rounded-full w-10 h-10 border-2 border-white dark:border-gray-800 shadow-md ${item.username === username ? "order-1" : ""}`}
                              />
                              {datas.username}
                              <br />
                              {item.username}
                            </div>
                          ) : (
                            <div>
                            </div>
                          )
                        }
                      </div>
                    ))}
                  </div>
                )
                  : (
                    <div className={`mt-2 rounded-full bg-gray-200 dark:bg-gray-700 w-10 h-10 ${item.username === username ? "order-1" : ""}`}></div>
                  )}
                <div>
                  {item.message && (
                    <div className={`rounded-2xl p-4 shadow-sm max-w-xs sm:max-w-md md:max-w-lg lg:max-w-xl ${item.username === username
                      ? "bg-blue-500 text-white"
                      : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border border-gray-100 dark:border-gray-700"
                      }`}>
                      <p className="break-words text-sm">{item.message}</p>
                    </div>
                  )}
                  {item.imageUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden shadow-lg border-2 border-white dark:border-gray-800">
                      <Image src={item.imageUrl} alt="Uploaded image" width={200} height={200} className="w-full h-auto" />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {item.username === username && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="cursor-pointer">
                        <FiMoreHorizontal className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[200px]">
                      <DropdownMenuItem
                        onClick={() => handleDeleteMessage(item.id)}
                        className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
                      >
                        <Trash className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <p className={`text-xs text-gray-400 dark:text-gray-500 mt-1 ${item.username === username ? "text-right mr-14" : "text-left ml-14"}`}>
                  {new Date(item.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />

        {/* Scroll to bottom button */}
        {showScrollButton && (
          <button
            onClick={scrollToBottom}
            className="fixed bottom-20 right-4 m-2 p-3 bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white rounded-full shadow-lg transition-all duration-200 flex items-center justify-center"
            aria-label="Scroll to bottom"
          >
            <FiChevronDown className="w-5 h-5" />
          </button>
        )}
      </div>
      {/* Input Box */}
      <div className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-lg">
        <div className="flex items-center gap-3 max-w-4xl mx-auto bg-gray-50 dark:bg-gray-800 rounded-2xl p-3">
          {/* File Upload */}
          <label className="cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 p-2 rounded-full transition-colors">
            <FiPaperclip className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>

          {file && (
            <div className="flex items-center gap-2 bg-blue-50 dark:bg-gray-700 px-3 py-1 rounded-full">
              <p className="text-sm text-gray-600 dark:text-gray-300">{file.name}</p>
              <button className="text-sm text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300" onClick={() => setFile(null)}>×</button>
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
            className="flex-1 resize-none rounded-xl bg-transparent p-2 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-500 text-gray-800 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400 max-h-32"
            rows={1}
          />

          {/* Send Button */}
          <button
            onClick={handleSendMessage}
            className="p-3 bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-xl transition-colors shadow-md"
          >
            <FiSend className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}