import { Link } from 'react-router-dom';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { FiMessageCircle, FiTrash2 } from 'react-icons/fi';
import VoteButtons from './VoteButtons';
import { useAuth } from '../context/AuthContext';
import { postsApi } from '../lib/api';

export default function PostCard({ post, onDelete }) {
    const { user, accessToken } = useAuth();
    const [voteScore, setVoteScore] = useState(post.vote_score);
    const [userVote, setUserVote] = useState(post.user_vote);

    const isAuthor = user?.id === post.author_id;
    const timeAgo = post.created_at
        ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true })
        : '';

    const handleDelete = async () => {
        if (!confirm('Delete this post?')) return;
        try {
            await postsApi.delete(post.id, accessToken);
            onDelete?.(post.id);
        } catch (err) {
            console.error('Delete failed:', err);
        }
    };

    return (
        <article className="post-card" id={`post-${post.id}`}>
            <VoteButtons
                postId={post.id}
                score={voteScore}
                userVote={userVote}
                onVoteChange={(newScore, newVote) => {
                    setVoteScore(newScore);
                    setUserVote(newVote);
                }}
            />

            <div className="post-card-content">
                <div className="post-card-header">
                    <span className="post-card-author">
                        {post.author?.username || 'Anonymous'}
                    </span>
                    <span>•</span>
                    <span>{timeAgo}</span>
                </div>

                <Link to={`/post/${post.id}`}>
                    <h3 className="post-card-title">{post.title}</h3>
                </Link>

                {post.content && (
                    <p className="post-card-body">{post.content}</p>
                )}

                {post.media_url && (
                    <div className="post-card-media">
                        {post.media_type === 'video' ? (
                            <video src={post.media_url} controls preload="metadata" />
                        ) : (
                            <img src={post.media_url} alt={post.title} loading="lazy" />
                        )}
                    </div>
                )}

                <div className="post-card-footer">
                    <Link to={`/post/${post.id}`} className="post-card-stat">
                        <FiMessageCircle />
                        <span>{post.comment_count} comment{post.comment_count !== 1 ? 's' : ''}</span>
                    </Link>

                    {isAuthor && (
                        <button
                            className="post-card-stat"
                            onClick={handleDelete}
                            style={{ color: 'var(--color-error)' }}
                        >
                            <FiTrash2 />
                            <span>Delete</span>
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}
