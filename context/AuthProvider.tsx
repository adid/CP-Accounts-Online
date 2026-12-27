"use client";

import Loader from "@/components/Loader";
import { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import "@/lib/local/install"; // route every axios call to the on-device database

interface UserInfo {
  id?: number;
  username: string;
  role: string;
  email?: string;
  phone?: string;
}

interface AuthProviderType {
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    phone: string,
    password: string,
    password_confirmation: string,
    role: string
  ) => Promise<boolean>;
  authToken: string | null;
  user: UserInfo | null;
  logout: () => void;
}

const AuthContext = createContext<AuthProviderType | undefined>(undefined);
const API_URL = `${process.env.NEXT_PUBLIC_API_URL}`;

export const AuthProvider = ({
  children,
}: Readonly<{ children: React.ReactNode }>) => {
  const [isLoading, setIsLoading] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = Cookies.get("authToken");
    const storedUser =
      typeof window !== "undefined" ? localStorage.getItem("authUser") : null;
    if (token) {
      setAuthToken(token);
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {}
      }
    } else {
      router.push("/auth");
    }
    setIsLoading(false);
  }, [router]);

  const login = async (username: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        username,
        password,
      });
      if (response.data.token) {
        // stay signed in on this device until the user signs out
        Cookies.set("authToken", response.data.token, { expires: 365 });
      }
      if (response.data.user) {
        const u: UserInfo = {
          username: response.data.user.username,
          role: response.data.user.role,
          email: response.data.user.email,
          phone: response.data.user.phone,
          id: response.data.user.id,
        };
        setUser(u);
        if (typeof window !== "undefined") {
          localStorage.setItem("authUser", JSON.stringify(u));
        }
      }
      toast.success("Login successful!");
      setAuthToken(response.data.token);
      router.push("/dashboard");
      console.log("Login successful:", response.data);
    } catch (error) {
      console.error("Login error:", error);
      const data = (error as any)?.response?.data;
      toast.error(data?.message || "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    username: string,
    email: string,
    phone: string,
    password: string,
    password_confirmation: string,
    role: string
  ): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/register`, {
        username,
        email,
        phone,
        password,
        password_confirmation,
        role,
      });
      toast.success("Account created.");
      console.log("Registration successful:", response.data);
      return true;
    } catch (error) {
      console.error("Registration error:", error);
      const data = (error as any)?.response?.data;
      const first = data?.errors ? (Object.values(data.errors).flat() as string[])[0] : null;
      toast.error(first || data?.message || "Registration failed. Please try again.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    Cookies.remove("authToken");
    if (typeof window !== "undefined") {
      localStorage.removeItem("authUser");
    }
    setIsLoading(false);
    toast.success("Logged out successfully.");
    router.push("/auth");
  };

  return (
    <AuthContext.Provider
      value={{ isLoading, login, register, authToken, user, logout }}
    >
      {isLoading ? <Loader /> : children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }

  return context;
};
