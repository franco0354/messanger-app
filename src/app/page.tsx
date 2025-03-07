"use client"
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from "firebase/auth";
import { getDatabase, ref, update } from "firebase/database";
import { FaSignOutAlt } from "react-icons/fa";
import '@/lib/firebase'
import ChatSidebar from "./components/chatsidebar";
import ChatBox from "./components/chatbox";
import { useEffect, useState } from "react";
export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const auth = getAuth();
  const db = getDatabase();

  const signInWithGoogle = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider)
      .then((result) => {
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const token = credential?.accessToken;
        const user = result.user;
        const email = user.email?.replace("@gmail.com", "");
        setUser(user);
        console.log(token);
        console.log(user.photoURL);
        update(ref(db, 'users/' + email), {
          username: user.displayName,
          email: user.email,
          profile_picture: user.photoURL
        })
          .then(() => {
            console.log("Data saved successfully!");
          })
          .catch((error) => {
            console.error("Data save error:", error);
          });
      }).catch((error) => {
        console.error("Sign in error:", error.message);
      });
  }

  const logOut = () => {
    signOut(auth).then(() => {
      setUser(null);
      console.log("Signed out successfully");
    }).catch((error) => {
      console.error("Sign out error:", error);
    });
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [auth]);




  return (
    <div className="h-screen">
      {!user ? (
        <div className="text-center">
          <h1 className="text-2xl mb-4">Welcome to the Messenger App</h1>
          <button
            onClick={signInWithGoogle}
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          >
            Sign in with Google
          </button>
        </div>
      ) : (
        <div className="flex flex-col h-full">
          <div className="flex justify-between items-center px-5 py-4 shadow">
            <div className="flex items-center gap-2">
              <img src={user?.photoURL || ""} alt="user" className="w-10 h-10 rounded-full" />
              <p className="text-gray-600">{user?.displayName}</p>
            </div>
            <button
              onClick={logOut}
              className="bg-slate-500 hover:bg-slate-700 text-white transition-all duration-300 p-2 rounded"
            >
              Sign Out
            </button>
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
      )}
    </div>
  );
}
