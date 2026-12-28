package senda

import kotlin.test.*

class RutaTest {
    @Test fun `una ruta que no existe se dice, no revienta`() =
        assertEquals("Ruta no encontrada", ficha(null))

    @Test fun `sin aviso no se menciona el aviso`() =
        assertFalse("AVISO" in ficha(RUTAS[0]))

    @Test fun `la subida cuenta`() {
        val llana = Ruta(0, "x", 10.0, 0, Dificultad.FACIL)
        assertEquals(120, llana.minutos)
        assertEquals(180, llana.copy(desnivel = 600).minutos)
    }

    @Test fun `caben solo las que caben, de corta a larga`() =
        assertEquals(listOf(2, 4, 1), RUTAS.que(caben = 150).map { it.id })
}
