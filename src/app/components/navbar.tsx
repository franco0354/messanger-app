"use client"
import { getAuth, onAuthStateChanged, signOut, User } from "firebase/auth";
import '@/lib/firebase'
import { useEffect, useState } from "react";
import Image from "next/image";
import { safeLocalStorage } from "@/lib/utils";
import {
    LogOut,
    User as UserIcon,
    Moon,
    Sun,
    MessageCircleMore

} from "lucide-react"
import Link from "next/link";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Login03 } from "./login-03";
import { getDatabase, ref, child, get, update } from "firebase/database"


export default function Home() {
    const [user, setUser] = useState<User | null>(null);
    const [isClient, setIsClient] = useState(false);
    const [mode, setMode] = useState<string>("light");
    const [profile, setProfile] = useState("")
    const [username, setUsername] = useState("")
    const db = getDatabase();
    const auth = getAuth();
    const dbRef = ref(getDatabase());

    useEffect(() => {
        setIsClient(true);
        // Get initial theme from localStorage
        const savedMode = safeLocalStorage.getItem("mode");
        if (savedMode) {
            setMode(savedMode);
        }
    }, []);

    useEffect(() => {
        const Remove_Email = user?.email?.replace("@gmail.com", "")
        get(child(dbRef, `users/${Remove_Email}`)).then((snapshot) => {
            if (snapshot.exists()) {
                const dataVal = snapshot.val()
                setProfile(dataVal.profile_picture)
                setUsername(dataVal.username)
            } else {
                console.log("No data available");
            }
        })
    })


    useEffect(() => {
        if (!isClient) return;

        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                safeLocalStorage.setItem('user', JSON.stringify(currentUser));

            } else {
                setUser(null);
                safeLocalStorage.removeItem('user');
                document.body.classList.add("light");
                document.body.classList.remove("dark");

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
            update(ref(db, `users/${RemoveEmail}`), {
                isOnline: false
            })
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
    const RemoveEmail = user.email?.replace("@gmail.com", "")

    return (
        <div className={`${mode === "dark" ? "dark" : ""}`}>
            <div className="flex flex-col h-full">
                <div className="flex justify-between items-center px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-sm">
                    <div className="flex items-center gap-3">
                        <MessageCircleMore className="w-6 h-6 text-blue-500 dark:text-blue-400" />
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-blue-600 dark:from-blue-400 dark:to-blue-500 text-transparent bg-clip-text">Chat App</h1>
                    </div>
                    <div className="flex items-center gap-3">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                {profile ? (
                                    <div className="relative">
                                        <Image
                                            src={profile}
                                            alt="user profile"
                                            width={40}
                                            height={40}
                                            className="rounded-full aspect-square cursor-pointer border-2 border-gray-200 dark:border-gray-700 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"
                                        />
                                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                    </div>
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 cursor-pointer border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 transition-colors"></div>
                                )}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56 mt-2 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                <DropdownMenuLabel className="px-2 py-1.5">
                                    {username ? (
                                        <p className="font-medium text-gray-900 dark:text-gray-100">{username}</p>
                                    ) : (
                                        <p className="font-medium text-gray-900 dark:text-gray-100">{RemoveEmail}</p>
                                    )}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator className="my-1 border-gray-200 dark:border-gray-700" />
                                <DropdownMenuGroup>
                                    {user.email ? (
                                        <Link href={`/${RemoveEmail}`}>
                                            <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                                                <UserIcon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                                                <span className="text-gray-700 dark:text-gray-300">Profile</span>
                                            </DropdownMenuItem>
                                        </Link>
                                    ) : (
                                        <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                                            <UserIcon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                                            <span className="text-gray-700 dark:text-gray-300">Profile</span>
                                        </DropdownMenuItem>
                                    )}
                                    <Link href="/">
                                        <DropdownMenuItem className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                                            <MessageCircleMore className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                                            <span className="text-gray-700 dark:text-gray-300">Chats</span>
                                        </DropdownMenuItem>
                                    </Link>
                                    <DropdownMenuItem onClick={toggleMode} className="px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                                        {mode === "light" ? (
                                            <>
                                                <Moon className="mr-2 h-4 w-4 text-gray-500 dark:text-gray-400" />
                                                <span className="text-gray-700 dark:text-gray-300">Dark Mode</span>
                                            </>
                                        ) : (
                                            <>
                                                <Sun className="mr-2 h-4 w-4 text-amber-500" />
                                                <span className="text-gray-700 dark:text-gray-300">Light Mode</span>
                                            </>
                                        )}
                                    </DropdownMenuItem>

                                </DropdownMenuGroup>
                                <DropdownMenuSeparator className="my-1 border-gray-200 dark:border-gray-700" />
                                <DropdownMenuItem onClick={logOut} className="px-2 py-1.5 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                                    <LogOut className="mr-2 h-4 w-4 text-red-500 dark:text-red-400" />
                                    <span className="text-red-600 dark:text-red-400">Log out</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
        </div>
    );
}
