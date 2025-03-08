"use client"

import { useState, useEffect } from "react"
import { getAuth, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider, signInWithEmailAndPassword } from "firebase/auth"
import { getDatabase, ref, update } from "firebase/database"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FirebaseError } from "firebase/app"
import type React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import "@/lib/firebase"
import SignUp from "./signup"
import { safeLocalStorage } from "@/lib/utils"

export function Login03() {
  const [isLoading, setIsLoading] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [createAccount, setCreateAccount] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const auth = getAuth()
  const db = getDatabase()

  useEffect(() => {
    setIsClient(true)
  }, [])

  // Helper function to sanitize email for Firebase path
  const sanitizeEmail = (email: string) => {
    return email.replace(/[.#$[\]]/g, "_");
  }

  const signInWithGoogle = async () => {
    try {
      setIsLoading(true)
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth, provider)
      const user = result.user
      const sanitizedEmail = sanitizeEmail(user.email || "")

      await update(ref(db, 'users/' + sanitizedEmail), {
        username: user.displayName,
        email: user.email,
        profile_picture: user.photoURL
      })

      safeLocalStorage.setItem('user', JSON.stringify(user))
      toast.success("Signed in successfully with Google!")
    } catch (error) {
      if (error instanceof FirebaseError) {
        toast.error(error.message)
      } else {
        toast.error("Failed to sign in with Google")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const signInWithFacebook = async () => {
    try {
      const provider = new FacebookAuthProvider();
      const result = await signInWithPopup(auth, provider)
      const user = result.user;
      const sanitizedEmail = sanitizeEmail(user.email || "")

      await update(ref(db, 'users/' + sanitizedEmail), {
        username: user.displayName,
        email: user.email,
        profile_picture: user.photoURL
      })

      toast.success("Signed in successfully with Facebook!")
    } catch (error) {
      if (error instanceof FirebaseError) {
        toast.error(error.message)
      } else {
        toast.error("Failed to sign in with Facebook")
      }
    }
  }

  const SignInWithEmail = async () => {
    try {
      if (!email || !password) {
        toast.error("Please enter both email and password")
        return;
      }

      await signInWithEmailAndPassword(auth, email, password)
      toast.success("Signed in successfully!")
    } catch (error) {
      if (error instanceof FirebaseError) {
        toast.error(error.message)
      } else {
        toast.error("Failed to sign in")
      }
    }
  }

  const handleCreateAccount = () => {
    setCreateAccount(!createAccount)
  }

  if (!isClient) {
    return null;
  }

  return (
    <div className="container h-screen flex items-center justify-center px-4 lg:px-0">
      <div className="hidden lg:flex flex-col w-1/2 h-full p-10 text-white bg-zinc-900">
        <div className="flex items-center text-lg font-medium">
          <svg className="mr-2 h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
            <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
          </svg>
          Messenger Games
        </div>
        <div className="mt-auto text-lg">
          &ldquo;Connect with friends and family in real-time with our secure messaging platform.&rdquo;
        </div>
      </div>
      <div className="lg:w-1/2 flex justify-center">
        {createAccount ? (
          <SignUp />
        ) : (
          <Card className=" w-screen lg:w-full max-w-md p-6 shadow">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-semibold">Login</CardTitle>
              <CardDescription>Please Login Your Account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input id="password" type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <Button type="submit" className="w-full" onClick={SignInWithEmail}>Login</Button>
                <div className="text-center text-sm">
                  Don&apos;t have an account? <Button variant="link" onClick={handleCreateAccount} className="m-0 p-0 cursor-pointer text-blue-500 underline">Sign up</Button>
                </div>
              </div>
              <div className="flex justify-center gap-2 mt-4">
                <Button variant="link" className=" cursor-pointer" onClick={signInWithFacebook}>
                  <svg className="w-10 h-10" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                    <path fill="#039be5" d="M24 5A19 19 0 1 0 24 43A19 19 0 1 0 24 5Z"></path><path fill="#fff" d="M26.572,29.036h4.917l0.772-4.995h-5.69v-2.73c0-2.075,0.678-3.915,2.619-3.915h3.119v-4.359c-0.548-0.074-1.707-0.236-3.897-0.236c-4.573,0-7.254,2.415-7.254,7.917v3.323h-4.701v4.995h4.701v13.729C22.089,42.905,23.032,43,24,43c0.875,0,1.729-0.08,2.572-0.194V29.036z"></path>
                  </svg>
                </Button>
                <Button variant="ghost" className=" cursor-pointer" onClick={signInWithGoogle} disabled={isLoading}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-9 h-9" viewBox="0 0 48 48">
                    <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
                  </svg>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}