import { useEffect, useState } from 'react';
import '@/lib/firebase';
import { getDatabase, ref, child, onValue } from "firebase/database";

export default function ChatSidebar() {
    const [users, setUsers] = useState<any[]>([])
    useEffect(() => {
        const dbRef = ref(getDatabase());
        onValue(child(dbRef, `users/`), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val()
                const users = Object.keys(data).map((key) => ({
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
        <div className="min-w-64 border-r-2 h-screen  border-gray-200">
            <h1 className="text-2xl pt-22 mb-2 font-bold text-center text-slate-500">Online</h1>
            {users.map((user) => (
                <div key={user.id} className='flex items-center p-3 shadow gap-2'>
                    <img src={user.photoURL} alt={user.username} className="w-10 h-10 rounded-full" />
                    <div className='flex flex-col'>
                        <p className='text-sm font-bold'>{user.username}</p>
                        <p className='text-xs text-gray-500'>{user.email}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}