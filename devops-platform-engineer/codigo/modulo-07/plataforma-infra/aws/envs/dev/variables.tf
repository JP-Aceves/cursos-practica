variable "responsable" {
  type        = string
  description = "Persona o equipo responsable: va en la etiqueta Owner."
}

variable "sufijo_cuenta" {
  type        = string
  description = "Sufijo propio de tu cuenta para los nombres únicos de S3."
  default     = ""
}

variable "bucket_estado" {
  type        = string
  description = "Nombre del bucket del estado de este entorno: los roles del pipeline necesitan escribir ahí el bloqueo."
}

variable "imagen" {
  type        = string
  description = "Imagen de Taquilla por digest, la que dejó el pipeline del módulo 05."
  default     = "111122223333.dkr.ecr.eu-west-1.amazonaws.com/taquilla/api@sha256:0000000000000000000000000000000000000000000000000000000000000000"
}

variable "subs_plan" {
  type        = list(string)
  description = "Valores de sub del token OIDC que pueden asumir el rol de solo lectura del plan."
}

variable "subs_apply" {
  type        = list(string)
  description = "Valores de sub del token OIDC que pueden asumir el rol del apply."
}

variable "subs_despliegue" {
  type        = list(string)
  description = "Valores de sub del token OIDC del repositorio de Taquilla que pueden asumir el rol de despliegue."
}

variable "zona_id" {
  type        = string
  description = "Zona alojada de Route 53 con tu dominio."
}

variable "dominio" {
  type        = string
  description = "Nombre completo del servicio, por ejemplo taquilla.example.com."
}

variable "correos_alertas" {
  type        = list(string)
  description = "Correos que reciben las alarmas de CloudWatch."
}

variable "version_postgres" {
  type        = string
  description = "Versión mayor de PostgreSQL de RDS."
  default     = "18"
}

variable "crear_eks" {
  type        = bool
  description = "Crea además el clúster EKS Auto Mode (el paso opcional de la clase 04). Cobra por hora."
  default     = false
}

variable "version_kubernetes" {
  type        = string
  description = "Versión de Kubernetes del clúster EKS, si se crea."
  default     = "1.37"
}

variable "crear_servidor" {
  type        = bool
  description = "Crea además un servidor EC2 de práctica en una subred privada (clase 02)."
  default     = false
}

variable "mi_cidr" {
  type        = list(string)
  description = "Tu IP pública en formato CIDR (203.0.113.7/32) para llegar a la API de EKS desde tu máquina. Vacío: la API es privada."
  default     = []
}
