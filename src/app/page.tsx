"use client"
import { getAuth, onAuthStateChanged, signOut, User } from "firebase/auth";
import '@/lib/firebase'
import ChatSidebar from "./components/chatsidebar";
import ChatBox from "./components/chatbox";
import { Login03 } from "./components/login-03";
import { useEffect, useState } from "react";
import { safeLocalStorage } from "@/lib/utils";
import Nav from "./components/navbar";
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [mode, setMode] = useState<string>("light");
  const auth = getAuth();

  useEffect(() => {
    setIsClient(true);
    // Get initial theme from localStorage
    const savedMode = safeLocalStorage.getItem("mode");
    if (savedMode) {
      setMode(savedMode);
    }
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        safeLocalStorage.setItem('user', JSON.stringify(currentUser));
      } else {
        setUser(null);
        safeLocalStorage.removeItem('user');
      }
    });

    // Try to get user from localStorage on mount
    const savedUser = safeLocalStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    return () => unsubscribe();
  }, [auth, isClient]);

  useEffect(() => {
    if (!isClient) return;

    safeLocalStorage.setItem("mode", mode);
    if (mode === "dark") {
      document.body.classList.add("dark");
      document.body.classList.remove("light");
    } else {
      document.body.classList.remove("dark");
      document.body.classList.add("light");
    }
  }, [mode, isClient]);

  const toggleMode = () => {
    setMode(mode === "light" ? "dark" : "light");
  };

  const logOut = () => {
    signOut(auth).then(() => {
      setUser(null);
      safeLocalStorage.removeItem('user');
      console.log("Signed out successfully");
    }).catch((error) => {
      console.error("Sign out error:", error);
    });
  }
  // Don't render anything until we're on the client
  if (!isClient) {
    return null;
  }

  if (!user) {
    return <Login03 />;
  }
  return (
    <div className={`h-screen ${mode === "dark" ? "dark" : ""}`}>
      <div className="flex flex-col h-full">
        <Nav />
        <div className="flex flex-1 overflow-hidden">
          <div className="w-auto border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
            <ChatSidebar />
          </div>
          <div className="flex-1">
            <ChatBox />
          </div>
        </div>
      </div>
    </div>
  );
}
