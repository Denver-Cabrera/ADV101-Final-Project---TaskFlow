"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // projects removed from app
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  function getCurrentUserId() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.id;
    } catch (e) {
      console.error("Error decoding token:", e);
      return null;
    }
  }

  // --- Auth Check & Load Profile Data ---
  useEffect(() => {
    setError(""); // Clear any previous errors on page load
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    // Fetch user info from token
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setNewName(payload.name);
    } catch (e) {
      console.error("Error parsing token");
      router.push("/login");
      return;
    }

    // Load all data in parallel
    Promise.all([
      fetch("/api/user", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("User fetch failed")).catch(() => ({})),
      fetch("/api/tasks", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("Tasks fetch failed")).catch(() => []),
      fetch("/api/user/files", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("Files fetch failed")).catch(() => []),
    ]).then(([userData, tasksData, filesData]) => {
      setUser(userData || {});
      setTasks(tasksData || []);
      setFiles(filesData || []);
      setLoading(false);
    }).catch(error => {
      console.error("Error loading profile data:", error);
      setLoading(false);
    });
  }, [router]);

  // --- Update Name ---
  async function updateName() {
    setError(""); // Clear any previous errors
    if (!newName.trim() || newName === user.name) {
      setEditingName(false);
      return;
    }

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newName }),
      });

      if (res.ok) {
        setUser(prev => ({ ...prev, name: newName }));
        setMessage("Profile updated successfully!");
        setError(""); // Clear any errors on success
        setEditingName(false);
        setTimeout(() => setMessage(""), 3000);
      } else {
        setError("Failed to update profile");
      }
    } catch (e) {
      console.error("Error updating profile:", e);
      setError("Error updating profile");
    }
  }

  // --- Upload Profile Picture ---
  async function handleProfilePictureUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPicture(true);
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
        // Update user profile with the picture
        const updateRes = await fetch("/api/user/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ profile_picture: data.filePath }),
        });

        if (updateRes.ok) {
          setUser(prev => ({ ...prev, profile_picture: data.filePath }));
          setMessage("Profile picture updated successfully!");
          setFileInputKey(prev => prev + 1); // Reset file input
          setTimeout(() => setMessage(""), 3000);
        } else {
          const updateError = await updateRes.json();
          setError("Failed to save profile picture: " + (updateError.error || updateRes.status));
        }
      } else {
        setError("Upload failed: " + (data.error || "Unknown error"));
        console.error("Upload response:", data);
      }
    } catch (e) {
      console.error("Upload error:", e);
      setError("Failed to upload profile picture: " + e.message);
    } finally {
      setUploadingPicture(false);
    }
  }

  // --- Remove Profile Picture ---
  async function handleRemoveProfilePicture() {
    if (!confirm("Remove your profile picture? You'll go back to showing your initial.")) {
      return;
    }

    setUploadingPicture(true);
    setError("");

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ profile_picture: null }),
      });

      if (res.ok) {
        setUser(prev => ({ ...prev, profile_picture: null }));
        setMessage("Profile picture removed!");
        setTimeout(() => setMessage(""), 3000);
      } else {
        setError("Failed to remove profile picture");
      }
    } catch (e) {
      console.error("Error removing profile picture:", e);
      setError("Failed to remove profile picture");
    } finally {
      setUploadingPicture(false);
    }
  }

  // --- Delete Account ---
  async function handleDeleteAccount() {
    const confirm1 = confirm("Are you sure you want to delete your account? This action cannot be undone.");
    if (!confirm1) return;

    const confirm2 = confirm("This will permanently delete all your tasks, comments, and uploaded files. Are you absolutely sure?");
    if (!confirm2) return;

    const confirm3 = prompt("Please type 'DELETE' to confirm account deletion:");
    if (confirm3 !== "DELETE") {
      alert("Account deletion cancelled.");
      return;
    }

    setError("");
    setMessage("Deleting account...");

    try {
      const res = await fetch("/api/user/delete", {
        method: "DELETE",
        credentials: "include",
      });

      if (res.ok) {
        // Clear local storage and redirect to homepage
        localStorage.removeItem("token");
        alert("Your account has been successfully deleted.");
        router.push("/");
      } else {
        const errorData = await res.json();
        setError(errorData.error || "Failed to delete account");
        setMessage("");
      }
    } catch (e) {
      console.error("Error deleting account:", e);
      setError("Failed to delete account: " + e.message);
      setMessage("");
    }
  }

  if (loading) return <div className="p-12 text-center text-gray-800">Loading profile...</div>;

  const myTasks = tasks.filter(t => t.assigned_to === user?.id).length;
  const totalTasks = tasks.length;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-6xl mx-auto px-4 mt-12 py-6 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              {/* This container has relative positioning to anchor the button */}
              <div className="flex items-start gap-4 mb-6 relative">
                
                {/* 🎨 Profile Picture Area (w-24 h-24 = 96px x 96px) */}
                <div className="relative">
                  {user?.profile_picture ? (
                    <div className="relative group">
                      <img
                        src={user.profile_picture}
                        alt="Profile"
                        className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md cursor-pointer"
                      />
                      <div
                        onClick={() => document.getElementById('profile-pic-input').click()}
                        className="absolute inset-0 w-24 h-24 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <span className="text-white text-xs font-semibold">Change</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => document.getElementById('profile-pic-input').click()}
                      className="relative group cursor-pointer"
                    >
                      <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center group-hover:opacity-80 transition">
                        <span className="text-4xl font-bold text-white">
                          {user?.name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="absolute inset-0 w-24 h-24 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                        <span className="text-white text-xs font-semibold">Upload</span>
                      </div>
                    </div>
                  )}
                  <input
                    id="profile-pic-input"
                    key={fileInputKey}
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePictureUpload}
                    disabled={uploadingPicture}
                    className="hidden"
                  />
                  
                  {/* --- FINAL CORRECTED REMOVE BUTTON POSITIONING --- */}
                  {user?.profile_picture && (
                    <button
                      onClick={handleRemoveProfilePicture}
                      disabled={uploadingPicture}
                      // top-[96px] (image height) places it directly below the image.
                      // left-[-10px] provides the necessary visual offset.
                      className="absolute left-[17px] top-[105px] text-xs bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600 disabled:opacity-50 z-10"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {uploadingPicture && (
                    // Adjusted position for uploading message
                    <div className="absolute left-0 top-[130px] mt-1 text-sm text-gray-600">Uploading...</div>
                )}


                <div className="pt-2"> 
                  {/* Name editing block remains the same */}
                  {editingName ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newName || ""}
                        onChange={(e) => {
                          setNewName(e.target.value);
                          setError(""); // Clear any previous errors when typing
                        }}
                        className="px-3 py-2 border border-blue-400 rounded-lg text-gray-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                      />
                      <button
                        onClick={updateName}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingName(false);
                          setNewName(user?.name);
                        }}
                        className="bg-gray-400 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-500 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div>
                      <h1 className="text-4xl font-bold text-gray-900">{user?.name}</h1>
                      <button
                        onClick={() => {
                          setEditingName(true);
                          setError(""); // Clear any previous errors when starting to edit
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-1"
                      >
                        Edit Name
                      </button>
                    </div>
                  )}

                  <div className="mt-4 space-y-1"> {/* Adjusted spacing */}
                    <p className="text-gray-700">
                      <span className="font-semibold">Email:</span> {user?.email}
                    </p>
                    <p className="text-gray-700">
                      <span className="font-semibold">User ID:</span> {user?.id}
                    </p>
                  </div>
                </div>
              </div>

              {/* Delete Account Button */}
              <div className="flex justify-end">
                <button
                  onClick={handleDeleteAccount}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition duration-150 text-sm"
                >
                  Delete Account
                </button>
              </div>
            </div>
          </div>

          {message && <p className="mt-4 text-green-600 font-medium">{message}</p>}
          {error && <p className="mt-4 text-red-600 font-medium">{error}</p>}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-600 bg-gradient-to-r from-white to-purple-50">
            <p className="text-gray-600 text-sm font-medium mb-2">Tasks Assigned to Me</p>
            <p className="text-4xl font-bold text-purple-600">{myTasks}</p>
          </div>
          <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-teal-600 bg-gradient-to-r from-white to-teal-50">
            <p className="text-gray-600 text-sm font-medium mb-2">Uploaded Files</p>
            <p className="text-4xl font-bold text-teal-600">{files.length}</p>
          </div>
        </div>



        {/* Assigned Tasks Section */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Tasks Assigned to Me ({myTasks})</h2>
          {myTasks === 0 ? (
            <p className="text-gray-600">No tasks assigned to you yet.</p>
          ) : (
            <div className="space-y-3">
              {tasks.filter(t => t.assigned_to === user?.id).map((t) => (
                <div key={t.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-purple-400 transition">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900">{t.title}</h3>
                      <p className="text-sm text-gray-700 mt-1">{t.description || "No description"}</p>
                      <div className="flex gap-4 mt-2 text-xs text-gray-600">
                        <span>Status: <span className="font-semibold text-green-600 capitalize">{t.status}</span></span>
                        <span>Due: <span className="font-semibold">{t.due_date ? new Date(t.due_date).toLocaleDateString() : 'N/A'}</span></span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Uploaded Files Section */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">My Files ({files.length})</h2>
          {files.length === 0 ? (
            <p className="text-gray-600">You haven't uploaded any files yet.</p>
          ) : (
            <div className="space-y-3">
              {files.map((f) => {
                const fp = typeof f === 'string' ? f : (f.file_path || f.filePath || '');
                const filename = fp ? fp.split('/').pop() : '';
                const currentUserId = getCurrentUserId();
                return (
                  <div key={f.id || fp} className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-teal-400 transition">
                    <div className="flex items-center justify-between">
                      <a
                        href={fp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-2"
                      >
                        📎 {filename}
                      </a>
                      {currentUserId && (f.user_id === currentUserId || f.userId === currentUserId) && f.id && (
                        <button
                          onClick={async () => {
                            if (!confirm('Remove this file?')) return;
                            try {
                              const res = await fetch(`/api/files/${f.id}`, { method: 'DELETE', credentials: 'include' });
                              if (res.ok) {
                                setFiles(prev => prev.filter(x => x.id !== f.id));
                              } else {
                                const body = await res.json().catch(() => ({}));
                                console.error('Failed to delete file', body);
                                alert('Failed to remove file');
                              }
                            } catch (e) {
                              console.error('Error deleting file', e);
                              alert('Error removing file');
                            }
                          }}
                          className="text-xs text-red-600 hover:text-red-800 ml-4"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Uploaded: {new Date(f.created_at).toLocaleDateString()}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}