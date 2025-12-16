"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsLoggedIn(!!token);
  }, []);

  return (
    <main className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#6A82FB] to-[#FC5C7D]">
      
      {/* Decorative Gradient Blobs */}
      <div className="absolute top-[-150px] left-[-150px] w-[350px] h-[350px] bg-white opacity-10 blur-3xl rounded-full"></div>
      <div className="absolute bottom-[-150px] right-[-150px] w-[350px] h-[350px] bg-white opacity-10 blur-3xl rounded-full"></div>

      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center px-8">
        <div className="max-w-7xl w-full grid grid-cols-1 md:grid-cols-2 gap-10 items-center">

          {/* Left Text Content */}
          <div className="text-white">
            <h1 className="text-6xl font-extrabold leading-tight mb-4">
              Organize Work <br /> with Ease
            </h1>

            <p className="text-lg text-white/90 mb-8 max-w-md">
              TaskFlow helps teams collaborate and track tasks efficiently.
              Get started today and streamline your workflow.
            </p>

            <div className="flex gap-4">
              {isLoggedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className="px-8 py-4 bg-white text-purple-600 rounded-full font-bold shadow hover:bg-gray-100 transition"
                  >
                    Go to Dashboard
                  </Link>
                  <Link
                    href="/profile"
                    className="px-8 py-4 bg-white/30 backdrop-blur-md text-white border border-white/40 rounded-full font-bold shadow hover:bg-white/40 transition"
                  >
                    My Profile
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="px-8 py-4 bg-white text-purple-600 rounded-full font-bold shadow hover:bg-gray-100 transition"
                  >
                    Get Started
                  </Link>

                  <Link
                    href="/login"
                    className="px-8 py-4 bg-white/30 backdrop-blur-md text-white border border-white/40 rounded-full font-bold shadow hover:bg-white/40 transition"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right Illustration */}
          <div className="flex justify-center">
            <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md">
              <div className="rounded-xl h-80 flex items-center justify-center overflow-hidden">
                <Image
                  src="/images/project-management.svg"
                  alt="Project management illustration"
                  width={400}
                  height={320}
                  priority
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">Key Features</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <FeatureCard icon="✅" title="Task Tracking" desc="Assign tasks, set due dates, and track progress in real time." />
            <FeatureCard icon="💬" title="Collaboration" desc="Comment on tasks and share files with your team members." />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-purple-600 to-rose-500 py-16 text-center text-white">
        <h2 className="text-4xl font-bold mb-4">Ready to boost your productivity?</h2>
        <p className="text-lg mb-8 text-purple-100">Join thousands of teams using TaskFlow.</p>

        <Link
          href="/register"
          className="px-8 py-4 bg-white text-purple-600 rounded-full font-bold shadow hover:bg-gray-100 transition"
        >
          Start Free Today
        </Link>
      </section>
    </main>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="bg-gray-50 p-8 rounded-xl border border-gray-200 hover:shadow-lg transition">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-bold mb-2 text-gray-900">{title}</h3>
      <p className="text-gray-600">{desc}</p>
    </div>
  );
}
