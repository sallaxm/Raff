import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const GRADIENT = "linear-gradient(135deg, #ff6fb1 0%, #a77bff 50%, #4f8cff 100%)";

function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 64,
          height: 64,
          borderRadius: 15,
          backgroundImage: GRADIENT,
        }}
      >
        <svg width="38" height="38" viewBox="0 0 18 18">
          <rect x="2" y="3.5" width="14" height="11" rx="2.5" fill="white" fillOpacity="0.95" />
          <rect x="4.5" y="7" width="6" height="1.4" rx="0.7" fill="#a77bff" />
          <rect x="4.5" y="9.8" width="9" height="1.4" rx="0.7" fill="#a77bff" fillOpacity="0.55" />
        </svg>
      </div>
      <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#000", letterSpacing: -1 }}>Raff</div>
    </div>
  );
}

/**
 * Share card: brand gradient frame, white sheet, optional course-code pill,
 * a big title and a subtitle line. Used for the home page and each course.
 */
export function ogCard({ code, title, subtitle }: { code?: string; title: string; subtitle: string }) {
  const long = title.length > 48;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", padding: 36, backgroundImage: GRADIENT }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            padding: "56px 64px",
            borderRadius: 40,
            background: "rgba(255,255,255,0.94)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {code ? (
              <div style={{ display: "flex" }}>
                <div
                  style={{
                    display: "flex",
                    padding: "10px 22px",
                    borderRadius: 16,
                    background: "#e5f1ff",
                    color: "#007aff",
                    fontSize: 40,
                    fontWeight: 700,
                    letterSpacing: 1,
                  }}
                >
                  {code}
                </div>
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                fontSize: long ? 58 : 72,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: -2,
                color: "#000",
                maxWidth: 1000,
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", fontSize: 34, color: "#3c3c43", lineHeight: 1.3, maxWidth: 1000 }}>
              {subtitle}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Logo />
            <div style={{ display: "flex", fontSize: 28, color: "#6e6e73" }}>For UDST students</div>
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
