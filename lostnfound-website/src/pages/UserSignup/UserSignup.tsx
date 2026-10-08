import { useState, type FormEvent } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {doc, serverTimestamp, setDoc} from "firebase/firestore";
import { auth, db } from "../../firebase/config";
import {useNavigate} from "react-router-dom"
import LoginNavbar from "../../components/LoginNavbar.tsx";
import Card from "../../components/Card.tsx";
import FormField from "../../components/FormField.tsx";

export default function UserSignup() {
    const [form, setForm] = useState({
        email: '', password: '', firstName: '', lastName: '', confirm: ''
    })
    const [err, setError] = useState('')
    const [success, setSuccess] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
        setError('')
        setSuccess('')
        try {
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                form.email,
                form.password,
            );
            const user = userCredential.user;
            await setDoc(doc(db, "users", user.uid), {
                creation_date: serverTimestamp(),
                email: form.email,
                first_name: form.firstName,
                last_name: form.lastName,
                profile_picture: "Default picture URL",
                restricted: false
            });
            setSuccess("Account created successfully!");
            setTimeout(() => {
                navigate("/loggedin");
            }, 2000);

        } catch (error) {
            setError("Failed to create account. Please try again.");
            console.log(error)
        }
    }

    return (
        <div className="min-h-screen flex flex-col">
            <LoginNavbar />
            <main className="flex-1 flex items-start justify-center px-4 py-12">
                <div className="w-full max-w-md">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-serif text-[var(--primary)] mb-2">Create your account</h1>
                        <p className="text-sm text-[var(--muted-foreground)]">
                            Already have an account?{' '}
                            <button onClick={() => navigate('/login')} className="text-[var(--primary)] font-medium hover:underline">
                                Log in
                            </button>
                        </p>
                    </div>
                    <Card className="p-8">
                        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                            <div className="grid grid-cols-2 gap-4">
                                <FormField label="First name" id="fn" placeholder="Jane" value={form.firstName} onChange={(value) =>
                                    setForm(prev => ({
                                        ...prev,
                                        firstName: value
                                    }))}/>
                                <FormField label="Last name" id="ln" placeholder="Smith" value={form.lastName} onChange={(value) =>
                                    setForm(prev => ({
                                        ...prev,
                                        lastName: value
                                    }))} />
                            </div>
                            <FormField label="Email address" id="email" type="email" placeholder="jane@university.edu" value={form.email} onChange={(value) =>
                                setForm(prev => ({
                                    ...prev,
                                    email: value
                                }))} />
                            <FormField label="Password" id="pw" type="password" placeholder="At least 8 characters" value={form.password} onChange={(value) =>
                                setForm(prev => ({
                                    ...prev,
                                    password: value
                                }))} />
                            <FormField label="Confirm password" id="cpw" type="password" placeholder="Re-enter password" value={form.confirm} onChange={(value) =>
                                setForm(prev => ({
                                    ...prev,
                                    confirm: value
                                }))}  />
                            {/*<SelectField label="Organization" id="org" value={form.org} onChange={set('org')} options={ORGS} />*/}

                            {err && (
                                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-[var(--radius-sm)] px-3 py-2">
                                    {err}
                                </p>
                            )}

                            {success && (
                                <p className="text-xs text-green-600 bg-red-50 border border-red-100 rounded-[var(--radius-sm)] px-3 py-2">
                                    {success}
                                </p>
                            )}

                            <button className="px-8 py-3 rounded-(--radius) bg-primary text-white font-semibold text-sm hover:bg-[#152f70] transition-colors shadow-md disabled:opacity-50">
                                Create Account
                            </button>
                        </form>
                    </Card>
                    <p className="text-center text-xs text-[var(--muted-foreground)] mt-6 leading-relaxed px-4">
                        By signing up, you agree to the LostNFound Terms of Service and Privacy Policy.
                    </p>
                </div>
            </main>
        </div>
    );
}