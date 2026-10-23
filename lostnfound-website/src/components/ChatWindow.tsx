import {type FormEvent, useEffect, useState} from "react";
import {addDoc, collection, onSnapshot, orderBy, query, serverTimestamp, type Timestamp,} from "firebase/firestore";
import {db} from "../firebase/config";
import {useAuth} from "../context/auth";

interface ChatMessage {
    id: string;
    sender_id: string;
    text: string;
    sent_at: Timestamp | null;
}

interface ChatWindowProps {
    conversationId: string;
}

export default function ChatWindow({conversationId}: ChatWindowProps){
    const { user } = useAuth();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [messageText, setMessageText] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    // Listen for new messages in real time.
    useEffect(() => {
        const messagesRef = collection(
            db,
            "user_messages",
            conversationId,
            "messages"
        );

        const messagesQuery = query(
            messagesRef,
            orderBy("sent_at", "asc")
        );

        return onSnapshot(messagesQuery, (snapshot) => {
                setMessages(
                    snapshot.docs.map((messageDoc) => ({
                        id: messageDoc.id,
                        ...(messageDoc.data() as Omit<ChatMessage, "id">),
                    }))
                );
                setError("");
            },
            (error) => {
                console.error("Could not load messages:", error);
                setError("Could not load messages.");
            }
        );
    }, [conversationId]);

    // Save a message to Firestore.
    async function handleSendMessage(e: FormEvent<HTMLFormElement>){
        e.preventDefault();
        const text = messageText.trim();
        if (!user || !text || sending) return;
        if (text.length > 5000) {
            setError("Messages cannot exceed 5000 characters.");
            return;
        }
        setSending(true);
        setError("");

        try {
            await addDoc(
                collection(
                    db,
                    "user_messages",
                    conversationId,
                    "messages"
                ),
                {
                    sender_id: user.uid,
                    text,
                    sent_at: serverTimestamp(),
                }
            );

            setMessageText("");
        } catch (error) {
            console.error("Could not send message:", error);
            setError("Message could not be sent. Please try again.");
        } finally {
            setSending(false);
        }
    }

    if (!user) {
        return <p>Please sign in to view messages.</p>;
    }

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && !error && (
                    <p className="text-center text-sm text-gray-500">
                        No messages yet. Say hello!
                    </p>
                )}

                {messages.map((message) => {
                    const isMine = message.sender_id === user.uid;
                    return (
                        <div
                            key={message.id}
                            className={`flex ${
                                isMine ? "justify-end" : "justify-start"
                            }`}
                        >
                            <div
                                className={`max-w-[80%] break-words rounded-2xl px-4 py-2 ${
                                    isMine
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-900"
                                }`}
                            >
                                <p className="whitespace-pre-wrap">
                                    {message.text}
                                </p>

                                <p
                                    className={`mt-1 text-xs ${
                                        isMine ? "text-blue-100" : "text-gray-500"
                                    }`}
                                >
                                    {message.sent_at
                                        ? message.sent_at.toDate().toLocaleTimeString(
                                            [],
                                            { hour: "numeric", minute: "2-digit" }
                                        )
                                        : "Sending..."}
                                </p>
                            </div>
                        </div>
                    );
                })}

                {error && (
                    <p className="text-sm text-red-600">{error}</p>
                )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2 border-t p-3">
                <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Write a message..."
                    maxLength={5000}
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
                />

                <button
                    type="submit"
                    disabled={!messageText.trim() || sending}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {sending ? "Sending..." : "Send"}
                </button>
            </form>
        </div>
    );
}