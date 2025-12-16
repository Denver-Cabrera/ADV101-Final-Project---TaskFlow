"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";

export default function Tasks() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [tasksGiven, setTasksGiven] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [users, setUsers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [expandedComments, setExpandedComments] = useState(null);
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState({});
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editCommentContent, setEditCommentContent] = useState("");
  const [taskAttachments, setTaskAttachments] = useState({});
  const [uploadingAttachment, setUploadingAttachment] = useState(null);
  const [tags, setTags] = useState([]);
  const [taskTags, setTaskTags] = useState({});
  const [newTagInput, setNewTagInput] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    (async function loadData() {
      try {
        const [tasksData, tasksGivenData, usersData] = await Promise.all([
          fetch("/api/tasks", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("Tasks fetch failed")).catch(() => []),
          fetch("/api/tasks/given", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("Tasks given fetch failed")).catch(() => []),
          fetch("/api/users", { credentials: "include" }).then(r => r.ok ? r.json() : Promise.reject("Users fetch failed")).catch(() => []),
        ]);

        setTasks(tasksData || []);
        setTasksGiven(tasksGivenData || []);
        setUsers(usersData || []);

        // Fetch attachments and tags for all tasks sequentially to avoid flooding
        const allTasks = [...(tasksData || []), ...(tasksGivenData || [])];
        for (const t of allTasks) {
          try {
            const res = await fetch(`/api/tasks/${t.id}/files`, { credentials: "include" });
            if (res.ok) {
              const files = await res.json();
              const normalized = (files || []).map(f => ({ id: f.id, filePath: f.file_path, user_id: f.user_id }));
              setTaskAttachments(prev => ({ ...prev, [t.id]: normalized }));
            }
          } catch (e) {
            console.error("Error fetching attachments for task", t.id, e);
          }

          try {
            const r2 = await fetch(`/api/tasks/${t.id}/tags`, { credentials: "include" });
            if (r2.ok) {
              const tagsFor = await r2.json();
              setTaskTags(prev => ({ ...prev, [t.id]: tagsFor }));
            }
          } catch (e) {
            console.error("Error fetching tags for task", t.id, e);
          }
        }

        // load global tags
        try {
          const tg = await fetch("/api/tags", { credentials: "include" });
          if (tg.ok) setTags(await tg.json());
        } catch (e) {
          console.error("Error fetching global tags", e);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  async function createTask() {
    if (!title.trim()) return;
    if (!assignedTo) {
      alert("Please assign a user to the task.");
      return;
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          assigned_to: assignedTo ? parseInt(assignedTo) : getCurrentUserId(),
          title,
          description,
          due_date: dueDate || new Date().toISOString().split("T")[0],
        }),
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Failed to create task:", res.status, errorText);
        alert(`Failed to create task: ${errorText}`);
        return;
      }

      setTitle("");
      setDescription("");
      setDueDate("");
      setAssignedTo("");

      try {
        const updatedRes = await fetch("/api/tasks", { credentials: "include" });
        if (updatedRes.ok) {
          const updated = await updatedRes.json();
          setTasks(updated);
        } else {
          console.error("Failed to fetch updated tasks after creation");
          // Optionally, refetch all data or show error
          await fetchTasks(); // Use the existing fetchTasks function
        }
      } catch (e) {
        console.error("Error fetching tasks after creation:", e);
        await fetchTasks();
      }

      try {
        const updatedGivenRes = await fetch("/api/tasks/given", { credentials: "include" });
        if (updatedGivenRes.ok) {
          const updatedGiven = await updatedGivenRes.json();
          setTasksGiven(updatedGiven);
        } else {
          console.error("Failed to fetch updated tasks given after creation");
        }
      } catch (e) {
        console.error("Error fetching tasks given after creation:", e);
      }
    } catch (e) {
      console.error("Error creating task:", e);
    }
  }

  async function deleteTask(id) {
    try {
      console.debug("deleteTask id:", id, "type:", typeof id);
      const idNum = parseInt(id, 10);
      console.debug("deleteTask idNum after parseInt:", idNum, "isNaN:", Number.isNaN(idNum));
      if (Number.isNaN(idNum)) {
        console.error("deleteTask invalid id:", id);
        alert("Invalid task id");
        return;
      }

      const url = `/api/tasks/${idNum}`;
      console.debug("deleteTask calling URL:", url);
      const res = await fetch(url, {
        method: "DELETE",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        }
      });
      if (res.ok) {
        await fetchTasks();
        // Also update tasksGiven
        try {
          const givenRes = await fetch("/api/tasks/given", { credentials: "include" });
          if (givenRes.ok) {
            const updatedGiven = await givenRes.json();
            setTasksGiven(updatedGiven);
          }
        } catch (e) {
          console.error("Error fetching tasks given after delete:", e);
        }
      } else {
        const text = await res.text().catch(() => null);
        console.error("Failed to delete task", res.status, text);
        alert(`Failed to delete task: ${res.status} ${text || ''}`);
      }
    } catch (e) {
      console.error("Error deleting task:", e);
      alert(`Error deleting task: ${e?.message || String(e)}`);
    }
  }

  function startEdit(task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
    setEditDueDate(task.due_date || "");
  }

  async function saveEdit(id) {
    if (!editTitle.trim()) return;

    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          due_date: editDueDate,
          status: "pending",
        }),
      });

      if (res.ok) {
        setEditingId(null);
        await fetchTasks();
        // Also update tasksGiven
        try {
          const givenRes = await fetch("/api/tasks/given", { credentials: "include" });
          if (givenRes.ok) {
            const updatedGiven = await givenRes.json();
            setTasksGiven(updatedGiven);
          }
        } catch (e) {
          console.error("Error fetching tasks given after edit:", e);
        }
      } else {
        console.error("Failed to update task", res.status);
      }
    } catch (e) {
      console.error("Error updating task:", e);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
    setEditDueDate("");
  }

  async function fetchTasks() {
    try {
      const r = await fetch("/api/tasks", { credentials: "include" });
      if (r.ok) {
        const updated = await r.json();
        setTasks(updated || []);
      }
    } catch (e) {
      console.error("Error fetching tasks:", e);
    }
  }

  async function fetchComments(taskId) {
    try {
      const res = await fetch(`/api/comments?task_id=${taskId}`, {
        credentials: "include"
      });
      if (res.ok) {
        const commentsList = await res.json();
        console.log("Fetched comments:", commentsList);
        setComments(prev => ({
          ...prev,
          [taskId]: commentsList
        }));
      }
    } catch (e) {
      console.error("Error fetching comments:", e);
    }
  }

  function toggleComments(taskId) {
    if (expandedComments === taskId) {
      setExpandedComments(null);
    } else {
      setExpandedComments(taskId);
      if (!comments[taskId]) {
        fetchComments(taskId);
      }
    }
  }

  async function createComment(taskId) {
    const content = newComment[taskId]?.trim();
    if (!content) return;

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ task_id: taskId, content }),
      });

      if (res.ok) {
        await fetchComments(taskId);
        setNewComment(prev => ({
          ...prev,
          [taskId]: ""
        }));
      }
    } catch (e) {
      console.error("Error creating comment:", e);
    }
  }

  async function deleteComment(commentId, taskId) {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (res.ok) {
        await fetchComments(taskId);
      }
    } catch (e) {
      console.error("Error deleting comment:", e);
    }
  }

  function startEditComment(comment) {
    setEditingCommentId(comment.id);
    setEditCommentContent(comment.content);
  }

  async function saveEditComment(commentId, taskId) {
    if (!editCommentContent.trim()) return;

    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ content: editCommentContent }),
      });

      if (res.ok) {
        setEditingCommentId(null);
        setEditCommentContent("");
        await fetchComments(taskId);
      }
    } catch (e) {
      console.error("Error updating comment:", e);
    }
  }

  function cancelEditComment() {
    setEditingCommentId(null);
    setEditCommentContent("");
  }

  async function uploadTaskAttachment(taskId, file) {
    if (!file) return;

    setUploadingAttachment(taskId);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("task_id", taskId);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.filePath) {
        const newFile = { id: data.id, filePath: data.filePath, user_id: data.userId };
        setTaskAttachments(prev => ({
          ...prev,
          [taskId]: [...(prev[taskId] || []), newFile]
        }));
      } else {
        console.error("Failed to upload attachment");
      }
    } catch (e) {
      console.error("Error uploading attachment:", e);
    } finally {
      setUploadingAttachment(null);
    }
  }

  async function addTagToTask(taskId, name) {
    if (!name || !name.trim()) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: name.trim() })
      });
      if (res.ok) {
        const updated = await res.json();
        setTaskTags(prev => ({ ...prev, [taskId]: updated }));
        setNewTagInput(prev => ({ ...prev, [taskId]: '' }));
        // refresh global tags
        try { const tg = await fetch('/api/tags', { credentials: 'include' }); if (tg.ok) setTags(await tg.json()); } catch(e){}
      } else {
        console.error('Failed to add tag', await res.text());
      }
    } catch (e) {
      console.error('Error adding tag', e);
    }
  }

  async function removeTagFromTask(taskId, tagId) {
    try {
      const res = await fetch(`/api/tasks/${taskId}/tags?tag_id=${tagId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        const updated = await res.json();
        setTaskTags(prev => ({ ...prev, [taskId]: updated }));
      } else {
        console.error('Failed to remove tag', await res.text());
      }
    } catch (e) {
      console.error('Error removing tag', e);
    }
  }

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

  async function turnInTask(taskId) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "turned_in" }),
      });
      if (res.ok) {
        await fetchTasks();
        // Also update tasksGiven
        try {
          const givenRes = await fetch("/api/tasks/given", { credentials: "include" });
          if (givenRes.ok) {
            const updatedGiven = await givenRes.json();
            setTasksGiven(updatedGiven);
          }
        } catch (e) {
          console.error("Error fetching tasks given after turn in:", e);
        }
      } else {
        console.error("Failed to turn in task", res.status);
      }
    } catch (e) {
      console.error("Error turning in task:", e);
    }
  }

  const getAssignedUserName = (id) => {
    const user = users.find(u => u.id === id);
    return user ? user.name : 'Unassigned';
  };

  const currentUserId = getCurrentUserId();
  console.log("Current user ID:", currentUserId, "Type:", typeof currentUserId);
  const assignedTasks = tasks.filter(t => t.assigned_to === currentUserId);
  const filteredTasksGiven = tasksGiven.filter(t => t.assigned_to !== currentUserId);

  if (loading) return <div className="p-12 text-center text-gray-800">Loading tasks...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        {/* Main Heading: Very Dark Text (text-gray-900) */}
        <h1 className="text-4xl font-extrabold text-gray-900 mb-10">
          Task List
        </h1>

        {/* --- Create New Task Form --- */}
        <div className="bg-white p-8 rounded-xl shadow-lg mb-10 border-l-4 border-teal-600">
          {/* Form Heading: Darker Text (text-gray-800) */}
          <h2 className="text-2xl font-bold mb-4 text-gray-800">
            Create New Task
          </h2>
          <input
            type="text"
            placeholder="Task Title (Required)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full mb-4 px-4 py-3 border border-gray-400 rounded-lg focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition duration-150 text-gray-900"
          />
          <textarea
            placeholder="Description (Optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full mb-6 px-4 py-3 border border-gray-400 rounded-lg focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition duration-150 text-gray-900"
            rows="3"
          ></textarea>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full mb-6 px-4 py-3 border border-gray-400 rounded-lg focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition duration-150 text-gray-900"
          />
          <select
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            className="w-full mb-6 px-4 py-3 border border-gray-400 rounded-lg focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition duration-150 appearance-none bg-white text-gray-900"
          >
            <option value="" className="text-gray-500">Assign to User (Required)</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
          <button
            onClick={createTask}
            disabled={!title.trim()}
            className="w-full md:w-auto bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-800 transition duration-150 ease-in-out disabled:opacity-50"
          >
            Create Task
          </button>
        </div>

        <h2 className="text-3xl font-bold text-gray-900 mb-6">Tasks ({assignedTasks.length})</h2>

        {assignedTasks.length === 0 ? (
          <div className="text-center p-10 bg-white rounded-xl shadow-lg text-gray-600 border border-dashed border-gray-300">
            No tasks have been assigned to you yet.
          </div>
        ) : (
          <div className="space-y-4">
            {assignedTasks.map((t) => (
              <div key={t.id} className="relative bg-white p-6 rounded-xl shadow-md border-l-4 border-green-500 hover:shadow-lg transition duration-300">
                {editingId === t.id ? (
                  <div>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                    />
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                      rows="2"
                    ></textarea>
                    <input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(t.id)}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
                      >
                        Save
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-500 transition"
                      >
                        Cancel
                      </button>
                    </div>
                    {/* Tags Section */}
                    <div className="mt-3 mb-3 flex items-center gap-2 flex-wrap">
                      {(taskTags[t.id] || []).map(tag => (
                        <span key={tag.id} className="bg-gray-100 text-sm px-2 py-1 rounded-full flex items-center gap-2">
                          <span>{tag.name}</span>
                          <button onClick={() => { if (!confirm('Remove tag?')) return; removeTagFromTask(t.id, tag.id); }} className="text-xs text-red-600">×</button>
                        </span>
                      ))}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Add tag (name)"
                          value={newTagInput[t.id] || ''}
                          onChange={(e) => setNewTagInput(prev => ({ ...prev, [t.id]: e.target.value }))}
                          className="px-2 py-1 border rounded text-sm"
                        />
                        <button onClick={() => addTagToTask(t.id, newTagInput[t.id] || '')} className="text-sm bg-blue-600 text-white px-3 py-1 rounded">Add</button>
                      </div>
                    </div>
                    {/* Tags Section */}
                    <div className="mt-3 mb-3 flex items-center gap-2 flex-wrap">
                      {(taskTags[t.id] || []).map(tag => (
                        <span key={tag.id} className="bg-gray-100 text-sm px-2 py-1 rounded-full flex items-center gap-2">
                          <span>{tag.name}</span>
                          <button onClick={() => { if (!confirm('Remove tag?')) return; removeTagFromTask(t.id, tag.id); }} className="text-xs text-red-600">×</button>
                        </span>
                      ))}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Add tag (name)"
                          value={newTagInput[t.id] || ''}
                          onChange={(e) => setNewTagInput(prev => ({ ...prev, [t.id]: e.target.value }))}
                          className="px-2 py-1 border rounded text-sm"
                        />
                        <button onClick={() => addTagToTask(t.id, newTagInput[t.id] || '')} className="text-sm bg-blue-600 text-white px-3 py-1 rounded">Add</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    {t.status === "turned_in" && (
                      <div className="absolute top-4 right-4 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                        Turned in
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-1 text-gray-800 break-all whitespace-normal">{t.title}</h3>
                        <p className="text-gray-700 mb-3 break-all whitespace-normal">{t.description || "No description provided."}</p>
                        <div className="flex items-center space-x-4 flex-wrap">
                          <p className="text-sm text-gray-700">
                            Status: <span className="font-semibold text-green-600 capitalize">{t.status || "Pending"}</span>
                          </p>
                          <p className="text-sm text-gray-700">
                            Due: <span className="font-semibold">{t.due_date ? new Date(t.due_date).toLocaleDateString() : 'N/A'}</span>
                          </p>
                          <p className="text-sm text-gray-700">
                            Assigned: <span className="font-semibold text-purple-700">{getAssignedUserName(t.assigned_to)}</span>
                          </p>
                        </div>
                        {getCurrentUserId() === t.assigned_to && t.status !== "turned_in" && (
                          <button
                            onClick={() => turnInTask(t.id)}
                            className="mt-3 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
                          >
                            Turn in
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() => startEdit(t)}
                          className="text-blue-600 hover:text-blue-800 transition duration-150 text-sm font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="text-red-600 hover:text-red-800 transition duration-150 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* Comments Section */}
                    <button
                      onClick={() => toggleComments(t.id)}
                      className="text-sm text-purple-600 hover:text-purple-800 font-medium mt-4 pt-4 border-t border-gray-200"
                    >
                      {expandedComments === t.id ? "Hide Comments" : "Show Comments"} ({comments[t.id]?.length || 0})
                    </button>

                    {expandedComments === t.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <h4 className="font-bold text-gray-800 mb-3">Comments</h4>

                        <div className="mb-4 space-y-3 max-h-64 overflow-y-auto">
                          {comments[t.id] && comments[t.id].length > 0 ? (
                            <>
                              {comments[t.id].map((c) => {
                                const canEdit = currentUserId && String(currentUserId) === String(c.user_id);
                                console.log(`Comment ${c.id}: user_id=${c.user_id}, currentUserId=${currentUserId}, canEdit=${canEdit}`);
                                return (
                                <div key={c.id} className="bg-gray-100 p-3 rounded-lg">
                                  {editingCommentId === c.id ? (
                                    <div>
                                      <p className="text-sm font-medium text-gray-800">{c.user_name}</p>
                                      <p className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</p>
                                      <textarea
                                        value={editCommentContent}
                                        onChange={(e) => setEditCommentContent(e.target.value)}
                                        className="w-full mt-2 px-2 py-1 border border-gray-300 rounded text-sm text-gray-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                        rows="2"
                                      ></textarea>
                                      <div className="flex gap-2 mt-2">
                                        <button
                                          onClick={() => saveEditComment(c.id, t.id)}
                                          className="bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700 transition"
                                        >
                                          Save
                                        </button>
                                        <button
                                          onClick={cancelEditComment}
                                          className="bg-gray-400 text-white px-3 py-1 rounded text-xs font-medium hover:bg-gray-500 transition"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex justify-between items-start">
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-800">{c.user_name}</p>
                                        <p className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</p>
                                        <p className="text-gray-700 text-sm mt-2">{c.content}</p>
                                      </div>
                                      {canEdit && (
                                        <div className="flex gap-1 ml-2">
                                          <button
                                            onClick={() => startEditComment(c)}
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            onClick={() => deleteComment(c.id, t.id)}
                                            className="text-xs text-red-600 hover:text-red-800"
                                          >
                                            Delete
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                                );
                              })}
                            </>
                          ) : (
                            <p className="text-sm text-gray-500">No comments yet.</p>
                          )}
                        </div>

                        {/* Add Comment */}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={newComment[t.id] || ""}
                            onChange={(e) => setNewComment(prev => ({
                              ...prev,
                              [t.id]: e.target.value
                            }))}
                            onKeyPress={(e) => {
                              if (e.key === "Enter") {
                                createComment(t.id);
                              }
                            }}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                          />
                          <button
                            onClick={() => createComment(t.id)}
                            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition"
                          >
                            Post
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Attachments Section */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <h4 className="font-bold text-gray-800 mb-3">Attachments</h4>

                      {/* Attachments List */}
                      {taskAttachments[t.id] && taskAttachments[t.id].length > 0 && (
                        <div className="mb-3 space-y-2">
                          {taskAttachments[t.id].map((file) => {
                            const fp = typeof file === 'string' ? file : (file.filePath || file.file_path || '');
                            const filename = fp ? fp.split('/').pop() : '';
                            return (
                              <div key={file.id || fp} className="flex items-center space-x-2">
                                <a
                                  href={fp}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 text-sm block"
                                >
                                  📎 {filename}
                                </a>
                                {currentUserId && (file.user_id === currentUserId || file.userId === currentUserId) && file.id && (
                                  <button
                                    onClick={async () => {
                                      if (!confirm('Remove this attachment?')) return;
                                      try {
                                        const delRes = await fetch(`/api/files/${file.id}`, { method: 'DELETE', credentials: 'include' });
                                        const result = await delRes.json().catch(() => ({}));
                                        if (delRes.ok) {
                                          setTaskAttachments(prev => ({
                                            ...prev,
                                            [t.id]: (prev[t.id] || []).filter(f => f.id !== file.id)
                                          }));
                                        } else {
                                          console.error('Failed to delete file', result);
                                          alert('Failed to remove attachment');
                                        }
                                      } catch (e) {
                                        console.error('Error deleting file', e);
                                        alert('Error removing attachment');
                                      }
                                    }}
                                    className="text-xs text-red-600 hover:text-red-800"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Upload Attachment */}
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          onChange={(e) => {
                            if (e.target.files[0]) {
                              uploadTaskAttachment(t.id, e.target.files[0]);
                            }
                          }}
                          disabled={uploadingAttachment === t.id}
                          className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 cursor-pointer"
                        />
                        {uploadingAttachment === t.id && (
                          <span className="text-xs text-gray-600">Uploading...</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* --- Tasks Given Section --- */}
        <div className="flex justify-between items-center mb-6 mt-12">
          <h2 className="text-3xl font-bold text-gray-900">Tasks Given ({filteredTasksGiven.length})</h2>
          <button
            onClick={async () => {
              try {
                const res = await fetch("/api/tasks/given", { credentials: "include" });
                if (res.ok) {
                  const data = await res.json();
                  setTasksGiven(data);
                }
              } catch (e) {
                console.error("Error refreshing tasks given:", e);
              }
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            Refresh
          </button>
        </div>

        {filteredTasksGiven.length === 0 ? (
          <div className="text-center p-10 bg-white rounded-xl shadow-lg text-gray-600 border border-dashed border-gray-300">
            You haven't assigned any tasks to others yet.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTasksGiven.map((t) => (
              <div key={t.id} className="relative bg-white p-6 rounded-xl shadow-md border-l-4 border-blue-500 hover:shadow-lg transition duration-300">
                {editingId === t.id ? (
                  <div>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                    />
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                      rows="2"
                    ></textarea>
                    <input
                      type="date"
                      value={editDueDate}
                      onChange={(e) => setEditDueDate(e.target.value)}
                      className="w-full mb-3 px-3 py-2 border border-blue-400 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-gray-900"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => saveEdit(t.id)}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition"
                      >
                        Save
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-500 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {t.status === "turned_in" && (
                      <div className="absolute top-4 right-4 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-semibold">
                        Turned in
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-1 text-gray-800 break-all whitespace-normal">{t.title}</h3>
                        <p className="text-gray-700 mb-3 break-all whitespace-normal">{t.description || "No description provided."}</p>
                        <div className="flex items-center space-x-4 flex-wrap">
                          <p className="text-sm text-gray-700">
                            Status: <span className="font-semibold text-green-600 capitalize">{t.status || "Pending"}</span>
                          </p>
                          <p className="text-sm text-gray-700">
                            Due: <span className="font-semibold">{t.due_date ? new Date(t.due_date).toLocaleDateString() : 'N/A'}</span>
                          </p>
                          <p className="text-sm text-gray-700">
                            Assigned to: <span className="font-semibold text-purple-700">{getAssignedUserName(t.assigned_to)}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() => startEdit(t)}
                          className="text-blue-600 hover:text-blue-800 transition duration-150 text-sm font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="text-red-600 hover:text-red-800 transition duration-150 text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {/* Comments Section */}
                    <button
                      onClick={() => toggleComments(t.id)}
                      className="text-sm text-purple-600 hover:text-purple-800 font-medium mt-4 pt-4 border-t border-gray-200"
                    >
                      {expandedComments === t.id ? "Hide Comments" : "Show Comments"} ({comments[t.id]?.length || 0})
                    </button>

                    {expandedComments === t.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <h4 className="font-bold text-gray-800 mb-3">Comments</h4>

                        <div className="mb-4 space-y-3 max-h-64 overflow-y-auto">
                          {comments[t.id] && comments[t.id].length > 0 ? (
                            ( <> {comments[t.id].map((c) => {
                              const canEdit = currentUserId && String(currentUserId) === String(c.user_id);
                              return (
                              <div key={c.id} className="bg-gray-100 p-3 rounded-lg">
                                {editingCommentId === c.id ? (
                                  <div>
                                    <p className="text-sm font-medium text-gray-800">{c.user_name}</p>
                                    <p className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</p>
                                    <textarea
                                      value={editCommentContent}
                                      onChange={(e) => setEditCommentContent(e.target.value)}
                                      className="w-full mt-2 px-2 py-1 border border-gray-300 rounded text-sm text-gray-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                      rows="2"
                                    ></textarea>
                                    <div className="flex gap-2 mt-2">
                                      <button
                                        onClick={() => saveEditComment(c.id, t.id)}
                                        className="bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700 transition"
                                      >
                                        Save
                                      </button>
                                      <button
                                        onClick={cancelEditComment}
                                        className="bg-gray-400 text-white px-3 py-1 rounded text-xs font-medium hover:bg-gray-500 transition"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                      <p className="text-sm font-medium text-gray-800">{c.user_name}</p>
                                      <p className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</p>
                                      <p className="text-gray-700 text-sm mt-2">{c.content}</p>
                                    </div>
                                    {canEdit && (
                                      <div className="flex gap-1 ml-2">
                                        <button
                                          onClick={() => startEditComment(c)}
                                          className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          onClick={() => deleteComment(c.id, t.id)}
                                          className="text-xs text-red-600 hover:text-red-800"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                            })} </> )
                          ) : (
                            <p className="text-sm text-gray-500">No comments yet.</p>
                          )}
                        </div>

                        {/* Add Comment */}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Add a comment..."
                            value={newComment[t.id] || ""}
                            onChange={(e) => setNewComment(prev => ({
                              ...prev,
                              [t.id]: e.target.value
                            }))}
                            onKeyPress={(e) => {
                              if (e.key === "Enter") {
                                createComment(t.id);
                              }
                            }}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:border-purple-600 focus:ring-1 focus:ring-purple-600"
                          />
                          <button
                            onClick={() => createComment(t.id)}
                            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-purple-700 transition"
                          >
                            Post
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Attachments Section */}
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <h4 className="font-bold text-gray-800 mb-3">Attachments</h4>

                      {/* Attachments List */}
                      {taskAttachments[t.id] && taskAttachments[t.id].length > 0 && (
                        <div className="mb-3 space-y-2">
                          {taskAttachments[t.id].map((file, idx) => {
                            const fp = typeof file === 'string' ? file : (file.filePath || file.file_path || '');
                            const filename = fp ? fp.split('/').pop() : '';
                            return (
                              <div key={file.id || fp || idx} className="flex items-center space-x-2">
                                <a
                                  href={fp}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 text-sm block"
                                >
                                  📎 {filename}
                                </a>
                                {currentUserId && (file.user_id === currentUserId || file.userId === currentUserId) && file.id && (
                                  <button
                                    onClick={async () => {
                                      if (!confirm('Remove this attachment?')) return;
                                      try {
                                        const delRes = await fetch(`/api/files/${file.id}`, { method: 'DELETE', credentials: 'include' });
                                        const result = await delRes.json().catch(() => ({}));
                                        if (delRes.ok) {
                                          setTaskAttachments(prev => ({
                                            ...prev,
                                            [t.id]: (prev[t.id] || []).filter(f => f.id !== file.id)
                                          }));
                                        } else {
                                          console.error('Failed to delete file', result);
                                          alert('Failed to remove attachment');
                                        }
                                      } catch (e) {
                                        console.error('Error deleting file', e);
                                        alert('Error removing attachment');
                                      }
                                    }}
                                    className="text-xs text-red-600 hover:text-red-800"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Upload Attachment */}
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          onChange={(e) => {
                            if (e.target.files[0]) {
                              uploadTaskAttachment(t.id, e.target.files[0]);
                            }
                          }}
                          disabled={uploadingAttachment === t.id}
                          className="text-xs file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 cursor-pointer"
                        />
                        {uploadingAttachment === t.id && (
                          <span className="text-xs text-gray-600">Uploading...</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
