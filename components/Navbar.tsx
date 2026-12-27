"use client";

import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import Link from "next/link";
import { LogOut, User, ChevronDown, Menu } from "lucide-react";
import { useLayout } from "@/context/LayoutProvider";
import { useAuthContext } from "@/context/AuthProvider";

// CP Five Star Logo Component
const CPFiveStarLogo = memo(() => (
    <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
        <circle cx="20" cy="20" r="20" fill="#dc2626" />
        <path
            d="M20 8l2.5 7.5H30l-6 4.5 2.5 7.5-6.5-5-6.5 5 2.5-7.5-6-4.5h7.5z"
            fill="#fbbf24"
        />
    </svg>
));
CPFiveStarLogo.displayName = "CPFiveStarLogo";

// User Avatar Component
interface UserAvatarProps {
    username: string;
    onClick: () => void;
    isOpen: boolean;
}

const UserAvatar = memo<UserAvatarProps>(({ username, onClick, isOpen }) => {
    const initial = username?.charAt(0).toUpperCase() || "?";

    return (
        <button
            onClick={onClick}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cp-warm-50 hover:bg-cp-warm-100 transition-colors focus:outline-none focus:ring-2 focus:ring-cp-red-500 focus:ring-offset-2"
            aria-expanded={isOpen}
            aria-haspopup="menu"
            aria-label="User menu"
        >
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-sm">
                <span className="text-white text-sm font-semibold">
                    {initial}
                </span>
            </div>
            <ChevronDown
                className={`h-4 w-4 text-cp-warm-500 transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
            />
        </button>
    );
});
UserAvatar.displayName = "UserAvatar";

// Dropdown Menu Component
interface DropdownMenuProps {
    user: { username?: string; role?: string; email?: string } | null;
    onClose: () => void;
    onLogout: () => void;
}

const DropdownMenu = memo<DropdownMenuProps>(({ user, onClose, onLogout }) => (
    <div
        className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50 animate-fade-in"
        role="menu"
        aria-orientation="vertical"
    >
        {/* User Info Header */}
        <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm font-semibold text-cp-warm-900">
                {user?.username || "User"}
            </p>
            {user?.role && (
                <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                    {user.role}
                </span>
            )}
            {user?.email && (
                <p className="text-xs text-cp-warm-500 mt-1 truncate">
                    {user.email}
                </p>
            )}
        </div>

        {/* Menu Items */}
        <div className="py-1">
            <Link
                href="/profile"
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-cp-warm-700 hover:bg-cp-warm-50 transition-colors"
                onClick={onClose}
                role="menuitem"
            >
                <User className="h-4 w-4 text-cp-warm-400" aria-hidden="true" />
                <span>My Profile</span>
            </Link>

            <button
                onClick={() => {
                    onClose();
                    onLogout();
                }}
                className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-cp-red-600 hover:bg-cp-red-50 transition-colors"
                role="menuitem"
            >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign Out</span>
            </button>
        </div>
    </div>
));
DropdownMenu.displayName = "DropdownMenu";

export default function Navbar() {
    const { user, logout } = useAuthContext();
    const { isMobile, toggleSidebar } = useLayout();
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    const handleClickOutside = useCallback((event: MouseEvent) => {
        if (
            dropdownRef.current &&
            !dropdownRef.current.contains(event.target as Node)
        ) {
            setShowDropdown(false);
        }
    }, []);

    // Close dropdown on Escape key
    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        if (event.key === "Escape") {
            setShowDropdown(false);
        }
    }, []);

    useEffect(() => {
        if (showDropdown) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("keydown", handleKeyDown);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [showDropdown, handleClickOutside, handleKeyDown]);

    const toggleDropdown = useCallback(() => {
        setShowDropdown((prev) => !prev);
    }, []);

    const closeDropdown = useCallback(() => {
        setShowDropdown(false);
    }, []);

    return (
        <header className="bg-white border-b border-slate-200 px-3 md:px-6 py-3 w-full fixed top-0 left-0 right-0 z-40 shadow-sm">
            <div className="flex items-center justify-between w-full max-w-[1920px] mx-auto">
                {isMobile && (
                    <button
                        onClick={toggleSidebar}
                        className="mr-2 p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-cp-red-500"
                        aria-label="Open menu"
                    >
                        <Menu className="h-6 w-6" aria-hidden="true" />
                    </button>
                )}
                {/* Logo & Brand */}
                <Link
                    href="/dashboard"
                    className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-cp-red-500 focus:ring-offset-2 rounded-lg"
                    aria-label="CP Five Star Dashboard - Home"
                >
                    <CPFiveStarLogo />
                    <div className="hidden sm:block">
                        <h1 className="text-lg font-bold text-red-600 group-hover:text-red-700 transition-colors">
                            Inventory Management System
                        </h1>
                    </div>
                </Link>

                {/* User Menu */}
                <div className="relative" ref={dropdownRef}>
                    <UserAvatar
                        username={user?.username || ""}
                        onClick={toggleDropdown}
                        isOpen={showDropdown}
                    />

                    {showDropdown && (
                        <DropdownMenu
                            user={user}
                            onClose={closeDropdown}
                            onLogout={logout}
                        />
                    )}
                </div>
            </div>
        </header>
    );
}
