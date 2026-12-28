package es.huerta.avisos;

import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;
import java.util.List;

/** Lo que hace un framework por dentro: un objeto que se pone delante de otro. */
public final class Cronometro {
    @SuppressWarnings("unchecked")
    public static <T> T delante(Class<T> tipo, T real, List<String> apuntes) {
        return (T) Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[] {tipo}, (p, metodo, args) -> {
            apuntes.add(metodo.getName());
            try {
                return metodo.invoke(real, args);
            } catch (InvocationTargetException e) {
                throw e.getCause();
            }
        });
    }
}
