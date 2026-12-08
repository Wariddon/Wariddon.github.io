# =============================================================
# 03 — FastAPI พื้นฐาน: path/query, Pydantic, status code, dependency, error handler
# ต้องติดตั้ง: python -m pip install fastapi uvicorn httpx
# รันเป็น server จริง:   uvicorn 03_fastapi_basics:app --reload   (cd 04-http ก่อน)
# รันไฟล์นี้ตรง ๆ:       จะทดสอบทุก endpoint ด้วย TestClient แล้วจบ
# =============================================================
from typing import Annotated
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, status
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field, field_validator
from _check import check

app = FastAPI(title="Coffee API")

# ---------- 1) Pydantic model = schema + validation + เอกสาร OpenAPI ----------
class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    price: int = Field(gt=0, description="ราคาเป็นสตางค์")
    tags: list[str] = []

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("name must not be blank")
        return v.strip()

class ProductOut(ProductIn):
    id: int

DB: dict[int, ProductOut] = {}

# ---------- 2) Dependency injection: ใช้ซ้ำได้ทุก route ----------
class Pagination(BaseModel):
    page: int
    limit: int

def pagination(page: Annotated[int, Query(ge=1)] = 1,
               limit: Annotated[int, Query(ge=1, le=100)] = 10) -> Pagination:
    return Pagination(page=page, limit=limit)

def require_admin(x_api_key: Annotated[str | None, Header()] = None) -> str:
    if x_api_key != "admin-key":            # งานจริงอ่านจาก env/secret และเทียบด้วย hmac.compare_digest
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "invalid API key")
    return "admin"

# ---------- 3) routes ----------
@app.post("/products", status_code=status.HTTP_201_CREATED, response_model=ProductOut)
def create_product(body: ProductIn, _: Annotated[str, Depends(require_admin)]):
    product = ProductOut(id=len(DB) + 1, **body.model_dump())
    DB[product.id] = product
    return product

@app.get("/products")
def list_products(p: Annotated[Pagination, Depends(pagination)], q: str | None = None):
    items = [x for x in DB.values() if not q or q.lower() in x.name.lower()]
    start = (p.page - 1) * p.limit
    return {"data": items[start:start + p.limit], "meta": {"page": p.page, "limit": p.limit, "total": len(items)}}

@app.get("/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int):                # แปลง "7" เป็น int ให้ ไม่ใช่เลขได้ 422
    if product_id not in DB:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "product not found")
    return DB[product_id]

# ---------- 4) รูปแบบ error เดียวกันทั้งระบบ ----------
class OutOfStock(Exception):
    def __init__(self, name):
        self.name = name

@app.exception_handler(OutOfStock)
def out_of_stock_handler(request: Request, exc: OutOfStock):
    return JSONResponse(status_code=409, content={"error": "out_of_stock", "detail": f"{exc.name} is out of stock"})

@app.post("/products/{product_id}/buy")
def buy(product_id: int):
    raise OutOfStock(get_product(product_id).name)

# ---------- 5) ทดสอบด้วย TestClient (ไม่ต้องเปิดพอร์ตจริง) ----------
if __name__ == "__main__":
    c = TestClient(app)
    admin = {"X-API-Key": "admin-key"}

    r = c.post("/products", json={"name": "  Latte ", "price": 6500}, headers=admin)
    check("201 + ตัดช่องว่าง", (r.status_code, r.json()["name"]), (201, "Latte"))
    c.post("/products", json={"name": "Mocha", "price": 7000, "tags": ["hot"]}, headers=admin)

    check("ไม่มี API key = 401", c.post("/products", json={"name": "x", "price": 1}).status_code, 401)

    r = c.post("/products", json={"name": "x", "price": -5}, headers=admin)
    check("validation = 422", (r.status_code, r.json()["detail"][0]["loc"]), (422, ["body", "price"]))

    r = c.get("/products", params={"q": "lat", "limit": 1})
    check("query + pagination", (r.json()["meta"], [p["name"] for p in r.json()["data"]]),
          ({"page": 1, "limit": 1, "total": 1}, ["Latte"]))
    check("limit เกิน 100 = 422", c.get("/products", params={"limit": 500}).status_code, 422)
    check("path ไม่ใช่ตัวเลข = 422", c.get("/products/abc").status_code, 422)
    check("ไม่เจอ = 404", c.get("/products/99").json(), {"detail": "product not found"})
    check("custom error = 409", c.post("/products/1/buy").json(),
          {"error": "out_of_stock", "detail": "Latte is out of stock"})
    check("มีเอกสาร OpenAPI ให้เอง", "/products/{product_id}" in c.get("/openapi.json").json()["paths"], True)
