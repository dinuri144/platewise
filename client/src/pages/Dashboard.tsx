import type { ReactNode } from "react";
import { Leaf, LogOut, Target, Flame, Activity } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
    const { user, profile, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-[#f6faf6]">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -right-10 top-16 h-56 w-56 rounded-full bg-emerald-100/70 blur-3xl" />
                <div className="absolute bottom-20 left-10 h-40 w-40 rounded-full bg-lime-100/60 blur-3xl" />
            </div>

            <header className="relative mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
                        <Leaf className="h-5 w-5" strokeWidth={2.4} />
                    </div>
                    <div>
                        <div className="text-xl font-bold tracking-tight">
                            <span className="text-slate-900">Plate</span>
                            <span className="text-emerald-600">Wise</span>
                        </div>
                        <p className="text-xs font-medium text-slate-500">Dashboard</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                >
                    <LogOut size={16} /> Log out
                </button>
            </header>

            <main className="relative mx-auto max-w-5xl px-6 pb-16">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                    Welcome back{user?.email ? "," : ""}{" "}
                    <span className="text-emerald-600">{user?.email ?? "there"}</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm text-slate-600">
                    Your profile is set. Meal plans, pantry, and recommendations will live here next.
                </p>

                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    <Stat
                        icon={<Target className="h-5 w-5" />}
                        label="Goal"
                        value={profile?.goalType ?? "—"}
                    />
                    <Stat
                        icon={<Flame className="h-5 w-5" />}
                        label="Daily calories"
                        value={profile?.calorieTarget ? `${profile.calorieTarget} kcal` : "—"}
                    />
                    <Stat
                        icon={<Activity className="h-5 w-5" />}
                        label="Protein"
                        value={profile?.proteinTarget ? `${profile.proteinTarget} g` : "—"}
                    />
                </div>
            </main>
        </div>
    );
}

function Stat({
    icon,
    label,
    value,
}: {
    icon: ReactNode;
    label: string;
    value: string;
}) {
    return (
        <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                {icon}
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-bold capitalize text-slate-900">{value}</p>
        </div>
    );
}
