"use client"
import { useState, useEffect } from "react"
import { getAuth, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider, signInWithEmailAndPassword } from "firebase/auth"
import { getDatabase, ref, child, get, update, onValue } from "firebase/database"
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
  const [idNumber, setIdNumber] = useState("")
  const auth = getAuth()
  const db = getDatabase()
  const dbRef = ref(getDatabase());

  useEffect(() => {
    setIsClient(true)
  }, [])


  useEffect(() => {
    const db = getDatabase();
    const starCountRef = ref(db, 'usersNumber/');
    onValue(starCountRef, (snapshot) => {
      const data = snapshot.val(); 
      setIdNumber(data.count + 1)
    });
  }, [])

  const signInWithGoogle = async () => {
    try {


      setIsLoading(true)
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth, provider)
      const user = result.user


      const Remove_email = user.email?.replace("@gmail.com", "")
      get(child(dbRef, `users/${Remove_email}`)).then((snapshot) => {
        if (snapshot.exists()) {
          const dataVal = snapshot.val()
          const test = dataVal.username
          const data = test == Remove_email
          console.log(data)


          if (test == Remove_email) {
            console.log("You have an email already")
            update(ref(db, 'users/' + Remove_email), {
              isOnline: true
            })
          } else {
            update(ref(db, 'users/' + Remove_email), {
              username: Remove_email,
              name: user.displayName,
              email: user.email,
              profile_picture: user.photoURL,
             
            })
          }
        } else {
          console.log("No data available");
          update(ref(db, 'users/' + Remove_email), {
            username: Remove_email,
            name: user.displayName,
            email: user.email,
            profile_picture: user.photoURL,
            idNumber: idNumber,
            isOnline: true
          })
          update(ref(db, 'usersNumber/'), {
            count: idNumber,
          })
        }
      }).catch((error) => {
        console.error(error);
      });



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
      const email = user.email?.replace("@gmail.com", "")


      await update(ref(db, 'users/' + email), {
        username: user.displayName,
        email: user.email,
        profile_picture: user.photoURL,
        isOnline: true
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
    <div className="min-h-screen bg-gradient-to-br from-zinc-900 to-zinc-800 flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-6xl flex flex-col lg:flex-row bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden">

        <div className="hidden lg:flex flex-col w-1/2 p-12 text-white bg-gradient-to-br from-zinc-900 to-zinc-800">
          <div className="flex items-center text-xl font-medium">
            <svg className="mr-3 h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
              <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
            </svg>
            <span className="text-2xl">Chat App</span>
          </div>
          <div className="mt-auto space-y-6">
            <h2 className="text-3xl font-bold">Welcome back!</h2>
            <p className="text-lg text-zinc-300">
              Connect with friends and family in real-time with our secure messaging platform.
            </p>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-sm text-zinc-300">End-to-end encryption</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                <span className="text-sm text-zinc-300">Real-time chat</span>
              </div>
            </div>
          </div>
        </div>


        <div className="lg:w-1/2 p-6 lg:p-12">
          {createAccount ? (
            <SignUp />
          ) : (
            <Card className="border-0 shadow-none">
              <CardHeader className="space-y-3 text-center">
                <CardTitle className="text-3xl font-bold">Login</CardTitle>
                <CardDescription className="text-base">Welcome back! Please login to your account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Input
                      id="email"
                      type="email"
                      placeholder="m@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 px-4 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      id="password"
                      type="password"
                      placeholder="Password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 px-4 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200"
                    onClick={SignInWithEmail}
                  >
                    Login
                  </Button>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-zinc-900 text-gray-500">Or continue with</span>
                  </div>
                </div>

                <div className="flex justify-center gap-4">
                  <Button
                    variant="outline"
                    className="w-full hover:bg-gray-50 cursor-pointer dark:hover:bg-zinc-800 transition-all duration-200"
                    onClick={signInWithFacebook}
                  >
                    <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                      <path fill="#039be5" d="M24 5A19 19 0 1 0 24 43A19 19 0 1 0 24 5Z"></path>
                      <path fill="#fff" d="M26.572,29.036h4.917l0.772-4.995h-5.69v-2.73c0-2.075,0.678-3.915,2.619-3.915h3.119v-4.359c-0.548-0.074-1.707-0.236-3.897-0.236c-4.573,0-7.254,2.415-7.254,7.917v3.323h-4.701v4.995h4.701v13.729C22.089,42.905,23.032,43,24,43c0.875,0,1.729-0.08,2.572-0.194V29.036z"></path>
                    </svg>
                    Facebook
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full hover:bg-gray-50 cursor-pointer dark:hover:bg-zinc-800 transition-all duration-200"
                    onClick={signInWithGoogle}
                    disabled={isLoading}
                  >
                    <svg className="w-5 h-5 mr-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
                      <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path>
                      <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path>
                      <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"></path>
                      <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path>
                    </svg>
                    Google
                  </Button>
                </div>

                <div className="text-center">

                  <span className="text-sm text-gray-500">Don&apos;t have an account?</span>
                  <Button
                    variant="link"
                    onClick={handleCreateAccount}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Sign up
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}