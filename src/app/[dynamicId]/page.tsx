"use client";
import { useState, useEffect, use } from "react";
import { onAuthStateChanged, User, getAuth } from "firebase/auth";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { getDatabase, ref as dbRef, child, get, push, update } from "firebase/database";
import Image from "next/image";
import "@/lib/firebase"
import Nav from "../components/navbar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { FiPaperclip, FiCamera } from "react-icons/fi";
import { fileURLToPath } from "url";
import { Files } from "lucide-react";

interface UserData {
  email?: string;
  profile_picture?: string;
  username?: string;
  editProfilePicture?: string;
}

export default function UserProfile({ params }: { params: Promise<{ dynamicId: string }> }) {
  const resolvedParams = use(params);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [addFriend, setAddFriend] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editProfilePicture, setEditProfilePicture] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const db = getDatabase();
  const auth = getAuth();

  console.log(url)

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
        const Ref = dbRef(getDatabase());
        const snapshot = await get(child(Ref, `users/${resolvedParams.dynamicId}`));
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
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 dark:border-blue-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="text-center">
          <p className="text-red-500 dark:text-red-400 text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 dark:bg-blue-600 dark:hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">User Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400">The requested user could not be found.</p>
        </div>
      </div>
    );
  }

  const ButtonAddFriend = () => {
    const name = user?.email

    const Removename = name?.replace("@gmail.com", "")
    setAddFriend(!addFriend)
    push(dbRef(db, `users/${Removename}/AddFriends/`), {
      AddFriend: addFriend
    })
      .then(() => {
        console.log("Data saved successfully!");
      })
      .catch((error) => {
        console.log("The write failed...", error);
      });
  }

  const handleUpdateProfile = async () => {
    const storage = getStorage();
    // 'file' comes from the Blob or File API
    if (editProfilePicture) {
      // Upload file to Firebase Storage
      const fileRef = storageRef(storage, `images/${Date.now()}_${editProfilePicture}`);
      await uploadBytes(fileRef, editProfilePicture);
      const url = await getDownloadURL(fileRef);
      setUrl(url);
      const Removename = user?.email?.replace("@gmail.com", "")
      await update(dbRef(db, 'users/' + Removename), {
        profile_picture: url,
      })
    }
  }


  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <Nav />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-6">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Image
                src={userData.profile_picture || ''}
                alt="Profile"
                width={80}
                height={80}
                className="rounded-full border-2 aspect-square border-slate-200  dark:border-slate-800"
              />
              <Dialog>
                <DialogTrigger asChild>
                  <button><FiCamera /></button>
                </DialogTrigger>
                <DialogContent>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                      <p>  Profile Picture</p>
                      <input type="file" className="hidden" onChange={(e) => setEditProfilePicture(e.target.files?.[0] || null)} />
                      <FiPaperclip />
                    </label>
                  </div>
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Edit Profile</DialogTitle>
                    <DialogDescription className="text-gray-600 dark:text-gray-400">
                      Make changes to your profile here. Click save when you&apos;re done.
                    </DialogDescription>
                  </DialogHeader>
                  {editProfilePicture && (
                    <Image width={52} height={52} src={editProfilePicture.name} alt="" />
                  )}
                  <button
                    onClick={handleUpdateProfile}
                    className="w-full px-4 py-2 mt-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700"
                  >
                    Save Changes
                  </button>
                </DialogContent>
              </Dialog>

            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {userData.username || 'Anonymous User'}
              </h2>
              <p className="text-gray-600 dark:text-gray-300">{userData.email || 'Not provided'}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            {userData.email === user?.email ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    className="w-full sm:w-auto px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700"
                  >
                    Edit Profile
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px] bg-white dark:bg-gray-800">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Edit Profile</DialogTitle>
                    <DialogDescription className="text-gray-600 dark:text-gray-400">
                      Make changes to your profile here. Click save when you&apos;re done.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Username
                      </label>
                      <input
                        id="name"
                        type="text"
                        placeholder={userData.username || "Enter your username"}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Email
                      </label>
                      <input
                        id="name"
                        type="text"
                        placeholder={userData.email || "Enter your email"}
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            ) : userData.email !== user?.email ? (
              <button
                onClick={() => ButtonAddFriend()}
                className={`w-full sm:w-auto px-6 py-3 rounded-lg transition-all duration-200 font-medium
                  ${addFriend
                    ? 'bg-red-500 text-white hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700'
                    : 'bg-green-500 text-white hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700'
                  }`}
              >
                {addFriend ? 'Remove Friend' : 'Add Friend'}
              </button>
            ) : (
              <div className="text-gray-600 dark:text-gray-400">
                No Friends
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}