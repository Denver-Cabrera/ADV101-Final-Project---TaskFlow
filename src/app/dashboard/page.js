"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";

export default function Dashboard() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
    }
  }, [router]);

  // Define a consistent primary color and background for a cohesive look
  const primaryColor = "blue-600"; // A nice, calming blue
  const secondaryColor = "blue-500";
  const hoverColor = "blue-700";
  const backgroundColor = "gray-50";

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-extrabold text-gray-800 mb-10">
          Dashboard
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Profile Card */}
          <a
            href="/profile"
            className={`bg-white p-8 rounded-xl shadow-xl hover:shadow-2xl transition duration-300 ease-in-out border-t-4 border-${secondaryColor} transform hover:-translate-y-1`}
          >
            <h2 className={`text-2xl font-bold mb-2 text-${primaryColor}`}>
              Profile
            </h2>
            <p className="text-gray-600 text-lg">
              Manage your account settings and preferences.
            </p>
          </a>

          {/* Tasks Card */}
          <a
            href="/tasks"
            className={`bg-white p-8 rounded-xl shadow-xl hover:shadow-2xl transition duration-300 ease-in-out border-t-4 border-${secondaryColor} transform hover:-translate-y-1`}
          >
            <h2 className={`text-2xl font-bold mb-2 text-${primaryColor}`}>
              Tasks
            </h2>
            <p className="text-gray-600 text-lg">
              View, organize, and track your individual tasks.
            </p>
          </a>
        </div>
      </div>
    </div>
  );
}