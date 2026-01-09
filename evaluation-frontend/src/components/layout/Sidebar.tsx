import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    BarChart3,
    LogOut,
    Users,
    ShieldCheck,
    Sun,
    Moon
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export const Sidebar: React.FC = () => {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();

    const navItems = [
        { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/' },
        { icon: <BarChart3 size={20} />, label: 'Analytics', path: '/analytics' },
    ];

    if (user?.role === 'MANAGER') {
        navItems.push({ icon: <Users size={20} />, label: 'Team', path: '/team' });
    }

    if (user?.role === 'AUDITOR') {
        navItems.push({ icon: <ShieldCheck size={20} />, label: 'Audit Logs', path: '/audit' });
    }

    return (
        <aside className="sidebar glass">
            <div className="sidebar-header">
                <h2 className="gradient-text">TaskMaster</h2>
            </div>

            <nav className="sidebar-nav">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center' }}>
                    <button
                        onClick={toggleTheme}
                        className="glass"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.5rem 1rem',
                            color: 'var(--text-primary)',
                            width: '100%',
                            justifyContent: 'center'
                        }}
                    >
                        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                        <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                    </button>
                </div>

                <div className="user-info">
                    <div className="avatar">{user?.username.charAt(0).toUpperCase()}</div>
                    <div className="details">
                        <p className="username">{user?.username}</p>
                        <p className="role">{user?.role}</p>
                    </div>
                </div>
                <button onClick={logout} className="logout-btn">
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
};
