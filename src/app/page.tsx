"use client"
import { getAuth, onAuthStateChanged, signOut, User } from "firebase/auth";
import '@/lib/firebase'
import ChatSidebar from "./components/chatsidebar";
import ChatBox from "./components/chatbox";
import { Login03 } from "./components/login-03";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button"
import Image from "next/image";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const auth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, [auth]);

  const logOut = () => {
    signOut(auth).then(() => {
      setUser(null);
      console.log("Signed out successfully");
    }).catch((error) => {
      console.error("Sign out error:", error);
    });
  }

  if (!user) {
    return <Login03 />;
  }

  return (
    <div className="h-screen">
      <div className="flex flex-col h-full">
        <div className="flex justify-between items-center px-5 py-2 shadow">
        {user.photoURL ?
       (
        <div className="flex items-center gap-2">
        <Image
          src={user?.photoURL || ""}
          alt="user profile"
          width={40}
          height={40}
          className="rounded-full"
        />
        <p className="text-gray-600">{user?.displayName}</p>
      </div>   
       ) : (
        <div className="w-10 h-10 rounded-full bg-gray-200"></div>
       )
      }
          <Button
            onClick={logOut}
          >
            Sign Out
          </Button>
        </div>
        <div className="flex flex-1 overflow-hidden">
          <div className="w-auto border-r border-gray-200 overflow-y-auto">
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
