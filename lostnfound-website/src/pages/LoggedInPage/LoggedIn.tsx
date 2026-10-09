import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase/config";
import { useAuth } from "../../context/auth";
import {doc, getDoc, type Timestamp} from "firebase/firestore";
import {useEffect, useState} from "react";

interface UserProfileData {
    first_name: string;
    last_name: string;
    email: string;
    creation_date: Timestamp | null;
} //potentially can make this its own thing somewhere that can be imported

export default function UserProfile() {
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const [userData, setData] = useState<UserProfileData | null>(null);
    useEffect(() => {
        if(!user) return;
        const current = user;
        async function getUserData() {
            const userDoc = await getDoc(doc(db, "users", current.uid));
            if (userDoc.exists()) {
                setData(userDoc.data() as UserProfileData);
            }
        }
        getUserData();
    }, [user]);

    async function logout() {
        try {
            await signOut(auth);
            navigate("/");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    }

    if (!user || !userData) {
        return <p>You are not logged in.</p>;
    }

    if(loading){
        return <p>Loading info...</p>
    }

    return (
        <div>
            <h1>Welcome!</h1>

            <p>Email: {user.email}</p>
            <p>User ID: {user.uid}</p>
            <p>Name: {userData.first_name} {userData.last_name}</p>
            <button onClick={logout}>
                Log Out
            </button>
        </div>
    );
}