mock_provider "aws" {}

variables {
  nombre   = "plataforma-test"
  cluster  = "plataforma-test-taquilla"
  servicio = "api"
  correos  = ["alumno@example.com"]
}

run "tres_alarmas_con_aviso_al_tema" {
  command = plan
  assert {
    condition = (
      length(aws_cloudwatch_metric_alarm.cpu_alta.alarm_actions) == 1 &&
      length(aws_cloudwatch_metric_alarm.memoria_alta.alarm_actions) == 1 &&
      length(aws_cloudwatch_metric_alarm.tareas_que_faltan.alarm_actions) == 1
    )
    error_message = "Las tres alarmas deben avisar al tema de SNS."
  }
}

run "sin_datos_la_alarma_de_tareas_salta" {
  command = plan
  assert {
    condition     = aws_cloudwatch_metric_alarm.tareas_que_faltan.treat_missing_data == "breaching"
    error_message = "Si dejan de llegar datos de tareas, la alarma debe saltar."
  }
}

run "sin_correo_se_rechaza" {
  command = plan
  variables {
    correos = []
  }
  expect_failures = [var.correos]
}
