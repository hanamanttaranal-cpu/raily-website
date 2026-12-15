# Deploying to Azure Kubernetes Service (AKS)

## 1. Build and push the image to Azure Container Registry (ACR)
```bash
# Build directly in ACR for linux/amd64 nodes
az acr build --registry <YOUR_ACR_NAME> --image national-rail-portal:latest --platform linux/amd64 .
```

## 2. Attach ACR to AKS (if not already attached) and fetch credentials
```bash
az aks update -n <YOUR_AKS_CLUSTER> -g <YOUR_RESOURCE_GROUP> --attach-acr <YOUR_ACR_NAME>
az aks get-credentials --resource-group <YOUR_RESOURCE_GROUP> --name <YOUR_AKS_CLUSTER>
```

## 3. Create the Kubernetes Secret
```bash
kubectl create secret generic national-rail-portal-secrets \
  --from-literal=GEMINI_API_KEY="<YOUR_GEMINI_API_KEY>" \
  --from-literal=APP_URL="http://<YOUR_DOMAIN_OR_IP>"
```

## 4. Update the image in `k8s/deployment.yaml` and deploy
Replace `<YOUR_ACR_NAME>` in `k8s/deployment.yaml`, then apply:
```bash
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl get service national-rail-portal --watch
```

## 5. Enable Google Sign-In on your AKS domain / IP
Once `EXTERNAL-IP` (or your custom HTTPS domain) is assigned, add that hostname/IP under:
**Firebase Console -> Authentication -> Settings -> Authorized domains**
so `signInWithPopup` works from your AKS URL.
