import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    CheckSquare,
    BarChart3,
    LogOut,
    Users,
    ShieldCheck,
    Shield
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Sidebar: React.FC = () => {
    const { user, logout } = useAuth();

    const navItems = [
        { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/' },
        { icon: <CheckSquare size={20} />, label: 'Tasks', path: '/tasks' },
        { icon: <BarChart3 size={20} />, label: 'Analytics', path: '/analytics' },
        { icon: <Shield size={20} />, label: 'Security', path: '/sessions' },
    ];

    if (user?.role === 'Manager') {
        navItems.push({ icon: <Users size={20} />, label: 'Team', path: '/team' });
    }

    if (user?.role === 'Auditor') {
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
