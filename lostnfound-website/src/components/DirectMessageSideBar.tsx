import {useState, useEffect} from "react";
import {useAuth} from "../context/auth";
import {
    collection,
    query,
    where,
    getDocs,
    doc,
    getDoc,
    setDoc,
    serverTimestamp, onSnapshot,
} from "firebase/firestore";
import {db} from "../firebase/config";
import ChatWindow from "./ChatWindow.tsx";

interface Conversation {
    id: string;
    messenger_id: string;
    poster_id: string;
    created_at?: unknown;
}

export function DirectMessageSidebar() {
    const [isOpen, setIsOpen] = useState(false);
    const {user} = useAuth();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [activeConversationId, setActiveConversationId] =
        useState<string | null>(null);
    const [searching, setSearching] = useState(false);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [userNames, setUserNames] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!user) {
            return;
        }

        const conversationsRef = collection(db, "user_messages");

        const messengerQuery = query(
            conversationsRef,
            where("messenger_id", "==", user.uid)
        );

        const posterQuery = query(
            conversationsRef,
            where("poster_id", "==", user.uid)
        );

        let messengerConversations: Conversation[] = [];
        let posterConversations: Conversation[] = [];

        function updateConversations() {
            const combined = [
                ...messengerConversations,
                ...posterConversations,
            ];

            const uniqueConversations = Array.from(
                new Map(combined.map((conversation) => [
                    conversation.id,
                    conversation,
                ])).values()
            );

            setConversations(uniqueConversations);
        }

        const unsubscribeMessenger = onSnapshot(
            messengerQuery,
            (snapshot) => {
                messengerConversations = snapshot.docs.map((document) => ({
                    id: document.id,
                    ...document.data(),
                })) as Conversation[];

                updateConversations();
            },
            (error) => console.error("Could not load conversations:", error)
        );

        const unsubscribePoster = onSnapshot(
            posterQuery,
            (snapshot) => {
                posterConversations = snapshot.docs.map((document) => ({
                    id: document.id,
                    ...document.data(),
                })) as Conversation[];

                updateConversations();
            },
            (error) => console.error("Could not load conversations:", error)
        );

        return () => {
            unsubscribeMessenger();
            unsubscribePoster();
        };
    }, [user]);

    useEffect(() => {
        if (!user || conversations.length === 0) {
            return;
        }

        let cancelled = false;

        async function loadUserNames() {
            const otherUserIds = [
                ...new Set(
                    conversations.map((conversation) =>
                        conversation.messenger_id === user!.uid
                            ? conversation.poster_id
                            : conversation.messenger_id
                    )
                ),
            ];

            const results = await Promise.all(
                otherUserIds.map(async (uid) => {
                    const userRef = doc(db, "users", uid);
                    const userSnapshot = await getDoc(userRef);

                    if (!userSnapshot.exists()) {
                        return [uid, "Unknown user"] as const;
                    }

                    const data = userSnapshot.data();

                    const fullName = [
                        data.first_name,
                        data.last_name,
                    ]
                        .filter((name) => typeof name === "string" && name.trim())
                        .join(" ");

                    return [uid, fullName || "Unnamed user"] as const;
                })
            );

            if (!cancelled) {
                setUserNames((previous) => ({
                    ...previous,
                    ...Object.fromEntries(results),
                }));
            }
        }

        loadUserNames().catch((error) => {
            console.error("Could not load user names:", error);
        });

        return () => {
            cancelled = true;
        };
    }, [user, conversations]);

    async function handleChat(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        if (!user || !email.trim()) {
            setError("Please enter an email address.");
            return;
        }

        if (email.trim().toLowerCase() === user.email?.toLowerCase()) {
            setError("You cannot start a chat with yourself.");
            return;
        }

        setSearching(true);

        try {
            const userQuery = query(
                collection(db, "users"),
                where("email", "==", email.trim().toLowerCase())
            );

            const usersSnapshot = await getDocs(userQuery);

            if (usersSnapshot.empty) {
                setError("No user found with that email.");
                return;
            }

            const otherUser = usersSnapshot.docs[0];

            const participants = [user.uid, otherUser.id].sort();
            const conversationId = participants.join("-");

            const conversationRef = doc(
                db,
                "user_messages",
                conversationId
            );

            const conversationSnapshot = await getDoc(conversationRef);

            if (!conversationSnapshot.exists()) {
                await setDoc(conversationRef, {
                    created_at: serverTimestamp(),
                    messenger_id: user.uid,
                    poster_id: otherUser.id
                });
            }

            setActiveConversationId(conversationId);
            setEmail("");
        } catch (error) {
            console.error("Could not start conversation:", error);
            setError("Could not start a chat. Please try again.");
        } finally {
            setSearching(false);
        }
    }

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                aria-label="Open messages"
                className="fixed bottom-6 right-6 z-40 rounded-full bg-blue-600 p-4 text-white shadow-lg hover:bg-blue-700"
            >
                💬
            </button>

            {isOpen && (
                <div
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 z-40 bg-black/30"
                />
            )}

            <aside
                className={`fixed right-0 top-0 z-50 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-300 ${
                    isOpen ? "translate-x-0" : "translate-x-full"
                }`}
                aria-label="Direct messages"
                aria-hidden={!isOpen}
            >

                <div className="flex items-center justify-between border-b p-4">
                    <h2 className="text-lg font-semibold">Direct Messages</h2>
                    <button
                        onClick={() => setIsOpen(false)}
                        aria-label="Close messages"
                        className="rounded p-2 text-gray-500 hover:bg-gray-100"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleChat} className="border-b p-4">
                    <label htmlFor="chat-email" className="mb-2 block text-sm font-medium text-gray-700">
                        Start a new chat
                    </label>

                    <div className="flex gap-2">
                        <input
                            id="chat-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter user's email"
                            required
                            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        />

                        <button
                            type="submit"
                            disabled={searching}
                            className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                            {searching ? "..." : "Start"}
                        </button>
                    </div>

                    {error && (
                        <p className="mt-2 text-sm text-red-600">
                            {error}
                        </p>
                    )}
                </form>

                <div className="flex min-h-0 flex-1 flex-col">
                    {activeConversationId ? (
                        <>
                            <div className="border-b p-3">
                                <button
                                    onClick={() => setActiveConversationId(null)}
                                    className="text-sm text-blue-600"
                                >
                                    ← Back to conversations
                                </button>
                            </div>

                            <ChatWindow conversationId={activeConversationId}/>
                        </>
                    ) : (
                        <div className="flex-1 overflow-y-auto p-3">
                            <h3 className="mb-3 font-semibold text-gray-800">
                                Your Conversations
                            </h3>

                            {!user || conversations.length === 0 ? (
                                <p className="text-sm text-gray-500">
                                    No conversations yet. Start a new chat above!
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {conversations.map((conversation) => {
                                        const otherUserId =
                                            conversation.messenger_id === user?.uid
                                                ? conversation.poster_id
                                                : conversation.messenger_id;

                                        return (
                                            <button
                                                key={conversation.id}
                                                onClick={() =>
                                                    setActiveConversationId(conversation.id)
                                                }
                                                className="w-full rounded-lg border p-3 text-left hover:bg-gray-100"
                                            >
                                                <p className="font-medium">
                                                    Conversation
                                                </p>
                                                <p className="truncate text-xs text-gray-500">
                                                    {userNames[otherUserId] || "Loading name..."}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
}