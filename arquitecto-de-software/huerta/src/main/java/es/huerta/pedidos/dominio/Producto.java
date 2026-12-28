package es.huerta.pedidos.dominio;

import es.huerta.comun.Dinero;

public record Producto(String nombre, Dinero porKilo) {}
