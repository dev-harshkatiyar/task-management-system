"use client";

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/axios';

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/tasks');
      setTasks(response.data.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchTasks();
  }, [router, fetchTasks]);

  const handleLogout = () => {
    localStorage.clear();
    router.push('/login');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    setIsSubmitting(true);
    try {
      await api.post('/tasks', { title, description });
      setTitle('');
      setDescription('');
      await fetchTasks();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      await fetchTasks();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete task');
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      setTasks(prev =>
        prev.map(t =>
          t.id === id
            ? { ...t, status: t.status === 'pending' ? 'completed' : 'pending' }
            : t
        )
      );
      await api.patch(`/tasks/${id}/toggle`);
    } catch {
      alert('Failed to toggle status');
      fetchTasks();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      
      {/* HEADER */}
      <header className="bg-white border-b shadow-sm px-6 py-4 flex justify-between">
        <h1 className="text-xl font-bold text-indigo-600">TaskMaster</h1>
        <button onClick={handleLogout} className="text-gray-700 hover:text-red-600 font-medium">
          Log out
        </button>
      </header>

      <main className="p-6 max-w-4xl mx-auto w-full space-y-6">

        {/* CREATE TASK */}
        <div className="bg-white p-5 rounded-lg shadow">
          <h2 className="text-xl font-extrabold text-black mb-4">
            Add a new task
          </h2>

          <form onSubmit={handleCreateTask} className="space-y-3">
            
            <input
              type="text"
              placeholder="Enter task title"
              className="w-full p-2 border rounded text-black bg-white placeholder-gray-400"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
              placeholder="Description"
              className="w-full p-2 border rounded text-black bg-white placeholder-gray-400"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700"
            >
              {isSubmitting ? 'Adding...' : 'Add Task'}
            </button>

          </form>
        </div>

        {/* TASK LIST */}
        <div>
          <h2 className="text-xl font-extrabold text-black mb-4">
            Your Tasks
          </h2>

          {loading ? (
            <p>Loading...</p>
          ) : error ? (
            <p className="text-red-500">{error}</p>
          ) : tasks.length === 0 ? (
            <p>No tasks yet</p>
          ) : (
            tasks.map(task => {
              const isCompleted = task.status === 'completed';

              return (
                <div key={task.id} className="bg-white p-4 rounded shadow mb-3 flex justify-between items-center">

                  {/* TASK INFO */}
                  <div>
                    <h3 className={`font-semibold ${isCompleted ? 'line-through text-gray-400' : 'text-black'}`}>
                      {task.title}
                    </h3>
                    <p className="text-sm text-gray-600">{task.description}</p>
                  </div>

                  {/* BUTTONS */}
                  <div className="flex gap-2">

                    {/* DONE BUTTON */}
                    <button
                      onClick={() => handleToggleStatus(task.id)}
                      className={`px-3 py-1 text-sm rounded font-medium
                      ${isCompleted 
                        ? 'bg-gray-300 text-gray-700' 
                        : 'bg-green-100 text-green-700 hover:bg-green-200'}`}
                    >
                      {isCompleted ? 'Undo' : 'Done'}
                    </button>

                    {/* DELETE BUTTON */}
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="px-3 py-1 text-sm rounded font-medium bg-red-100 text-red-600 hover:bg-red-200"
                    >
                      Delete
                    </button>

                  </div>

                </div>
              );
            })
          )}
        </div>

      </main>
    </div>
  );
}