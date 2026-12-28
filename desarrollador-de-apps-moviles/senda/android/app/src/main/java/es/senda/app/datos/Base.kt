package es.senda.app.datos

import android.content.Context
import androidx.room3.Dao
import androidx.room3.Database
import androidx.room3.Entity
import androidx.room3.PrimaryKey
import androidx.room3.Query
import androidx.room3.Room
import androidx.room3.RoomDatabase
import androidx.room3.Transaction
import androidx.room3.Upsert
import androidx.room3.migration.Migration
import androidx.sqlite.SQLiteConnection
import androidx.sqlite.driver.AndroidSQLiteDriver
import androidx.sqlite.execSQL
import kotlinx.coroutines.flow.Flow
import senda.Dificultad
import senda.Ruta

@Entity(tableName = "rutas")
data class RutaFila(
    @PrimaryKey val id: Int,
    val nombre: String,
    val km: Double,
    val desnivel: Int,
    val dificultad: Dificultad,
    val aviso: String?,
)

@Entity(tableName = "hechas")
data class HechaFila(@PrimaryKey val ruta: Int)

data class RutaConMarca(
    val id: Int, val nombre: String, val km: Double, val desnivel: Int,
    val dificultad: Dificultad, val aviso: String?, val hecha: Boolean,
) {
    fun aRuta() = Ruta(id, nombre, km, desnivel, dificultad, aviso, hecha)
}

@Dao
interface RutasDao {
    @Query("""
        SELECT r.*, h.ruta IS NOT NULL AS hecha
        FROM rutas r LEFT JOIN hechas h ON h.ruta = r.id ORDER BY r.nombre
    """)
    fun observar(): Flow<List<RutaConMarca>>

    @Upsert suspend fun guardar(filas: List<RutaFila>)
    @Query("DELETE FROM rutas WHERE id NOT IN (:vivas)") suspend fun borrarLasQueNo(vivas: List<Int>)

    @Transaction
    suspend fun reemplazar(filas: List<RutaFila>) {
        guardar(filas)
        borrarLasQueNo(filas.map { it.id })
    }

    @Query("SELECT COUNT(*) FROM hechas WHERE ruta = :id") suspend fun estaHecha(id: Int): Int
    @Upsert suspend fun hacer(h: HechaFila)
    @Query("DELETE FROM hechas WHERE ruta = :id") suspend fun deshacer(id: Int)

    @Transaction
    suspend fun alternar(id: Int) = if (estaHecha(id) > 0) deshacer(id) else hacer(HechaFila(id))
}

@Database(entities = [RutaFila::class, HechaFila::class, SalidaFila::class], version = 2, exportSchema = false)
abstract class Base : RoomDatabase() {
    abstract fun rutas(): RutasDao
    abstract fun salidas(): SalidasDao
}

/** La 2 añade las salidas. Lo que ya había no se toca. */
val DE_1_A_2 = object : Migration(1, 2) {
    override suspend fun migrate(connection: SQLiteConnection) = connection.execSQL(
        "CREATE TABLE salidas (id TEXT NOT NULL, ruta INTEGER NOT NULL, minutos INTEGER NOT NULL, " +
            "envio TEXT NOT NULL, PRIMARY KEY(id))",
    )
}

fun abrirBase(contexto: Context): Base =
    Room.databaseBuilder<Base>(contexto, "senda.db")
        .setDriver(AndroidSQLiteDriver()).addMigrations(DE_1_A_2).build()
