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
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

type Mode = "admin" | "driver";

export default function LoginPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode>("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState<"en" | "or">(
    (localStorage.getItem("ambu_lang") as "en" | "or") || "en"
  );
  const { login } = useAuthStore();
  const navigate = useNavigate();

  function switchLang() {
    const next = lang === "en" ? "or" : "en";
    setLang(next);
    i18n.changeLanguage(next);
    localStorage.setItem("ambu_lang", next);
  }

  const HERO_STATS = [
    { value: t("stat.response.value"), label: t("stat.response.label") },
    { value: t("stat.gps.value"),      label: t("stat.gps.label") },
    { value: t("stat.support.value"),  label: t("stat.support.label") },
    { value: t("stat.missed.value"),   label: t("stat.missed.label") },
  ];

  const WORKFLOW_STEPS = [
    { icon: <Bell className="w-5 h-5 text-red-600" />,       title: t("workflow.step1.title"), desc: t("workflow.step1.desc") },
    { icon: <Navigation className="w-5 h-5 text-red-600" />, title: t("workflow.step2.title"), desc: t("workflow.step2.desc") },
    { icon: <Truck className="w-5 h-5 text-red-600" />,      title: t("workflow.step3.title"), desc: t("workflow.step3.desc") },
    { icon: <Activity className="w-5 h-5 text-red-600" />,   title: t("workflow.step4.title"), desc: t("workflow.step4.desc") },
    { icon: <BarChart3 className="w-5 h-5 text-red-600" />,  title: t("workflow.step5.title"), desc: t("workflow.step5.desc") },
  ];

  const DISPATCH_DAY = [
    { time: "06:00", label: t("day.1.label"), desc: t("day.1.desc") },
    { time: "07:45", label: t("day.2.label"), desc: t("day.2.desc") },
    { time: "09:30", label: t("day.3.label"), desc: t("day.3.desc") },
    { time: "12:15", label: t("day.4.label"), desc: t("day.4.desc") },
    { time: "15:00", label: t("day.5.label"), desc: t("day.5.desc") },
    { time: "18:30", label: t("day.6.label"), desc: t("day.6.desc") },
  ];

  const CAPABILITIES = [
    { icon: <Zap className="w-4 h-4" />,        label: t("cap.dispatch") },
    { icon: <MapPin className="w-4 h-4" />,      label: t("cap.gps") },
    { icon: <AlertTriangle className="w-4 h-4" />, label: t("cap.sos") },
    { icon: <BarChart3 className="w-4 h-4" />,   label: t("cap.reports") },
    { icon: <Navigation className="w-4 h-4" />,  label: t("cap.nav") },
    { icon: <Radio className="w-4 h-4" />,       label: t("cap.comms") },
  ];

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
      toast.success(t("login.welcome", { name: user.name }));
      navigate(mode === "admin" ? "/admin" : "/driver");
    } catch {
      /* error toast shown by axios interceptor */
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── HERO SECTION ─────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-red-800 via-red-700 to-red-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left: Hero text */}
          <div>
            {/* Language toggle */}
            <div className="flex justify-end mb-4">
              <button
                onClick={switchLang}
                className="bg-white/20 hover:bg-white/30 border border-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full transition"
              >
                {lang === "en" ? "ଓଡ଼ିଆ" : "English"}
              </button>
            </div>
            <span className="inline-block bg-white/20 backdrop-blur border border-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full mb-5 tracking-wide uppercase">
              {t("hero.badge")}
            </span>
            <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight mb-4">
              {t("hero.heading1")}<br />
              <span className="text-red-200">{t("hero.heading2")}</span>
            </h1>
            <p className="text-red-100 text-lg leading-relaxed mb-8 max-w-lg">
              {t("hero.desc")}
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#login-form"
                className="inline-flex items-center gap-2 bg-white text-red-700 font-bold px-5 py-2.5 rounded-lg shadow hover:bg-red-50 transition text-sm">
                <Zap className="w-4 h-4" /> {t("hero.cta.dispatch")}
              </a>
              <a href="https://geomedico.com"
                className="inline-flex items-center gap-2 border border-white/50 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-white/10 transition text-sm">
                {t("hero.cta.learn")}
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

      {/* ── LOGIN FORM ─────────────────────────────────────────────── */}
      <div id="login-form" className="max-w-md mx-auto -mt-6 px-4 mb-16">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center">
              <Ambulance className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">{t("login.title")}</h2>
              <p className="text-xs text-gray-400">{t("login.subtitle")}</p>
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
                {m === "admin" ? t("login.tab.admin") : t("login.tab.driver")}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">{t("login.email")}</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("login.email.ph")}
                required
              />
            </div>
            <div>
              <label className="label">{t("login.password")}</label>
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
              {loading ? t("login.submitting") : t("login.submit")}
            </button>
          </form>
        </div>
      </div>

      {/* ── HOW IT WORKS ───────────────────────────────────────────── */}
      <div className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">{t("workflow.title")}</h2>
          <div className="space-y-6">
            {WORKFLOW_STEPS.map((step, i) => (
              <div key={i} className="flex gap-4 items-start">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  {step.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 mb-1">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── DISPATCH DAY ───────────────────────────────────────────── */}
      <div className="bg-gray-50 py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">{t("day.title")}</h2>
          <div className="space-y-4">
            {DISPATCH_DAY.map((item) => (
              <div key={item.time} className="flex gap-4 items-start bg-white rounded-xl p-4 border border-gray-100">
                <div className="text-sm font-mono font-bold text-red-600 w-14 flex-shrink-0 pt-0.5">{item.time}</div>
                <div>
                  <div className="font-medium text-gray-900 text-sm">{item.label}</div>
                  <div className="text-gray-500 text-xs mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── CAPABILITIES ───────────────────────────────────────────── */}
      <div className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-10">{t("cap.title")}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {CAPABILITIES.map((c) => (
              <div key={c.label} className="flex items-center gap-2 bg-red-50 rounded-xl p-4">
                <span className="text-red-600">{c.icon}</span>
                <span className="text-sm font-medium text-gray-800">{c.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
