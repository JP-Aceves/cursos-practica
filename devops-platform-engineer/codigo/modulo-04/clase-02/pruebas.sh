#!/usr/bin/env bash
# Pruebas de la clase 02: cada función rompe algo a propósito y enseña lo que Kubernetes hace.
# Uso: pruebas.sh <readiness|rollback|liveness|oom|hueco|qos>   (el Deployment «api» ya aplicado)
set -uo pipefail

# La imagen que ya usa el Deployment «api».
imagen() { kubectl get deployment api -o jsonpath='{.spec.template.spec.containers[0].image}'; }

# La versión rota: PORT cambia el puerto en el que escucha la API; la sonda sigue mirando el 3000.
rollback() {
  kubectl annotate deployment/api kubernetes.io/change-cause="6.0.0, primera versión" --overwrite
  kubectl set env deployment/api LOG_LEVEL=debug
  kubectl annotate deployment/api kubernetes.io/change-cause="LOG_LEVEL=debug" --overwrite
  kubectl rollout status deployment/api --timeout=90s
  kubectl set env deployment/api PORT=9999
  kubectl annotate deployment/api kubernetes.io/change-cause="PORT=9999, versión rota" --overwrite
  kubectl rollout status deployment/api --timeout=75s || echo "rollout status terminó con código $?"
  kubectl get pods -l app=api
  kubectl get deployment api -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}{"\n"}{end}'
  kubectl get endpointslices -l kubernetes.io/service-name=api -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]} listo={.conditions.ready}{"\n"}{end}' 2>/dev/null
  kubectl rollout history deployment/api
  kubectl rollout undo deployment/api
  kubectl rollout status deployment/api --timeout=90s
  kubectl get pods -l app=api
  kubectl rollout history deployment/api
}

# Una sonda de readiness que apunta a una ruta que no existe: el Pod arranca y nunca está listo.
readiness() {
  kubectl patch deployment/api --type=json -p '[
    {"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/path","value":"/listo"}]'
  sleep 25
  kubectl get pods -l app=api
  kubectl get events --field-selector reason=Unhealthy --sort-by=.lastTimestamp | tail -2
  kubectl get endpointslices -l kubernetes.io/service-name=api -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]} listo={.conditions.ready}{"\n"}{end}'
}

# Una sonda de liveness rota: el kubelet reinicia el contenedor una y otra vez.
liveness() {
  kubectl patch deployment/api --type=json -p '[
    {"op":"replace","path":"/spec/template/spec/containers/0/livenessProbe/httpGet/path","value":"/vivo"},
    {"op":"add","path":"/spec/template/spec/containers/0/livenessProbe/failureThreshold","value":2}]'
  sleep 70
  kubectl get pods -l app=api
  kubectl get events --field-selector reason=Unhealthy --sort-by=.lastTimestamp | tail -2
  kubectl get events --field-selector reason=Killing --sort-by=.lastTimestamp | tail -1
}

# Memoria por debajo de lo que necesita Node: el kernel mata el contenedor.
oom() {
  kubectl create deployment oom --image="$(imagen)" --replicas=1 --dry-run=client -o yaml \
    | kubectl set resources -f - --local --limits=memory=24Mi --requests=memory=24Mi,cpu=10m -o yaml \
    | kubectl apply -f -
  sleep 25
  kubectl get pods -l app=oom
  kubectl get pod -l app=oom -o jsonpath='{.items[0].status.containerStatuses[0].lastState.terminated.reason} código {.items[0].status.containerStatuses[0].lastState.terminated.exitCode}{"\n"}'
  kubectl delete deployment oom
}

# Una petición de CPU que ningún nodo puede dar: el Pod se queda en Pending.
hueco() {
  kubectl create deployment grande --image="$(imagen)" --replicas=1 --dry-run=client -o yaml \
    | kubectl set resources -f - --local --requests=cpu=20 -o yaml \
    | kubectl apply -f -
  sleep 10
  kubectl get pods -l app=grande
  kubectl describe pod -l app=grande | grep -A3 -E "^Events" | head -2
  kubectl get events --field-selector reason=FailedScheduling -o jsonpath='{.items[0].message}{"\n"}'
  kubectl delete deployment grande
}

# La clase de QoS que calcula Kubernetes según requests y limits (qos.yaml).
qos() {
  kubectl apply -f "$(dirname "$0")/qos.yaml"
  sleep 8
  kubectl get pods -l prueba=qos -o custom-columns=NOMBRE:.metadata.name,QOS:.status.qosClass
  kubectl delete -f "$(dirname "$0")/qos.yaml" --wait=false
}

"$@"
