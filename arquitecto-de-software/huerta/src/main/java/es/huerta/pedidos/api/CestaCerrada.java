package es.huerta.pedidos.api;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Lo que otros contextos pueden saber de una cesta. Gramos por producto. */
public record CestaCerrada(UUID id, int hogar, Map<String, Integer> gramos, long centimos, Instant cuando) {}
