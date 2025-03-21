"use client"
import { useEffect, useState } from "react";

export default function Home() {

  const [datas, setDatas] = useState<DatasUser[]>([])

  useEffect(() => {
    const data = [{
      username: "Franco Gregorio",
      age: 20,
      email: "francogregorio2004@gmail.com",
      address: "calle 123 # 456, bogotá",
      phone: "3123456789",
      comment: [{ id: "asdAxFZa", content: "Lorem ipsum dolor sit amet." },
      { id: "SDAScARHNYNss", content: "James adding another comment." }]
    },
    {
      username: "James Garl",
      age: 18,
      email: "jamesgarl12@gmail.com",
      address: "calle 123 # 456, bogotá",
      phone: "3123456789",
      comment: [{ id: "asdAxFZa", content: "Lorem ipsum dolor sit amet." },
      { id: "SDAScARHNYNss", content: "James adding another comment." }]
    }
    ]
    setDatas(data)

    console.log(data)
  }, [])

  const currentUser = "Franco Gregorio"

  interface DatasUser {
    id?: string;
    username?: string;
    age?: number;
    email?: string;
    address?: string;
    phone?: string;
    comment?: { id: string; content?: string }[];
  }



  return (
    <div>
      <div>
        {datas.map((user) => (
          <div key={user.id} className={` ${currentUser == user.username ? "justify-items-end" : "justify-items-start"} `}>
            <div>
              <h2>{user.username}</h2>
              <p>Age: {user.age}</p>
              <p>Email: {user.email}</p>
              <p>Address: {user.address}</p>
              <p>Phone: {user.phone}</p>
              <p>Comments:</p>
              {user.comment?.map((comment) => (
                <p key={comment.id}>{comment.content}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
