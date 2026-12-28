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

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.this.arn
  port              = 80
  protocol          = "HTTP"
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
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "ARM64"
  }
  container_definitions = jsonencode([{
    name         = "api"
    image        = var.imagen
    essential    = true
    portMappings = [{ containerPort = var.puerto }]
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

  depends_on = [aws_lb_listener.http]
}
