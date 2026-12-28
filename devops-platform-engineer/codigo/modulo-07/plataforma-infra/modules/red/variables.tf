variable "nombre" {
  type        = string
  description = "Prefijo de los nombres de la red, por ejemplo plataforma-dev."
}

variable "cidr" {
  type        = string
  description = "Bloque CIDR de la VPC. Se reparte en subredes /24."
  default     = "10.0.0.0/16"
  validation {
    condition     = can(cidrhost(var.cidr, 0))
    error_message = "cidr debe ser un bloque CIDR válido, por ejemplo 10.0.0.0/16."
  }
}

variable "zonas" {
  type        = list(string)
  description = "Zonas de disponibilidad: una subred pública y una privada en cada una."
  validation {
    condition     = length(var.zonas) >= 2
    error_message = "Hacen falta al menos dos zonas."
  }
}

variable "nat" {
  type        = string
  description = "ninguna (sin salida a internet desde las privadas), una (una NAT compartida) o por_zona (una NAT en cada zona)."
  default     = "una"
  validation {
    condition     = contains(["ninguna", "una", "por_zona"], var.nat)
    error_message = "nat solo admite ninguna, una o por_zona."
  }
}

variable "endpoint_s3" {
  type        = bool
  description = "Crea un endpoint de tipo Gateway hacia S3 en las rutas privadas (sin coste por hora)."
  default     = true
}
