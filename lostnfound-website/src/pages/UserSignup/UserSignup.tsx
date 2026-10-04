import { useState, type FormEvent } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {doc, serverTimestamp, setDoc} from "firebase/firestore";
import { auth, db } from "../../firebase/config";
import {useNavigate} from "react-router-dom"

export default function UserSignup() {
    const [email, setEmail] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [password, setPassword] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        try {
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );
            console.log("Account created!");
            const user = userCredential.user;
            console.log(user);
            await setDoc(doc(db, "users", user.uid), {
                creation_date: serverTimestamp(),
                email: email,
                first_name: firstName,
                last_name: lastName,
                profile_picture: "Default picture URL",
                restricted: false
            });
            console.log("User successfully created!");
        } catch (error) {
            console.error("Signup failed:", error);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <h1>Sign Up</h1>

            <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
            />

            <input
                type="text"
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
            />

            <input
                type="text"
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
            />

            <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
            />

            <button type="submit">Sign Up</button>

            <button onClick={() => navigate("/")}
                    style={{ marginLeft: "10px" }}>Back to Home</button>
        </form>
    );
}