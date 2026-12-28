variable "nombre" {
  type        = string
  description = "Prefijo de los recursos del servicio, por ejemplo plataforma-dev-taquilla."
}

variable "region" {
  type        = string
  description = "Región, para el grupo de logs de la tarea."
}

variable "vpc_id" {
  type        = string
  description = "VPC donde viven el balanceador y las tareas."
}

variable "subredes_publicas" {
  type        = list(string)
  description = "Subredes del balanceador."
}

variable "subredes_privadas" {
  type        = list(string)
  description = "Subredes de las tareas: sin IP pública."
}

variable "imagen" {
  type        = string
  description = "Imagen de Taquilla por digest: repositorio@sha256:..."
  validation {
    condition     = can(regex("@sha256:[0-9a-f]{64}$", var.imagen))
    error_message = "La imagen se referencia por digest (repositorio@sha256:...), no por etiqueta."
  }
}

variable "puerto" {
  type        = number
  description = "Puerto en el que escucha la API."
  default     = 3000
}

variable "cpu" {
  type        = number
  description = "CPU de la tarea en unidades de Fargate (256 = 0,25 vCPU)."
  default     = 256
}

variable "memoria" {
  type        = number
  description = "Memoria de la tarea en MiB."
  default     = 512
}

variable "replicas" {
  type        = number
  description = "Tareas que se mantienen en marcha."
  default     = 2
  validation {
    condition     = var.replicas >= 1
    error_message = "replicas debe ser al menos 1."
  }
}

variable "retencion_logs_dias" {
  type        = number
  description = "Días que CloudWatch conserva los logs."
  default     = 14
}

variable "entorno_app" {
  type        = map(string)
  description = "Variables de entorno sin secretos (PORT, LOG_LEVEL, TRUST_PROXY…)."
  default     = {}
}

variable "secretos" {
  type        = map(string)
  description = "Variable de entorno y valueFrom del secreto de Secrets Manager: DATABASE_URL = arn:...:secret:nombre-AbCdEf::."
  default     = {}
}

variable "politica_tarea_json" {
  type        = string
  description = "Permisos de AWS que necesita el código de la aplicación (rol de tarea). Null: ninguno."
  default     = null
}

variable "certificado_arn" {
  type        = string
  description = "Certificado de ACM para el listener HTTPS. Null: solo HTTP, para laboratorios sin dominio."
  default     = null
}
