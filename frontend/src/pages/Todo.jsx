import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

const STATUS_COLUMNS = [
  { key: "todo", label: "Todo" },
  { key: "doing", label: "Doing" },
  { key: "done", label: "Done" },
];

const Todo = () => {
  const navigate = useNavigate();
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [selectedBoard, setSelectedBoard] = useState("General");
  const [newBoard, setNewBoard] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [dragTaskId, setDragTaskId] = useState(null);
  const [error, setError] = useState("");

  const fetchTodos = async () => {
    try {
      const { data } = await API.get("/todos");
      setTodos(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load tasks. Is backend running?");
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    return () => document.body.classList.remove("dark-mode");
  }, [darkMode]);

  const playDropSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(660, audioContext.currentTime);
      gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.15);
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.15);
    } catch (soundError) {
      // Ignore sound failures silently.
    }
  };

  const boards = Array.from(
    new Set(["General", ...todos.map((todo) => todo.board || "General")])
  );

  const tasksInBoard = todos.filter((todo) => (todo.board || "General") === selectedBoard);

  const analytics = {
    total: tasksInBoard.length,
    todo: tasksInBoard.filter((task) => task.status === "todo").length,
    doing: tasksInBoard.filter((task) => task.status === "doing").length,
    done: tasksInBoard.filter((task) => task.status === "done").length,
  };

  const addTodo = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await API.post("/todos", { title, board: selectedBoard, status: "todo" });
      setTitle("");
      fetchTodos();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add task");
    }
  };

  const createBoard = () => {
    const board = newBoard.trim();
    if (!board) return;
    setSelectedBoard(board);
    setNewBoard("");
  };

  const updateTaskStatus = async (todo, status) => {
    try {
      await API.put(`/todos/${todo._id}`, { status, completed: status === "done" });
      fetchTodos();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update task");
    }
  };

  const deleteTodo = async (id) => {
    try {
      await API.delete(`/todos/${id}`);
      fetchTodos();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const onDropToStatus = async (status) => {
    if (!dragTaskId) return;
    const task = todos.find((item) => item._id === dragTaskId);
    setDragTaskId(null);
    if (!task || task.status === status) return;
    playDropSound();
    await updateTaskStatus(task, status);
  };

  return (
    <div className="container">
      <h1 className="app-title">LineUP</h1>
      <div className="top-row">
        <h2>Board: {selectedBoard}</h2>
        <div className="action-group">
          <button className="mode-btn" onClick={() => setDarkMode((prev) => !prev)}>
            {darkMode ? "Light Mode" : "Dark Mode"}
          </button>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
      <p className="subtitle">Create boards and move tasks between Todo, Doing, and Done.</p>

      {error && <p className="error">{error}</p>}

      <div className="board-tools">
        <div className="board-card">
          <h3>Create Boards</h3>
          <div className="inline-row">
            <input
              value={newBoard}
              onChange={(e) => setNewBoard(e.target.value)}
              placeholder="New board name"
            />
            <button className="add-btn" type="button" onClick={createBoard}>
              Create
            </button>
          </div>
          <select value={selectedBoard} onChange={(e) => setSelectedBoard(e.target.value)}>
            {boards.map((board) => (
              <option key={board} value={board}>
                {board}
              </option>
            ))}
          </select>
        </div>

        <div className="board-card">
          <h3>Create Tasks</h3>
          <form onSubmit={addTodo} className="add-form">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title"
            />
            <button className="add-btn" type="submit">
              Add Task
            </button>
          </form>
        </div>

        <div className="board-card analytics-card">
          <h3>Analytics Dashboard</h3>
          <p>Total tasks: {analytics.total}</p>
          <p>Todo: {analytics.todo}</p>
          <p>Doing: {analytics.doing}</p>
          <p>Done: {analytics.done}</p>
        </div>
      </div>

      <div className="kanban-grid">
        {STATUS_COLUMNS.map((column) => (
          <section
            key={column.key}
            className="status-column"
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => onDropToStatus(column.key)}
          >
            <h3>{column.label}</h3>
            <ul className="todo-list">
              {tasksInBoard
                .filter((task) => task.status === column.key)
                .map((todo) => (
                  <li
                    key={todo._id}
                    className="todo-item"
                    draggable
                    onDragStart={() => setDragTaskId(todo._id)}
                    onDragEnd={() => setDragTaskId(null)}
                  >
                    <div className="todo-content">
                      <span className={todo.status === "done" ? "completed" : ""}>{todo.title}</span>
                      <p className="todo-meta">Status: {column.label}</p>
                    </div>
                    <div className="task-actions">
                      <select
                        value={todo.status}
                        onChange={(e) => updateTaskStatus(todo, e.target.value)}
                      >
                        {STATUS_COLUMNS.map((item) => (
                          <option key={item.key} value={item.key}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <button className="delete-btn" onClick={() => deleteTodo(todo._id)}>
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              {tasksInBoard.filter((task) => task.status === column.key).length === 0 && (
                <li className="empty-state">Drop tasks here</li>
              )}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export default Todo;
