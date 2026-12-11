import type { ReactNode } from "react";
import { motion } from "framer-motion";

/**
 * Panel plegable que SIEMPRE está en el HTML (también en el prerender), aunque esté cerrado:
 * así los buscadores leen las definiciones y los consejos de los acordeones. Cerrado queda con
 * altura 0 y `visibility: hidden` (no se ve ni se enfoca con el teclado ni lo lee el lector de pantalla).
 * Debe usarse dentro de una página envuelta con `withMotion` (respeta «reducir movimiento»).
 */
export default function Collapse({ open, id, className = "", children }: { open: boolean; id?: string; className?: string; children: ReactNode }) {
  return (
    <motion.div
      id={id}
      initial={false}
      animate={
        open
          ? { height: "auto", opacity: 1, visibility: "visible" }
          : { height: 0, opacity: 0, transitionEnd: { visibility: "hidden" } }
      }
      transition={{ duration: 0.2 }}
      aria-hidden={!open}
      data-open={open ? "true" : "false"}
      className={`overflow-hidden ${className}`}
    >
      {children}
    </motion.div>
  );
}
