import { useState } from "react";
import { Outlet } from "react-router-dom";
import PublicNav from "./PublicNav";
import SiteFooter from "./SiteFooter";
import ZaloQRModal from "../common/ZaloQRModal";

/** Outlet context exposed to every public marketing page. */
export interface PublicOutletContext {
  openZalo: () => void;
}

/**
 * Shared shell for the public marketing surface: fixed nav + footer + a single
 * Zalo modal instance. Pages read `openZalo` via useOutletContext.
 */
export default function PublicLayout() {
  const [showZalo, setShowZalo] = useState(false);
  const openZalo = () => setShowZalo(true);

  return (
    <div className="min-h-screen bg-ink-950">
      <PublicNav onRegister={openZalo} />
      <main>
        <Outlet context={{ openZalo } satisfies PublicOutletContext} />
      </main>
      <SiteFooter onRegister={openZalo} />
      <ZaloQRModal isOpen={showZalo} onClose={() => setShowZalo(false)} />
    </div>
  );
}
