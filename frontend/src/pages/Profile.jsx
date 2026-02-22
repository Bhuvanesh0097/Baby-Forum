import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiEdit2, FiSave } from 'react-icons/fi';
import PostCard from '../components/PostCard';
import { postsApi, profilesApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
    const { user, isAuthenticated, accessToken } = useAuth();
    const [profile, setProfile] = useState(null);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [bio, setBio] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (isAuthenticated && user) {
            loadProfile();
            loadUserPosts();
        } else {
            setLoading(false);
        }
    }, [user, isAuthenticated]);

    const loadProfile = async () => {
        try {
            const data = await profilesApi.get(user.id);
            setProfile(data);
            setBio(data.bio || '');
        } catch (err) {
            console.error('Failed to load profile:', err);
        }
    };

    const loadUserPosts = async () => {
        try {
            const all = await postsApi.list('new', 1, accessToken);
            const mine = all.filter((p) => p.author_id === user.id);
            setPosts(mine);
        } catch (err) {
            console.error('Failed to load posts:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveBio = async () => {
        setSaving(true);
        try {
            const updated = await profilesApi.updateMe({ bio }, accessToken);
            setProfile(updated);
            setEditing(false);
        } catch (err) {
            console.error('Failed to update bio:', err);
        } finally {
            setSaving(false);
        }
    };

    const handleDeletePost = (id) => {
        setPosts((prev) => prev.filter((p) => p.id !== id));
    };

    if (!isAuthenticated) {
        return (
            <div className="page-container">
                <div className="empty-state">
                    <div className="empty-state-icon">🔒</div>
                    <h3>Login Required</h3>
                    <p>Sign in to view your profile.</p>
                    <Link to="/login" className="btn btn-primary">Log In</Link>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading-spinner">
                    <div className="spinner" />
                </div>
            </div>
        );
    }

    const initial = profile?.username?.[0]?.toUpperCase() || '?';

    return (
        <div className="page-container" id="profile-page">
            <div className="profile-header" style={{ animation: 'fadeInUp 0.4s ease-out' }}>
                <div className="profile-avatar-lg">{initial}</div>
                <div className="profile-info" style={{ flex: 1 }}>
                    <h2>{profile?.username || 'User'}</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        {user?.email}
                    </p>

                    {editing ? (
                        <div style={{ marginTop: 'var(--space-3)' }}>
                            <textarea
                                className="form-textarea"
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Write something about yourself..."
                                rows={3}
                                style={{ minHeight: '60px' }}
                            />
                            <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                                <button className="btn btn-primary" onClick={handleSaveBio} disabled={saving}>
                                    <FiSave /> {saving ? 'Saving...' : 'Save'}
                                </button>
                                <button className="btn btn-ghost" onClick={() => setEditing(false)}>
                                    Cancel
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div style={{ marginTop: 'var(--space-2)' }}>
                            <p style={{ color: 'var(--text-secondary)' }}>
                                {profile?.bio || 'No bio yet.'}
                            </p>
                            <button
                                className="btn btn-ghost"
                                onClick={() => setEditing(true)}
                                style={{ marginTop: 'var(--space-2)', fontSize: '0.8rem' }}
                            >
                                <FiEdit2 /> Edit Bio
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <h3 style={{
                fontWeight: 700,
                marginBottom: 'var(--space-4)',
                color: 'var(--text-secondary)',
            }}>
                Your Posts ({posts.length})
            </h3>

            {posts.length === 0 ? (
                <div className="empty-state">
                    <p>You haven't posted anything yet.</p>
                    <Link to="/create" className="btn btn-primary" style={{ marginTop: 'var(--space-3)' }}>
                        Create Your First Post
                    </Link>
                </div>
            ) : (
                posts.map((post) => (
                    <PostCard key={post.id} post={post} onDelete={handleDeletePost} />
                ))
            )}
        </div>
    );
}
