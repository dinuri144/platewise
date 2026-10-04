import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { GuestRoute, RequireAuth } from "./components/RouteGuards";
import AuthPage from "./pages/AuthPage";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <div className="flex flex-col min-h-screen">
                    <main className="flex-grow flex flex-col">
                        <Routes>
                            <Route path="/" element={<Navigate to="/login" replace />} />
                            <Route
                                path="/auth"
                                element={
                                    <GuestRoute>
                                        <AuthPage />
                                    </GuestRoute>
                                }
                            />
                            <Route
                                path="/login"
                                element={
                                    <GuestRoute>
                                        <AuthPage />
                                    </GuestRoute>
                                }
                            />
                            <Route
                                path="/register"
                                element={
                                    <GuestRoute>
                                        <AuthPage />
                                    </GuestRoute>
                                }
                            />
                            <Route
                                path="/onboarding"
                                element={
                                    <RequireAuth requireComplete={false}>
                                        <Onboarding />
                                    </RequireAuth>
                                }
                            />
                            <Route
                                path="/dashboard"
                                element={
                                    <RequireAuth requireComplete>
                                        <Dashboard />
                                    </RequireAuth>
                                }
                            />
                        </Routes>
                    </main>
                </div>
            </Router>
        </AuthProvider>
    );
}
