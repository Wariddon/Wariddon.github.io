# ขึ้น BookRoom บน AWS (EKS + ECR + RDS + ALB)

> ยังไม่ได้รันบนบัญชีจริง: ทุกขั้นสร้างทรัพยากรที่มีค่าใช้จ่ายรายชั่วโมง ตรวจราคาล่าสุดก่อน และลบทิ้งเมื่อทดลองเสร็จ (ขั้นสุดท้าย)
> manifest ใน `deploy/k8s/overlays/aws` ตรวจแล้วว่า render ได้ ส่วนที่เหมือนกับบนเครื่องผ่านการทดสอบบน k3s แล้ว

```bash
export REGION=ap-southeast-1          # สิงคโปร์ (ap-southeast-7 คือกรุงเทพฯ ตรวจว่าบริการที่ใช้มีครบไหม)
export ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
export REG=$ACCOUNT.dkr.ecr.$REGION.amazonaws.com
export VERSION=1.0.0
```

## 1. Registry (ECR) และ push image

```bash
for r in bookroom-api bookroom-web; do
  aws ecr create-repository --repository-name $r --region $REGION \
    --image-scanning-configuration scanOnPush=true --image-tag-mutability IMMUTABLE
done
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $REG

# node ของ EKS เป็น linux/amd64 (หรือ arm64 ถ้าเลือก Graviton) ระบุ platform ให้ตรง
docker buildx build --platform linux/amd64 -t $REG/bookroom-api:$VERSION --push backend
docker buildx build --platform linux/amd64 -t $REG/bookroom-web:$VERSION --push frontend
```

`IMMUTABLE` = push tag เดิมซ้ำไม่ได้ เวอร์ชันที่ deploy ไปแล้วจึงไม่ถูกเปลี่ยนเนื้อในภายหลัง

## 2. Cluster (EKS)

```bash
eksctl create cluster --name bookroom --region $REGION \
  --nodegroup-name default --node-type t3.medium --nodes 2 --nodes-min 2 --nodes-max 4 --managed
eksctl create addon --cluster bookroom --region $REGION --name eks-pod-identity-agent
kubectl get nodes
```

ทางเลือก: `eksctl create cluster --enable-auto-mode` ให้ AWS ดูแล node และมี Gateway API ในตัว
(GatewayClass ใช้ controllerName ของ Auto Mode แทน `gateway.k8s.aws/alb`)

## 3. ฐานข้อมูล (RDS for PostgreSQL)

```bash
aws rds create-db-instance --region $REGION \
  --db-instance-identifier bookroom-db --engine postgres --engine-version 16 \
  --db-instance-class db.t4g.micro --allocated-storage 20 \
  --master-username bookroom --manage-master-user-password \
  --db-subnet-group-name <subnet-group-ของ-VPC-cluster> \
  --vpc-security-group-ids <sg-ที่รับ-5432-จาก-node-เท่านั้น> \
  --no-publicly-accessible --backup-retention-period 7
```

- `--manage-master-user-password` ให้ RDS สร้างรหัสและเก็บใน Secrets Manager เอง
- `btree_gist` ใช้ได้บน RDS migration ของ BookRoom สั่ง `CREATE EXTENSION` เอง (ผู้ใช้หลักมีสิทธิ์)
- เก็บ connection string ที่ใช้จริงไว้ใน Secrets Manager ชื่อ `bookroom/database-url`
  (`postgres://bookroom:<รหัส>@<endpoint>:5432/bookroom?sslmode=require`)

## 4. Controller ที่ต้องติดตั้งหนึ่งครั้งต่อ cluster

- **Gateway API CRDs** (standard channel) แล้วติดตั้ง **AWS Load Balancer Controller v3** ด้วย Helm ตามเอกสาร
  Gateway API ของ controller (ต้องมี IAM policy ของ controller และเปิดการทำงานส่วน Gateway)
- ALB ที่สร้างจาก Gateway เป็นแบบ internal โดยค่าเริ่มต้น ถ้าต้องการให้เข้าจากอินเทอร์เน็ต กำหนด scheme
  และใบรับรอง HTTPS (ACM) ผ่าน `LoadBalancerConfiguration` ของ controller
- **External Secrets Operator** (Helm) + `ClusterSecretStore` ชื่อ `aws-secrets-manager`
  ผูก IAM role ที่อ่าน `bookroom/*` ได้อย่างเดียว ผ่าน EKS Pod Identity

## 5. Deploy

```bash
# แก้เลขบัญชี/region ใน overlays/aws/kustomization.yaml ให้ตรงก่อน
kubectl apply -k deploy/k8s/overlays/aws
kubectl -n bookroom rollout status deploy/api
kubectl -n bookroom get gateway bookroom    # ADDRESS = DNS ของ ALB → ตั้ง CNAME/alias ใน Route 53
```

## 6. ลบทิ้งเมื่อทดลองเสร็จ

```bash
kubectl delete -k deploy/k8s/overlays/aws   # ลบ Gateway ก่อน controller จะลบ ALB ให้
aws rds delete-db-instance --db-instance-identifier bookroom-db --skip-final-snapshot --region $REGION
eksctl delete cluster --name bookroom --region $REGION
```
