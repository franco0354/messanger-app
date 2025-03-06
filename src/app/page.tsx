"use client"
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User } from "firebase/auth";
import { getDatabase, ref, update } from "firebase/database";
import { FaSignOutAlt } from "react-icons/fa";
import '@/lib/firebase'
import { useEffect, useState } from "react";
import Chat from "./components/chat";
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
          profile_picture : user.photoURL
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
    <div className="p-4">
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
        <div>
          <div className="absolute top-0 w-full flex shadow justify-between items-center text-gray-black/10 bg-gray-100 p-4 rounded-lg left-0">
            <div className="flex items-center gap-2">
              <img src={user?.photoURL || ""} alt="user" className="w-10 h-10 rounded-full" />
              <p className=" text-gray-600">{user?.displayName}</p>
            </div>
            <button
              onClick={logOut}
              className="text-2xl cursor-pointer hover:text-gray-600 transition-all duration-300 z-10"
            >
              <FaSignOutAlt />
            </button>
          </div>
          <Chat />
        </div>
      )}
    </div>
  );
}
