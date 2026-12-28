package es.huerta;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.*;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packages = "es.huerta", importOptions = ImportOption.DoNotIncludeTests.class)
class FronterasTest {
    @ArchTest static final ArchRule el_dominio_no_sabe_donde_vive = noClasses()
        .that().resideInAPackage("..dominio..")
        .should().dependOnClassesThat().resideInAnyPackage("..aplicacion..", "..adaptadores..", "java.sql..", "java.net..");

    @ArchTest static final ArchRule el_caso_de_uso_no_elige_base = noClasses()
        .that().resideInAPackage("..aplicacion..")
        .should().dependOnClassesThat().resideInAnyPackage("..adaptadores..", "java.sql..");

    @ArchTest static final ArchRule a_pedidos_se_entra_por_la_puerta = noClasses()
        .that().resideOutsideOfPackage("es.huerta.pedidos..")
        .should().dependOnClassesThat().resideInAnyPackage(
            "es.huerta.pedidos.dominio..", "es.huerta.pedidos.aplicacion..", "es.huerta.pedidos.adaptadores..");

    @ArchTest static final ArchRule sin_circulos = slices().matching("es.huerta.(*)..").should().beFreeOfCycles();
}
