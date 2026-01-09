import React, { type ReactNode } from 'react';
import { Sidebar } from './Sidebar';

export const DashboardLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
    return (
        <div className="dashboard-layout">
            <Sidebar />
            <main className="dashboard-content">
                {children}
            </main>
        </div>
    );
};
