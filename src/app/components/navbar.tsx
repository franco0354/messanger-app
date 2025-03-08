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
    const RemoveEmail = user.email?.replace("@gmail.com", "")

    return (
        <div className={`${mode === "dark" ? "dark" : ""}`}>
            <div className="flex flex-col h-full">
                <div className="flex justify-between items-center px-5 py-2 shadow dark:shadow-gray-800">
                    <h1 className="text-2xl font-bold">Chat App</h1>
                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                {user.photoURL ? (
                                    <Image
                                        src={user.photoURL}
                                        alt="user profile"
                                        width={40}
                                        height={40}
                                        className="rounded-full cursor-pointer"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                                )}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-56">
                                <DropdownMenuLabel>
                                    {user.displayName ? (
                                        <p className="text-gray-600">{user.displayName}</p>
                                    ) : (
                                        <p className="text-gray-600">{user.email}</p>
                                    )}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    {user.email ? (
                                        <Link href={`/${RemoveEmail}`}>
                                            <DropdownMenuItem>
                                                <UserIcon className="mr-2 h-4 w-4" />
                                                <span>Profile</span>
                                            </DropdownMenuItem>
                                        </Link>
                                    ) : (
                                        <DropdownMenuItem>
                                            <UserIcon className="mr-2 h-4 w-4" />
                                            <span>Profile</span>
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={toggleMode}>
                                        {mode === "light" ? (
                                            <>
                                                <Moon className="mr-2 h-4 w-4 text-slate-500" />
                                                <span>Dark Mode</span>
                                            </>
                                        ) : (
                                            <>
                                                <Sun className="mr-2 h-4 w-4 text-amber-500" />
                                                <span>Light Mode</span>
                                            </>
                                        )}
                                    </DropdownMenuItem>
                                    <Link href="/">
                                        <DropdownMenuItem>
                                            <MessageCircleMore className="mr-2 h-4 w-4" />
                                            <span>Chats</span>
                                        </DropdownMenuItem>
                                    </Link>
                                </DropdownMenuGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={logOut}>
                                    <LogOut className="mr-2 h-4 w-4" />
                                    <span>Log out</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </div>
        </div>
    );
}
