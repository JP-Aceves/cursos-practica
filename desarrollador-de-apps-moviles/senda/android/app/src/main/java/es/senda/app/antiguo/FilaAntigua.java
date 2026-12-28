package es.senda.app.antiguo;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.CheckBox;
import android.widget.TextView;
import es.senda.app.R;
import senda.Ruta;

/** Una fila como se escribía antes de Compose. Está para aprender a leerla. */
public final class FilaAntigua {
    public interface AlMarcar { void marcar(int id); }

    public static View crear(ViewGroup padre, Ruta ruta, AlMarcar alMarcar) {
        View fila = LayoutInflater.from(padre.getContext()).inflate(R.layout.fila_antigua, padre, false);
        TextView nombre = fila.findViewById(R.id.nombre);
        CheckBox hecha = fila.findViewById(R.id.hecha);
        nombre.setText(ruta.getNombre());
        hecha.setChecked(ruta.getHecha());
        hecha.setContentDescription(ruta.getNombre() + ", hecha");
        hecha.setOnCheckedChangeListener((boton, marcada) -> alMarcar.marcar(ruta.getId()));
        return fila;
    }

    private FilaAntigua() { }
}
