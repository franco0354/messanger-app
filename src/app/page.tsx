"use client";
import { getDatabase, ref, push } from "firebase/database";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { useState } from "react";
import GetData from "./user1";
import './firebasesdk'

export default function Home() {
  const [Input, setInput] = useState("");
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const db = getDatabase();
    push(ref(db, 'users/james12'), {
      username: Input,
    })
      .then(() => {
        console.log("Data saved successfully!", Input);
        setInput("");
      })
      .catch((error) => {
        console.log(error);
      });
  }
  return (
    <div>
      <form onSubmit={handleSubmit}>
        <input type="text" value={Input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit">Submit</button>
      </form>
      <GetData />
    </div>
  );
}
