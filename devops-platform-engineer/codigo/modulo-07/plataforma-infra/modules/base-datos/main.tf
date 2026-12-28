resource "aws_db_subnet_group" "this" {
  name       = var.nombre
  subnet_ids = var.subredes_privadas
}

resource "aws_security_group" "this" {
  name_prefix = "${var.nombre}-bd-"
  description = "Base de datos ${var.nombre}: solo acepta a las tareas"
  vpc_id      = var.vpc_id
  lifecycle {
    create_before_destroy = true
  }
}

# El puerto de PostgreSQL solo se abre al grupo de seguridad de las tareas, no a un rango de IP.
resource "aws_vpc_security_group_ingress_rule" "desde_tareas" {
  security_group_id            = aws_security_group.this.id
  description                  = "PostgreSQL desde las tareas"
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
  referenced_security_group_id = var.sg_cliente_id
}

resource "aws_db_instance" "this" {
  identifier     = var.nombre
  engine         = "postgres"
  engine_version = var.version_postgres
  instance_class = var.clase

  allocated_storage     = var.almacenamiento_gb
  max_allocated_storage = var.almacenamiento_max_gb
  storage_type          = "gp3"
  storage_encrypted     = true

  db_name  = var.nombre_bd
  username = var.usuario

  # RDS genera la contraseña, la guarda en Secrets Manager y la rota: Terraform nunca la ve.
  manage_master_user_password = true

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [aws_security_group.this.id]
  publicly_accessible    = false
  multi_az               = var.multi_az

  backup_retention_period    = var.copias_dias
  auto_minor_version_upgrade = true
  copy_tags_to_snapshot      = true

  # En prod, protegida y con una copia final al destruir; en el laboratorio, sin copia que cobre.
  deletion_protection       = var.proteger
  skip_final_snapshot       = var.sin_copia_final
  final_snapshot_identifier = var.sin_copia_final ? null : "${var.nombre}-final"
}
