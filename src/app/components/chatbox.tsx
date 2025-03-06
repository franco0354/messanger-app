"use client"
import { FiSend, FiPaperclip } from 'react-icons/fi';
import { getAuth } from "firebase/auth";
import { getDatabase, ref, push, onValue, child } from "firebase/database";
import '@/lib/firebase'
import { useEffect, useState } from "react";
import Image from 'next/image';

interface Message {
    id: string;
    message: string;
    username: string;
    photoURL: string;
}

export default function ChatBox() {
    const [data, setData] = useState<Message[]>([])
    const [message, setMessage] = useState('');
    const auth = getAuth();
    const user = auth.currentUser;
    const username = user?.email?.replace("@gmail.com", "");

    useEffect(() => {
        if (user) {
            console.log("User is signed in.");
        } else {
            console.log("No user is signed in.");
        }
    }, [user]);

    const handleSendMessage = () => {
        const db = getDatabase();
        push(ref(db, 'users/messages'), {
            message: message,
            username: username,
            photoURL: user?.photoURL
        })
        .then(() => {
            console.log("Message sent successfully!");
            setMessage('');
            const element = document.getElementById('chatbox');
            if (element) {
                element.scrollTop = element.scrollHeight;
            }
        })
        .catch((error) => {
            console.log("Message sending failed!", error);
        });
    };

    useEffect(() => {
        const dbRef = ref(getDatabase());
        onValue(child(dbRef, `users/messages`), (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val()
                const messages: Message[] = Object.keys(data).map((key) => ({
                    id: key,
                    message: data[key].message,
                    username: data[key].username,
                    photoURL: data[key].photoURL
                }))
                setData(messages)
            } else {
                console.log("No data available");
            }
        });
    }, []);

    return (
        <div className="flex-1 flex flex-col h-screen relative bg-gray-50">
            <div className="flex-1 overflow-y-auto p-4" id="chatbox">
                <div className="space-y-4 h-full pt-20">
                    {data.map((item) => (
                        <div key={item.id} className={item.username === username ? "flex justify-end" : "flex justify-start"}>
                            <Image 
                                src={item.photoURL} 
                                alt={`${item.username}'s profile`}
                                width={40}
                                height={40}
                                className={item.username === username ? "rounded-full order-1" : "rounded-full"} 
                            />
                            <div className={item.username === username ? "bg-blue-500 text-white rounded-lg p-3 max-w-[70%] shadow-sm" : "bg-white text-gray-800 rounded-lg p-3 max-w-[70%] shadow-sm"}>
                                <p>{item.message}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="border-t bg-white p-4">
                <div className="flex items-center gap-2 max-w-4xl mx-auto">
                    <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <FiPaperclip className="w-5 h-5 text-gray-500" />
                    </button>
                    <textarea
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                        placeholder="Type a message..."
                        className="flex-1 resize-none rounded-lg border border-gray-200 p-2 focus:outline-none focus:ring-2 focus:ring-blue-400 max-h-32"
                        rows={1}
                    />
                    <button
                        onClick={handleSendMessage}
                        className="p-2 bg-blue-500 hover:bg-blue-600 rounded-full transition-colors"
                    >
                        <FiSend className="w-5 h-5 text-white" />
                    </button>
                </div>
            </div>
        </div>
    );
}