import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { FiArrowLeft, FiTrash2 } from 'react-icons/fi';
import VoteButtons from '../components/VoteButtons';
import CommentSection from '../components/CommentSection';
import { postsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function PostDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, accessToken } = useAuth();
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        loadPost();
    }, [id]);

    const loadPost = async () => {
        try {
            const data = await postsApi.get(id, accessToken);
            setPost(data);
        } catch (err) {
            setError(err.message || 'Post not found');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        if (!confirm('Delete this post permanently?')) return;
        try {
            await postsApi.delete(id, accessToken);
            navigate('/');
        } catch (err) {
            console.error('Delete failed:', err);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-spinner">
                    <div className="spinner" />
                </div>
            </div>
        );
    }

    if (error || !post) {
        return (
            <div className="page-container">
                <div className="empty-state">
                    <div className="empty-state-icon">😕</div>
                    <h3>{error || 'Post not found'}</h3>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>
                        Back to Feed
                    </Link>
                </div>
            </div>
        );
    }

    const isAuthor = user?.id === post.author_id;
    const timeAgo = post.created_at
        ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true })
        : '';

    return (
        <div className="page-container" id="post-detail-page">
            <Link
                to="/"
                className="btn btn-ghost"
                style={{ marginBottom: 'var(--space-4)', display: 'inline-flex' }}
            >
                <FiArrowLeft /> Back to Feed
            </Link>

            <div className="post-detail">
                <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                    <VoteButtons
                        postId={post.id}
                        score={post.vote_score}
                        userVote={post.user_vote}
                        onVoteChange={(newScore, newVote) => {
                            setPost((p) => ({ ...p, vote_score: newScore, user_vote: newVote }));
                        }}
                    />

                    <div style={{ flex: 1 }}>
                        <h1 className="post-detail-title">{post.title}</h1>

                        <div className="post-detail-meta">
                            <span style={{ color: 'var(--text-accent)', fontWeight: 600 }}>
                                {post.author?.username || 'Anonymous'}
                            </span>
                            <span>•</span>
                            <span>{timeAgo}</span>
                            {isAuthor && (
                                <>
                                    <span>•</span>
                                    <button
                                        className="btn btn-ghost"
                                        onClick={handleDelete}
                                        style={{ color: 'var(--color-error)', fontSize: '0.8rem', padding: '2px 8px' }}
                                    >
                                        <FiTrash2 /> Delete
                                    </button>
                                </>
                            )}
                        </div>

                        {post.media_url && (
                            <div className="post-detail-media">
                                {post.media_type === 'video' ? (
                                    <video src={post.media_url} controls style={{ width: '100%' }} />
                                ) : (
                                    <img src={post.media_url} alt={post.title} />
                                )}
                            </div>
                        )}

                        {post.content && (
                            <div className="post-detail-body">{post.content}</div>
                        )}
                    </div>
                </div>
            </div>

            <CommentSection postId={post.id} />
        </div>
    );
}
