import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { FiCornerDownRight, FiTrash2 } from 'react-icons/fi';
import VoteButtons from './VoteButtons';
import { useAuth } from '../context/AuthContext';
import { commentsApi } from '../lib/api';

function CommentItem({ comment, postId, onDelete }) {
    const { user, isAuthenticated, accessToken } = useAuth();
    const [voteScore, setVoteScore] = useState(comment.vote_score);
    const [userVote, setUserVote] = useState(comment.user_vote);
    const [showReply, setShowReply] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [replies, setReplies] = useState(comment.replies || []);
    const [submitting, setSubmitting] = useState(false);

    const isAuthor = user?.id === comment.author_id;
    const timeAgo = comment.created_at
        ? formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })
        : '';

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyText.trim() || submitting) return;

        setSubmitting(true);
        try {
            const newComment = await commentsApi.create(
                postId,
                { content: replyText, parent_id: comment.id },
                accessToken
            );
            setReplies((prev) => [...prev, { ...newComment, replies: [] }]);
            setReplyText('');
            setShowReply(false);
        } catch (err) {
            console.error('Reply failed:', err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this comment?')) return;
        try {
            await commentsApi.delete(comment.id, accessToken);
            onDelete?.(comment.id);
        } catch (err) {
            console.error('Delete failed:', err);
        }
    };

    return (
        <div className="comment-item" id={`comment-${comment.id}`}>
            <div className="comment-header">
                <span className="comment-author">
                    {comment.author?.username || 'Anonymous'}
                </span>
                <span>•</span>
                <span>{timeAgo}</span>
            </div>

            <p className="comment-content">{comment.content}</p>

            <div className="comment-actions">
                <VoteButtons
                    commentId={comment.id}
                    score={voteScore}
                    userVote={userVote}
                    inline
                    onVoteChange={(newScore, newVote) => {
                        setVoteScore(newScore);
                        setUserVote(newVote);
                    }}
                />

                {isAuthenticated && (
                    <button
                        className="btn btn-ghost"
                        onClick={() => setShowReply(!showReply)}
                        style={{ fontSize: '0.8rem' }}
                    >
                        <FiCornerDownRight /> Reply
                    </button>
                )}

                {isAuthor && (
                    <button
                        className="btn btn-ghost"
                        onClick={handleDelete}
                        style={{ fontSize: '0.8rem', color: 'var(--color-error)' }}
                    >
                        <FiTrash2 /> Delete
                    </button>
                )}
            </div>

            {showReply && (
                <form onSubmit={handleReply} style={{ marginTop: 'var(--space-3)' }}>
                    <textarea
                        className="form-textarea"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply..."
                        rows={2}
                        style={{ minHeight: '60px' }}
                    />
                    <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Posting...' : 'Reply'}
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setShowReply(false)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {replies.length > 0 && (
                <div className="comment-replies">
                    {replies.map((reply) => (
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            postId={postId}
                            onDelete={(id) => setReplies((prev) => prev.filter((r) => r.id !== id))}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function CommentSection({ postId }) {
    const { isAuthenticated, accessToken } = useAuth();
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newComment, setNewComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        loadComments();
    }, [postId]);

    const loadComments = async () => {
        try {
            const data = await commentsApi.list(postId, accessToken);
            setComments(data);
        } catch (err) {
            console.error('Failed to load comments:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim() || submitting) return;

        setSubmitting(true);
        try {
            const comment = await commentsApi.create(
                postId,
                { content: newComment },
                accessToken
            );
            setComments((prev) => [...prev, { ...comment, replies: [] }]);
            setNewComment('');
        } catch (err) {
            console.error('Comment failed:', err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = (id) => {
        setComments((prev) => prev.filter((c) => c.id !== id));
    };

    return (
        <div className="comment-section" id="comment-section">
            <h3 style={{ marginBottom: 'var(--space-5)', fontWeight: 700 }}>
                Comments
            </h3>

            {isAuthenticated && (
                <form className="comment-form" onSubmit={handleSubmit}>
                    <textarea
                        className="form-textarea"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Share your thoughts..."
                        rows={3}
                    />
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submitting || !newComment.trim()}
                        style={{ marginTop: 'var(--space-3)' }}
                    >
                        {submitting ? 'Posting...' : 'Comment'}
                    </button>
                </form>
            )}

            {loading ? (
                <div className="loading-spinner">
                    <div className="spinner" />
                </div>
            ) : comments.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
                    <p>No comments yet. Be the first to share your thoughts!</p>
                </div>
            ) : (
                comments.map((comment) => (
                    <CommentItem
                        key={comment.id}
                        comment={comment}
                        postId={postId}
                        onDelete={handleDelete}
                    />
                ))
            )}
        </div>
    );
}
