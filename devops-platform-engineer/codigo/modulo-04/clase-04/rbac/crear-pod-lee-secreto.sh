#!/usr/bin/env bash
# Demuestra que «crear Pods» equivale a leer los Secrets del namespace: el ServiceAccount de equipo-a
# no puede hacer «get secrets», pero crea un Pod que monta uno y lo escribe en su log.
set -euo pipefail
A=system:serviceaccount:equipo-a:desplegador
IMG="$(kubectl get deployment api -n taquilla-dev -o jsonpath='{.spec.template.spec.containers[0].image}')"
kubectl create secret generic demo -n equipo-a --from-literal=clave=valor-secreto-123 >/dev/null
printf 'get secrets: '; kubectl auth can-i get secrets -n equipo-a --as="$A" || true
kubectl apply -n equipo-a --as="$A" -f - <<YAML
apiVersion: v1
kind: Pod
metadata:
  name: lector
spec:
  restartPolicy: Never
  containers:
    - name: c
      image: $IMG
      command: ["cat", "/s/clave"]
      volumeMounts:
        - {name: s, mountPath: /s}
  volumes:
    - name: s
      secret: {secretName: demo}
YAML
kubectl wait -n equipo-a --for=jsonpath='{.status.phase}'=Succeeded pod/lector --timeout=180s >/dev/null
echo "log del Pod:"; kubectl logs -n equipo-a pod/lector --as="$A"; echo
kubectl delete pod/lector secret/demo -n equipo-a >/dev/null
