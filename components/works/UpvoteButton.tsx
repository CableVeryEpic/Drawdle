"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../utils/supabase/client";


type UpvoteButtonProps = {
    workId: string;
    initialUpvoteCount: number;
    initiallyUpvoted: boolean;
    isLoggedIn: boolean;
};

export function UpvoteButton({
    workId,
    initialUpvoteCount,
    initiallyUpvoted,
    isLoggedIn,
}: UpvoteButtonProps) {
    const router = useRouter();
    const supabase = createClient();

    const [upvoted, setUpvoted] = useState(initiallyUpvoted);
    const [upvoteCount, setUpvoteCount] = useState(initialUpvoteCount);
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleClick() {
        if (!isLoggedIn) {
            router.push("/login");
            return;
        }

        const action = upvoted ? "remove" : "upvote";

        setIsPending(true);
        setError(null);

        const response = await fetch("/api/upvote", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ workId, action }),
        });

        const result = await response.json();

        if (!response.ok) {
            setError(result.error || "An error occurred");
            setIsPending(false);
            return;
        }

        setUpvoted(result.upvoted);
        setUpvoteCount(result.upvoteCount);
        setIsPending(false);
    }

    return (
        <button type="button"
        className={upvoted ? "upvote-button active" : "upvote-button"}
        onClick={handleClick}
        disabled={isPending}
        >
            {upvoteCount} {upvoteCount === 1 ? "upvote" : "upvotes"}
        </button>
    );
}