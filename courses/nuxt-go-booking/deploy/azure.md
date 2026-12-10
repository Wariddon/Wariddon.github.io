# ขึ้น BookRoom บน Azure (AKS + ACR + PostgreSQL Flexible Server + Application Gateway for Containers)

> ยังไม่ได้รันบน subscription จริง: ทุกขั้นมีค่าใช้จ่าย ตรวจราคาล่าสุดก่อน และลบ resource group ทิ้งเมื่อทดลองเสร็จ
> manifest ใน `deploy/k8s/overlays/azure` ตรวจแล้วว่า render ได้ ส่วนที่เหมือนกับบนเครื่องผ่านการทดสอบบน k3s แล้ว

```bash
export RG=rg-bookroom LOC=southeastasia ACR=bookroomacr AKS=aks-bookroom VERSION=1.0.0
az group create -n $RG -l $LOC
```

ทุกอย่างอยู่ใน resource group เดียว ลบ group เดียวก็ลบหมด

## 1. Registry (ACR) และ push image

```bash
az acr create -g $RG -n $ACR --sku Basic
az acr login -n $ACR
docker buildx build --platform linux/amd64 -t $ACR.azurecr.io/bookroom-api:$VERSION --push backend
docker buildx build --platform linux/amd64 -t $ACR.azurecr.io/bookroom-web:$VERSION --push frontend
```

หรือ `az acr build -r $ACR -t bookroom-api:$VERSION backend` ให้ Azure build ให้โดยไม่ต้องมี Docker บนเครื่อง

## 2. Cluster (AKS)

```bash
az aks create -g $RG -n $AKS --node-count 2 \
  --network-plugin azure --network-plugin-mode overlay \
  --enable-oidc-issuer --enable-workload-identity \
  --enable-gateway-api --enable-application-load-balancer \
  --attach-acr $ACR --generate-ssh-keys
az aks get-credentials -g $RG -n $AKS
kubectl get gatewayclass azure-alb-external   # ต้องเห็นสถานะ Accepted
```

- `--attach-acr` ให้ node ดึง image จาก ACR ได้โดยไม่ต้องมี imagePullSecret
- `--enable-application-load-balancer` ติดตั้ง ALB Controller (Application Gateway for Containers) เป็น add-on
  บาง flag อาจต้องใช้ extension `aks-preview` ตรวจเอกสารล่าสุด
- สร้าง subnet ขนาด /24 ใน VNet ของ cluster delegate ให้ `Microsoft.ServiceNetworking/trafficControllers`
  แล้วใส่ ID ใน `overlays/azure/application-load-balancer.yaml`

## 3. ฐานข้อมูล (Azure Database for PostgreSQL Flexible Server)

```bash
az postgres flexible-server create -g $RG -n bookroom-pg --version 16 \
  --tier Burstable --sku-name Standard_B1ms --storage-size 32 \
  --admin-user bookroom --admin-password '<รหัสที่สร้างจาก password manager>' \
  --vnet <vnet-ของ-cluster> --subnet <subnet-สำหรับ-db>      # private access: ไม่มี public IP
# Flexible Server สร้าง extension ได้เฉพาะที่อยู่ใน allowlist ต้องเพิ่ม btree_gist ก่อน migration ของ BookRoom จะผ่าน
az postgres flexible-server parameter set -g $RG -s bookroom-pg --name azure.extensions --value BTREE_GIST
az postgres flexible-server db create -g $RG -s bookroom-pg -d bookroom
```

## 4. Secret: Key Vault + External Secrets Operator

```bash
az keyvault create -g $RG -n kv-bookroom --enable-rbac-authorization
az keyvault secret set --vault-name kv-bookroom -n bookroom-database-url \
  --value 'postgres://bookroom:<รหัส>@bookroom-pg.postgres.database.azure.com:5432/bookroom?sslmode=require'
```

ติดตั้ง External Secrets Operator (Helm) แล้วสร้าง `ClusterSecretStore` ชื่อ `azure-key-vault` ที่ใช้ Workload Identity
(managed identity ที่มีสิทธิ์ `Key Vault Secrets User` เท่านั้น)

## 5. Deploy

```bash
# แก้ชื่อ ACR และ subnet ID ใน overlays/azure ให้ตรงก่อน
kubectl apply -k deploy/k8s/overlays/azure
kubectl -n bookroom rollout status deploy/api
kubectl -n bookroom get gateway bookroom    # ADDRESS = FQDN ของ Application Gateway for Containers → ตั้ง CNAME
```

## 6. ลบทิ้งเมื่อทดลองเสร็จ

```bash
az group delete -n $RG --yes --no-wait
```
