variable "nombre" {
  type        = string
  description = "Identificador de la instancia, por ejemplo plataforma-dev-taquilla."
}

variable "vpc_id" {
  type        = string
  description = "VPC de la base de datos."
}

variable "subredes_privadas" {
  type        = list(string)
  description = "Subredes privadas, en al menos dos zonas."
  validation {
    condition     = length(var.subredes_privadas) >= 2
    error_message = "RDS pide un grupo de subredes con al menos dos zonas."
  }
}

variable "sg_cliente_id" {
  type        = string
  description = "Grupo de seguridad que puede conectar (el de las tareas)."
}

variable "version_postgres" {
  type        = string
  description = "Versión mayor de PostgreSQL. Comprueba cuáles ofrece tu región con aws rds describe-db-engine-versions."
}

variable "clase" {
  type        = string
  description = "Clase de instancia."
  default     = "db.t4g.micro"
}

variable "almacenamiento_gb" {
  type        = number
  description = "Disco inicial en GiB."
  default     = 20
}

variable "almacenamiento_max_gb" {
  type        = number
  description = "Tope al que RDS puede crecer el disco solo."
  default     = 50
}

variable "nombre_bd" {
  type        = string
  description = "Nombre de la base de datos inicial."
  default     = "taquilla"
}

variable "usuario" {
  type        = string
  description = "Usuario administrador. La contraseña la gestiona RDS."
  default     = "taquilla_admin"
}

variable "multi_az" {
  type        = bool
  description = "Réplica síncrona en otra zona: duplica el coste."
  default     = false
}

variable "copias_dias" {
  type        = number
  description = "Días que se conservan las copias automáticas. Con 0 se apagan."
  default     = 7
}

variable "proteger" {
  type        = bool
  description = "Impide borrar la instancia hasta quitar esta protección."
  default     = false
}

variable "sin_copia_final" {
  type        = bool
  description = "Si es true, al destruir no queda copia final. En prod debe ser false."
  default     = true
}
