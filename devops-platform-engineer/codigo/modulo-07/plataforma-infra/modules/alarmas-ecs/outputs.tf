output "tema_arn" {
  description = "Tema de SNS donde llegan los avisos."
  value       = aws_sns_topic.avisos.arn
}

output "alarmas" {
  description = "Nombres de las tres alarmas."
  value = [
    aws_cloudwatch_metric_alarm.cpu_alta.alarm_name,
    aws_cloudwatch_metric_alarm.memoria_alta.alarm_name,
    aws_cloudwatch_metric_alarm.tareas_que_faltan.alarm_name,
  ]
}
