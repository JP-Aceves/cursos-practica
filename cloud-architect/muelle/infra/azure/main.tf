terraform {
  required_version = ">= 1.16"
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 5.16" }
  }
}

provider "azurerm" {
  features {}
}

variable "entorno" { type = string }
variable "region" {
  type    = string
  default = "spaincentral"
}

locals {
  bloque   = { pruebas = "10.11.0.0/16", prod = "10.10.0.0/16" }[var.entorno]
  capas    = { publica = 0, app = 10, datos = 20 }
  comunes  = { proyecto = "muelle", entorno = var.entorno, equipo = "plataforma" }
  recursos = "muelle-${var.entorno}"
}

resource "azurerm_resource_group" "este" {
  name     = local.recursos
  location = var.region
  tags     = local.comunes
}

# La red cubre la región entera. La subred también: aquí no hay una por zona.
resource "azurerm_virtual_network" "esta" {
  name                = local.recursos
  resource_group_name = azurerm_resource_group.este.name
  location            = var.region
  address_space       = [local.bloque]
  tags                = local.comunes
}

resource "azurerm_subnet" "capa" {
  for_each                        = local.capas
  name                            = each.key
  resource_group_name             = azurerm_resource_group.este.name
  virtual_network_name            = azurerm_virtual_network.esta.name
  address_prefixes                = [cidrsubnet(local.bloque, 8, each.value)]
  default_outbound_access_enabled = false # sin esto, salida a internet que nadie pidió
}

resource "azurerm_network_security_group" "datos" {
  name                = "datos"
  resource_group_name = azurerm_resource_group.este.name
  location            = var.region
  tags                = local.comunes

  security_rule {
    name                       = "solo-la-app"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "5432"
    source_address_prefix      = azurerm_subnet.capa["app"].address_prefixes[0]
    destination_address_prefix = "*"
  }

  # Azure deja hablar a toda la red entre sí. Hay que cerrarlo.
  security_rule {
    name                       = "nadie-mas"
    priority                   = 4000
    direction                  = "Inbound"
    access                     = "Deny"
    protocol                   = "*"
    source_port_range          = "*"
    destination_port_range     = "*"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_subnet_network_security_group_association" "datos" {
  subnet_id                 = azurerm_subnet.capa["datos"].id
  network_security_group_id = azurerm_network_security_group.datos.id
}

resource "azurerm_user_assigned_identity" "trabajador" {
  name                = "${local.recursos}-trabajador"
  resource_group_name = azurerm_resource_group.este.name
  location            = var.region
  tags                = local.comunes
}

resource "azurerm_storage_account" "billetes" {
  name                            = "muellebilletes${var.entorno}"
  resource_group_name             = azurerm_resource_group.este.name
  location                        = var.region
  account_tier                    = "Standard"
  account_replication_type        = var.entorno == "prod" ? "ZRS" : "LRS"
  allow_nested_items_to_be_public = false
  shared_access_key_enabled       = false # nada de claves: se entra con identidad
  tags                            = local.comunes

  blob_properties {
    versioning_enabled = true
  }
}

resource "azurerm_role_assignment" "trabajador" {
  scope                = azurerm_storage_account.billetes.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.trabajador.principal_id
}
