import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiPlus, FiLogOut, FiUser } from 'react-icons/fi';

export default function Navbar() {
    const { user, isAuthenticated, signOut } = useAuth();
    const navigate = useNavigate();

    const handleSignOut = async () => {
        await signOut();
        navigate('/login');
    };

    const initial = user?.user_metadata?.username?.[0]?.toUpperCase()
        || user?.email?.[0]?.toUpperCase()
        || '?';

    return (
        <nav className="navbar" id="main-navbar">
            <Link to="/" className="navbar-brand">
                <div className="brand-icon">🎬</div>
                <span>Baby Forum</span>
            </Link>

            <div className="navbar-actions">
                {isAuthenticated ? (
                    <>
                        <Link to="/create" className="btn btn-primary" id="create-post-btn">
                            <FiPlus /> Post
                        </Link>
                        <Link to="/profile" className="navbar-user" id="profile-link">
                            <div className="navbar-avatar">{initial}</div>
                            <span>{user?.user_metadata?.username || 'User'}</span>
                        </Link>
                        <button
                            className="btn btn-ghost btn-icon"
                            onClick={handleSignOut}
                            title="Sign out"
                            id="signout-btn"
                        >
                            <FiLogOut />
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="btn btn-ghost" id="login-btn">
                            Log In
                        </Link>
                        <Link to="/signup" className="btn btn-primary" id="signup-btn">
                            Sign Up
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
