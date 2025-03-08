import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getDatabase, ref, update } from "firebase/database"
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';

export default function SignUp() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const db = getDatabase()
    const auth = getAuth()

    const SignUpWithEmail = () => {
       
        const RemoveEmail = email.replace("@gmail.com", "")
        update(ref(db, 'users/' + RemoveEmail), {
            username: username,
            email: email,
            displayName: username,
        })
            .then(() => {
                console.log("Data saved successfully!");
            })
            .catch((error) => {
                console.log("The write failed...", error);
            });
        createUserWithEmailAndPassword(auth, email, password)
            .then(async (userCredential) => {
                const user = userCredential.user;
                console.log("The write failed...", user);
            })
            .catch((error) => {
                const errorCode = error.code;
                console.log("The write failed...", errorCode);
                const errorMessage = error.message;
                console.log("The write failed...", errorMessage);
                // ..
            });

        if (password !== confirmPassword) {
            alert("Passwords do not match");
            return;
        }
        if (password.length < 6) {
            alert("Password must be at least 6 characters long");
            return;
        }
        if (username.length < 3) {
            alert("Username must be at least 3 characters long");
            return;
        }
        if (email.length < 3) {
            alert("Email must be at least 3 characters long");
            return;
        }

    }

    const handleSignUp = () => {
        window.location.reload()
    }


    return (
        <div>
            <Card className=" p-6 shadow">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-semibold">Messanger Games</CardTitle>
                    <CardDescription>Please Sign Up Your Account</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                            <Input id="username" type="text" placeholder="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
                        </div>
                        <Input id="password" type="password" placeholder="Password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        <Input id="confirmPassword" type="password" placeholder="Confirm Password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        <Button type="submit" className="w-full" onClick={SignUpWithEmail}>SignUp</Button>
                        <div className="text-center text-sm">
                            Already have an account? <Button variant="link" onClick={handleSignUp} className="m-0 p-0 cursor-pointer text-blue-500 underline">Login</Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}