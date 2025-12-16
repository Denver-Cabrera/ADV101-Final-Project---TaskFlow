"use client";
import { useState } from "react";
import Link from "next/link";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [profilePicture, setProfilePicture] = useState(null);
  const [uploadingPic, setUploadingPic] = useState(false);

  async function handleProfilePictureUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPic(true);
    setError("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.filePath) {
        setProfilePicture(data.filePath);
        setMessage("Profile picture will be added after registration!");
        setTimeout(() => setMessage(""), 3000);
      } else {
        // Don't block registration if upload fails - it's optional
        console.warn("Failed to upload profile picture:", data.error);
        setMessage("Note: Profile picture upload failed, but you can add it later in your profile.");
        setTimeout(() => setMessage(""), 4000);
      }
    } catch (e) {
      console.error("Upload error", e);
      // Don't block registration if upload fails
      setMessage("Note: Profile picture upload failed, but you can add it later in your profile.");
      setTimeout(() => setMessage(""), 4000);
    } finally {
      setUploadingPic(false);
    }
  }

  async function submit() {
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        setMessage("Registration successful! Redirecting to login...");
        setTimeout(() => {
          window.location.href = "/login";
        }, 1200);
      } else {
        // Show server-provided details if available (useful in dev)
        const serverMessage = data.error || `Registration failed${res.status ? ` (${res.status})` : ""}`;
        const details = data.details ? ` — ${data.details}` : "";
        setError(serverMessage + details);
      }
    } catch (e) {
      console.error("Register error", e);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 relative">
      <Link
        href="/"
        className="absolute top-4 left-4 bg-white text-gray-800 px-4 py-2 rounded-lg shadow-md hover:bg-gray-50 transition font-medium"
      >
        ← Back to Homepage
      </Link>

      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6 text-gray-800">Register</h1>
        
        {/* Profile Picture Upload - Optional, can be done after login */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            ℹ️ Profile Picture
          </label>
          <p className="text-xs text-gray-600">
            You can add a profile picture after registering and logging in from your Profile page.
          </p>
        </div>

        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full mb-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={submit}
          disabled={loading}
          aria-busy={loading}
          className={`w-full py-2 rounded-lg font-semibold transition ${loading ? 'bg-blue-300 text-white' : 'bg-blue-500 text-white hover:bg-blue-600'}`}
        >
          {loading ? "Registering..." : "Register"}
        </button>

        {message && <p className="mt-4 text-center text-green-600">{message}</p>}
        {error && <p className="mt-4 text-center text-red-600">{error}</p>}

        <p className="mt-4 text-center text-gray-600">
          Already have an account?{" "}
          <a href="/login" className="text-blue-500 hover:underline">
            Login
          </a>
        </p>
      </div>
    </div>
  );
}
