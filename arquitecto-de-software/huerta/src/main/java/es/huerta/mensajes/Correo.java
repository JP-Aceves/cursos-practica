package es.huerta.mensajes;

import com.rabbitmq.client.*;
import java.io.IOException;
import java.util.Map;
import java.util.function.Consumer;

/** RabbitMQ. Cada cola tiene detrás otra para lo que falla siempre. */
public final class Correo implements AutoCloseable {
    private final Connection conexion;
    private final Channel canal;

    public Correo() throws Exception {
        var f = new ConnectionFactory();
        f.setHost(System.getenv().getOrDefault("CORREO", "localhost"));
        conexion = f.newConnection();
        canal = conexion.createChannel();
        canal.confirmSelect();                                   // que RabbitMQ diga «lo tengo»
        canal.basicQos(20);
    }

    public void cola(String nombre) throws IOException {
        canal.queueDeclare(nombre + ".apartados", true, false, false, Map.of("x-queue-type", "quorum"));
        canal.queueDeclare(nombre, true, false, false, Map.of("x-queue-type", "quorum", "x-delivery-limit", 3,
            "x-dead-letter-exchange", "", "x-dead-letter-routing-key", nombre + ".apartados"));
    }

    public void enviar(String cola, String texto) {
        try {
            canal.basicPublish("", cola, MessageProperties.PERSISTENT_TEXT_PLAIN, texto.getBytes("UTF-8"));
            canal.waitForConfirmsOrDie(5000);
        } catch (Exception e) { throw new IllegalStateException("RabbitMQ no lo ha confirmado", e); }
    }

    public void escuchar(String cola, Consumer<String> trabajo) throws IOException {
        canal.basicConsume(cola, false, (etiqueta, m) -> {
            try {
                trabajo.accept(new String(m.getBody(), "UTF-8"));
                canal.basicAck(m.getEnvelope().getDeliveryTag(), false);       // después de guardar
            } catch (RuntimeException e) {
                canal.basicReject(m.getEnvelope().getDeliveryTag(), true);     // otra vez; al cuarto fallo, apartado
            }
        }, etiqueta -> {});
    }

    public long cuantos(String cola) throws IOException { return canal.messageCount(cola); }
    public void borrar(String cola) throws IOException { canal.queueDelete(cola); canal.queueDelete(cola + ".apartados"); }
    @Override public void close() throws IOException { conexion.close(); }
}
