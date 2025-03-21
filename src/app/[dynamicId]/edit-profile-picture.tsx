import { useState, useEffect } from "react";
import { onAuthStateChanged, User, getAuth } from "firebase/auth";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { getDatabase, ref as dbRef, update, child, onValue } from "firebase/database";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import "@/lib/firebase"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { FiCamera, FiUpload } from "react-icons/fi";
import { Pen } from "lucide-react";
import { toast } from "sonner";

export default function editProfilePicture() {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(false);
    const [editProfilePicture, setEditProfilePicture] = useState<File | null>(null);
    const [DataProfile, setDataProfile] = useState<DataUserProfile[]>([])
    const [currentProfile, setCurrentProfile] = useState("")
    const [url, setUrl] = useState<string | null>(null);
    const db = getDatabase();
    const auth = getAuth();
    const CurrentUser = auth.currentUser
    const RemoveEmail = CurrentUser?.email?.replace("@gmail.com", "")
    const storage = getStorage();

    interface DataUserProfile {
        photoURL?: string
    }


    useEffect(() => {
        const userRef = child(dbRef(db), `users/${RemoveEmail}`);
        const unsubscribe = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                setCurrentProfile(snapshot.val().profile_picture);
            } else {
                console.log("No data Exists....");
            }
        });

        return () => unsubscribe();
    }, []); // No dependency on `currentProfile`

    useEffect(() => {
        if (!currentProfile) return;

        const userRef = child(dbRef(db), "messages");
        const unsubscribe = onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                const prof = Object.keys(data).map((item) => ({ photoURL: data[item].photoURL }));
                setDataProfile(prof.filter((profile) => profile.photoURL === currentProfile))
                // console.log(filtered);
            } else {
                console.log("No data Exists....");
            }
        });

        return () => unsubscribe();
    }, [currentProfile]); // Depend on `currentProfile`

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user);
            if (user == null) {
                window.location.replace("/");
            }
        });
        return () => unsubscribe();
    }, [auth]);

    const handleUpdateProfile = async () => {
        if (!editProfilePicture) {
            toast.error("Please select a picture to update");
            return;
        }

        setLoading(true);
        try {
            const fileRef = storageRef(storage, `images/${Date.now()}_${editProfilePicture.name}`);
            await uploadBytes(fileRef, editProfilePicture);
            const newUrl = await getDownloadURL(fileRef);
            setUrl(newUrl);

            const userRef = dbRef(db, `users/${RemoveEmail}`);
            await update(userRef, { profile_picture: newUrl });

            // 🔥 Update only this user's messages, not all messages
            const messagesRef = dbRef(db, "messages");
            onValue(messagesRef, (snapshot) => {
                if (snapshot.exists()) {
                    const messages = snapshot.val();
                    Object.keys(messages).forEach((key) => {
                        if (messages[key].photoURL === currentProfile) {
                            update(dbRef(db, `messages/`), { photoURL: newUrl });
                        }
                    });
                }
            });

            toast.success("Profile picture updated successfully");
            setEditProfilePicture(null);
        } catch (error) {
            console.error("Error updating profile:", error);
            toast.error("Failed to update profile picture");
        } finally {
            setLoading(false);
        }
    };


    return (
        <Dialog>
            <DialogTrigger asChild>
                <div className="bg-gray-300 dark:bg-slate-700 pointer-cursor rounded-full w-7 h-7 flex justify-center place-items-center  absolute -mt-5  right-2  p-1">
                    <button className="cursor-pointer"><FiCamera /></button>
                </div>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-gray-900 dark:text-white">Edit Picture</DialogTitle>
                    <DialogDescription className="text-gray-600 dark:text-gray-400">
                        Make changes to your Picture here. Click save when you&apos;re done.
                    </DialogDescription>
                </DialogHeader>

                {editProfilePicture == null ?
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-500">
                            <input type="file" className="hidden" onChange={(e) => setEditProfilePicture(e.target.files?.[0] || null)} />
                            <div className="w-full bg-gray-200 dark:bg-slate-900 shadow cursor-pointer flex justify-center place-items-center lg:h-64 h-32">
                                <div>
                                    <div className="flex justify-center">
                                        <FiUpload size={32} />
                                    </div>
                                    Upload Profile Picture
                                </div>
                            </div>
                        </label>
                    </div>
                    :
                    <div className="relative">
                        <div>
                            <label className="absolute flex justify-center mt-1 ml-1 cursor-pointer backdrop-blur place-items-center bg-slate-400/20  p-1 h-10 w-10 rounded-full">
                                <input type="file" className="hidden" onChange={(e) => setEditProfilePicture(e.target.files?.[0] || null)} />
                                <Pen width={32} className="text-gray-900" />
                            </label>
                        </div>
                        {editProfilePicture && (
                            <Image
                                width={250}
                                height={250}
                                src={URL.createObjectURL(editProfilePicture)}
                                className="w-full"
                                alt="Profile Picture"
                            />
                        )}
                    </div>
                }
                <Button
                    onClick={handleUpdateProfile}
                    className="w-full px-4 py-2 mt-4 cursor-pointer bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all duration-200 font-medium dark:bg-blue-600 dark:hover:bg-blue-700"
                    disabled={loading}
                >
                    Save Changes
                </Button>
            </DialogContent>
        </Dialog>
    );
}