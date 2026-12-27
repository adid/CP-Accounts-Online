"use client";

import React, { useEffect, useState } from "react";
import { useAuthContext } from "@/context/AuthProvider";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, User, Lock, Star, Phone, Mail } from "lucide-react";
import api from "@/lib/axios";
import toast from "react-hot-toast";

const Auth: React.FC = () => {
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        username: "",
        password: "",
    });

    const router = useRouter();

    const { login, register, isLoading, authToken } = useAuthContext();

    // First start on a new tablet: there is no user yet, so the Owner account is created here.
    const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
    const [setupData, setSetupData] = useState({
        username: "",
        phone: "",
        email: "",
        password: "",
        password_confirmation: "",
    });

    useEffect(() => {
        let cancelled = false;
        api.get("/auth/setup-status")
            .then((r) => !cancelled && setNeedsSetup(Boolean(r.data?.needs_setup)))
            .catch(() => !cancelled && setNeedsSetup(false));
        return () => {
            cancelled = true;
        };
    }, []);

    const handleSetupSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (setupData.password !== setupData.password_confirmation) {
            toast.error("Passwords do not match.");
            return;
        }
        const ok = await register(
            setupData.username,
            setupData.email,
            setupData.phone,
            setupData.password,
            setupData.password_confirmation,
            "Owner"
        );
        if (ok) {
            setNeedsSetup(false);
            await login(setupData.username, setupData.password);
        }
    };

    useEffect(() => {
        if (authToken) {
            router.push("/dashboard");
        }
    }, [authToken, isLoading, router]);

    const handleOnChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        login(formData.username, formData.password).catch((error) => {
            console.error("Login failed:", error);
        });
    };

    return (
        <div className="min-h-screen bg-white flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background decorative elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-red-500/10 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl" />
                <div className="absolute top-1/4 right-1/4 w-32 h-32 bg-red-400/5 rounded-full blur-2xl" />
            </div>

            {/* Main card */}
            <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-2xl transition-all duration-300 relative z-10">
                {/* Gold accent line at top */}
                <div className="h-1 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 rounded-t-2xl" />

                <div className="flex flex-col items-center pt-8 pb-6 px-6 bg-gradient-to-b from-gray-50 to-white">
                    {/* Logo Placeholder */}
                    <div className="mb-4 relative">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/30 border border-red-500/20">
                            <Star
                                className="w-10 h-10 text-amber-400"
                                fill="currentColor"
                            />
                        </div>
                        {/* Gold ring accent */}
                        <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-amber-400/20 to-transparent -z-10 blur-sm" />
                    </div>

                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight mb-1">
                        CP Five Star
                    </h1>
                    <p className="text-sm text-gray-500 text-center">
                        Inventory Management System
                    </p>
                </div>

                {needsSetup ? (
                    <>
                        <div className="px-6 pb-2">
                            <h2 className="text-lg font-semibold text-gray-800">
                                Set up your account
                            </h2>
                            <p className="text-sm text-gray-500">
                                First start on this device – create the Owner
                                login. All data stays on this device.
                            </p>
                        </div>
                        <form
                            onSubmit={handleSetupSubmit}
                            className="px-6 pb-6 pt-4 space-y-4"
                        >
                            {[
                                { name: "username", label: "Username", type: "text", icon: User, required: true, auto: "username" },
                                { name: "phone", label: "Phone", type: "tel", icon: Phone, required: true, auto: "tel" },
                                { name: "email", label: "Email (optional)", type: "email", icon: Mail, required: false, auto: "email" },
                                { name: "password", label: "Password (min 8 characters)", type: "password", icon: Lock, required: true, auto: "new-password" },
                                { name: "password_confirmation", label: "Confirm password", type: "password", icon: Lock, required: true, auto: "new-password" },
                            ].map((f) => (
                                <div key={f.name}>
                                    <label
                                        htmlFor={`setup-${f.name}`}
                                        className="block text-sm font-medium text-gray-700 mb-1.5"
                                    >
                                        {f.label}
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <f.icon className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            id={`setup-${f.name}`}
                                            name={f.name}
                                            type={f.type}
                                            required={f.required}
                                            minLength={f.name.startsWith("password") ? 8 : undefined}
                                            autoComplete={f.auto}
                                            value={(setupData as Record<string, string>)[f.name]}
                                            onChange={(e) =>
                                                setSetupData({ ...setupData, [f.name]: e.target.value })
                                            }
                                            className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 focus:bg-white transition-all"
                                        />
                                    </div>
                                </div>
                            ))}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="mt-2 w-full rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-3.5 text-white font-semibold shadow-lg shadow-red-500/30 transition-all hover:from-red-700 hover:to-red-800 disabled:opacity-60 active:scale-[0.98]"
                            >
                                Create account &amp; sign in
                            </button>
                        </form>
                    </>
                ) : (
                    <>
                {/* Welcome text */}
                <div className="px-6 pb-2">
                    <h2 className="text-lg font-semibold text-gray-800">
                        Welcome back
                    </h2>
                    <p className="text-sm text-gray-500">
                        Please sign in to your account
                    </p>
                </div>

                <form
                    onSubmit={handleFormSubmit}
                    className="px-6 pb-6 pt-4 space-y-5"
                >
                    {/* Username */}
                    <div>
                        <label
                            htmlFor="username"
                            className="block text-sm font-medium text-gray-700 mb-1.5"
                        >
                            Username or Phone
                        </label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                id="username"
                                className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 focus:bg-white transition-all"
                                name="username"
                                type="text"
                                placeholder="Enter username or phone"
                                required
                                value={formData.username}
                                onChange={handleOnChangeInput}
                                autoComplete="username"
                                inputMode="text"
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-gray-700 mb-1.5"
                        >
                            Password
                        </label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                id="password"
                                className="w-full rounded-xl border border-gray-300 bg-gray-50 pl-10 pr-12 py-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 focus:bg-white transition-all"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                required
                                value={formData.password}
                                onChange={handleOnChangeInput}
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                ) : (
                                    <Eye className="h-5 w-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Submit button */}
                    <button
                        className="mt-2 w-full rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-3.5 text-white font-semibold shadow-lg shadow-red-500/30 transition-all hover:from-red-700 hover:to-red-800 hover:shadow-red-500/40 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
                        type="submit"
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <span className="flex items-center justify-center">
                                <svg
                                    className="animate-spin mr-2 h-5 w-5 text-white"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                    />
                                    <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8v8z"
                                    />
                                </svg>
                                Signing in...
                            </span>
                        ) : (
                            "Sign In"
                        )}
                    </button>
                </form>
                    </>
                )}

                {/* Footer */}
                <div className="px-6 pb-6 pt-2 border-t border-gray-100">
                    <p className="text-center text-xs text-gray-400">
                        © 2026 CP Five Star. All rights reserved.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Auth;
