"use client"
import { useEffect, useState } from "react";

export default function Home() {
  const [datas, setDatas] = useState<DatasUser[]>([]);
  const [Comments, setComments] = useState<CommentUser[]>([]);

  useEffect(() => {
    const data = [
      {
        username: "Franco Gregorio",
        age: 20,
        email: "francogregorio2004@gmail.com",
        address: "calle 123 # 456, bogotá",
        phone: "3123456789",
        profile: "https://fastly.picsum.photos/id/646/200/300.jpg?hmac=qCJ0bf6G6oSxx8YMMc1ZLVryK-w596XjRD3o8cXQLFc",
      },
      {
        username: "James Garl",
        age: 18,
        email: "jamesgarl12@gmail.com",
        address: "calle 123 # 456, bogotá",
        phone: "3123456789",
        profile: "https://fastly.picsum.photos/id/757/200/300.jpg?hmac=su32mJgKVc94YgSiaPE3SzaIM11AtqJgoGffpSTQUOE",
      }
    ];

    const comment = [
      {
        id: "asdAxFZa",
        username: "Franco Gregorio",
        content: "Lorem ipsum dolor sit amet.",
      },
      {
        id: "SDAScARHNYNss",
        username: "James Garl",
        content: "James adding another comment.",
      }
    ];

    setDatas(data);
    setComments(comment);
  }, []);

  const currentUser = "Franco Gregorio";

  interface DatasUser {
    id?: string;
    username?: string;
    age?: number;
    email?: string;
    address?: string;
    phone?: string;
    profile?: string;
  }

  interface CommentUser {
    id?: string;
    username?: string;
    content?: string;
  }

  // Function to get user profile image
  const getProfileImage = (username: string) => {
    return datas.find(user => user.username === username)?.profile || "";
  };

  return (
    <div>
      <div>
        {Comments.map((data) => (
          <div key={data.id} className={`flex items-center gap-2 ${currentUser === data.username ? "justify-end" : "justify-start"}`}>
            {/* Profile Image */}
            <img 
              src={getProfileImage(data.username)} 
              alt={`${data.username} profile`} 
              className="w-10 h-10 rounded-full"
            />
            {/* Comment Text */}
            <p>
              <strong>{data.username}</strong>: {data.content}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
