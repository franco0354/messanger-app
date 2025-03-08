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
        <div className=" hidden sm:block">
         
            <div className='overflow-y-auto '>
                {users.map((user) => (
                    <div key={user.id}>
                        {user.username ?
                            <div className='shadow dark:shadow-gray-800 flex items-center p-3 gap-2'>
                               {user.photoURL ? 
                            ( <Image
                                src={user.photoURL}
                                alt={`${user.username}'s profile`}
                                width={40}
                                height={40}
                                className="rounded-full"
                            />) : (
                                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                            )}
                                <div className='flex flex-col'>
                                    <p className='text-sm font-bold'>{user.username}</p>
                                    <p className='text-xs text-gray-500 dark:text-gray-400'>{user.email}</p>
                                </div>

                            </div>
                            : ""}
                            
                    </div>
                ))}
            </div>
        </div>
    );
}