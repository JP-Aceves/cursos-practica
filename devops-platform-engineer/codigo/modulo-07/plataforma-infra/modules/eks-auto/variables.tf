variable "nombre" {
  type        = string
  description = "Nombre del clúster."
}

variable "version_kubernetes" {
  type        = string
  description = "Versión de Kubernetes, por ejemplo 1.37. Comprueba cuáles ofrece EKS en tu región."
}

variable "subredes_privadas" {
  type        = list(string)
  description = "Subredes donde Auto Mode crea los nodos."
  validation {
    condition     = length(var.subredes_privadas) >= 2
    error_message = "EKS pide subredes en al menos dos zonas."
  }
}

variable "acceso_publico" {
  type        = bool
  description = "Si el endpoint de la API de Kubernetes es alcanzable desde internet."
  default     = false
}

variable "cidrs_acceso_publico" {
  type        = list(string)
  description = "Rangos que pueden llegar a la API de Kubernetes desde internet, por ejemplo [\"203.0.113.7/32\"]. Obligatorio si acceso_publico es true, y nunca 0.0.0.0/0."
  default     = []
  validation {
    condition     = !contains(var.cidrs_acceso_publico, "0.0.0.0/0")
    error_message = "La API de Kubernetes no se abre a todo internet: indica tu IP o la de tu oficina."
  }
}
