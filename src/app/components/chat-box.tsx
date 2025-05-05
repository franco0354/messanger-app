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
import ReactPlayer from 'react-player';

interface Message {
  id: string;
  message?: string;
  username: string;
  photoURL?: string;
  timestamp: number;
  displayName?: string;
  imageUrl?: string;
  idNumber?: number;
  videoUrl?: string;
}

interface UserData {
  profile_picture?: string;
  username?: string;
  idNumber?: number;
}

export default function ChatBox() {
  const [data, setData] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [profile, setProfile] = useState("")
  const [userData, setUserData] = useState<UserData[]>([])
  const [idNumber, setIdNumber] = useState(0);
  const dbRef = ref(getDatabase());
  const auth = getAuth();
  const db = getDatabase();
  const storage = getStorage();
  const user = auth.currentUser;
  const username = user?.email?.replace("@gmail.com", "");
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);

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
    const Remove_Email = user?.email?.replace("@gmail.com", "")
    get(child(dbRef, `users/${Remove_Email}`)).then((snapshot) => {
      if (snapshot.exists()) {
        const dataVal = snapshot.val()
        setProfile(dataVal.profile_picture)
        setIdNumber(dataVal.idNumber)
      } else {
        console.log("No data available");
      }
    })
  }, [dbRef, user?.email])

  //get username and profile
  useEffect(() => {
    get(child(dbRef, `users/`)).then((snapshot) => {
      if (snapshot.exists()) {
        const dataVal = snapshot.val()
        const data = Object.keys(dataVal).map((id) => ({ username: dataVal[id].username, profile_picture: dataVal[id].profile_picture, idNumber: dataVal[id].idNumber }))
        setUserData(data)
      } else {
        console.log("No data available");
      }
    })
  }, [dbRef])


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
          imageUrl: (value as Message).imageUrl,
          videoUrl: (value as Message).videoUrl,
          idNumber: (value as Message).idNumber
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
      photoURL: profile || "",
      timestamp: Date.now(),

      displayName: user.displayName || "",
      idNumber: idNumber || 0
    };

    try {
      if (file) {
        if (file.name.toLowerCase().endsWith(".mp4")) {
          //* Upload video 
          const imageRef = storageRef(storage, `images/${Date.now()}_${file.name}`);
          await uploadBytes(imageRef, file);
          const url = await getDownloadURL(imageRef);
          messageData.videoUrl = url;
          console.log("File ends with .mp4");
          console.log("Video URL:", messageData.videoUrl);
          setFile(null);
        } else {
          //* Upload images
          const imageRef = storageRef(storage, `images/${Date.now()}_${file.name}`);
          await uploadBytes(imageRef, file);
          const url = await getDownloadURL(imageRef);
          messageData.imageUrl = url;
          setFile(null);
        }


      }

      if (message.trim()) {
        messageData.message = message;
        setMessage("");
      }

      if (messageData.message || messageData.imageUrl || messageData.videoUrl) {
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
    setMessageToDelete(messageId);
  };

  // Add new function to confirm deletion
  const confirmDelete = async () => {
    if (!messageToDelete) return;

    try {
      await remove(ref(db, `messages/${messageToDelete}`));
      console.log("Message deleted successfully!");
      setMessageToDelete(null);
    } catch (error) {
      console.error("Error deleting message:", error);
    }
  };

  const getProfileImage = (idNumber: number) => {
    return userData.find(user => user.idNumber === idNumber)?.profile_picture || "";
  };

  const getUsername = (idNumber: number) => {
    return userData.find(user => user.idNumber === idNumber)?.username || "";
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
                {getUsername(item.idNumber || 0)}
              </p>
              <div className={`flex gap-3 ${item.username === username ? "justify-end" : "justify-start"}`}>

                {item.photoURL ? (
                  <Image
                    src={getProfileImage(item.idNumber || 0)}
                    alt={`${item.username}'s profile`}
                    width={40}
                    height={40}
                    className={`rounded-full w-10 h-10 border-2 border-white dark:border-gray-800 shadow-md ${item.username === username ? "order-1" : ""}`}
                  />
                ) : (
                  <div className={`mt-2 rounded-full bg-gray-200 dark:bg-gray-700 w-10 h-10 ${item.username === username ? "order-1" : ""}`}></div>
                )}
                <div>
                  {item.imageUrl && (
                    <div className="mt-2 rounded-lg overflow-hidden shadow-lg border-2 border-white dark:border-gray-800">
                      <Image
                        src={item.imageUrl}
                        alt="Uploaded image"
                        width={200}
                        height={200}
                        className="w-full h-auto"
                      />

                    </div>
                  )}
                  {item.videoUrl && (
                    <div className="w-64 h-64">
                      <ReactPlayer
                           url={item.videoUrl}
                           controls={true}
                           loop={true}           // Loop
                           muted={false}         // Start with audio 
                           pip={true}            // Picture-in-picture
                           width="100%"
                           height="100%"
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className={`flex gap-2 ${item.username === username ? "justify-end mr-14" : "justify-start ml-14"}`}>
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
                <div className={`text-xs text-gray-400 dark:text-gray-500 mt-1  `}>
                  <p >
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </p>
                </div>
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

      {/* Add this confirmation dialog at the bottom of your return statement, before the closing div */}
      {messageToDelete && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-[0.8px] flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Delete Message
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this message? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setMessageToDelete(null)}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}