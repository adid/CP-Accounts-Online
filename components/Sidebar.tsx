"use client";

import React, { memo, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    TrendingUp,
    CreditCard,
    PanelLeftClose,
    PanelLeft,
    User,
    Users,
    DatabaseBackup,
    type LucideIcon,
} from "lucide-react";
import { useLayout } from "@/context/LayoutProvider";

// Navigation item type
interface NavItem {
    href: string;
    label: string;
    icon: LucideIcon;
    badge?: number;
    ownerOnly?: boolean;
}

// Navigation configuration
const NAV_ITEMS: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/inventory", label: "Inventory", icon: Package },
    { href: "/products", label: "Products", icon: Package },
    { href: "/purchase", label: "Purchase", icon: ShoppingCart },
    { href: "/sales", label: "Sales", icon: TrendingUp },
    { href: "/accounts", label: "Accounts", icon: CreditCard },
    { href: "/profile", label: "Profile", icon: User },
    { href: "/backup", label: "Backup & Restore", icon: DatabaseBackup },
    { href: "/users", label: "Users", icon: Users, ownerOnly: true },
] as const;

// Navigation Link Component
interface NavLinkProps {
    item: NavItem;
    isActive: boolean;
    isCollapsed: boolean;
    onNavigate?: () => void;
}

const NavLink = memo<NavLinkProps>(({ item, isActive, isCollapsed, onNavigate }) => {
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            className={`
        relative flex items-center rounded-lg transition-all duration-200 group
        ${isCollapsed ? "justify-center p-3" : "gap-3 px-4 py-3"}
        ${
            isActive
                ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-lg"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }
      `}
            title={isCollapsed ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
        >
            <Icon
                className={`h-5 w-5 flex-shrink-0 ${
                    isActive
                        ? "text-white"
                        : "text-slate-400 group-hover:text-red-500"
                }`}
                aria-hidden="true"
            />

            {!isCollapsed && (
                <span className="font-medium truncate">{item.label}</span>
            )}

            {/* Active indicator */}
            {isActive && (
                <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-amber-400 rounded-r-full"
                    aria-hidden="true"
                />
            )}

            {/* Badge */}
            {item.badge && item.badge > 0 && (
                <span
                    className={`
            ${isCollapsed ? "absolute -top-1 -right-1" : "ml-auto"}
            inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 
            text-xs font-semibold rounded-full
            ${
                isActive
                    ? "bg-white text-cp-red-600"
                    : "bg-cp-red-100 text-cp-red-700"
            }
          `}
                >
                    {item.badge > 99 ? "99+" : item.badge}
                </span>
            )}
        </Link>
    );
});
NavLink.displayName = "NavLink";

// Toggle Button Component
interface ToggleButtonProps {
    isCollapsed: boolean;
    onToggle: () => void;
}

const ToggleButton = memo<ToggleButtonProps>(({ isCollapsed, onToggle }) => (
    <button
        onClick={onToggle}
        className="w-full flex items-center justify-center p-3 text-cp-warm-500 hover:text-cp-warm-700 hover:bg-cp-warm-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-cp-red-500 focus:ring-inset"
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-expanded={!isCollapsed}
    >
        {isCollapsed ? (
            <PanelLeft className="h-5 w-5" aria-hidden="true" />
        ) : (
            <>
                <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
                <span className="ml-3 text-sm font-medium">Collapse</span>
            </>
        )}
    </button>
));
ToggleButton.displayName = "ToggleButton";

export default function Sidebar() {
    const pathname = usePathname();
    const { sidebarOpen, setSidebarOpen, toggleSidebar, isMobile } = useLayout();
    // On phones the sidebar is a full-width-labelled drawer that slides in/out
    const isCollapsed = !isMobile && !sidebarOpen;

    const [isOwner, setIsOwner] = useState(false);
    useEffect(() => {
        try {
            setIsOwner(JSON.parse(localStorage.getItem("authUser") || "{}")?.role === "Owner");
        } catch {
            setIsOwner(false);
        }
    }, [pathname]);

    const items = useMemo(() => NAV_ITEMS.filter((i) => !i.ownerOnly || isOwner), [isOwner]);

    // Memoize active state calculations
    const activeStates = useMemo(() => {
        return items.map(
            (item) =>
                pathname === item.href || pathname.startsWith(item.href + "/")
        );
    }, [pathname, items]);

    const closeOnPhone = () => {
        if (isMobile) setSidebarOpen(false);
    };

    return (
        <>
        {isMobile && sidebarOpen && (
            <div
                className="fixed inset-0 top-[65px] z-30 bg-black/40"
                onClick={() => setSidebarOpen(false)}
                aria-hidden="true"
            />
        )}
        <aside
            className={`
        ${isCollapsed ? "w-[72px]" : "w-64"}
        ${isMobile ? (sidebarOpen ? "translate-x-0 z-40 shadow-2xl" : "-translate-x-full z-40") : "z-30"}
        fixed left-0 top-[65px] bottom-0
        flex flex-col
        bg-white border-r border-slate-200
        transition-all duration-300 ease-in-out
      `}
            aria-label="Main navigation"
        >
            {/* Navigation */}
            <nav
                className="flex-1 p-3 space-y-1 overflow-y-auto"
                role="navigation"
            >
                {items.map((item, index) => (
                    <NavLink
                        key={item.href}
                        item={item}
                        isActive={activeStates[index]}
                        isCollapsed={isCollapsed}
                        onNavigate={closeOnPhone}
                    />
                ))}
            </nav>

            {/* Toggle Button (tablet / desktop only – phones use the menu button in the top bar) */}
            {!isMobile && (
                <div className="border-t border-slate-200 p-3">
                    <ToggleButton
                        isCollapsed={isCollapsed}
                        onToggle={toggleSidebar}
                    />
                </div>
            )}
        </aside>
        </>
    );
}
