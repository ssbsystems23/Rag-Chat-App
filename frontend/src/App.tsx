import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import AdminPage from "./pages/AdminPage";
import ChatPage from "./pages/ChatPage";

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
        {/* Navigation */}
        <nav className="flex items-center gap-1 border-b border-gray-200 px-4 dark:border-gray-700">
          <span className="mr-4 py-3 text-lg font-bold text-blue-600 dark:text-blue-400">
            RAG Chat
          </span>
          <NavLink
            to="/chat"
            className={({ isActive }) =>
              `px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "border-b-2 border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
              }`
            }
          >
            Chat
          </NavLink>
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              `px-4 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? "border-b-2 border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
              }`
            }
          >
            Admin
          </NavLink>
        </nav>

        {/* Routes */}
        <Routes>
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/chat" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
