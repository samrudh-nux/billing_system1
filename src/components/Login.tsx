import React, { useState } from "react";
import { motion } from "motion/react";
import { Lock, User, Store, ArrowRight, Eye, EyeOff } from "lucide-react";

interface LoginProps {
  onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setIsLoading(true);

    // Simulate authenticating against the python parameters: admin / 1234
    setTimeout(() => {
      if (username.trim() === "admin" && password === "1234") {
        onLoginSuccess();
      } else {
        setError("Invalid Username or Password!");
      }
      setIsLoading(false);
    }, 600);
  };

  return (
    <div id="login-container" className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 border-8 border-slate-200 font-sans antialiased">
      <div className="sm:mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <div className="bg-indigo-600 p-3.5 rounded-none border border-indigo-700 text-white flex items-center justify-center">
            <Store className="h-8 w-8" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold text-slate-950 tracking-tight font-sans uppercase">
          Apex Retail POS
        </h2>
        <p className="mt-2 text-center text-xs font-mono uppercase tracking-wider text-slate-500">
          Smart Billing & Inventory Dashboard
        </p>
      </div>

      <div className="mt-8 sm:mx-auto w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white py-8 px-4 border-2 border-slate-200 rounded-none sm:px-10"
        >
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-rose-50 border-l-4 border-rose-600 border-2 border-rose-150 p-4 rounded-none"
              >
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-rose-950 text-xs font-mono font-bold uppercase tracking-wider">⚠️ {error}</span>
                  </div>
                </div>
              </motion.div>
            )}

            <div>
              <label htmlFor="username" className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-mono">
                Username
              </label>
              <div className="mt-1.5 relative rounded-none shadow-none">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 sm:text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
                  placeholder="admin"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-widest text-slate-700 font-mono">
                Password
              </label>
              <div className="mt-1.5 relative rounded-none shadow-none">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 sm:text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
                  placeholder="••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3.5 px-4 border-2 border-slate-950 bg-slate-950 hover:bg-white hover:text-slate-950 text-white text-xs font-bold uppercase tracking-widest transition duration-150 disabled:bg-slate-400 flex items-center gap-2 justify-center cursor-pointer rounded-none"
              >
                {isLoading ? (
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <>
                    Sign In <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4 text-center">
            <span className="text-xs text-slate-500 font-mono font-medium uppercase tracking-wider">
              Credentials: admin / 1234
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
