import { motion, useReducedMotion } from "framer-motion";
import { IconLogo, IconLegal, IconHealthcare, IconEvents, IconVerification, IconLocation } from "../icons";

/** Original floating-card hero composition (no stock photography). */
export function HeroArt() {
  const reduce = useReducedMotion();
  const float = (delay: number, dur = 5) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -9, 0] },
          transition: { duration: dur, repeat: Infinity, delay, ease: "easeInOut" as const },
        };

  const card = (top: string, left: string, right: string, delay: number, dur = 5, bottom?: string) => ({
    position: "absolute" as const,
    top: bottom ? undefined : top,
    bottom,
    left,
    right,
  });

  return (
    <div className="hero-art" aria-hidden>
      {/* soft background blob */}
      <div
        style={{
          position: "absolute",
          inset: "10% 0 0 0",
          background: "radial-gradient(60% 55% at 60% 35%, var(--soft-green), transparent 70%)",
          filter: "blur(8px)",
        }}
      />

      <motion.div {...float(0)} style={card("6%", "4%", "22%", 0)}>
        <div className="float-card">
          <span className="fc-icon"><IconLogo size={24} /></span>
          <span>
            Find support near you
            <span className="fc-sub">Organizations · verified profiles</span>
          </span>
        </div>
      </motion.div>

      <motion.div {...float(1.1, 5.6)} style={card("26%", "38%", "2%", 1.1)}>
        <div className="float-card">
          <span className="fc-icon"><IconLegal size={22} /></span>
          <span>
            Legal support
            <span className="fc-sub">Free legal aid · rights education</span>
          </span>
        </div>
      </motion.div>

      <motion.div {...float(0.6, 6.2)} style={card("47%", "0%", "30%", 0.6)}>
        <div className="float-card">
          <span className="fc-icon"><IconHealthcare size={22} /></span>
          <span>
            Healthcare
            <span className="fc-sub">Clinics · maternal health · outreach</span>
          </span>
        </div>
      </motion.div>

      <motion.div {...float(1.8, 5.2)} style={card("66%", "30%", "6%", 1.8)}>
        <div className="float-card">
          <span className="fc-icon"><IconEvents size={22} /></span>
          <span>
            Upcoming event
            <span className="fc-sub">Know Your Rights workshop · Addis Ababa</span>
          </span>
        </div>
      </motion.div>

      <motion.div {...float(0.3, 4.6)} style={card("", "8%", "", 0.3, 4.6, "2%")}>
        <div className="float-card" style={{ border: "1px solid var(--accent)" }}>
          <span className="fc-icon" style={{ background: "var(--accent)", color: "var(--accent-ink)" }}>
            <IconVerification size={22} />
          </span>
          <span>
            Verified organization
            <span className="fc-sub">License checked by administrators</span>
          </span>
        </div>
      </motion.div>

      <motion.div {...float(2.3, 6.6)} style={card("40%", "", "26%", 2.3)}>
        <div className="float-card" style={{ padding: "10px 14px", borderRadius: "var(--radius-pill)" }}>
          <IconLocation size={17} />
          <span style={{ fontSize: 12.5 }}>Addis Ababa · Adama · Hawassa …</span>
        </div>
      </motion.div>
    </div>
  );
}
