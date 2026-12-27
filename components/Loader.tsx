import React from "react";

interface LoaderProps {
    /** Size variant of the loader */
    size?: "sm" | "md" | "lg";
    /** Optional text to display below the loader */
    text?: string;
    /** Whether to show as full screen overlay */
    fullScreen?: boolean;
}

const sizeClasses = {
    sm: "h-6 w-6 border-2",
    md: "h-10 w-10 border-3",
    lg: "h-14 w-14 border-4",
} as const;

const Loader: React.FC<LoaderProps> = ({
    size = "lg",
    text = "Loading...",
    fullScreen = true,
}) => {
    const containerClass = fullScreen
        ? "fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-50/80 backdrop-blur-sm"
        : "flex flex-col items-center justify-center p-8";

    return (
        <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className={containerClass}
        >
            {/* Outer pulse ring */}
            <div className="relative">
                <div
                    className={`absolute inset-0 rounded-full bg-red-200 animate-pulse-ring ${sizeClasses[size]}`}
                    style={{ transform: "scale(1.5)" }}
                    aria-hidden="true"
                />
                {/* Main spinner */}
                <div
                    className={`relative rounded-full border-red-200 border-t-red-600 animate-spin ${sizeClasses[size]}`}
                    aria-hidden="true"
                />
            </div>

            {/* Loading text */}
            {text && (
                <p className="mt-4 text-sm font-medium text-slate-600 animate-pulse">
                    {text}
                </p>
            )}

            {/* Screen reader text */}
            <span className="sr-only">{text}</span>
        </div>
    );
};

export default Loader;
