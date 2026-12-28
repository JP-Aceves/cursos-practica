output "rol_arn" {
  description = "ARN del rol que el workflow pone en role-to-assume."
  value       = aws_iam_role.pipeline.arn
}
