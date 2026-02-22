import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import MediaUploader from '../components/MediaUploader';
import { postsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function CreatePost() {
    const { isAuthenticated, accessToken } = useAuth();
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [mediaUrl, setMediaUrl] = useState('');
    const [mediaType, setMediaType] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (!isAuthenticated) {
        return (
            <div className="page-container">
                <div className="empty-state">
                    <div className="empty-state-icon">🔒</div>
                    <h3>Login Required</h3>
                    <p>You need to be signed in to create a post.</p>
                    <Link to="/login" className="btn btn-primary">Log In</Link>
                </div>
            </div>
        );
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!title.trim()) {
            setError('Title is required');
            return;
        }

        setSubmitting(true);

        try {
            const post = await postsApi.create(
                { title, content, media_url: mediaUrl, media_type: mediaType },
                accessToken
            );
            navigate(`/post/${post.id}`);
        } catch (err) {
            setError(err.message || 'Failed to create post');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="page-container" id="create-post-page">
            <Link
                to="/"
                className="btn btn-ghost"
                style={{ marginBottom: 'var(--space-4)', display: 'inline-flex' }}
            >
                <FiArrowLeft /> Back to Feed
            </Link>

            <div className="card" style={{ animation: 'fadeInUp 0.4s ease-out' }}>
                <h1 className="page-title" style={{ marginBottom: 'var(--space-6)' }}>
                    Create Post
                </h1>

                {error && (
                    <div className="alert alert-error">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="post-title">Title</label>
                        <input
                            id="post-title"
                            className="form-input"
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Give your post a title"
                            required
                            maxLength={300}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="post-content">Content</label>
                        <textarea
                            id="post-content"
                            className="form-textarea"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Share your thoughts, memes, or ideas..."
                            rows={6}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Media (optional)</label>
                        <MediaUploader
                            onUpload={(url, type) => {
                                setMediaUrl(url);
                                setMediaType(type);
                            }}
                            mediaUrl={mediaUrl}
                            mediaType={mediaType}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
                        <Link to="/" className="btn btn-secondary">Cancel</Link>
                        <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            disabled={submitting}
                            id="submit-post-btn"
                        >
                            {submitting ? 'Publishing...' : 'Publish Post'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
