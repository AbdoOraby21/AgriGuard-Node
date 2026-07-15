import { useEffect, useMemo, useRef, useState } from "react";
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, BarChart, Bar, Cell,
} from "recharts";
import {
  Droplets, Thermometer, Sun, Battery, Gauge, AlertTriangle,
  CheckCircle2, Wifi, WifiOff, Signal, Leaf, MapPin, Sprout,
  TrendingUp, TrendingDown, Activity, Zap, Clock, Layers,
} from "lucide-react";

/* ═══════════════════════════════════════════
   Mock / simulated data helpers
   ═══════════════════════════════════════════ */

const NODES_INIT = [
  { id: "N-01", name: "حوض ١ — طماطم",   crop: "طماطم",  lat: 30.12, lon: 31.21, idealMin: 35, idealMax: 55 },
  { id: "N-02", name: "حوض ٢ — قمح",     crop: "قمح",    lat: 30.13, lon: 31.22, idealMin: 30, idealMax: 50 },
  { id: "N-03", name: "حوض ٣ — برتقال",  crop: "برتقال", lat: 30.11, lon: 31.20, idealMin: 40, idealMax: 60 },
  { id: "N-04", name: "حوض ٤ — عنب",     crop: "عنب",    lat: 30.14, lon: 31.23, idealMin: 35, idealMax: 55 },
  { id: "N-05", name: "حوض ٥ — بطاطس",   crop: "بطاطس",  lat: 30.10, lon: 31.19, idealMin: 45, idealMax: 65 },
  { id: "N-06", name: "حوض ٦ — مانجو",   crop: "مانجو",  lat: 30.15, lon: 31.24, idealMin: 40, idealMax: 60 },
];

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

/* Perlin-ish random walk for sensor values */
function makeWalker(base, amplitude, speed = 0.02) {
  let v = base;
  return (tick) => {
    v += (Math.random() - 0.5) * amplitude * 0.1;
    // slow drift around base
    const target = base + Math.sin(tick * speed) * amplitude * 0.5;
    v += (target - v) * 0.05;
    return v;
  };
}

function seedNodes() {
  const now = Date.now();
  return NODES_INIT.map((n) => {
    const mid = (n.idealMin + n.idealMax) / 2;
    return {
      ...n,
      moisture: mid + (Math.random() - 0.5) * 20,
      ec: 1.2 + Math.random() * 0.8,
      temp: 24 + Math.random() * 8,
      humidity: 45 + Math.random() * 20,
      battery: 80 + Math.random() * 18,
      solarV: 5.2 + Math.random() * 1.2,
      online: Math.random() > 0.1,
      lastSeen: now - Math.floor(Math.random() * 120000),
      walkerM: makeWalker(mid, 14, 0.015 + Math.random() * 0.01),
      walkerT: makeWalker(27, 6, 0.008 + Math.random() * 0.005),
      walkerE: makeWalker(1.5, 0.6, 0.01),
      walkerB: makeWalker(85, 6, 0.003),
    };
  });
}

