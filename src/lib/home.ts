import { useProgress } from "@/contexts/ProgressContext";

/** ¿La persona ya empezó a estudiar en este dispositivo? (la portada ofrece «Continuar estudiando»). */
export function useHasStudyProgress(): boolean {
  const { progress, loaded } = useProgress();
  return (
    loaded &&
    (progress.totalXp > 0 ||
      progress.completedLessons.length > 0 ||
      progress.hasCompletedOnboarding ||
      progress.streakState.current > 0)
  );
}

/**
 * Destino del logo y de «Inicio». El enlace público (el que ven los buscadores y quien aún no empezó) es «/»,
 * la portada. Quien ya tiene progreso va directo a su tablero (/inicio, que no se indexa).
 */
export function useHomeHref(): "/" | "/inicio" {
  return useHasStudyProgress() ? "/inicio" : "/";
}
