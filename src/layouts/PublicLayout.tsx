import { Outlet } from "react-router-dom";
import { TopNav, BottomNav } from "../components/navigation/TopNav";
import { Footer } from "../components/navigation/Footer";

/** Public site layout: top navigation, content, footer, mobile bottom nav. */
export function PublicLayout() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <TopNav />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
    </div>
  );
}
