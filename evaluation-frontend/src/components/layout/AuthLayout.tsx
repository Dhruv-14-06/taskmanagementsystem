import React, { type ReactNode } from 'react';
import { motion } from 'framer-motion';

export const AuthLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
    return (
        <div className="auth-container">
            {/* Background Blobs */}
            <div className="blob blob-1" />
            <div className="blob blob-2" />

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="auth-card glass-card"
            >
                <div className="auth-brand">
                    <h1 className="gradient-text">TaskMaster</h1>
                    <p>Elevate your productivity</p>
                </div>
                {children}
            </motion.div>
        </div>
    );
};
