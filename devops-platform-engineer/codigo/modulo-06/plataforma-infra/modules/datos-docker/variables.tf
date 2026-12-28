variable "prefijo" {
  type        = string
  description = "Prefijo de todos los nombres: taquilla en tu máquina."
  default     = "taquilla"
}

variable "entorno" {
  type        = string
  description = "Entorno: dev o prod."
  validation {
    condition     = contains(["dev", "prod"], var.entorno)
    error_message = "entorno solo admite dev o prod."
  }
}

variable "imagen_postgres" {
  type        = string
  description = "Imagen de PostgreSQL."
  default     = "postgres:18"
}

variable "imagen_redis" {
  type        = string
  description = "Imagen de Redis."
  default     = "redis:8"
}

variable "memoria_redis_mb" {
  type        = number
  description = "Tope de memoria del contenedor de Redis, en MB."
  default     = 128
  validation {
    condition     = var.memoria_redis_mb >= 32
    error_message = "Redis necesita al menos 32 MB."
  }
}
