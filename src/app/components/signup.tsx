import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getDatabase, ref, update } from "firebase/database"
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { toast } from 'sonner';

export default function SignUp() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const db = getDatabase()
    const auth = getAuth()

    const SignUpWithEmail = () => {
        if (password !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }
        if (password.length < 6) {
            toast.error("Password must be at least 6 characters long");
            return;
        }
        if (username.length < 3) {
            toast.error("Username must be at least 3 characters long");
            return;
        }
        if (email.length < 3) {
            toast.error("Email must be at least 3 characters long");
            return;
        }

        const RemoveEmail = email.replace("@gmail.com", "")
        update(ref(db, 'users/' + RemoveEmail), {
            username: username,
            email: email,
            displayName: username,
        })
            .then(() => {
                toast.success("Data saved successfully!");
            })
            .catch((error) => {
                toast.error("The write failed...", error);
            });
        createUserWithEmailAndPassword(auth, email, password)
            .then(async (userCredential) => {
                const user = userCredential.user;
                toast.success("success to signup");
                console.log(user);
            })
            .catch((error) => {
                const errorCode = error.code;
                toast.error("The write failed...", errorCode);
                const errorMessage = error.message;
                toast.error("The write failed...", errorMessage);
                // ..
            });

    }

    const handleSignUp = () => {
        window.location.reload()
    }

    return (
        <Card className="border-0 shadow-none">
            <CardHeader className="space-y-3 text-center">
                <CardTitle className="text-3xl font-bold">Create Account</CardTitle>
                <CardDescription className="text-base">Join our secure messaging platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Input 
                            id="username" 
                            type="text" 
                            placeholder="Username" 
                            required 
                            value={username} 
                            onChange={(e) => setUsername(e.target.value)}
                            className="h-11 px-4 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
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
                    <div className="space-y-2">
                        <Input 
                            id="confirmPassword" 
                            type="password" 
                            placeholder="Confirm Password" 
                            required 
                            value={confirmPassword} 
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="h-11 px-4 transition-all duration-200 focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <Button 
                        type="submit" 
                        className="w-full h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 transition-all duration-200"
                        onClick={SignUpWithEmail}
                    >
                        Create Account
                    </Button>
                </div>

                <div className="space-y-4">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-white dark:bg-zinc-900 text-gray-500">Already registered?</span>
                        </div>
                    </div>

                    <div className="text-center">
                        <Button 
                            variant="link" 
                            onClick={handleSignUp} 
                            className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                            Sign in to your account
                        </Button>
                    </div>
                </div>

                <div className="text-xs text-center text-gray-500">
                    By creating an account, you agree to our Terms of Service and Privacy Policy
                </div>
            </CardContent>
        </Card>
    );
}