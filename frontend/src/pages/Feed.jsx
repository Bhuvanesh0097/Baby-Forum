import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiTrendingUp, FiClock, FiAward } from 'react-icons/fi';
import PostCard from '../components/PostCard';
import { postsApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const SORT_OPTIONS = [
    { key: 'new', label: 'New', icon: <FiClock /> },
    { key: 'hot', label: 'Hot', icon: <FiTrendingUp /> },
    { key: 'top', label: 'Top', icon: <FiAward /> },
];

export default function Feed() {
    const { accessToken } = useAuth();
    const [posts, setPosts] = useState([]);
    const [sort, setSort] = useState('new');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(true);

    useEffect(() => {
        loadPosts(true);
    }, [sort]);

    const loadPosts = async (reset = false) => {
        const currentPage = reset ? 1 : page;
        setLoading(true);

        try {
            const data = await postsApi.list(sort, currentPage, accessToken);
            if (reset) {
                setPosts(data);
                setPage(2);
            } else {
                setPosts((prev) => [...prev, ...data]);
                setPage((p) => p + 1);
            }
            setHasMore(data.length >= 20);
        } catch (err) {
            console.error('Failed to load posts:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id) => {
        setPosts((prev) => prev.filter((p) => p.id !== id));
    };

    return (
        <div className="page-container" id="feed-page">
            <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h1 className="page-title">Baby Forum Feed</h1>
                <Link to="/create" className="btn btn-primary" id="feed-create-btn">
                    <FiPlus /> New Post
                </Link>
            </div>

            {/* Sort Tabs */}
            <div className="sort-tabs" id="sort-tabs">
                {SORT_OPTIONS.map((opt) => (
                    <button
                        key={opt.key}
                        className={`sort-tab${sort === opt.key ? ' active' : ''}`}
                        onClick={() => setSort(opt.key)}
                        id={`sort-${opt.key}`}
                    >
                        {opt.icon} {opt.label}
                    </button>
                ))}
            </div>

            {/* Posts */}
            {loading && posts.length === 0 ? (
                <div className="loading-spinner">
                    <div className="spinner" />
                </div>
            ) : posts.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📭</div>
                    <h3>No posts yet</h3>
                    <p>Be the first to share something on Baby Forum!</p>
                    <Link to="/create" className="btn btn-primary">
                        <FiPlus /> Create Post
                    </Link>
                </div>
            ) : (
                <>
                    {posts.map((post) => (
                        <PostCard key={post.id} post={post} onDelete={handleDelete} />
                    ))}

                    {hasMore && (
                        <div style={{ textAlign: 'center', marginTop: 'var(--space-6)' }}>
                            <button
                                className="btn btn-secondary"
                                onClick={() => loadPosts()}
                                disabled={loading}
                                id="load-more-btn"
                            >
                                {loading ? 'Loading...' : 'Load More'}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
