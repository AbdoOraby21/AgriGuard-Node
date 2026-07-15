import AgriGuard3DTeardown from "./components/agriguard-3d-teardown.jsx";

export default function App() {
  return (
    <div style={{ minHeight: "100vh", background: "#F5F3EC" }}>
      {/* ── Simple header ── */}
      <header
        style={{
          background: "linear-gradient(135deg,#1B4332 0%,#2D6A4F 100%)",
          boxShadow: "0 4px 20px rgba(27,67,50,0.25)",
          padding: "14px 24px",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            width: 42, height: 42, borderRadius: 10,
            background: "rgba(183,228,199,0.15)",
            border: "1px solid rgba(183,228,199,0.3)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22,
          }}
        >
          🌱
        </div>
        <div>
          <div style={{ color: "#F5F3EC", fontWeight: 900, fontSize: 18, lineHeight: 1.15 }}>
            AgriGuard Node v1.0
          </div>
          <div style={{ color: "#B7E4C7", fontSize: 12, fontWeight: 600, marginTop: 2 }}>
            عرض تفكيكي ثلاثي الأبعاد — اسحب للتدوير · مرر الماوس على المكونات لإضاءتها
          </div>
        </div>
        <div style={{
          marginInlineStart: "auto",
          display: "flex", alignItems: "center", gap: 8,
          background: "rgba(0,0,0,.2)", padding: "6px 14px", borderRadius: 20,
          color: "#B7E4C7", fontSize: 11.5, fontWeight: 700,
        }}>
          <span style={{
            width: 7, height: 7, borderRadius: "50%",
            background: "#52b788", boxShadow: "0 0 0 3px #52b78844",
          }} className="ag-pulse" />
          جاهز للعرض
        </div>
      </header>

      <main style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 20px 40px" }}>
        <AgriGuard3DTeardown />
      </main>
    </div>
  );
}
