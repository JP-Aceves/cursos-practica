resource "aws_sns_topic" "avisos" {
  name = "${var.nombre}-avisos"
}

# Una suscripción por correo queda pendiente hasta que la persona pulsa el enlace de confirmación.
resource "aws_sns_topic_subscription" "correo" {
  for_each  = toset(var.correos)
  topic_arn = aws_sns_topic.avisos.arn
  protocol  = "email"
  endpoint  = each.value
}

locals {
  dimensiones = { ClusterName = var.cluster, ServiceName = var.servicio }
}

# CPU usada sobre CPU reservada, en porcentaje. Container Insights publica las dos.
resource "aws_cloudwatch_metric_alarm" "cpu_alta" {
  alarm_name          = "${var.nombre}-cpu-alta"
  alarm_description   = "CPU de la tarea por encima del ${var.umbral_cpu} % de lo reservado."
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.umbral_cpu
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.avisos.arn]
  ok_actions          = [aws_sns_topic.avisos.arn]

  metric_query {
    id          = "porcentaje"
    expression  = "100 * usada / reservada"
    label       = "CPU usada (%)"
    return_data = true
  }
  metric_query {
    id = "usada"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "CpuUtilized"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
  metric_query {
    id = "reservada"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "CpuReserved"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
}

resource "aws_cloudwatch_metric_alarm" "memoria_alta" {
  alarm_name          = "${var.nombre}-memoria-alta"
  alarm_description   = "Memoria de la tarea por encima del ${var.umbral_memoria} % de lo reservado."
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.umbral_memoria
  evaluation_periods  = 3
  datapoints_to_alarm = 3
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.avisos.arn]
  ok_actions          = [aws_sns_topic.avisos.arn]

  metric_query {
    id          = "porcentaje"
    expression  = "100 * usada / reservada"
    label       = "Memoria usada (%)"
    return_data = true
  }
  metric_query {
    id = "usada"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "MemoryUtilized"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
  metric_query {
    id = "reservada"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "MemoryReserved"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
}

# Tareas que faltan: las deseadas menos las que corren. Con datos ausentes, la alarma salta.
resource "aws_cloudwatch_metric_alarm" "tareas_que_faltan" {
  alarm_name          = "${var.nombre}-tareas-que-faltan"
  alarm_description   = "Hay menos tareas en marcha (RunningTaskCount) que deseadas (DesiredTaskCount)."
  comparison_operator = "GreaterThanThreshold"
  threshold           = 0
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  treat_missing_data  = "breaching"
  alarm_actions       = [aws_sns_topic.avisos.arn]
  ok_actions          = [aws_sns_topic.avisos.arn]

  metric_query {
    id          = "faltan"
    expression  = "deseadas - corriendo"
    label       = "Tareas que faltan"
    return_data = true
  }
  metric_query {
    id = "deseadas"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "DesiredTaskCount"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
  metric_query {
    id = "corriendo"
    metric {
      namespace   = "ECS/ContainerInsights"
      metric_name = "RunningTaskCount"
      dimensions  = local.dimensiones
      period      = 60
      stat        = "Average"
    }
  }
}
