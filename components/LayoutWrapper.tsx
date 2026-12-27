"use client";

import React, { memo } from "react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import BackupReminder from "@/components/BackupReminder";
import { useLayout } from "@/context/LayoutProvider";

interface LayoutWrapperProps {
    children: React.ReactNode;
}

const LayoutWrapper: React.FC<LayoutWrapperProps> = memo(({ children }) => {
    const { sidebarOpen, isMobile } = useLayout();

    // Tablet / desktop: content sits next to the sidebar. Phone: sidebar is an overlay drawer.
    const marginLeft = isMobile ? "ml-0" : sidebarOpen ? "ml-64" : "ml-[72px]";

    return (
        <div className="min-h-screen bg-cp-warm-50">
            <Navbar />
            <Sidebar />
            <main
                className={`
          ${marginLeft}
          pt-[85px] min-h-screen
          transition-all duration-300 ease-in-out
          ${isMobile ? "px-3 pb-6" : "px-6 pb-6"}
        `}
            >
                <div className="max-w-[1600px] mx-auto">
                    <BackupReminder />
                    {children}
                </div>
            </main>
        </div>
    );
});

LayoutWrapper.displayName = "LayoutWrapper";

export default LayoutWrapper;
