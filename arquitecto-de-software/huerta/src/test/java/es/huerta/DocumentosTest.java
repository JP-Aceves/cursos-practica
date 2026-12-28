package es.huerta;

import static org.junit.jupiter.api.Assertions.*;

import com.structurizr.dsl.StructurizrDslParser;
import java.io.File;
import java.nio.file.*;
import java.util.*;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/** Los dibujos se leen y las decisiones están completas. */
class DocumentosTest {
    static List<String> repasar(String nombre, String texto) {
        var mal = new ArrayList<String>();
        if (!nombre.matches("\\d{4}-[a-z0-9-]+\\.md")) mal.add("nombre");
        if (!texto.contains("# " + nombre.substring(0, 4) + " · ")) mal.add("título");
        if (!Pattern.compile("- Estado: (propuesta|aceptada|sustituida por \\d{4})").matcher(texto).find()) mal.add("estado");
        for (var s : List.of("Contexto", "Opciones", "Decisión", "Consecuencias")) if (!texto.contains("\n## " + s + "\n")) mal.add(s);
        if (Pattern.compile("(?m)^\\d\\. ").matcher(texto).results().count() < 2) mal.add("dos opciones");
        return mal;
    }

    @Test void las_decisiones_estan_completas() throws Exception {
        try (var ficheros = Files.list(Path.of("docs/adr"))) {
            for (var f : ficheros.sorted().toList())
                assertEquals(List.of(), repasar(f.getFileName().toString(), Files.readString(f)), f.toString());
        }
    }

    @Test void una_a_medias_no_pasa() {
        assertEquals(List.of("estado", "Opciones", "Consecuencias", "dos opciones"),
            repasar("0009-usar-kafka.md", "# 0009 · Usar Kafka\n\n## Contexto\n\nLo usa todo el mundo.\n\n## Decisión\n\nKafka.\n"));
    }

    @Test void el_dibujo_se_puede_leer_y_no_miente() throws Exception {
        var lector = new StructurizrDslParser();
        lector.parse(new File("docs/arquitectura/workspace.dsl"));
        var huerta = lector.getWorkspace().getModel().getSoftwareSystemWithName("Huerta");
        assertEquals(6, huerta.getContainers().size());
        // lo que el dibujo llama App son estas carpetas
        for (var modulo : List.of("pedidos", "almacen", "reparto")) assertTrue(Files.isDirectory(Path.of("src/main/java/es/huerta", modulo)));
    }
}
