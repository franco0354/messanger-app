"use client";
import { useState, useEffect, use } from "react";
import { onAuthStateChanged, User, getAuth } from "firebase/auth";
import { getDatabase, ref, child, get, push } from "firebase/database";
import Image from "next/image";
import "@/lib/firebase"
import Nav from "../components/navbar";
interface UserData {
  name?: string;
  email?: string;
  profile_picture?: string;
}

export default function UserProfile({ params }: { params: Promise<{ dynamicId: string }> }) {
  const resolvedParams = use(params);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [addFriend, setAddFriend] = useState(false);
  const db = getDatabase();
  const auth = getAuth();
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      if (user == null) {
        window.location.replace("/");
      }
    });
    return () => unsubscribe();
  }, [auth]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setError(null);
        const dbRef = ref(getDatabase());
        const snapshot = await get(child(dbRef, `users/${resolvedParams.dynamicId}`));
        console.log(snapshot.val());
        if (snapshot.exists()) {
          setUserData(snapshot.val());
          console.log(snapshot.val());
        } else {
          setUserData(null);
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        setError("Failed to load user data. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [resolvedParams.dynamicId, auth]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">User Not Found</h1>
          <p className="text-gray-600">The requested user could not be found.</p>
        </div>
      </div>
    );
  }

  const ButtonAddFriend = () => {
    const name = user?.email
    
    const Removename = name?.replace("@gmail.com", "")
    setAddFriend(!addFriend)
    push(ref(db, `users/${Removename}/AddFriends/`), {
     AddFriend: addFriend
    })
      .then(() => {
        console.log("Data saved successfully!");
      })
      .catch((error) => {
        console.log("The write failed...", error);
      });
  }

  return (
    <div className="">
      <Nav />
      <div className="">
        <div className="space-y-4">
          <div className="flex items-center">
            <Image src={userData.profile_picture || ''} alt="Profile" width={40} height={40} className=" rounded-full" />
            <span className="text-gray-900">{userData.email || 'Not provided'}</span>
          </div>
          {userData.email == user?.email ? (
            <div className="flex items-center">
              <button onClick={() => window.location.href = '/'}>View Your Profile</button>
            </div>
          ) : userData.email != user?.email ? (
            <div className="flex items-center">
              {addFriend ? (
                <button onClick={() => ButtonAddFriend()}>Remove Friend</button>
              ) : (
                <button onClick={() => ButtonAddFriend()}>Add Friend</button>
              )}
            </div>
          ) : (
            <div className="flex items-center">
              No Friends
            </div>
          )}
        </div>
      </div>
    </div>
  );
}