/* Generate 24h of history for the overview chart */
function seedHistory() {
  const arr = [];
  const now = new Date();
  for (let i = 47; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 30 * 60000);
    const hour = d.getHours();
    // diurnal cycle
    const dayFactor = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 0.5 + 0.5;
    arr.push({
      t: `${String(hour).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
      رطوبة: clamp(45 + dayFactor * -20 + (Math.random() - 0.5) * 8, 10, 80),
      حرارة: clamp(22 + dayFactor * 14 + (Math.random() - 0.5) * 2, 15, 42),
      ملوحة: clamp(1.3 + (Math.random() - 0.5) * 0.5, 0.2, 3.5),
    });
  }
  return arr;
}

/* ═══════════════════════════════════════════
   Small presentational components
   ═══════════════════════════════════════════ */

function StatCard({ icon: Icon, label, value, unit, color, sub, trend, status }) {
  return (
    <div style={{
      background: "#fff",
      borderRadius: 14,
      padding: "14px 16px",
      border: "1px solid #e4e0d4",
      boxShadow: "0 2px 10px rgba(27,67,50,0.04)",
      display: "flex", gap: 12, alignItems: "flex-start",
    }}>
      <div style={{
        width: 42, height: 42, borderRadius: 10,
        background: color, display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", flexShrink: 0,
      }}>
        <Icon size={20} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11.5, color: "#5c6f63", fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#1b4332", lineHeight: 1.2, marginTop: 2 }}>
          {typeof value === "number" ? value.toFixed(1) : value}
          <span style={{ fontSize: 12, fontWeight: 600, color: "#5c6f63", marginInlineStart: 4 }}>{unit}</span>
        </div>
        {sub && <div style={{ fontSize: 11, color: "#7a8f80", marginTop: 3, display: "flex", alignItems: "center", gap: 4 }}>
          {trend === "up" ? <TrendingUp size={12} color="#52b788" /> : trend === "down" ? <TrendingDown size={12} color="#e76f51" /> : null}
          {sub}
        </div>}
        {status && <div style={{ fontSize: 10.5, fontWeight: 700, color: status.color, marginTop: 3 }}>{status.text}</div>}
      </div>
    </div>
  );
}

function AlertItem({ alert }) {
  const sevColor = {
    danger: { bg: "#fde8e4", fg: "#9e2a2b", dot: "#e76f51" },
    warn:   { bg: "#fff5e1", fg: "#9a6d00", dot: "#ee9b00" },
    info:   { bg: "#e8f5ee", fg: "#1b4332", dot: "#52b788" },
  }[alert.severity] || { bg: "#f0eee4", fg: "#5c6f63", dot: "#8a9a8e" };

  const time = Math.floor((Date.now() - alert.ts) / 60000);
  const timeLabel = time < 1 ? "الآن" : time < 60 ? `منذ ${time} د` : `منذ ${Math.floor(time/60)} س`;

  return (
    <div style={{
      display: "flex", gap: 10, padding: "10px 12px",
      background: sevColor.bg, borderRadius: 10, marginBottom: 8,
      borderInlineStart: `3px solid ${sevColor.dot}`,
    }}>
      <div style={{
        width: 10, height: 10, borderRadius: 5, background: sevColor.dot,
        marginTop: 5, flexShrink: 0,
        boxShadow: `0 0 0 3px ${sevColor.dot}33`,
      }} className={alert.severity === "danger" ? "ag-blink" : ""} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: sevColor.fg }}>{alert.title}</div>
        <div style={{ fontSize: 11, color: sevColor.fg, opacity: 0.85, marginTop: 2, lineHeight: 1.5 }}>{alert.desc}</div>
        <div style={{ fontSize: 10.5, color: sevColor.fg, opacity: 0.7, marginTop: 3, display: "flex", alignItems: "center", gap: 4 }}>
          <Clock size={10} /> {alert.node} · {timeLabel}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════
   Main dashboard component
   ═══════════════════════════════════════════ */

export default function AgriGuardDashboard() {
  const [nodes, setNodes] = useState(seedNodes);
  const [history, setHistory] = useState(seedHistory);
  const [alerts, setAlerts] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [tick, setTick] = useState(0);
  const tickRef = useRef(0);
  const alertedRef = useRef(new Set());

  /* Live simulation loop */
  useEffect(() => {
    const id = setInterval(() => {
      tickRef.current += 1;
      const t = tickRef.current;

      setNodes((prev) => prev.map((n) => {
        const moisture = clamp(n.walkerM(t), 5, 85);
        const temp     = clamp(n.walkerT(t), 12, 45);
        const ec       = clamp(n.walkerE(t), 0.2, 3.8);
        const battery  = n.online ? clamp(n.walkerB(t), 20, 100) : n.battery;
        const solarV   = n.online ? clamp(5 + Math.sin(t * 0.04) * 1.5 + (Math.random() - 0.5) * 0.3, 0.1, 7.5) : 0;
        const humidity = clamp(50 + Math.sin(t * 0.013 + n.id.charCodeAt(1)) * 15 + (Math.random() - 0.5) * 4, 20, 90);

        /* Generate alerts when threshold crossed */
        const alertKeyDrought = `${n.id}-drought`;
        if (moisture < n.idealMin - 5 && !alertedRef.current.has(alertKeyDrought)) {
          alertedRef.current.add(alertKeyDrought);
          setAlerts((a) => [
            { id: `${n.id}-d-${t}`, ts: Date.now(), severity: "danger", node: n.name,
              title: "⚠️ جفاف حاد — يلزم الري فورًا",
              desc: `رطوبة التربة ${moisture.toFixed(0)}% (أقل من الحد الموصى به ${n.idealMin}%) — المحصول ${n.crop} معرض للتلف خلال ٤٨ ساعة.` },
            ...a,
          ].slice(0, 25));
        }
        if (moisture > n.idealMax + 10 && !alertedRef.current.has(`${n.id}-flood`)) {
          alertedRef.current.add(`${n.id}-flood`);
          setAlerts((a) => [
            { id: `${n.id}-f-${t}`, ts: Date.now(), severity: "warn", node: n.name,
              title: "💧 تشبع زائد بالرطوبة",
              desc: `الرطوبة ${moisture.toFixed(0)}% — يُنصح بإيقاف الري لتفادي تعفن الجذور.` },
            ...a,
          ].slice(0, 25));
        }
        if (ec > 2.5 && !alertedRef.current.has(`${n.id}-ec`)) {
          alertedRef.current.add(`${n.id}-ec`);
          setAlerts((a) => [
            { id: `${n.id}-e-${t}`, ts: Date.now(), severity: "warn", node: n.name,
              title: "🧂 ارتفاع ملوحة التربة",
              desc: `قراءة EC = ${ec.toFixed(2)} mS/cm — يُنصح بغسيل التربة أو تعديل مصدر المياه.` },
            ...a,
          ].slice(0, 25));
        }
        if (battery < 25 && n.online && !alertedRef.current.has(`${n.id}-bat`)) {
          alertedRef.current.add(`${n.id}-bat`);
          setAlerts((a) => [
            { id: `${n.id}-b-${t}`, ts: Date.now(), severity: "warn", node: n.name,
              title: "🔋 بطارية منخفضة",
              desc: `مستوى الشحن ${battery.toFixed(0)}% — قد ينقطع الاتصال قريبًا. اللوحة الشمسية تعالج الشحن.` },
            ...a,
          ].slice(0, 25));
        }
        if (temp > 38 && !alertedRef.current.has(`${n.id}-heat`)) {
          alertedRef.current.add(`${n.id}-heat`);
          setAlerts((a) => [
            { id: `${n.id}-h-${t}`, ts: Date.now(), severity: "danger", node: n.name,
              title: "🌡️ إجهاد حراري",
              desc: `حرارة التربة ${temp.toFixed(1)}°م — قد تتأثر جذور ${n.crop}. تأكد من الري المسائي.` },
            ...a,
          ].slice(0, 25));
        }

        return { ...n, moisture, temp, ec, battery, solarV, humidity };
      }));

      // append a history point every ~5 ticks
      if (t % 5 === 0) {
        setHistory((prev) => {
          const last = prev[prev.length - 1];
          const [h, m] = last.t.split(":").map(Number);
          const totalMin = h * 60 + m + 30;
          const nh = Math.floor(totalMin / 60) % 24;
          const nm = totalMin % 60;
          const dayFactor = Math.sin(((nh - 6) / 24) * Math.PI * 2) * 0.5 + 0.5;
          const next = {
            t: `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`,
            رطوبة: clamp(45 + dayFactor * -20 + (Math.random() - 0.5) * 8, 10, 80),
            حرارة: clamp(22 + dayFactor * 14 + (Math.random() - 0.5) * 2, 15, 42),
            ملوحة: clamp(1.3 + (Math.random() - 0.5) * 0.5, 0.2, 3.5),
          };
          return [...prev.slice(-47), next];
        });
      }

      setTick(t);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  /* Aggregate averages */
  const avg = useMemo(() => {
    const online = nodes.filter((n) => n.online);
    if (!online.length) return { moisture: 0, temp: 0, ec: 0, humidity: 0, battery: 0, solarV: 0, onlineCount: 0, total: nodes.length };
    const sum = online.reduce((a, n) => ({
      m: a.m + n.moisture, t: a.t + n.temp, e: a.e + n.ec,
      h: a.h + n.humidity, b: a.b + n.battery, s: a.s + n.solarV,
    }), { m: 0, t: 0, e: 0, h: 0, b: 0, s: 0 });
    const k = online.length;
    return {
      moisture: sum.m / k, temp: sum.t / k, ec: sum.e / k,
      humidity: sum.h / k, battery: sum.b / k, solarV: sum.s / k,
      onlineCount: k, total: nodes.length,
    };
  }, [nodes]);

  const dangerCount = alerts.filter((a) => a.severity === "danger").length;
  const warnCount = alerts.filter((a) => a.severity === "warn").length;

  const focusedNode = selectedNode ? nodes.find((n) => n.id === selectedNode) : null;

  return (
    <div dir="rtl" style={{ minHeight: "100%", padding: "0 0 40px" }}>

      {/* ── Top summary row ── */}
      <div style={{
        display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap",
        alignItems: "stretch",
      }}>
        <div style={{
          flex: "1 1 200px", background: "linear-gradient(135deg,#1b4332,#2d6a4f)",
          borderRadius: 14, padding: "14px 18px", color: "#f5f3ec",
          display: "flex", flexDirection: "column", gap: 4,
          boxShadow: "0 4px 20px rgba(27,67,50,.2)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#b7e4c7", fontWeight: 700 }}>
            <Leaf size={14} /> حالة المزرعة
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.2 }}>
            {dangerCount > 0 ? "يوجد تنبيه حرج" : "جميع الأنظمة تعمل"}
          </div>
          <div style={{ fontSize: 11.5, color: "#b7e4c7", marginTop: 2 }}>
            {avg.onlineCount} / {avg.total} عقد متصلة · {dangerCount} حرج · {warnCount} تحذير
          </div>
        </div>

        <StatCard
          icon={Droplets} label="متوسط رطوبة التربة"
          value={avg.moisture} unit="%"
          color="#2d6a4f"
          sub="على مستوى كل الأحواض"
          trend={avg.moisture > 50 ? "up" : "down"}
          status={avg.moisture < 30 ? { text: "تحت المستوى المثالي", color: "#e76f51" } : avg.moisture > 65 ? { text: "أعلى من المستوى", color: "#ee9b00" } : { text: "في النطاق المثالي", color: "#52b788" }}
        />
        <StatCard
          icon={Thermometer} label="متوسط الحرارة"
          value={avg.temp} unit="°م"
          color="#e76f51"
          sub="درجة حرارة التربة"
          status={avg.temp > 35 ? { text: "إجهاد حراري محتمل", color: "#e76f51" } : { text: "معدل طبيعي", color: "#52b788" }}
        />
        <StatCard
          icon={Gauge} label="متوسط الملوحة (EC)"
          value={avg.ec} unit="mS/cm"
          color="#b8860b"
          sub="التوصيل الكهربي"
          status={avg.ec > 2.0 ? { text: "تربة مالحة قليلًا", color: "#ee9b00" } : { text: "نطاق آمن", color: "#52b788" }}
        />
        <StatCard
          icon={Battery} label="متوسط البطارية"
          value={avg.battery} unit="%"
          color="#52b788"
          sub="مستوى شحن العقد"
        />
        <StatCard
          icon={Sun} label="جهد الخلايا الشمسية"
          value={avg.solarV} unit="V"
          color="#f4a261"
          sub="متوسط التوليد الحالي"
        />
      </div>

      {/* ── Charts + alerts ── */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        {/* 24h overview */}
        <div style={{
          flex: "2 1 500px", minWidth: 300,
          background: "#fff", borderRadius: 14, padding: "16px 18px",
          border: "1px solid #e4e0d4",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#1b4332" }}>تطور القراءات خلال ٢٤ ساعة</div>
              <div style={{ fontSize: 11, color: "#5c6f63" }}>متوسط الرطوبة والحرارة والملوحة</div>
            </div>
            <div style={{ fontSize: 10.5, color: "#7a8f80", display: "flex", alignItems: "center", gap: 6 }}>
              <Activity size={12} /> مباشر
              <span style={{
                width: 7, height: 7, borderRadius: "50%", background: "#52b788",
                boxShadow: "0 0 0 3px #52b78833",
              }} className="ag-pulse" />
            </div>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={history} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#40916c" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#40916c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 4" stroke="#e4e0d4" />
              <XAxis dataKey="t" tick={{ fontSize: 10, fill: "#5c6f63", fontFamily: "Cairo" }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "#5c6f63", fontFamily: "Cairo" }} />
              <Tooltip
                contentStyle={{
                  background: "#1b4332", border: "none", borderRadius: 8, color: "#f5f3ec",
                  fontSize: 11, fontFamily: "Cairo", direction: "rtl", textAlign: "right",
                }}
                labelStyle={{ color: "#b7e4c7", fontSize: 11 }}
              />
              <Legend wrapperStyle={{ fontSize: 11, fontFamily: "Cairo" }} />
              <Area type="monotone" dataKey="رطوبة" stroke="#2d6a4f" fill="url(#g1)" strokeWidth={2} unit="%" />
            </AreaChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 16, marginTop: 4, justifyContent: "center" }}>
            <ResponsiveContainer width="48%" height={90}>
              <LineChart data={history.slice(-24)}>
                <CartesianGrid strokeDasharray="3 4" stroke="#e4e0d4" />
                <XAxis dataKey="t" tick={{ fontSize: 9, fill: "#5c6f63" }} interval={5} />
                <YAxis tick={{ fontSize: 9, fill: "#5c6f63" }} />
                <Tooltip contentStyle={{ background: "#1b4332", border: "none", borderRadius: 8, color: "#f5f3ec", fontSize: 11, direction: "rtl" }} />
                <Line type="monotone" dataKey="حرارة" stroke="#e76f51" strokeWidth={2} dot={false} unit="°م" />
              </LineChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="48%" height={90}>
              <LineChart data={history.slice(-24)}>
                <CartesianGrid strokeDasharray="3 4" stroke="#e4e0d4" />
                <XAxis dataKey="t" tick={{ fontSize: 9, fill: "#5c6f63" }} interval={5} />
                <YAxis tick={{ fontSize: 9, fill: "#5c6f63" }} />
                <Tooltip contentStyle={{ background: "#1b4332", border: "none", borderRadius: 8, color: "#f5f3ec", fontSize: 11, direction: "rtl" }} />
                <Line type="monotone" dataKey="ملوحة" stroke="#b8860b" strokeWidth={2} dot={false} unit=" mS/cm" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Alerts panel */}
        <div style={{
          flex: "1 1 280px", minWidth: 250,
          background: "#fff", borderRadius: 14, padding: "14px 14px 10px",
          border: "1px solid #e4e0d4",
          display: "flex", flexDirection: "column",
          maxHeight: 480,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <AlertTriangle size={16} color={dangerCount > 0 ? "#e76f51" : "#52b788"} />
            <div style={{ fontSize: 13, fontWeight: 800, color: "#1b4332" }}>
              لوحة التنبيهات
            </div>
            {dangerCount > 0 && (
              <span style={{
                marginInlineStart: "auto", background: "#e76f51", color: "#fff",
                fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 20,
              }} className="ag-blink">
                {dangerCount} حرج
              </span>
            )}
          </div>
          <div style={{ overflowY: "auto", flex: 1, paddingInlineEnd: 2 }}>
            {alerts.length === 0 && (
              <div style={{
                textAlign: "center", padding: "30px 10px", color: "#52b788",
                fontSize: 12.5,
              }}>
                <CheckCircle2 size={34} style={{ margin: "0 auto 8px", opacity: 0.7 }} />
                <div style={{ fontWeight: 700 }}>لا توجد تنبيهات</div>
                <div style={{ fontSize: 11, color: "#7a8f80", marginTop: 4 }}>
                  جميع القراءات في النطاق الآمن
                </div>
              </div>
            )}
            {alerts.map((a) => <AlertItem key={a.id} alert={a} />)}
          </div>
        </div>
      </div>

      {/* ── Nodes grid ── */}
      <div style={{ marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
        <Layers size={16} color="#1b4332" />
        <div style={{ fontSize: 13, fontWeight: 800, color: "#1b4332" }}>
          العقد الميدانية ({nodes.length})
        </div>
        <div style={{ fontSize: 11, color: "#5c6f63" }}>
          اضغط على أي عقدة لعرض التفاصيل
        </div>
      </div>
      <div style={{
        display: "grid", gap: 12,
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
      }}>
        {nodes.map((n) => {
          const moisturePct = n.moisture;
          const inRange = moisturePct >= n.idealMin && moisturePct <= n.idealMax;
          const tooDry = moisturePct < n.idealMin - 5;
          const tooWet = moisturePct > n.idealMax + 5;
          const barColor = tooDry ? "#e76f51" : tooWet ? "#219ebc" : inRange ? "#52b788" : "#ee9b00";

          const isSelected = focusedNode?.id === n.id;

          return (
            <div
              key={n.id}
              onClick={() => setSelectedNode(isSelected ? null : n.id)}
              style={{
                background: isSelected ? "linear-gradient(135deg,#f0fdf4,#dcfce7)" : "#fff",
                borderRadius: 14, padding: "14px",
                border: isSelected ? "2px solid #52b788" : "1px solid #e4e0d4",
                cursor: "pointer",
                transition: "all .2s",
                boxShadow: isSelected ? "0 4px 16px rgba(82,183,136,.25)" : "0 2px 8px rgba(27,67,50,.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: n.online ? "#1b4332" : "#9e2a2b",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#b7e4c7",
                }}>
                  {n.online ? <Sprout size={18} /> : <WifiOff size={16} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#1b4332" }}>{n.name}</div>
                  <div style={{ fontSize: 10.5, color: "#5c6f63", display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={10} /> {n.id} · محصول {n.crop}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  {n.online ? (
                    <>
                      <Signal size={14} color="#52b788" />
                      <span style={{ fontSize: 9, color: "#52b788", fontWeight: 700 }}>متصل</span>
                    </>
                  ) : (
                    <>
                      <WifiOff size={14} color="#e76f51" />
                      <span style={{ fontSize: 9, color: "#e76f51", fontWeight: 700 }}>غير متصل</span>
                    </>
                  )}
                </div>
              </div>

              {/* moisture bar */}
              <div style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "#5c6f63", marginBottom: 3 }}>
                  <span>الرطوبة</span>
                  <span style={{ fontWeight: 700, color: "#1b4332" }}>{moisturePct.toFixed(0)}%</span>
                </div>
                <div style={{ height: 8, background: "#f0eee4", borderRadius: 4, position: "relative", overflow: "hidden" }}>
                  <div style={{
                    height: "100%", width: `${clamp(moisturePct, 0, 100)}%`,
                    background: barColor, borderRadius: 4,
                    transition: "width .4s",
                  }} />
                  {/* ideal range marker */}
                  <div style={{
                    position: "absolute", top: 0, bottom: 0,
                    insetInlineStart: `${n.idealMin}%`,
                    width: `${n.idealMax - n.idealMin}%`,
                    background: "rgba(82,183,136,.18)",
                    borderInline: "1px dashed #52b788",
                  }} />
                </div>
                <div style={{ fontSize: 9.5, color: "#7a8f80", marginTop: 2 }}>
                  النطاق المثالي: {n.idealMin}–{n.idealMax}%
                </div>
              </div>

              {/* secondary stats */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                <MiniStat icon={Thermometer} value={n.temp.toFixed(0)} unit="°" color="#e76f51" />
                <MiniStat icon={Gauge} value={n.ec.toFixed(1)} unit="EC" color="#b8860b" />
                <MiniStat icon={Battery} value={n.battery.toFixed(0)} unit="%" color="#52b788" />
              </div>

              {n.online && (
                <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 8, fontSize: 10, color: "#7a8f80" }}>
                  <Zap size={10} color="#f4a261" />
                  شمس {n.solarV.toFixed(1)}V · رطوبة جوية {n.humidity.toFixed(0)}%
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Selected node detail chart ── */}
      {focusedNode && (
        <div style={{
          marginTop: 20, background: "#fff", borderRadius: 14, padding: "16px 18px",
          border: "2px solid #52b788",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#1b4332" }}>
                <Sprout size={14} style={{ verticalAlign: "middle", marginInlineEnd: 6 }} />
                {focusedNode.name} — قراءات تفصيلية
              </div>
              <div style={{ fontSize: 11, color: "#5c6f63" }}>
                محصول {focusedNode.crop} · النطاق المثالي {focusedNode.idealMin}–{focusedNode.idealMax}% رطوبة
              </div>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              style={{
                background: "#f5f3ec", border: "1px solid #e4e0d4", borderRadius: 8,
                padding: "6px 12px", fontSize: 11, fontWeight: 700, color: "#1b4332",
                cursor: "pointer",
              }}
            >
              إغلاق ×
            </button>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={[
                { name: "الرطوبة%", value: focusedNode.moisture, min: focusedNode.idealMin, max: focusedNode.idealMax, color: "#2d6a4f" },
                { name: "الحرارة°م", value: focusedNode.temp, min: 18, max: 32, color: "#e76f51" },
                { name: "رطوبة جوية%", value: focusedNode.humidity, min: 40, max: 70, color: "#219ebc" },
                { name: "EC mS/cm ×20", value: focusedNode.ec * 20, min: 20, max: 50, color: "#b8860b" },
                { name: "البطارية%", value: focusedNode.battery, min: 30, max: 100, color: "#52b788" },
                { name: "الشمس V ×10", value: focusedNode.solarV * 10, min: 30, max: 70, color: "#f4a261" },
              ]}
              margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
            >
              <CartesianGrid strokeDasharray="3 4" stroke="#e4e0d4" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#1b4332", fontFamily: "Cairo", fontWeight: 600 }} />
              <YAxis tick={{ fontSize: 10, fill: "#5c6f63", fontFamily: "Cairo" }} />
              <Tooltip
                contentStyle={{ background: "#1b4332", border: "none", borderRadius: 8, color: "#f5f3ec", fontSize: 11, direction: "rtl" }}
                labelStyle={{ color: "#b7e4c7" }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {[
                  { v: focusedNode.moisture, min: focusedNode.idealMin, max: focusedNode.idealMax },
                  { v: focusedNode.temp, min: 18, max: 32 },
                  { v: focusedNode.humidity, min: 40, max: 70 },
                  { v: focusedNode.ec * 20, min: 20, max: 50 },
                  { v: focusedNode.battery, min: 30, max: 100 },
                  { v: focusedNode.solarV * 10, min: 30, max: 70 },
                ].map((d, i) => (
                  <Cell key={i} fill={d.v < d.min || d.v > d.max ? "#e76f51" : i === 0 ? "#2d6a4f" : i === 1 ? "#e76f51" : i === 2 ? "#219ebc" : i === 3 ? "#b8860b" : i === 4 ? "#52b788" : "#f4a261"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* live indicator */}
      <div style={{
        position: "fixed", bottom: 14, insetInlineEnd: 14,
        background: "rgba(27,67,50,0.92)", color: "#b7e4c7",
        padding: "7px 14px", borderRadius: 20, fontSize: 11, fontWeight: 700,
        display: "flex", alignItems: "center", gap: 6,
        boxShadow: "0 4px 14px rgba(0,0,0,.2)",
        zIndex: 50,
      }}>
        <span style={{
          width: 7, height: 7, borderRadius: "50%", background: "#52b788",
        }} className="ag-pulse" />
        مباشر · {new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
      </div>
    </div>
  );
}

function MiniStat({ icon: Icon, value, unit, color }) {
  return (
    <div style={{
      background: "#f9f8f3", borderRadius: 8, padding: "6px 4px",
      textAlign: "center", fontSize: 10,
    }}>
      <Icon size={12} color={color} style={{ marginInline: "auto", marginInlineStart: "auto", display: "block" }} />
      <div style={{ fontWeight: 800, fontSize: 12, color: "#1b4332", marginTop: 2 }}>
        {value}<span style={{ fontSize: 9, color: "#5c6f63", marginInlineStart: 2 }}>{unit}</span>
      </div>
    </div>
  );
}
