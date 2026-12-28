# Azure de mentira: Terraform comprueba el diseño sin cuenta y sin crear nada.
mock_provider "azurerm" {
  mock_resource "azurerm_subnet" {
    defaults = { id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/m/providers/Microsoft.Network/virtualNetworks/m/subnets/s" }
  }
  mock_resource "azurerm_network_security_group" {
    defaults = { id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/m/providers/Microsoft.Network/networkSecurityGroups/g" }
  }
  mock_resource "azurerm_storage_account" {
    defaults = { id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/m/providers/Microsoft.Storage/storageAccounts/b" }
  }
  mock_resource "azurerm_user_assigned_identity" {
    defaults = { principal_id = "11111111-1111-1111-1111-111111111111" }
  }
}

run "produccion" {
  variables { entorno = "prod" }

  assert {
    condition     = azurerm_storage_account.billetes.account_replication_type == "ZRS"
    error_message = "En producción los billetes se guardan en varias zonas."
  }
  assert {
    condition     = !azurerm_storage_account.billetes.shared_access_key_enabled
    error_message = "Nadie entra al almacén con una clave."
  }
  assert {
    condition     = alltrue([for s in azurerm_subnet.capa : !s.default_outbound_access_enabled])
    error_message = "Ninguna subred sale a internet sin que se haya decidido."
  }
}

run "pruebas_es_mas_barato" {
  variables { entorno = "pruebas" }

  assert {
    condition     = azurerm_storage_account.billetes.account_replication_type == "LRS"
    error_message = "En pruebas basta con una copia barata."
  }
}
