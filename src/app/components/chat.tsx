import ChatSidebar from "./chatsidebar";
import ChatBox from "./chatbox";
export default function Chat() {
    return (
        <div className="">
            <div className="-z-10 absolute top-0 w-full left-0 h-screen ">
                <div className="flex w-full">
                    <ChatSidebar />

                    <ChatBox />

                </div>
            </div>
        </div>
    );
}