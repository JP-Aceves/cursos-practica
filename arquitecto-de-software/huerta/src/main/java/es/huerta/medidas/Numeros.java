package es.huerta.medidas;

public final class Numeros {
    static double serie(double... d) { double r = 1; for (double x : d) r *= x; return r; }
    static double paralelo(double... d) { double f = 1; for (double x : d) f *= 1 - x; return 1 - f; }

    public static void main(String[] a) {
        int hogares = 12_000, tocanPorHogar = 6, lecturasPorCambio = 10, bytes = 400;
        double enLaUltimaHora = 0.35, pico = 5;

        double cambiosHora = hogares * tocanPorHogar * enLaUltimaHora;
        double cambiosS = cambiosHora / 3600 * pico;
        System.out.printf("Cambios en el peor minuto   %6.0f por segundo%n", cambiosS);
        System.out.printf("Lecturas en el peor minuto  %6.0f por segundo%n", cambiosS * lecturasPorCambio);
        System.out.printf("Guardar cinco años          %6.1f GB%n",
            hogares * 52.0 * 5 * 10 * bytes / 1e9);                    // diez líneas por cesta

        double app = 0.995, base = 0.9995;
        System.out.printf("Una app y una base          %.3f %%  %.1f h al año%n",
            100 * serie(app, base), 8760 * (1 - serie(app, base)));
        System.out.printf("Dos apps y una base         %.3f %%  %.1f h al año%n",
            100 * serie(paralelo(app, app), base), 8760 * (1 - serie(paralelo(app, app), base)));
        System.out.printf("Fallos que caben con 99,9 %% de 2.000.000: %d%n", Math.round(2_000_000 * 0.001));
    }
}
