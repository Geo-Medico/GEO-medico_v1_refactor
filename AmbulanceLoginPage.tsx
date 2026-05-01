import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Ambulance, Clock, MapPin, ShieldCheck, Zap, Radio,
  Activity, CheckCircle2, Navigation, Bell, BarChart3,
  Users, Truck, AlertTriangle, Eye, EyeOff,
} from "lucide-react";
import { adminLogin, staffLogin } from "../api";
import { useAuthStore } from "../store/auth.store";

type Mode = "admin" | "driver";

const HERO_STATS = [
  { value: "< 8 min", label: "Average response time" },
  { value: "100%",    label: "GPS-tracked dispatches" },
  { value: "24/7",    label: "Live dispatch support" },
  { value: "Zero",    label: "Missed emergency alerts" },
];

const WORKFLOW_STEPS = [
  {
    icon: <Bell className="w-5 h-5 text-red-600" />,
    title: "Emergency Alert Received",
    desc: "A patient SOS or hospital dispatch request arrives instantly on the dispatcher dashboard with location, severity and patient details.",
  },
  {
    icon: <Navigation className="w-5 h-5 text-red-600" />,
    title: "Nearest Unit Assigned",
    desc: "The system auto-suggests the closest available ambulance based on real-time GPS. Dispatcher confirms or re-assigns with a single click.",
  },
  {
    icon: <Truck className="w-5 h-5 text-red-600" />,
    title: "Driver Gets Mission Brief",
    desc: "Driver receives turn-by-turn navigation, patient vitals if available, and hospital destination — all on the AmbuLink driver app.",
  },
  {
    icon: <Activity className="w-5 h-5 text-red-600" />,
    title: "Live Trip Tracking",
    desc: "Every second of the journey is tracked. Family, hospital & dispatcher see live ETA updates. Any deviation triggers an automatic alert.",
  },
  {
    icon: <BarChart3 className="w-5 h-5 text-red-600" />,
    title: "Handover & Trip Report",
    desc: "On arrival, the driver logs handover. A full trip report — distance, time, crew, patient — is auto-generated for audit and billing.",
  },
];

const DISPATCH_DAY = [
  { time: "06:00", label: "Shift briefing & unit checks", desc: "All units online, fuel & equipment verified" },
  { time: "07:45", label: "First emergency dispatch", desc: "Unit A2 assigned — 6.2 km, ETA 7 min" },
  { time: "09:30", label: "Hospital transfer request", desc: "ICU patient moved to cardiac facility" },
  { time: "12:15", label: "Mid-shift status report", desc: "4 trips completed, 2 units on standby" },
  { time: "15:00", label: "Concurrent multi-dispatch", desc: "3 simultaneous calls handled seamlessly" },
  { time: "18:30", label: "End-of-shift analytics", desc: "Avg response 7.4 min — 100% on-time rate" },
];

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const fn = mode === "admin" ? adminLogin : staffLogin;
      const res = await fn(email, password);
      const { data } = res.data;
      const user =
        mode === "admin"
          ? { ...data.admin, token: data.token, entityType: "admin" as const }
          : { ...data.staff, token: data.token, entityType: "staff" as const };
      login(user);
      toast.success(`Welcome, ${user.name}!`);
      navigate(mode === "admin" ? "/admin" : "/driver");
    } catch {
      /* error toast shown by axios interceptor */
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── HERO SECTION ─────────────────────────────────── */}
      <div className="bg-gradient-to-br from-red-800 via-red-700 to-red-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left: Hero text */}
          <div>
            <span className="inline-block bg-white/20 backdrop-blur border border-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full mb-5 tracking-wide uppercase">
              For Ambulance Services &amp; Dispatchers
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
              Your Dispatch,<br />
              <span className="text-red-200">Fully Digital</span>
            </h1>
            <p className="text-red-100 text-lg leading-relaxed mb-8 max-w-lg">
              Manage emergency calls, assign nearest units, track every trip live and generate
              instant reports — all from a single intelligent ambulance command centre.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#login-form"
                className="inline-flex items-center gap-2 bg-white text-red-700 font-bold px-5 py-2.5 rounded-lg shadow hover:bg-red-50 transition text-sm">
                <Zap className="w-4 h-4" /> Start Dispatching
              </a>
              <a href="https://geomedico.com"
                className="inline-flex items-center gap-2 border border-white/50 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-white/10 transition text-sm">
                Learn More
              </a>
            </div>
          </div>

          {/* Right: Stats grid */}
          <div className="grid grid-cols-2 gap-4">
            {HERO_STATS.map((s) => (
              <div key={s.label}
                className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5 text-center">
                <div className="text-3xl font-extrabold text-white mb-1">{s.value}</div>
                <div className="text-red-200 text-sm">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── LOGIN FORM (anchored) ─────────────────────────── */}
      <div id="login-form" className="max-w-md mx-auto -mt-6 px-4 mb-16">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center">
              <Ambulance className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">AmbuLink Sign In</h2>
              <p className="text-xs text-gray-400">Emergency Dispatch System</p>
            </div>
          </div>

          {/* Mode toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
            {(["admin", "driver"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
                  mode === m
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {m === "admin" ? "Admin / Dispatcher" : "Ambulance Driver"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center py-2.5"
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-5">
            Patient?{" "}
            <a href="/emergency" className="text-red-600 font-medium">
              Request Emergency
            </a>
          </p>
        </div>
      </div>

      {/* ── WORKFLOW SECTION ──────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 pb-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-2">How Your Dispatch Day Looks</h2>
          <p className="text-gray-500 text-base">From first alert to final handover — every step tracked.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">

          {/* Left: Workflow steps */}
          <div className="space-y-6">
            {WORKFLOW_STEPS.map((step, i) => (
              <div key={i} className="flex gap-4">
                <div className="flex-shrink-0 flex flex-col items-center">
                  <div className="w-10 h-10 bg-red-50 border-2 border-red-200 rounded-full flex items-center justify-center">
                    {step.icon}
                  </div>
                  {i < WORKFLOW_STEPS.length - 1 && (
                    <div className="w-px flex-1 bg-red-100 mt-2" style={{ minHeight: 32 }} />
                  )}
                </div>
                <div className="pb-4">
                  <h3 className="font-bold text-gray-900 mb-1">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Right: Typical dispatch day */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
              <Radio className="w-4 h-4 text-red-600" />
              A Typical Dispatch Day
            </h3>
            <div className="space-y-4">
              {DISPATCH_DAY.map((item, i) => (
                <div key={i} className="flex gap-4 items-start">
                  <span className="flex-shrink-0 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-md w-14 text-center">
                    {item.time}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{item.label}</p>
                    <p className="text-gray-400 text-xs">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Feature chips */}
        <div className="mt-14 text-center">
          <p className="text-gray-400 text-sm mb-4 uppercase tracking-widest font-medium">Platform Features</p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              "Real-Time GPS Dispatch","Multi-Unit Coordination","Driver Mobile App",
              "Live ETA Tracking","Automated Trip Reports","Hospital Integration",
              "Emergency SOS Alerts","Shift Management","Analytics Dashboard",
            ].map((f) => (
              <span key={f}
                className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
