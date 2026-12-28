import { ImageResponse } from "next/og";

export const alt = "WacaLaku — Analitik CSV Kasir F&B 100% Lokal";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#F8F8FA",
          fontFamily: "sans-serif",
          border: "1px solid #E4E4E7",
        }}
      >
        {/* Header Logo */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #E4E4E7",
            paddingBottom: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="7" width="2.2" height="10" rx="0.5" fill="#141519" />
              <rect x="6.5" y="4" width="2.2" height="16" rx="0.5" fill="#141519" />
              <rect x="11" y="7" width="2.2" height="12" rx="0.5" fill="#141519" />
              <rect x="15.5" y="3" width="2.2" height="17" rx="0.5" fill="#141519" />
              <rect x="20" y="8" width="2.2" height="8" rx="0.5" fill="#141519" />
            </svg>
            <div
              style={{
                display: "flex",
                fontSize: "34px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#141519",
              }}
            >
              WacaLaku
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              borderRadius: "2px",
              border: "1px solid #E4E4E7",
              backgroundColor: "#FFFFFF",
              fontSize: "16px",
              fontWeight: 600,
              color: "#52525B",
              letterSpacing: "0.04em",
            }}
          >
            01 / 100% LOKAL DI BROWSER
          </div>
        </div>

        {/* Hero Headline + Mini Swiss Dark Card */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "40px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: "640px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "62px",
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: "-0.038em",
                color: "#141519",
              }}
            >
              <span>Baca pola kasir.</span>
              <span>Putuskan lebih cepat.</span>
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                marginTop: "28px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "2px",
                  backgroundColor: "#141519",
                  fontSize: "18px",
                  fontWeight: 600,
                  color: "#FFFFFF",
                }}
              >
                Peta Menu &amp; Stok
              </div>
              <div
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "2px",
                  backgroundColor: "#F5F3FF",
                  border: "1px solid #C4B5FD",
                  fontSize: "18px",
                  fontWeight: 600,
                  color: "#7C3AED",
                }}
              >
                Bundling &amp; Laporan PDF
              </div>
            </div>
          </div>

          {/* Mini Swiss Charcoal Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "380px",
              padding: "28px",
              borderRadius: "4px",
              border: "1px solid #27272A",
              backgroundColor: "#141519",
              color: "#FFFFFF",
            }}
          >
            <span style={{ fontSize: "16px", color: "#A1A1AA" }}>
              Top Bundling
            </span>
            <span
              style={{
                fontSize: "26px",
                fontWeight: 700,
                marginTop: "8px",
                letterSpacing: "-0.02em",
              }}
            >
              Toast Kaya + Matcha
            </span>
            <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
              <span
                style={{
                  padding: "5px 12px",
                  borderRadius: "2px",
                  backgroundColor: "rgba(124, 58, 237, 0.22)",
                  border: "1px solid rgba(124, 58, 237, 0.55)",
                  color: "#C4B5FD",
                  fontSize: "15px",
                  fontWeight: 700,
                }}
              >
                Lift 3.68x
              </span>
              <span
                style={{
                  padding: "5px 12px",
                  borderRadius: "2px",
                  backgroundColor: "rgba(16, 185, 129, 0.16)",
                  border: "1px solid rgba(16, 185, 129, 0.45)",
                  color: "#34D399",
                  fontSize: "15px",
                  fontWeight: 700,
                }}
              >
                +10,0% Omzet
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "10px",
                height: "68px",
                marginTop: "24px",
              }}
            >
              {[28, 46, 58, 34, 24, 30, 52, 62].map((h, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: `${h}px`,
                    borderRadius: "2px",
                    backgroundColor:
                      i >= 3 && i <= 5 ? "#7C3AED" : "rgba(255,255,255,0.22)",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
