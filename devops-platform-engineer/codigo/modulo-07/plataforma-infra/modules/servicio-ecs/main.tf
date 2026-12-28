resource "aws_cloudwatch_log_group" "this" {
  name              = "/ecs/${var.nombre}"
  retention_in_days = var.retencion_logs_dias
}

resource "aws_ecs_cluster" "this" {
  name = var.nombre
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# Rol de ejecución: lo usa ECS para bajar la imagen y escribir logs. No es el rol de la aplicación.
data "aws_iam_policy_document" "confianza_ecs" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ejecucion" {
  name               = "${var.nombre}-ejecucion"
  assume_role_policy = data.aws_iam_policy_document.confianza_ecs.json
}

resource "aws_iam_role_policy_attachment" "ejecucion" {
  role       = aws_iam_role.ejecucion.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

locals {
  # valueFrom puede llevar clave y versión tras el ARN (arn:...:secret:nombre-AbCdEf:clave::):
  # el permiso se da sobre el ARN del secreto, que son los siete primeros campos.
  secretos_arn = distinct([for v in values(var.secretos) : join(":", slice(split(":", v), 0, 7))])
}

# ECS lee los secretos al arrancar la tarea con el rol de ejecución, y solo los de esta lista.
data "aws_iam_policy_document" "ejecucion_secretos" {
  count = length(local.secretos_arn) == 0 ? 0 : 1
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = local.secretos_arn
  }
}

resource "aws_iam_role_policy" "ejecucion_secretos" {
  count  = length(local.secretos_arn) == 0 ? 0 : 1
  name   = "leer-secretos"
  role   = aws_iam_role.ejecucion.id
  policy = data.aws_iam_policy_document.ejecucion_secretos[0].json
}

data "aws_caller_identity" "actual" {}

# Rol de tarea: es el del código de la aplicación. La confianza se limita a esta cuenta.
data "aws_iam_policy_document" "confianza_tarea" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.actual.account_id]
    }
  }
}

resource "aws_iam_role" "tarea" {
  name               = "${var.nombre}-tarea"
  assume_role_policy = data.aws_iam_policy_document.confianza_tarea.json
}

resource "aws_iam_role_policy" "tarea" {
  count  = var.politica_tarea_json == null ? 0 : 1
  name   = "permisos-de-la-aplicacion"
  role   = aws_iam_role.tarea.id
  policy = var.politica_tarea_json
}

resource "aws_security_group" "balanceador" {
  name_prefix = "${var.nombre}-alb-"
  description = "Entrada del balanceador de ${var.nombre}"
  vpc_id      = var.vpc_id
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_vpc_security_group_ingress_rule" "balanceador_http" {
  security_group_id = aws_security_group.balanceador.id
  description       = "HTTP desde internet"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_ingress_rule" "balanceador_https" {
  count             = var.certificado_arn == null ? 0 : 1
  security_group_id = aws_security_group.balanceador.id
  description       = "HTTPS desde internet"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_security_group" "tareas" {
  name_prefix = "${var.nombre}-tareas-"
  description = "Tareas de ${var.nombre}: solo aceptan al balanceador"
  vpc_id      = var.vpc_id
  lifecycle {
    create_before_destroy = true
  }
}

# Las tareas solo aceptan tráfico del balanceador, no de internet.
resource "aws_vpc_security_group_ingress_rule" "tareas_desde_balanceador" {
  security_group_id            = aws_security_group.tareas.id
  description                  = "Solo desde el balanceador"
  ip_protocol                  = "tcp"
  from_port                    = var.puerto
  to_port                      = var.puerto
  referenced_security_group_id = aws_security_group.balanceador.id
}

resource "aws_vpc_security_group_egress_rule" "balanceador_a_tareas" {
  security_group_id            = aws_security_group.balanceador.id
  description                  = "Solo hacia las tareas"
  ip_protocol                  = "tcp"
  from_port                    = var.puerto
  to_port                      = var.puerto
  referenced_security_group_id = aws_security_group.tareas.id
}

resource "aws_vpc_security_group_egress_rule" "tareas_salida" {
  security_group_id = aws_security_group.tareas.id
  description       = "Salida abierta: las tareas bajan la imagen y escriben logs"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_lb" "this" {
  name                       = substr(var.nombre, 0, 32)
  load_balancer_type         = "application"
  drop_invalid_header_fields = true
  subnets                    = var.subredes_publicas
  security_groups            = [aws_security_group.balanceador.id]
}

resource "aws_lb_target_group" "this" {
  name_prefix = "tq-"
  port        = var.puerto
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.vpc_id
  health_check {
    path    = "/health"
    matcher = "200"
  }
  lifecycle {
    create_before_destroy = true
  }
}

# Con certificado, el puerto 80 solo redirige al 443; sin él, reenvía (solo para laboratorios sin dominio).
resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.this.arn
  port              = 80
  protocol          = "HTTP"

  dynamic "default_action" {
    for_each = var.certificado_arn == null ? [1] : []
    content {
      type             = "forward"
      target_group_arn = aws_lb_target_group.this.arn
    }
  }

  dynamic "default_action" {
    for_each = var.certificado_arn == null ? [] : [1]
    content {
      type = "redirect"
      redirect {
        port        = "443"
        protocol    = "HTTPS"
        status_code = "HTTP_301"
      }
    }
  }
}

resource "aws_lb_listener" "https" {
  count             = var.certificado_arn == null ? 0 : 1
  load_balancer_arn = aws_lb.this.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.certificado_arn
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.this.arn
  }
}

resource "aws_ecs_task_definition" "this" {
  family                   = var.nombre
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = var.cpu
  memory                   = var.memoria
  execution_role_arn       = aws_iam_role.ejecucion.arn
  task_role_arn            = aws_iam_role.tarea.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }
  container_definitions = jsonencode([{
    name         = "api"
    image        = var.imagen
    essential    = true
    portMappings = [{ containerPort = var.puerto }]
    # La imagen no escribe en disco: el sistema de ficheros va de solo lectura.
    readonlyRootFilesystem = true
    environment            = [for k, v in var.entorno_app : { name = k, value = v }]
    secrets                = [for k, v in var.secretos : { name = k, valueFrom = v }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.this.name
        awslogs-region        = var.region
        awslogs-stream-prefix = "api"
      }
    }
  }])
}

resource "aws_ecs_service" "this" {
  name            = "api"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.this.arn
  desired_count   = var.replicas
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = var.subredes_privadas
    security_groups  = [aws_security_group.tareas.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.this.arn
    container_name   = "api"
    container_port   = var.puerto
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  depends_on = [aws_lb_listener.http, aws_lb_listener.https]
}
