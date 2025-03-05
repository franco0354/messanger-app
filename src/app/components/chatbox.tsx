import { useState } from 'react';
import { FiSend, FiPaperclip } from 'react-icons/fi';

export default function ChatBox() {
    const [message, setMessage] = useState('');

    const handleSendMessage = () => {
        if (message.trim()) {
            // Handle sending message here
            console.log('Sending message:', message);
            setMessage('');
        }
    };

    return (
        <div className="flex-1 flex flex-col h-screen relative bg-gray-50">
         
            <div className="flex-1 overflow-y-auto p-4">
             
                <div className="space-y-4 pt-20">
                
                    <div className="flex  justify-start">
                        <div className="bg-white rounded-lg p-3 max-w-[70%] shadow-sm">
                            <p className="text-gray-800">Hello! How are you?</p>
                        </div>
                    </div>
                    <div className="flex justify-end">
                        <div className="bg-blue-500 text-white rounded-lg p-3 max-w-[70%] shadow-sm">
                            <p>I'm doing great, thanks!</p>
                        </div>
                    </div>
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