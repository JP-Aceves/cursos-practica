-- Las tablas tal como salen de la caja y de la web. Precios con IVA.
drop schema if exists origen cascade;
create schema origen;
set search_path to origen;

create table tiendas (
  tienda_id int primary key, nombre text not null, ciudad text not null,
  zona text not null, apertura date not null);
create table productos (
  producto_id int primary key, nombre text not null, categoria text not null,
  precio numeric(8,2) not null, coste numeric(8,2) not null);
create table cambios (
  producto_id int references productos, fecha date not null,
  antes text not null, despues text not null);
create table clientes (
  cliente_id int primary key, alta date not null, ciudad text not null, canal text not null);
create table pedidos (
  pedido_id int primary key, momento timestamp not null,
  tienda_id int not null references tiendas, cliente_id int references clientes);
create table lineas (
  pedido_id int references pedidos, linea int, producto_id int not null references productos,
  unidades int not null, precio numeric(8,2) not null, descuento numeric(4,2) not null,
  primary key (pedido_id, linea));
create table devoluciones (
  devolucion_id int primary key, pedido_id int not null, linea int not null,
  fecha date not null, unidades int not null,
  foreign key (pedido_id, linea) references lineas);
create table visitas (
  fecha date, tienda_id int references tiendas, visitas int not null,
  primary key (fecha, tienda_id));
create table objetivos (
  mes date, tienda_id int references tiendas, objetivo int not null,
  primary key (mes, tienda_id));
create table contabilidad (
  mes date, tienda_id int references tiendas, ventas numeric(12,2) not null,
  primary key (mes, tienda_id));
create table existencias (
  fecha date, tienda_id int references tiendas, producto_id int references productos,
  unidades int not null, primary key (fecha, tienda_id, producto_id));

copy tiendas from '/datos/tiendas.csv' csv header;
copy productos from '/datos/productos.csv' csv header;
copy cambios from '/datos/cambios.csv' csv header;
copy clientes from '/datos/clientes.csv' csv header;
copy pedidos from '/datos/pedidos.csv' csv header;
copy lineas from '/datos/lineas.csv' csv header;
copy devoluciones from '/datos/devoluciones.csv' csv header;
copy visitas from '/datos/visitas.csv' csv header;
copy objetivos from '/datos/objetivos.csv' csv header;
copy contabilidad from '/datos/contabilidad.csv' csv header;
copy existencias from '/datos/existencias.csv' csv header;
analyze;
