import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
    Leaf,
    ArrowRight,
    ArrowLeft,
    Calculator,
    Target,
    Flame,
} from "lucide-react";
import { apiPost, apiPut, type NutritionPreview } from "../lib/api";
import { useAuth } from "../context/AuthContext";

const TOTAL_STEPS = 5;

const inputClass =
    "w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-base font-semibold text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white shadow-sm";

export default function Onboarding() {
    const [step, setStep] = useState(1);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [preview, setPreview] = useState<NutritionPreview | null>(null);
    const { refreshMe } = useAuth();
    const navigate = useNavigate();

    const [age, setAge] = useState("");
    const [heightCm, setHeightCm] = useState("");
    const [currentWeight, setCurrentWeight] = useState("");
    const [activityLevel, setActivityLevel] = useState("moderate");
    const [goalType, setGoalType] = useState<"gain" | "lose" | "maintain">("maintain");
    const [targetWeight, setTargetWeight] = useState("");
    const [calorieTarget, setCalorieTarget] = useState("");
    const [proteinTarget, setProteinTarget] = useState("");
    const [weeklyBudget, setWeeklyBudget] = useState("");

    const bmiStyle = useMemo(() => {
        const cat = preview?.bmiCategory;
        if (cat === "underweight") return "bg-amber-50 text-amber-700 border-amber-200";
        if (cat === "normal") return "bg-emerald-50 text-emerald-700 border-emerald-200";
        if (cat === "overweight") return "bg-orange-50 text-orange-700 border-orange-200";
        if (cat === "obese") return "bg-red-50 text-red-700 border-red-200";
        return "bg-slate-50 text-slate-700 border-slate-200";
    }, [preview?.bmiCategory]);

    const fetchPreview = async (goal?: "gain" | "lose" | "maintain") => {
        const data = await apiPost<NutritionPreview>("/api/profile/preview", {
            age: Number(age),
            heightCm: Number(heightCm),
            currentWeight: Number(currentWeight),
            activityLevel,
            ...(goal ? { goalType: goal } : {}),
            targetWeight: targetWeight ? Number(targetWeight) : undefined,
        });
        setPreview(data);
        setGoalType(data.goalType);
        setTargetWeight(String(data.targetWeight));
        setCalorieTarget(String(data.suggestedCalories));
        setProteinTarget(String(data.suggestedProtein));
        return data;
    };

    const goNext = async () => {
        setError("");
        try {
            if (step === 1) {
                if (!age || !heightCm || !currentWeight) {
                    setError("Please enter age, height, and current weight.");
                    return;
                }
                setLoading(true);
                const data = await fetchPreview();
                setGoalType(data.suggestedGoal);
                setStep(2);
                return;
            }
            if (step === 2) {
                setLoading(true);
                await fetchPreview(goalType);
                setStep(3);
                return;
            }
            if (step === 3) {
                if (!targetWeight) {
                    setError("Enter a target weight, or keep the suggested value.");
                    return;
                }
                setLoading(true);
                await fetchPreview(goalType);
                setStep(4);
                return;
            }
            if (step === 4) {
                if (!calorieTarget || !proteinTarget) {
                    setError("Calorie and protein targets are required.");
                    return;
                }
                setStep(5);
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Could not load estimates");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setError("");
        setLoading(true);
        try {
            const result = await apiPut<{ onboardingComplete: boolean }>("/api/profile", {
                age: Number(age),
                heightCm: Number(heightCm),
                currentWeight: Number(currentWeight),
                activityLevel,
                goalType,
                targetWeight: Number(targetWeight),
                calorieTarget: Number(calorieTarget),
                proteinTarget: Number(proteinTarget),
                weeklyBudget: weeklyBudget ? Number(weeklyBudget) : null,
            });
            await refreshMe();
            if (result.onboardingComplete) {
                navigate("/dashboard", { replace: true });
            } else {
                setError("Profile saved but some required fields are still missing.");
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Could not save profile");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f6faf6] flex flex-col justify-between p-4 lg:p-8">
            <div className="pointer-events-none fixed inset-0 overflow-hidden">
                <div className="absolute -right-10 top-16 h-72 w-72 rounded-full bg-emerald-100/60 blur-3xl" />
                <div className="absolute bottom-10 left-10 h-60 w-60 rounded-full bg-lime-100/50 blur-3xl" />
            </div>

            <div className="relative mx-auto w-full max-w-4xl bg-white/95 backdrop-blur-xl rounded-3xl shadow-xl border border-emerald-100 overflow-hidden p-8 sm:p-12 my-auto">
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                                <Leaf className="h-6 w-6" strokeWidth={2.4} />
                            </div>
                            <span className="text-2xl font-black text-slate-900 tracking-tight">PlateWise</span>
                        </div>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-100">
                            Step {step} of {TOTAL_STEPS}
                        </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div
                            className="bg-emerald-600 h-full transition-all duration-300 ease-out"
                            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
                        />
                    </div>
                </div>

                {error && (
                    <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm text-red-600">
                        {error}
                    </div>
                )}

                {step === 1 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Tell us about yourself</h2>
                            <p className="mt-1.5 text-base text-slate-600 font-medium">
                                Age, height, weight, and activity help us suggest starting targets you can edit.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
                            <Field label="Age (Years)">
                                <input type="number" min={13} max={120} value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" className={inputClass} />
                            </Field>
                            <Field label="Height (cm)">
                                <input type="number" min={100} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder="175" className={inputClass} />
                            </Field>
                            <Field label="Current weight (kg)">
                                <input type="number" min={30} value={currentWeight} onChange={(e) => setCurrentWeight(e.target.value)} placeholder="70" className={inputClass} />
                            </Field>
                        </div>
                        <Field label="Activity Level">
                            <select value={activityLevel} onChange={(e) => setActivityLevel(e.target.value)} className={`${inputClass} cursor-pointer`}>
                                <option value="sedentary">Sedentary (little or no exercise)</option>
                                <option value="light">Lightly active (1–3 days/week)</option>
                                <option value="moderate">Moderately active (3–5 days/week)</option>
                                <option value="active">Very active (6–7 days/week)</option>
                            </select>
                        </Field>
                    </div>
                )}

                {step === 2 && preview && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">BMI and suggested goal</h2>
                            <p className="mt-1.5 text-base text-slate-600 font-medium">
                                BMI is a screening number for tracking only — confirm or change the starting goal.
                            </p>
                        </div>
                        <div className="rounded-3xl border border-emerald-100 bg-emerald-50/50 p-8 text-center space-y-4">
                            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                                <Calculator className="h-7 w-7" />
                            </div>
                            <div>
                                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">BMI</span>
                                <div className="text-6xl font-black text-slate-900 mt-2">{preview.bmi}</div>
                            </div>
                            <span className={`inline-block px-5 py-2 rounded-full text-sm font-extrabold border ${bmiStyle}`}>
                                {preview.bmiCategoryLabel}
                            </span>
                        </div>
                        <div>
                            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                                Suggested goal: {preview.suggestedGoal}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {(["gain", "lose", "maintain"] as const).map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => setGoalType(g)}
                                        className={`rounded-2xl border px-4 py-3 text-sm font-bold capitalize ${
                                            goalType === g
                                                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                                                : "border-slate-200 bg-white text-slate-700"
                                        }`}
                                    >
                                        {g}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Target weight</h2>
                            <p className="mt-1.5 text-base text-slate-600 font-medium">
                                We suggested a small adjustment you can accept or edit.
                            </p>
                        </div>
                        <div className="rounded-3xl border border-slate-100 bg-slate-50 p-6 flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                                <Target className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold text-slate-700">Suggested target</p>
                                <p className="text-2xl font-black text-slate-900">{preview?.suggestedTargetWeight} kg</p>
                            </div>
                        </div>
                        <Field label="Target weight (kg)">
                            <input type="number" min={30} value={targetWeight} onChange={(e) => setTargetWeight(e.target.value)} className={inputClass} />
                        </Field>
                    </div>
                )}

                {step === 4 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Daily targets</h2>
                            <p className="mt-1.5 text-base text-slate-600 font-medium">
                                Estimates from a simple Mifflin-St Jeor style formula. Override anytime.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <Field label="Calorie target (kcal/day)">
                                <input type="number" min={800} value={calorieTarget} onChange={(e) => setCalorieTarget(e.target.value)} className={inputClass} />
                            </Field>
                            <Field label="Protein target (g/day)">
                                <input type="number" min={20} value={proteinTarget} onChange={(e) => setProteinTarget(e.target.value)} className={inputClass} />
                            </Field>
                        </div>
                        <Field label="Weekly budget (optional, Rs)">
                            <input type="number" min={0} value={weeklyBudget} onChange={(e) => setWeeklyBudget(e.target.value)} placeholder="e.g. 8000" className={inputClass} />
                        </Field>
                    </div>
                )}

                {step === 5 && (
                    <div className="space-y-6">
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Save your profile</h2>
                            <p className="mt-1.5 text-base text-slate-600 font-medium">
                                Confirm these tracking values. You can change them later from your profile.
                            </p>
                        </div>
                        <ul className="grid grid-cols-2 gap-3 text-sm font-semibold text-slate-700">
                            <li className="rounded-2xl bg-slate-50 p-4">Goal: <span className="capitalize">{goalType}</span></li>
                            <li className="rounded-2xl bg-slate-50 p-4">Target: {targetWeight} kg</li>
                            <li className="rounded-2xl bg-slate-50 p-4 flex items-center gap-2"><Flame size={16} className="text-emerald-600" /> {calorieTarget} kcal</li>
                            <li className="rounded-2xl bg-slate-50 p-4">Protein: {proteinTarget} g</li>
                        </ul>
                    </div>
                )}

                <p className="mt-8 text-xs leading-relaxed text-slate-500">
                    Targets and BMI labels are estimates for personal tracking only. They are not medical advice, diagnosis, or a substitute for care from a qualified professional.
                </p>

                <div className="mt-6 flex items-center justify-between pt-6 border-t border-slate-100">
                    {step > 1 ? (
                        <button
                            type="button"
                            onClick={() => setStep((s) => s - 1)}
                            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 shadow-sm"
                        >
                            <ArrowLeft size={18} /> Back
                        </button>
                    ) : (
                        <div />
                    )}

                    {step < 5 ? (
                        <button
                            type="button"
                            onClick={goNext}
                            disabled={loading}
                            className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-50 ml-auto"
                        >
                            {loading ? "Please wait..." : <>Continue <ArrowRight size={18} /></>}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={loading}
                            className="flex items-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-50 ml-auto"
                        >
                            {loading ? "Saving..." : "Save and continue"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">{label}</label>
            {children}
        </div>
    );
}
