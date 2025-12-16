"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/NotificationBell";

export default function Header() {
  const [token, setToken] = useState(null);

  useEffect(() => {
    setToken(typeof window !== "undefined" ? localStorage.getItem("token") : null);
  }, []);

  async function logout() {
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
      }

      window.location.href = "/login";
    } catch (e) {
      console.error("Logout failed", e);
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }
    }
  }

  return (
    <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        
        {/* Logo */}
        <Link href="/" className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-purple-600 to-rose-500 bg-clip-text text-transparent">
          TaskFlow
        </Link>

        {/* Auth Buttons */}
        <div className="flex items-center gap-6">
          {token && (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-semibold text-gray-700 hover:text-purple-600 transition"
              >
                Dashboard
              </Link>

              <Link
                href="/tasks"
                className="text-sm font-semibold text-gray-700 hover:text-purple-600 transition"
              >
                Tasks
              </Link>
              <Link
                href="/profile"
                className="text-sm font-semibold text-gray-700 hover:text-purple-600 transition"
              >
                Profile
              </Link>
              <NotificationBell />
            </>
          )}
          {!token ? (
            <>
              <Link
                href="/login"
                className="px-5 py-2 rounded-full text-sm font-semibold bg-purple-600 text-white shadow hover:bg-purple-700 transition"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="px-5 py-2 rounded-full text-sm font-semibold border border-purple-300 text-purple-600 hover:bg-purple-50 transition"
              >
                Register
              </Link>
            </>
          ) : (
            <button
              onClick={logout}
              className="px-5 py-2 rounded-full text-sm font-semibold border border-red-400 text-red-500 hover:bg-red-50 transition"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
