import { useEffect, useState } from 'react';
import '@/lib/firebase';
import { getDatabase, ref, child, onValue, update } from "firebase/database";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { User, MessageCircleMore } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Image from 'next/image';
import { toast } from 'sonner';

interface User {
    id: string;
    email: string;
    photoURL: string;
    username: string;
    isOnline: boolean;
    idNumber: number;
    userLink: string;
}

export default function ChatSidebar() {
    const [users, setUsers] = useState<User[]>([])
    const [search, setSearch] = useState<string>('')
    const [currentIdNumber, setCurrentIdNumber] = useState("")
    const filteredUsers = users.filter((user) => user.username.toLowerCase().includes(search.toLowerCase()))
    const auth = getAuth();

    useEffect(() => {
        const dbRef = ref(getDatabase());
        onValue(child(dbRef, `users/`), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val()
                const users: User[] = Object.keys(data).map((key) => ({
                    id: key,
                    email: data[key].email,
                    photoURL: data[key].profile_picture,
                    username: data[key].username,
                    isOnline: data[key].isOnline,
                    idNumber: data[key].idNumber,
                    userLink: data[key].userLink
                }))
                setUsers(users)
            } else {
                console.log("No data available");
            }
        });
    }, []);

    const user = auth.currentUser;
    const RemoveEmail = user?.email?.replace("@gmail.com", "");

    useEffect(() => {
        const dbRef = ref(getDatabase());
        onValue(child(dbRef, `users/${RemoveEmail}`), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val()
                setCurrentIdNumber(data.idNumber)

                console.log(data)
            } else {
                console.log("No data available");
            }
        });
    }, []);
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {

            if (user == null) {
                window.location.replace("/");
            }
        });
        return () => unsubscribe();
    }, [auth]);

    const ChatsUsers = (idNumber: number) => {
        const db = getDatabase();
        const totalIdNumber = idNumber + currentIdNumber
        update(ref(db, `Userschats/${totalIdNumber}`), {
            idNumber: [idNumber, currentIdNumber]
        })
            .then(() => {
                toast.success("success")

            })
            .catch((error) => {
                toast.error(error)
            });
    }


    return (
        <div className="hidden sm:block w-80 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                <input type="text" placeholder='Search' onChange={(e) => setSearch(e.target.value)} className='w-full p-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500' />
            </div>
            <div className='overflow-y-auto max-h-[calc(100vh-5rem)]'>
                {filteredUsers.map((user) => (
                    <div key={user.id} className={`${user.id == RemoveEmail ? 'hidden' : ''}`}>
                        {user.username && (
                            <div className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors p-4 cursor-pointer border-b border-gray-100 dark:border-gray-800/50 ">
                                <h1 className='text-2xl font-bold text-gray-900 dark:text-gray-100'></h1>
                                <div className='flex items-center gap-3'>
                                    {user.photoURL ? (
                                        <div className="group relative">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Image
                                                        src={user.photoURL}
                                                        alt={`${user.username}'s profile`}
                                                        width={40}
                                                        height={40}
                                                        className="rounded-full cursor-pointer aspect-square border-2 border-gray-200 dark:border-gray-700"
                                                    />
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent className="w-36 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                                    <DropdownMenuGroup >
                                                        <DropdownMenuItem className='px-2 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors'>
                                                            <a href={`${user.userLink}`}><User /> Profile</a>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className='px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors'>
                                                            <button onClick={() => ChatsUsers(user.idNumber)} className='cursor-pointer flex gap-2'>
                                                                <MessageCircleMore /> Message
                                                            </button>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuGroup>
                                                </DropdownMenuContent>
                                            </DropdownMenu>

                                            {user.isOnline ? (
                                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                            ) : (
                                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                                            {user.isOnline ? (
                                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                            ) : (
                                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-gray-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                            )}
                                        </div>
                                    )}


                                    <div className='flex flex-col'>
                                        <p className='text-sm font-medium text-gray-900 dark:text-gray-100'>{user.username}</p>
                                        {user.isOnline ? (
                                            <p className='text-xs text-green-500'>Online</p>
                                        ) : (
                                            <p className='text-xs text-gray-500 dark:text-gray-400'>Offline</p>
                                        )}

                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div >
    );
}