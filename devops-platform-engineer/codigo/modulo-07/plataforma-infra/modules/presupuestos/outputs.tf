output "nombre" {
  description = "Nombre del presupuesto."
  value       = aws_budgets_budget.mensual.name
}
