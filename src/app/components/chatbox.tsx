"use client"
import { FiSend, FiPaperclip } from 'react-icons/fi';
import { getAuth } from "firebase/auth";
import { getDatabase, ref, push, onValue, child } from "firebase/database";
import '@/lib/firebase'
import { useEffect, useReducer, useState } from "react";
import Image from 'next/image';

interface Message {
    id: string;
    message: string;
    username: string;
    photoURL: string;
    timestamp: number;
    displayName: string;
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
            photoURL: user?.photoURL,
            displayName: user?.displayName,
            timestamp: Date.now()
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
                    photoURL: data[key].photoURL,
                    timestamp: data[key].timestamp,
                    displayName: data[key].displayName

                }))
                setData(messages)
                console.log(messages)
            } else {
                console.log("No data available");
            }
        });
    }, []);

    return (
        <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto" id="chatbox">
                <div className="space-y-4 p-4">
                    {data.map((item) => (
                        <div key={item.id} className={item.username === username ? " flex justify-end" : " flex justify-start"}>

                            <div className='relative '>
                                <p className={item.username === username ? " right-0 text-xs text-gray-500 text-right" : " text-xs left-0 text-gray-500 text-left"}>{item.displayName}</p>
                                <div className='flex items-center gap-2'>
                                    <Image
                                        src={item.photoURL}
                                        alt={`${item.username}'s profile`}
                                        width={40}
                                        height={40}
                                        className={"rounded-full w-10 h-10" + (item.username === username ? " order-1" : "")}
                                    />
                                    <div className={item.username === username ? "bg-blue-500 text-white rounded-lg p-3  shadow-sm" : "bg-white text-gray-800 rounded-lg p-3  shadow-sm"}>
                                        <p>{item.message}</p>
                                    </div>
                                </div>
                                <div className='w-auto'>
                                    <p className={item.username === username ? "text-right text-xs text-gray-500" : " text-xs text-left  text-gray-500"}>{new Date(item.timestamp).toLocaleTimeString()}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="border-t border-gray-300 bg-white p-4">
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