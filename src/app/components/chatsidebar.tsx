import { useEffect, useState } from 'react';
import '@/lib/firebase';
import { getDatabase, ref, child, onValue } from "firebase/database";
import Image from 'next/image';

interface User {
    id: string;
    email: string;
    photoURL: string;
    username: string;
}

export default function ChatSidebar() {
    const [users, setUsers] = useState<User[]>([])

    useEffect(() => {
        const dbRef = ref(getDatabase());
        onValue(child(dbRef, `users/`), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val()
                const users: User[] = Object.keys(data).map((key) => ({
                    id: key,
                    email: data[key].email,
                    photoURL: data[key].profile_picture,
                    username: data[key].username
                }))
                setUsers(users)
                /*     console.log(users) */
            } else {
                console.log("No data available");
            }
        });
    }, []);

    return (
        <div className="hidden sm:block w-80 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">Active Users</h2>
            </div>
            <div className='overflow-y-auto max-h-[calc(100vh-5rem)]'>
                {users.map((user) => (
                    <div key={user.id}>
                        {user.username && (
                            <div className='hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors p-4 cursor-pointer border-b border-gray-100 dark:border-gray-800/50'>
                                <div className='flex items-center gap-3'>
                                    {user.photoURL ? (
                                        <div className="relative">
                                            <Image
                                                src={user.photoURL}
                                                alt={`${user.username}'s profile`}
                                                width={40}
                                                height={40}
                                                className="rounded-full border-2 border-gray-200 dark:border-gray-700"
                                            />
                                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                        </div>
                                    ) : (
                                        <div className="relative">
                                            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                                            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900"></div>
                                        </div>
                                    )}
                                    <div className='flex flex-col'>
                                        <p className='text-sm font-medium text-gray-900 dark:text-gray-100'>{user.username}</p>
                                        <p className='text-xs text-gray-500 dark:text-gray-400'>{user.email}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}