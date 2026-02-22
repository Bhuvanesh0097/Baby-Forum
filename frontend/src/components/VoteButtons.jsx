import { useAuth } from '../context/AuthContext';
import { votesApi } from '../lib/api';
import { FiArrowUp, FiArrowDown } from 'react-icons/fi';

export default function VoteButtons({
    postId = null,
    commentId = null,
    score = 0,
    userVote = null,
    onVoteChange,
    inline = false,
}) {
    const { isAuthenticated, accessToken } = useAuth();

    const handleVote = async (value) => {
        if (!isAuthenticated) return;

        // Toggle: if clicking the same vote direction, remove it
        const newValue = userVote === value ? 0 : value;

        try {
            await votesApi.cast(
                { post_id: postId, comment_id: commentId, value: newValue },
                accessToken
            );

            // Compute new score
            const scoreDelta = newValue - (userVote || 0);
            onVoteChange?.(score + scoreDelta, newValue === 0 ? null : newValue);
        } catch (err) {
            console.error('Vote failed:', err);
        }
    };

    const containerClass = inline ? 'vote-inline' : 'vote-container';
    const scoreClass = `vote-score${score > 0 ? ' positive' : score < 0 ? ' negative' : ''}`;

    return (
        <div className={containerClass}>
            <button
                className={`vote-btn upvote${userVote === 1 ? ' active' : ''}`}
                onClick={() => handleVote(1)}
                disabled={!isAuthenticated}
                title="Upvote"
                aria-label="Upvote"
            >
                <FiArrowUp />
            </button>
            <span className={scoreClass}>{score}</span>
            <button
                className={`vote-btn downvote${userVote === -1 ? ' active' : ''}`}
                onClick={() => handleVote(-1)}
                disabled={!isAuthenticated}
                title="Downvote"
                aria-label="Downvote"
            >
                <FiArrowDown />
            </button>
        </div>
    );
}
